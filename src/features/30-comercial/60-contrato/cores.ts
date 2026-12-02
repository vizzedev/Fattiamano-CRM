/**
 * DMC:    FTT-30-60-20-200A
 * Título: Comercial › Documentos › Cor de sinalização por ambiente (manual da marca)
 * BREX:   FTT-00-00-00-022A
 */
const REGRAS: readonly (readonly [RegExp, string])[] = [
  [/cozinha|despensa|lavanderia|copa/i, '#4FBBC6'],
  [/su[ií]te|quarto|dormit|closet/i, '#602C6D'],
  [/banh|\bbh\b|lavabo/i, '#757575'],
  [/varanda|gourmet|externa|churrasq|piscina/i, '#C97200'],
  [/sala|living|tv|estar|jantar|home|escrit/i, '#53722F'],
];

/** Cor do manual da marca para o tipo de ambiente; terracota quando não reconhece. */
export function corDoAmbiente(nome: string): string {
  return REGRAS.find(([r]) => r.test(nome))?.[1] ?? '#BB5929';
}
