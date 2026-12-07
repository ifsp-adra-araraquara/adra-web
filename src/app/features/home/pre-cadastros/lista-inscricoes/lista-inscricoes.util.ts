import type { Worksheet } from 'exceljs';

import { PreCadastroResumoDTO, StatusPreCadastro, emAvaliacao } from '../../../../shared/models/precadastro/PreCadastro';
import { formatarTelefone } from '../../../../shared/utils/mascara.util';

export type SituacaoImpressao = StatusPreCadastro | 'TODAS';

export const SITUACOES: { status: StatusPreCadastro; titulo: string; vazio: string }[] = [
  { status: 'PENDENTE', titulo: 'Pendentes', vazio: 'Nenhuma inscrição pendente.' },
  { status: 'LISTA_ESPERA', titulo: 'Lista de espera', vazio: 'Ninguém na lista de espera.' },
  { status: 'CONVERTIDO', titulo: 'Aprovados', vazio: 'Nenhuma inscrição aprovada.' },
  { status: 'DESCARTADO', titulo: 'Reprovados', vazio: 'Nenhuma inscrição reprovada.' },
];

export function tituloDaSituacao(situacao: SituacaoImpressao): string {
  return situacao === 'TODAS' ? 'Todas as situações' : SITUACOES.find((s) => s.status === situacao)!.titulo;
}

export function situacaoValida(valor: string | null): SituacaoImpressao {
  return valor === 'TODAS' || SITUACOES.some((s) => s.status === valor) ? (valor as SituacaoImpressao) : 'LISTA_ESPERA';
}

export interface LinhaImpressao {
  numero: number;
  nome: string;
  nascimento: string;
  idade: number | null;
  responsavel: string;
  telefone: string;
  grupo: string;
  enviadoEm: string;
}

export interface SecaoImpressao {
  status: StatusPreCadastro;
  titulo: string;
  vazio: string;
  /** Pendentes e lista de espera seguem a ordem de chegada (é a fila); as decididas, a ordem alfabética. */
  porFila: boolean;
  comGrupo: boolean;
  linhas: LinhaImpressao[];
}

/** AAAA-MM-DD → DD/MM/AAAA (sem passar por Date, para não mudar de dia por fuso). */
export function dataBr(iso: string | null): string {
  return iso ? iso.slice(0, 10).split('-').reverse().join('/') : '';
}

/** Data de envio no dia de Brasília (o criadoEm vem com hora e fuso). */
export function diaDoEnvio(criadoEm: string): string {
  return new Date(criadoEm).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

export function montarSecao(status: StatusPreCadastro, inscricoes: PreCadastroResumoDTO[]): SecaoImpressao {
  const situacao = SITUACOES.find((s) => s.status === status)!;
  const porFila = emAvaliacao(status);
  const ordenadas = porFila
    ? inscricoes
    : [...inscricoes].sort((a, b) => a.nomeCompleto.localeCompare(b.nomeCompleto, 'pt-BR'));
  return {
    status,
    titulo: situacao.titulo,
    vazio: situacao.vazio,
    porFila,
    comGrupo: status === 'CONVERTIDO',
    linhas: ordenadas.map((i, indice) => ({
      numero: indice + 1,
      nome: i.nomeCompleto,
      nascimento: dataBr(i.dataNascimento),
      idade: i.idade,
      responsavel: i.responsavelNome,
      telefone: i.responsavelTelefone ? formatarTelefone(i.responsavelTelefone) : '',
      grupo: i.nomeTurma ?? '',
      enviadoEm: diaDoEnvio(i.criadoEm),
    })),
  };
}

/**
 * Planilha com uma aba por situação. O exceljs só é carregado aqui, ao exportar —
 * não pesa na abertura da tela.
 */
export async function planilhaDasInscricoes(secoes: SecaoImpressao[]): Promise<Blob> {
  const { default: ExcelJS } = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Sistema ADRA';
  workbook.created = new Date();

  for (const secao of secoes) {
    const aba = workbook.addWorksheet(secao.titulo, { views: [{ state: 'frozen', ySplit: 1 }] });
    aba.columns = [
      { header: secao.porFila ? 'Posição' : 'Nº', key: 'numero', width: 9 },
      { header: 'Nome', key: 'nome', width: 36 },
      { header: 'Nascimento', key: 'nascimento', width: 13 },
      { header: 'Idade', key: 'idade', width: 8 },
      { header: 'Responsável', key: 'responsavel', width: 32 },
      { header: 'Telefone', key: 'telefone', width: 18 },
      ...(secao.comGrupo ? [{ header: 'Grupo', key: 'grupo', width: 24 }] : []),
      { header: 'Enviado em', key: 'enviadoEm', width: 13 },
    ];
    aba.addRows(secao.linhas);
    destacarCabecalho(aba);
    if (secao.linhas.length) {
      aba.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: aba.columns.length } };
    }
  }

  const conteudo = await workbook.xlsx.writeBuffer();
  return new Blob([conteudo], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

function destacarCabecalho(aba: Worksheet): void {
  aba.getRow(1).font = { bold: true };
}
