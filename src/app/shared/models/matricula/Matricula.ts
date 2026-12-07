/** Período em que o link público recebe inscrições para um ano letivo. */
export interface PeriodoMatriculaDTO {
  ano: number;
  inicio: string;
  /** null = aberto até o Coordenador fechar. */
  fim: string | null;
  abertoHoje: boolean;
  situacao: SituacaoPeriodoMatricula;
}

/** AGENDADO = ainda não começou; ENCERRADO = já passou do fim. */
export type SituacaoPeriodoMatricula = 'AGENDADO' | 'ABERTO' | 'ENCERRADO';

export interface PeriodoMatriculaRequestDTO {
  inicio: string;
  fim: string | null;
}

/** Se o link público recebe inscrições hoje e de que ano elas são. */
export interface InscricaoAbertaDTO {
  ano: number;
  /** false = link encerrado: o formulário não aparece e a API recusa o envio. */
  periodoAberto: boolean;
  /** Último dia das inscrições (null = sem data para fechar). */
  fim: string | null;
  /** Com o link encerrado: início do próximo período já agendado. */
  abreEm: string | null;
}

/** Um dado da ficha ao lado do que a família enviou na rematrícula. */
export interface CampoComparadoDTO {
  rotulo: string;
  naFicha: string;
  enviado: string;
  diferente: boolean;
  /** Parte da ficha que a linha representa (null nas linhas de responsável). */
  chave: ChaveCampoFicha | null;
}

/** Partes da ficha que a rematrícula pode atualizar com o que a família enviou. */
export type ChaveCampoFicha =
  | 'nomeCompleto'
  | 'dataNascimento'
  | 'sexo'
  | 'endereco'
  | 'saude'
  | 'renda'
  | 'programas'
  | 'nis'
  | 'observacoes';

export interface ComparacaoRematriculaDTO {
  assistidoId: number;
  nomeAssistido: string;
  statusAssistido: 'ATIVO' | 'INATIVO';
  ano: number;
  jaMatriculadoNoAno: boolean;
  turmaAtualId: number | null;
  nomeTurmaAtual: string | null;
  campos: CampoComparadoDTO[];
}

export interface AtendidoNaoRenovouDTO {
  assistidoId: number;
  nomeCompleto: string;
  nomeTurma: string | null;
}

/** O que acontece ao encerrar o ano, antes de confirmar. */
export interface EncerramentoPreviaDTO {
  ano: number;
  totalAtivas: number;
  renovaram: number;
  naoRenovaram: number;
  novosNoAnoSeguinte: number;
  quemNaoRenovou: AtendidoNaoRenovouDTO[];
  podeEncerrar: boolean;
  motivoBloqueio: string | null;
  /** Registros disciplinares ativos do ano que serão arquivados (a contagem recomeça). */
  disciplinarArquivados?: number;
  /** Desses, documentos de advertência/suspensão ainda sem assinatura. */
  disciplinarDocumentosPendentes?: number;
  /** Desses, consequências ainda não resolvidas. */
  disciplinarConsequenciasPendentes?: number;
}

export interface EncerramentoAnoDTO {
  ano: number;
  encerradoEm: string;
  encerradoPorNome: string | null;
  totalEncerradas: number;
  totalRenovaram: number;
  totalNaoRenovaram: number;
}

export type StatusMatricula = 'ATIVA' | 'ENCERRADA' | 'DESLIGADA';

export interface LinhaListaAnualDTO {
  assistidoId: number;
  nomeCompleto: string;
  dataNascimento: string;
  statusMatricula: StatusMatricula;
  grupo: string | null;
  entrada: string | null;
  saida: string | null;
  totalChamadas: number;
  presencas: number;
  faltas: number;
  faltasJustificadas: number;
  /** null sem chamada no ano. Falta justificada não conta como presença. */
  frequenciaPercentual: number | null;
}

/** Lista de atendidos de um ano (histórico), gerada na hora. */
export interface ListaAnualDTO {
  ano: number;
  encerrado: boolean;
  /** Frequência considerada até este dia. */
  frequenciaAte: string;
  totalAtivas: number;
  totalEncerradas: number;
  totalDesligadas: number;
  atendidos: LinhaListaAnualDTO[];
}
