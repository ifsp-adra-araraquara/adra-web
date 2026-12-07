import { PeriodoMatriculaDTO } from '../../../shared/models/matricula/Matricula';

/** Data local de hoje em AAAA-MM-DD (o input date não aceita ISO com fuso). */
export function hojeIso(hoje = new Date()): string {
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `${hoje.getFullYear()}-${mes}-${dia}`;
}

/**
 * Anos para o filtro da lista: o corrente, os que têm período e o da inscrição de hoje,
 * do mais recente para o mais antigo.
 */
export function anosDaLista(
  periodos: PeriodoMatriculaDTO[],
  anoDaInscricao: number,
  anoCorrente: number,
  anoDeTrabalho?: number,
): number[] {
  const anos = new Set<number>([anoCorrente, anoDaInscricao, ...periodos.map((p) => p.ano)]);
  if (anoDeTrabalho != null) anos.add(anoDeTrabalho);
  return [...anos].sort((a, b) => b - a);
}

/** O que a faixa do período mostra: o aberto, o próximo agendado e o último que já fechou. */
export interface SituacaoDosPeriodos {
  aberto: PeriodoMatriculaDTO | null;
  agendado: PeriodoMatriculaDTO | null;
  ultimoEncerrado: PeriodoMatriculaDTO | null;
}

/** Com dois abertos vale o do ano mais adiantado (a mesma regra da API para o link). */
export function situacaoDosPeriodos(periodos: PeriodoMatriculaDTO[]): SituacaoDosPeriodos {
  const porAnoDesc = [...periodos].sort((a, b) => b.ano - a.ano);
  const agendados = periodos.filter((p) => p.situacao === 'AGENDADO').sort((a, b) => a.inicio.localeCompare(b.inicio));
  return {
    aberto: porAnoDesc.find((p) => p.situacao === 'ABERTO') ?? null,
    agendado: agendados[0] ?? null,
    ultimoEncerrado: porAnoDesc.find((p) => p.situacao === 'ENCERRADO') ?? null,
  };
}

/**
 * Ano em que a lista abre: com o link aberto, o das inscrições de hoje; encerrado, o do último
 * período que já começou (quem acabou de encerrar 2027 continua vendo a lista de 2027).
 */
export function anoPadraoDaLista(periodos: PeriodoMatriculaDTO[], anoDaInscricao: number, inscricaoAberta: boolean): number {
  if (inscricaoAberta) return anoDaInscricao;
  const comecados = periodos.filter((p) => p.situacao !== 'AGENDADO').map((p) => p.ano);
  return Math.max(anoDaInscricao, ...comecados);
}
