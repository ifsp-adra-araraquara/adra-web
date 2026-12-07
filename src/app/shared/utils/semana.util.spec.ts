import { rotuloSemana, segundaDaSemana, semanaPadraoDoAno, semanasAoRedor } from './semana.util';

describe('semana.util', () => {
  it('acha a segunda-feira da semana, inclusive no domingo', () => {
    expect(segundaDaSemana('2026-11-04')).toBe('2026-11-02');
    expect(segundaDaSemana('2026-11-02')).toBe('2026-11-02');
    expect(segundaDaSemana('2026-11-08')).toBe('2026-11-02');
  });

  it('mostra a semana de segunda a domingo, virando o mês', () => {
    expect(rotuloSemana('2026-11-30')).toBe('30/11 a 06/12');
  });

  it('lista as semanas ao redor de hoje, a mais recente primeiro', () => {
    expect(semanasAoRedor('2026-11-04', 1, 1)).toEqual(['2026-11-09', '2026-11-02', '2026-10-26']);
  });
});

describe('semanaPadraoDoAno', () => {
  it('ano em curso: a semana de hoje', () => {
    expect(semanaPadraoDoAno(2026, '2026-12-09')).toBe('2026-12-07');
  });

  it('ano futuro: a primeira semana do ano letivo (ou do ano)', () => {
    expect(semanaPadraoDoAno(2027, '2026-12-09', '2027-02-01', '2027-12-17')).toBe('2027-02-01');
    // 03/02/2027 é quarta: a primeira segunda dentro do período é 08/02.
    expect(semanaPadraoDoAno(2027, '2026-12-09', '2027-02-03', '2027-12-17')).toBe('2027-02-08');
    // Sem período: 01/01/2027 é sexta; a semana do ano começa na segunda 04/01.
    expect(semanaPadraoDoAno(2027, '2026-12-09')).toBe('2027-01-04');
  });

  it('ano passado: a última semana do ano letivo', () => {
    expect(semanaPadraoDoAno(2026, '2027-03-10', '2026-02-02', '2026-12-17')).toBe('2026-12-14');
  });
});
