import { DeParaClassification, MunicipalityCatalogItem, SignalCategory } from '../types/domain';
import { COMPETENCY_MATRIX } from '../data/competencyMatrix';

export function classifySignalDePara(
  category: SignalCategory,
  municipality: MunicipalityCatalogItem
): DeParaClassification {
  const base = COMPETENCY_MATRIX[category];

  // Dynamically reflect whether the municipality actually has a Municipal Guard (IBGE MUNIC gap)
  let primaryOrgan = base.primaryOrgan;
  let secondaryOrgan = base.secondaryOrgan;
  let bureaucracyGapNote = base.bureaucracyGapNote;

  if (!municipality.hasMunicipalGuard) {
    if (primaryOrgan.includes('Guarda')) {
      primaryOrgan = `Prefeitura de ${municipality.name} (Zeladoria) + Polícia Militar (${municipality.uf})`;
    }
    if (secondaryOrgan?.includes('Guarda')) {
      secondaryOrgan = `Polícia Militar (${municipality.uf})`;
    }
    bureaucracyGapNote += ` Atenção: este município não possui Guarda Municipal estruturada, ampliando a dependência da cooperação com a Polícia Militar estadual (${municipality.uf}).`;
  } else {
    primaryOrgan = primaryOrgan
      .replace('{MUNICIPIO}', municipality.name)
      .replace('{UF}', municipality.uf);
    if (secondaryOrgan) {
      secondaryOrgan = secondaryOrgan
        .replace('{MUNICIPIO}', municipality.name)
        .replace('{UF}', municipality.uf);
    }
  }

  return {
    ...base,
    primaryOrgan,
    secondaryOrgan,
    bureaucracyGapNote
  };
}
