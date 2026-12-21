import { SelectOption } from '../components/select/select';
import { TurmaResponseDTO } from '../models/turma/TurmaResponseDTO';

/** Opções de grupo para selects: ativos primeiro, em ordem alfabética; inativos no fim, marcados. */
export function opcoesDeGrupo(turmas: TurmaResponseDTO[]): SelectOption<number>[] {
  return [...turmas]
    .sort((a, b) => Number(b.ativo) - Number(a.ativo) || a.nomeTurma.localeCompare(b.nomeTurma, 'pt-BR'))
    .map((t) => ({ value: t.turmaId, label: t.ativo ? t.nomeTurma : `${t.nomeTurma} (inativo)` }));
}
