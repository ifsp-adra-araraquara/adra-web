import { PeriodoMatriculaDTO } from '../../../shared/models/matricula/Matricula';
import { anoPadraoDaLista, anosDaLista, hojeIso, situacaoDosPeriodos } from './periodo-matricula.util';

const periodo = (ano: number, situacao: PeriodoMatriculaDTO['situacao'] = 'ABERTO', inicio = `${ano - 1}-11-15`): PeriodoMatriculaDTO => ({
  ano,
  inicio,
  fim: null,
  abertoHoje: situacao === 'ABERTO',
  situacao,
});

describe('período de matrícula', () => {
  it('anos da lista: corrente, períodos e o da inscrição, sem repetir, do mais recente para o mais antigo', () => {
    expect(anosDaLista([periodo(2027)], 2027, 2026)).toEqual([2027, 2026]);
    expect(anosDaLista([], 2026, 2026)).toEqual([2026]);
    // O ano escolhido no topo também entra na lista.
    expect(anosDaLista([], 2026, 2026, 2027)).toEqual([2027, 2026]);
    expect(anosDaLista([periodo(2027), periodo(2026)], 2027, 2026)).toEqual([2027, 2026]);
  });

  it('hoje em AAAA-MM-DD no horário local', () => {
    expect(hojeIso(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });

  it('situação: o aberto do ano mais adiantado, o próximo agendado e o último encerrado', () => {
    expect(situacaoDosPeriodos([])).toEqual({ aberto: null, agendado: null, ultimoEncerrado: null });

    const s = situacaoDosPeriodos([
      periodo(2026, 'ENCERRADO'),
      periodo(2027, 'ENCERRADO'),
      periodo(2028, 'AGENDADO', '2027-11-01'),
    ]);
    expect(s.aberto).toBeNull();
    expect(s.ultimoEncerrado?.ano).toBe(2027);
    expect(s.agendado?.ano).toBe(2028);

    expect(situacaoDosPeriodos([periodo(2026), periodo(2027)]).aberto?.ano).toBe(2027);
  });

  it('ano padrão da lista: o da inscrição com o link aberto; encerrado, o do último período que já começou', () => {
    expect(anoPadraoDaLista([periodo(2027)], 2027, true)).toBe(2027);
    expect(anoPadraoDaLista([periodo(2027, 'ENCERRADO')], 2026, false)).toBe(2027);
    expect(anoPadraoDaLista([periodo(2027, 'ENCERRADO'), periodo(2028, 'AGENDADO', '2027-11-01')], 2027, false)).toBe(2027);
    expect(anoPadraoDaLista([], 2026, false)).toBe(2026);
  });
});
