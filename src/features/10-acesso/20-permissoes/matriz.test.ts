/**
 * DMC:    FTT-10-20-00-700A
 * Título: Identidade e acesso › Permissões › Testes da matriz (regra e igualdade com o banco)
 * BREX:   FTT-00-00-00-022A
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { acessosPadrao, niveisDe, nivelDe, pode, PAPEIS_DA_MATRIZ, RECURSOS } from './matriz';

const ler = (arquivo: string): string => readFileSync(new URL(`../../../../supabase/migrations/${arquivo}`, import.meta.url), 'utf8');
const semente = (sql: string): string => sql.slice(sql.indexOf('insert into public.permissoes'));
/** Todas as migrações que semeiam a matriz de partida. */
const SEMENTES = [ler('20261203000005_usuarios_permissoes.sql'), ler('20261204000009_gerente_projetos.sql')].map(semente).join('\n');

describe('pode', () => {
  it('diretoria pode tudo, mesmo sem matriz', () => {
    expect(pode({ papel: 'diretoria', acessos: {} }, 'parametros', true)).toBe(true);
  });
  it('segue a matriz carregada e, sem ela, a de partida', () => {
    expect(pode({ papel: 'vendedor', acessos: { funil: 'ver' } }, 'funil', true)).toBe(false);
    expect(pode({ papel: 'vendedor', acessos: { funil: 'ver' } }, 'funil')).toBe(true);
    expect(pode({ papel: 'vendedor' }, 'funil', true)).toBe(true);
    expect(pode({ papel: 'vendedor' }, 'aprovacoes')).toBe(false);
    expect(nivelDe({ papel: 'montador' }, 'funil')).toBe('nenhum');
  });
  it('recursos "só ver" não oferecem editar', () => {
    const dre = RECURSOS.find((r) => r.id === 'dre');
    expect(dre && niveisDe(dre)).toEqual(['nenhum', 'ver']);
  });
});

describe('matriz de partida', () => {
  it('é igual à semeada na migração do banco', () => {
    const doBanco = [...SEMENTES.matchAll(/\('([a-z_]+)', '([a-z_]+)', '(ver|editar)'\)/g)].map((m) => `${m[1]}:${m[2]}:${m[3]}`).sort();
    const doApp = PAPEIS_DA_MATRIZ.flatMap((p) => Object.entries(acessosPadrao(p)).map(([r, n]) => `${p}:${r}:${n}`)).sort();
    expect(doApp).toEqual(doBanco);
  });
  it('só usa recursos conhecidos', () => {
    const ids = new Set(RECURSOS.map((r) => r.id));
    expect(PAPEIS_DA_MATRIZ.flatMap((p) => Object.keys(acessosPadrao(p))).filter((r) => !ids.has(r))).toEqual([]);
  });
});
