/**
 * DMC:    FTT-00-00-40-200A
 * Título: Núcleo › Utilidades › Valor em reais por extenso
 * BREX:   FTT-00-00-00-022A
 */
const UNIDADES = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const CENTENAS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
const MAXIMO = 999_999_999_999.99;

/** Número de 0 a 999 por extenso ('' para zero). */
function ate999(n: number): string {
  if (n === 100) return 'cem';
  const c = Math.floor(n / 100);
  const resto = n % 100;
  const partes: string[] = [];
  if (c > 0) partes.push(CENTENAS[c] ?? '');
  if (resto > 0) partes.push(ate99(resto));
  return partes.join(' e ');
}

function ate99(n: number): string {
  if (n < 20) return UNIDADES[n] ?? '';
  const u = n % 10;
  const dezena = DEZENAS[Math.floor(n / 10)] ?? '';
  return u > 0 ? `${dezena} e ${UNIDADES[u] ?? ''}` : dezena;
}

const ESCALAS: readonly (readonly [number, string, string])[] = [
  [1e9, 'bilhão', 'bilhões'],
  [1e6, 'milhão', 'milhões'],
  [1e3, 'mil', 'mil'],
];

/**
 * Inteiro por extenso. Entre os grupos (milhão, mil, centenas) só entra "e" antes do último
 * quando ele é menor que 100 ou uma centena redonda: "mil e duzentos", "mil trezentos e um".
 */
export function inteiroPorExtenso(valor: number): string {
  if (valor === 0) return 'zero';
  const grupos: { readonly n: number; readonly texto: string }[] = [];
  let resto = valor;
  for (const [escala, singular, plural] of ESCALAS) {
    const grupo = Math.floor(resto / escala);
    resto -= grupo * escala;
    if (grupo === 0) continue;
    grupos.push({ n: grupo, texto: escala === 1e3 && grupo === 1 ? 'mil' : `${ate999(grupo)} ${grupo === 1 ? singular : plural}` });
  }
  if (resto > 0) grupos.push({ n: resto, texto: ate999(resto) });
  return grupos.map((g, i) => {
    if (i === 0) return g.texto;
    const ultimo = i === grupos.length - 1;
    if (!ultimo) return `, ${g.texto}`;
    return `${g.n < 100 || g.n % 100 === 0 ? ' e ' : ' '}${g.texto}`;
  }).join('');
}

/** Ex.: 285511.84 → "duzentos e oitenta e cinco mil quinhentos e onze reais e oitenta e quatro centavos". */
export function reaisPorExtenso(valor: number): string {
  if (!Number.isFinite(valor) || valor < 0 || valor > MAXIMO) throw new RangeError(`Valor fora da faixa: ${valor}`);
  const centavosTotais = Math.round(valor * 100);
  const reais = Math.floor(centavosTotais / 100);
  const centavos = centavosTotais % 100;
  const partes = [parteReais(reais), centavos > 0 ? `${inteiroPorExtenso(centavos)} ${centavos === 1 ? 'centavo' : 'centavos'}` : ''].filter(Boolean);
  return partes.length === 0 ? 'zero reais' : partes.join(' e ');
}

function parteReais(reais: number): string {
  if (reais === 0) return '';
  const deReais = reais >= 1e6 && reais % 1e6 === 0 ? ' de' : '';
  return `${inteiroPorExtenso(reais)}${deReais} ${reais === 1 ? 'real' : 'reais'}`;
}
