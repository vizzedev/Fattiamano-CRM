/**
 * DMC:    FTT-00-40-00-700A
 * Título: Núcleo › Início › Testes dos feriados e do calendário
 * BREX:   FTT-00-00-00-022A
 */
import { describe, expect, it } from 'vitest';
import { hojeEmCampoGrande, mesVizinho, semanasDoMes } from './calendario';
import { feriadosDoAno, feriadosDoMes, pascoa, proximoFeriado } from './feriados';

describe('feriados', () => {
  it('calcula a Páscoa', () => {
    expect(pascoa(2026)).toEqual([4, 5]);
    expect(pascoa(2027)).toEqual([3, 28]);
  });

  it('acha as datas móveis de 2026', () => {
    const datas = Object.fromEntries(feriadosDoAno(2026).map((f) => [f.nome, f.data]));
    expect(datas['Sexta-feira Santa']).toBe('2026-04-03');
    expect(datas['Corpus Christi']).toBe('2026-06-04');
    expect(feriadosDoAno(2026).filter((f) => f.nome === 'Carnaval').map((f) => f.data)).toEqual(['2026-02-16', '2026-02-17']);
  });

  it('marca o estadual de MS e os municipais de Campo Grande', () => {
    expect(feriadosDoMes(2026, 10).map((f) => [f.data, f.esfera])).toEqual([['2026-10-11', 'estadual'], ['2026-10-12', 'nacional']]);
    expect(feriadosDoMes(2026, 8)).toEqual([{ data: '2026-08-26', nome: 'Aniversário de Campo Grande', esfera: 'municipal' }]);
  });

  it('mostra o próximo feriado, pulando pontos facultativos e virando o ano', () => {
    expect(proximoFeriado('2026-12-03')?.nome).toBe('Natal');
    expect(proximoFeriado('2026-12-26')?.data).toBe('2027-01-01');
    expect(proximoFeriado('2026-02-10')?.nome).toBe('Sexta-feira Santa');
  });
});

describe('calendário', () => {
  it('monta dezembro de 2026 começando na terça', () => {
    const s = semanasDoMes(2026, 12);
    expect(s[0]).toEqual([null, null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
    expect(s.every((x) => x.length === 7)).toBe(true);
  });

  it('vira o ano ao navegar', () => {
    expect(mesVizinho(2026, 12, 1)).toEqual([2027, 1]);
    expect(mesVizinho(2026, 1, -1)).toEqual([2025, 12]);
  });

  it('usa o fuso de Campo Grande', () => {
    expect(hojeEmCampoGrande(new Date('2026-12-04T02:30:00Z'))).toBe('2026-12-03');
  });
});
