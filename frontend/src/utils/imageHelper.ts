/**
 * Reads an image file selected by the user. If larger than 230 KB, resizes/compresses
 * via Canvas to JPEG so it fits cleanly within the 250 KB server guardrail while
 * keeping smaller original JPEG/PNG/WebP bytes intact so the backend EXIF stripper
 * can inspect and sanitize original metadata directly.
 */
export async function prepareImageForUpload(file: File): Promise<{
  dataUrl: string;
  sizeBytes: number;
  wasCompressed: boolean;
}> {
  const MAX_DIRECT_BYTES = 230 * 1024;

  const readAsDataUrl = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Falha ao ler arquivo de imagem.'));
      reader.readAsDataURL(blob);
    });

  if (file.size <= MAX_DIRECT_BYTES && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    const dataUrl = await readAsDataUrl(file);
    return { dataUrl, sizeBytes: file.size, wasCompressed: false };
  }

  // Compress larger images via Canvas
  const sourceUrl = await readAsDataUrl(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Arquivo não reconhecido como imagem válida.'));
    image.src = sourceUrl;
  });

  const maxDim = 960;
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível preparar a imagem neste navegador.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.78;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length * 0.75 > 240 * 1024 && quality > 0.35) {
    quality -= 0.12;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  return {
    dataUrl,
    sizeBytes: Math.round((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75),
    wasCompressed: true
  };
}
