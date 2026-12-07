import { PreCadastroResumoDTO } from '../../../../shared/models/precadastro/PreCadastro';
import { dataBr, montarSecao, situacaoValida, tituloDaSituacao } from './lista-inscricoes.util';

// Dados inventados.
function inscricao(id: number, nome: string, extra: Partial<PreCadastroResumoDTO> = {}): PreCadastroResumoDTO {
  return {
    preCadastroId: id,
    nomeCompleto: nome,
    dataNascimento: '2016-04-12',
    idade: 10,
    responsavelNome: 'Mae ' + nome,
    responsavelTelefone: '16991234567',
    criadoEm: '2026-11-03T13:00:00Z',
    status: 'LISTA_ESPERA',
    cpfJaCadastrado: false,
    assistidoId: null,
    anexosFaltando: [],
    rendaFamiliar: null,
    possuiProblemaSaude: null,
    programasTransferencia: [],
    vistoAssistenteSocial: true,
    anoReferencia: 2027,
    ...extra,
  };
}

describe('lista de inscrições para imprimir', () => {
  it('lista de espera mantém a ordem de chegada (é a fila)', () => {
    const secao = montarSecao('LISTA_ESPERA', [inscricao(1, 'Zélia'), inscricao(2, 'Ana')]);
    expect(secao.porFila).toBe(true);
    expect(secao.linhas.map((l) => [l.numero, l.nome])).toEqual([[1, 'Zélia'], [2, 'Ana']]);
    expect(secao.linhas[0].telefone).toBe('(16) 99123-4567');
    expect(secao.linhas[0].nascimento).toBe('12/04/2016');
    expect(secao.linhas[0].enviadoEm).toBe('03/11/2026');
    expect(secao.comGrupo).toBe(false);
  });

  it('aprovados em ordem alfabética, com o grupo', () => {
    const secao = montarSecao('CONVERTIDO', [
      inscricao(1, 'Óscar', { status: 'CONVERTIDO', nomeTurma: 'Grupo B' }),
      inscricao(2, 'Ana', { status: 'CONVERTIDO', nomeTurma: null }),
      inscricao(3, 'Bruno', { status: 'CONVERTIDO', nomeTurma: 'Grupo A' }),
    ]);
    expect(secao.porFila).toBe(false);
    expect(secao.comGrupo).toBe(true);
    expect(secao.linhas.map((l) => [l.numero, l.nome, l.grupo])).toEqual([
      [1, 'Ana', ''],
      [2, 'Bruno', 'Grupo A'],
      [3, 'Óscar', 'Grupo B'],
    ]);
  });

  it('situação da URL inválida cai na lista de espera', () => {
    expect(situacaoValida('DESCARTADO')).toBe('DESCARTADO');
    expect(situacaoValida('TODAS')).toBe('TODAS');
    expect(situacaoValida('qualquer')).toBe('LISTA_ESPERA');
    expect(situacaoValida(null)).toBe('LISTA_ESPERA');
    expect(tituloDaSituacao('DESCARTADO')).toBe('Reprovados');
  });

  it('data sem fuso', () => {
    expect(dataBr('2016-01-01')).toBe('01/01/2016');
    expect(dataBr(null)).toBe('');
  });
});
