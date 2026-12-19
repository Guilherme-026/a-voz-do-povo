import { createRepositoryFromEnv } from './repositories/signalRepository';
import { SignalService } from './services/signalService';
import { createApp } from './app';

function bootstrap() {
  const repository = createRepositoryFromEnv();
  const service = new SignalService(repository);
  const app = createApp(service);

  const port = Number(process.env.PORT || 8080);
  const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

  app.listen(port, host, () => {
    console.log(`[A Voz do Povo API] rodando em http://localhost:${port} (storage=${service.getStorageMode()})`);
    // Warm up seed/storage asynchronously after listening so Cloud Run startup probe passes immediately
    service.init().catch((err) => {
      console.error('[A Voz do Povo API] Aviso ao inicializar storage no boot (tentará novamente na requisição):', err);
    });
  });
}

bootstrap();
