import { TurmaResponseDTO } from '../models/turma/TurmaResponseDTO';
import { opcoesDeGrupo } from './grupo.util';

describe('opcoesDeGrupo', () => {
  it('lista os ativos em ordem alfabética e os inativos no fim, marcados', () => {
    const turmas = [
      { turmaId: 1, nomeTurma: 'Grupo A', ativo: false },
      { turmaId: 2, nomeTurma: 'Grupo C', ativo: true },
      { turmaId: 3, nomeTurma: 'Grupo B', ativo: true },
    ] as TurmaResponseDTO[];

    expect(opcoesDeGrupo(turmas)).toEqual([
      { value: 3, label: 'Grupo B' },
      { value: 2, label: 'Grupo C' },
      { value: 1, label: 'Grupo A (inativo)' },
    ]);
  });
});
