/**
 * DMC:    FTT-30-90-00-250A
 * Título: Comercial › Promob › Junta os arquivos lidos aos ambientes do negócio (substitui só os que vieram)
 * BREX:   FTT-00-00-00-022A
 */
import type { Ambiente } from '../00-base/schemas';
import type { CorDePlanejados } from './cores';
import type { LeituraDoPromob } from './leitura';
import { sugerirTextos } from './sugestoes';

export const MAX_AMBIENTES = 60;

const semAcento = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

/** "03. Cozinha" e "COZINHA" são o mesmo ambiente: ignora número, acentos e maiúsculas. */
export function chaveDoAmbiente(nome: string): string {
  return semAcento(nome).replace(/^\s*\d+(\s*[.)_–—-]\s*|\s+)/, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

const MINUSCULAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'com']);

/** "SALA DE TV" → "Sala de TV": o PDF do Promob vem em maiúsculas. Sigla sem vogal fica como está. */
export function nomeLegivel(nome: string): string {
  if (nome !== nome.toUpperCase() || !/[A-Z]/.test(nome)) return nome;
  return nome.toLowerCase().split(/\s+/).map((p, i) => {
    if (i > 0 && MINUSCULAS.has(p)) return p;
    if (p.length <= 3 && !/[aeiouáéíóúâêôãõ]/.test(p)) return p.toUpperCase();
    return p.charAt(0).toUpperCase() + p.slice(1);
  }).join(' ');
}

const ordemDoNome = (nome: string): number | null => { const m = /^\s*(\d+)/.exec(nome); return m ? Number(m[1]) : null; };

/** O texto que o projetista já revisou fica; o vazio recebe a sugestão. */
const manter = (atual: string, sugerido: string): string => (atual.trim() !== '' ? atual : sugerido);

export interface ResultadoImportacao {
  readonly ambientes: Ambiente[];
  readonly novos: readonly string[];
  readonly substituidos: readonly string[];
}

interface Contexto {
  readonly catalogo: readonly CorDePlanejados[];
  readonly novoId: () => string;
}

function textosSugeridos(l: LeituraDoPromob, catalogo: readonly CorDePlanejados[]) {
  const s = sugerirTextos(l.pecas, catalogo);
  return { cor: s.cor, puxador: s.puxador, ferragem: s.ferragem, observacao: s.observacao };
}

/** Ordena pelo número do nome ("01.", "02.") e depois pelo nome; sem número vai para o fim, na ordem em que estava. */
export function ordenarAmbientes(lista: readonly Ambiente[]): Ambiente[] {
  const comChave = lista.map((a, i) => ({ a, n: ordemDoNome(a.nome), i }));
  comChave.sort((x, y) => (x.n ?? Infinity) - (y.n ?? Infinity) || (x.n === null ? x.i - y.i : x.a.nome.localeCompare(y.a.nome, 'pt-BR')));
  return comChave.map(({ a }, i) => ({ ...a, ordem: i + 1 }));
}

const numerar = (lista: readonly Ambiente[]): Ambiente[] => lista.map((a, i) => (a.ordem === i + 1 ? a : { ...a, ordem: i + 1 }));

/** A pessoa mudou a ordem na mesa (a lista não está mais na numeração do Promob). */
export function ordemFoiMudada(lista: readonly Ambiente[]): boolean {
  const pelaNumeracao = ordenarAmbientes(lista);
  return lista.some((a, i) => a.id !== pelaNumeracao[i]?.id);
}

/** Número no começo do nome: "01. Living", "2) Cozinha", "3 - Lavanderia", "04_Closet", "5 Banheiro" (não pega "3D Studio"). */
const NUMERO_NO_NOME = /^\s*(\d+)(\s*[.)_–—-]\s*|\s+)(\S.*)$/;

/**
 * Refaz o número do começo dos nomes na ordem da lista (pedido de 15/12: ao mover, os números se arrumam).
 * Só mexe quando algum nome já tem número; aí todos ganham o seu, com o mesmo separador e zeros à esquerda
 * do primeiro numerado. A reimportação do Promob acha o ambiente pelo nome sem o número, então nada se perde.
 */
export function renumerarNomes(lista: readonly Ambiente[]): Ambiente[] {
  const modelo = lista.map((a) => NUMERO_NO_NOME.exec(a.nome)).find((m) => m !== null);
  if (!modelo) return [...lista];
  const [, numero = '', separador = '. '] = modelo;
  const largura = Math.max(numero.length, String(lista.length).length);
  return lista.map((a, i) => {
    const resto = NUMERO_NO_NOME.exec(a.nome)?.[3] ?? a.nome.trim();
    const nome = `${String(i + 1).padStart(largura, '0')}${separador}${resto}`;
    return nome === a.nome ? a : { ...a, nome };
  });
}

/** Leva o ambiente da posição "de" para a posição "para" e renumera (ordem e números dos nomes); posição fora da lista não muda nada. */
export function reposicionarAmbiente(lista: readonly Ambiente[], de: number, para: number): Ambiente[] {
  const item = lista[de];
  if (item === undefined || para < 0 || para >= lista.length || de === para) return [...lista];
  const sem = lista.filter((_, i) => i !== de);
  return renumerarNomes(numerar([...sem.slice(0, para), item, ...sem.slice(para)]));
}

/** Um ambiente por arquivo: o que já existe (mesmo nome) é substituído e mantém id, nome, textos revisados e lugar na lista; o resto entra novo. */
export function importarLeituras(atuais: readonly Ambiente[], leituras: readonly LeituraDoPromob[], ctx: Contexto): ResultadoImportacao {
  const manual = ordemFoiMudada(atuais);
  const lista = [...atuais];
  const novos: string[] = [];
  const substituidos: string[] = [];
  for (const l of leituras.filter((x) => x.pecas.length > 0)) {
    const sugestao = textosSugeridos(l, ctx.catalogo);
    const i = lista.findIndex((a) => chaveDoAmbiente(a.nome) === chaveDoAmbiente(l.ambiente));
    const atual = lista[i];
    if (atual) {
      lista[i] = {
        ...atual, custoFabrica: l.custo, ativo: true,
        cor: manter(atual.cor, sugestao.cor), puxador: manter(atual.puxador, sugestao.puxador), ferragem: manter(atual.ferragem, sugestao.ferragem), observacao: manter(atual.observacao, sugestao.observacao),
      };
      substituidos.push(atual.nome);
    } else {
      const nome = nomeLegivel(l.ambiente);
      lista.push({ id: ctx.novoId(), ordem: lista.length + 1, nome, custoFabrica: l.custo, ativo: true, ...sugestao });
      novos.push(nome);
    }
  }
  if (lista.length > MAX_AMBIENTES) throw new RangeError(`Mais de ${MAX_AMBIENTES} ambientes no negócio.`);
  // Ordem mudada à mão na mesa: fica como está e o que é novo entra no fim; senão, segue a numeração do Promob.
  return { ambientes: manual ? numerar(lista) : ordenarAmbientes(lista), novos, substituidos };
}
