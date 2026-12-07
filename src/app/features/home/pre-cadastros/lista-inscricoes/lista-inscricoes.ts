import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { MatriculaService } from '../../../../core/matricula.service';
import { PreCadastroService } from '../../../../core/pre-cadastro.service';
import { Button } from '../../../../shared/components/button/button';
import { FolhaA4 } from '../../../../shared/components/folha-a4/folha-a4';
import { Icon } from '../../../../shared/components/icon/icon';
import { Select, SelectOption } from '../../../../shared/components/select/select';
import { mensagemErro } from '../../../../shared/utils/erro-http.util';
import { anosDaLista } from '../periodo-matricula.util';
import {
  SITUACOES,
  SecaoImpressao,
  SituacaoImpressao,
  montarSecao,
  planilhaDasInscricoes,
  situacaoValida,
  tituloDaSituacao,
} from './lista-inscricoes.util';

/**
 * /pre-cadastros/imprimir — lista das inscrições de um ano por situação (pendentes, lista de
 * espera, aprovados, reprovados ou todas), para imprimir, salvar em PDF ou baixar a planilha.
 * O motivo da reprovação não sai: é texto livre e pode citar saúde ou renda.
 * Gerada na hora; nada fica guardado no sistema.
 */
@Component({
  selector: 'app-lista-inscricoes',
  imports: [FormsModule, RouterLink, Button, FolhaA4, Icon, Select],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ferramentas no-print">
      <a class="btn-voltar" routerLink="/pre-cadastros" [queryParams]="voltarPara()">
        <app-icon name="chevron-left" /> Pré-cadastros
      </a>
      <h1 class="titulo-tela">Imprimir lista de inscrições</h1>
      <div class="linha">
        <div class="campo">
          <label for="li-situacao">Situação</label>
          <app-select id="li-situacao" [options]="opcoesSituacao" [ngModel]="situacao()" (ngModelChange)="trocarSituacao($event)" />
        </div>
        <div class="campo">
          <label for="li-ano">Ano</label>
          <app-select id="li-ano" [options]="opcoesAno()" [ngModel]="ano()" (ngModelChange)="trocarAno($event)" />
        </div>
        <app-button variant="secondary" size="sm" [disabled]="carregando() || !secoes().length" [loading]="exportando()" (click)="baixarPlanilha()">
          <app-icon name="download" [size]="16" /> Baixar planilha (.xlsx)
        </app-button>
      </div>
      <p class="dica">
        Para guardar em PDF, use <b>Imprimir ou salvar PDF</b> e escolha <b>Salvar como PDF</b> no destino da impressão.
        O motivo da reprovação não aparece na lista.
      </p>
      @if (erro()) {
        <div class="notice notice-error" role="alert">{{ erro() }}</div>
      }
    </div>

    @if (carregando()) {
      <p class="muted no-print" role="status">Carregando…</p>
    } @else if (!erro()) {
      <app-folha-a4 [rotulo]="titulo()" rotuloImprimir="Imprimir ou salvar PDF">
        <h2 class="doc-titulo">{{ titulo() }}</h2>
        <p class="doc-sub">{{ subtitulo() }}</p>

        @for (secao of secoes(); track secao.status) {
          @if (situacao() === 'TODAS') {
            <h3 class="doc-secao">{{ secao.titulo }} ({{ secao.linhas.length }})</h3>
          }
          @if (secao.linhas.length) {
            <table class="doc-tabela">
              <caption class="sr-only">{{ secao.titulo }}</caption>
              <thead>
                <tr>
                  <th scope="col" class="num">{{ secao.porFila ? 'Posição' : 'Nº' }}</th>
                  <th scope="col">Nome</th>
                  <th scope="col">Nascimento</th>
                  <th scope="col">Responsável</th>
                  <th scope="col">Telefone</th>
                  @if (secao.comGrupo) { <th scope="col">Grupo</th> }
                  <th scope="col">Enviado em</th>
                </tr>
              </thead>
              <tbody>
                @for (linha of secao.linhas; track linha.numero) {
                  <tr>
                    <td class="num col-num">{{ linha.numero }}</td>
                    <td class="col-nome">{{ linha.nome }}</td>
                    <td data-label="Nascimento">
                      <span>{{ linha.nascimento || '—' }}@if (linha.idade != null) { <span class="idade"> ({{ linha.idade }} anos)</span> }</span>
                    </td>
                    <td data-label="Responsável">{{ linha.responsavel || '—' }}</td>
                    <td data-label="Telefone" class="sem-quebra">{{ linha.telefone || '—' }}</td>
                    @if (secao.comGrupo) { <td data-label="Grupo">{{ linha.grupo || 'Sem grupo' }}</td> }
                    <td data-label="Enviado em">{{ linha.enviadoEm }}</td>
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <p class="doc-vazio">{{ secao.vazio }}</p>
          }
        }
      </app-folha-a4>
    }
  `,
  styles: `
    .ferramentas { max-width: 210mm; margin: 0 auto 16px; }
    .titulo-tela { margin: 8px 0 12px; font-size: 22px; }
    .linha { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; }
    .campo { display: flex; flex-direction: column; gap: 4px; width: 190px; max-width: 100%; }
    .campo label { font-size: 13px; font-weight: 600; color: var(--gray-600); }
    .dica { margin: 10px 0 0; font-size: 13px; color: var(--gray-600); }
    .doc-titulo { margin: 18px 0 4px; font-size: 14pt; text-align: center; }
    .doc-sub { margin: 0 0 12px !important; text-align: center; font-size: 9.5pt; color: #333; }
    .doc-secao { margin: 14px 0 6px; font-size: 11pt; break-after: avoid; }
    .doc-tabela { width: 100%; border-collapse: collapse; font-size: 9pt; }
    .doc-tabela th, .doc-tabela td { padding: 3px 5px; border: 1px solid #bbb; text-align: left; vertical-align: top; }
    /* Sobrescreve o cabeçalho padrão das tabelas da tela (altura fixa, caixa alta). */
    .doc-tabela thead th {
      height: auto; background: #f0f0f0; color: #111; font-size: 9pt; font-weight: 700;
      text-transform: none; letter-spacing: normal; white-space: normal;
    }
    .doc-tabela tbody td { color: #111; }
    .doc-tabela .num { text-align: right; white-space: nowrap; }
    .doc-tabela .sem-quebra { white-space: nowrap; }
    .doc-tabela .idade { color: #555; }
    .doc-tabela tr { break-inside: avoid; }
    .doc-vazio { margin: 4px 0 8px !important; font-size: 10pt; color: #444; }
    /* Só na tela do celular: cada linha vira um cartão. A impressão/PDF continua em tabela. */
    @media screen and (max-width: 719px) {
      .doc-tabela, .doc-tabela tbody, .doc-tabela tr, .doc-tabela td { display: block; }
      .doc-tabela thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
      .doc-tabela tr { display: grid; grid-template-columns: auto 1fr; gap: 2px 8px; padding: 8px 10px; margin-bottom: 8px; border: 1px solid #ddd; border-radius: 6px; }
      .doc-tabela td { border: none; padding: 1px 0; font-size: 10pt; }
      .doc-tabela td.col-num { grid-column: 1; color: #666; }
      .doc-tabela td.col-nome { grid-column: 2; font-weight: 700; }
      .doc-tabela td[data-label] { grid-column: 1 / -1; display: flex; justify-content: space-between; gap: 12px; text-align: right; }
      .doc-tabela td[data-label]::before { content: attr(data-label); color: #666; font-weight: 600; text-align: left; }
    }
  `,
})
export class ListaInscricoes implements OnInit {
  private readonly service = inject(PreCadastroService);
  private readonly matriculaService = inject(MatriculaService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  private readonly anoCorrente = new Date().getFullYear();

  protected readonly opcoesSituacao: SelectOption<SituacaoImpressao>[] = [
    ...SITUACOES.map((s) => ({ value: s.status as SituacaoImpressao, label: s.titulo })),
    { value: 'TODAS', label: 'Todas as situações' },
  ];
  private readonly anos = signal<number[]>([this.anoCorrente]);
  protected readonly opcoesAno = computed<SelectOption<number | null>[]>(() => [
    ...this.anos().map((ano) => ({ value: ano, label: `Inscrições ${ano}` })),
    { value: null, label: 'Todos os anos' },
  ]);

  protected readonly situacao = signal<SituacaoImpressao>('LISTA_ESPERA');
  /** null = todos os anos. */
  protected readonly ano = signal<number | null>(this.anoCorrente);
  protected readonly secoes = signal<SecaoImpressao[]>([]);
  protected readonly carregando = signal(true);
  protected readonly exportando = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected readonly titulo = computed(() => {
    const situacao = this.situacao();
    const ano = this.ano() ?? 'de todos os anos';
    return situacao === 'TODAS' ? `Inscrições ${ano}` : `${tituloDaSituacao(situacao)} · Inscrições ${ano}`;
  });
  protected readonly subtitulo = computed(() => {
    const total = this.secoes().reduce((soma, s) => soma + s.linhas.length, 0);
    const hoje = new Date().toLocaleDateString('pt-BR');
    const ordem =
      this.situacao() === 'TODAS'
        ? 'Pendentes e lista de espera por ordem de chegada; aprovados e reprovados em ordem alfabética.'
        : this.secoes()[0]?.porFila
          ? 'Por ordem de chegada.'
          : 'Em ordem alfabética.';
    return `${total} ${total === 1 ? 'inscrição' : 'inscrições'} · ${ordem} Lista gerada em ${hoje}.`;
  });
  protected readonly voltarPara = computed(() => ({
    ano: this.ano() ?? 'todos',
    status: this.situacao() === 'TODAS' || this.situacao() === 'PENDENTE' ? null : this.situacao(),
  }));

  async ngOnInit(): Promise<void> {
    const params = this.route.snapshot.queryParamMap;
    this.situacao.set(situacaoValida(params.get('situacao')));
    const anoPedido = params.get('ano');
    this.ano.set(anoPedido === 'todos' ? null : Number(anoPedido) || this.anoCorrente);
    await Promise.all([this.carregarAnos(), this.carregar()]);
  }

  protected async trocarSituacao(situacao: SituacaoImpressao): Promise<void> {
    if (situacao === this.situacao()) return;
    this.situacao.set(situacao);
    this.atualizarUrl();
    await this.carregar();
  }

  protected async trocarAno(ano: number | null): Promise<void> {
    if (ano === this.ano()) return;
    this.ano.set(ano);
    this.atualizarUrl();
    await this.carregar();
  }

  protected async baixarPlanilha(): Promise<void> {
    if (this.exportando() || !this.secoes().length) return;
    this.exportando.set(true);
    this.erro.set(null);
    try {
      const arquivo = await planilhaDasInscricoes(this.secoes());
      const url = URL.createObjectURL(arquivo);
      const link = this.document.createElement('a');
      link.href = url;
      const situacao = this.situacao() === 'TODAS' ? 'todas' : tituloDaSituacao(this.situacao()).toLowerCase().replaceAll(' ', '-');
      link.download = `inscricoes-${this.ano() ?? 'todos-os-anos'}-${situacao}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      this.erro.set('Não foi possível gerar a planilha. Tente de novo.');
    } finally {
      this.exportando.set(false);
    }
  }

  private atualizarUrl(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { situacao: this.situacao(), ano: this.ano() ?? 'todos' },
      replaceUrl: true,
    });
  }

  /** Anos com período de matrícula, mais o corrente e o pedido na URL. */
  private async carregarAnos(): Promise<void> {
    try {
      const [periodos, inscricao] = await Promise.all([this.matriculaService.periodos(), this.service.inscricao()]);
      const anos = anosDaLista(periodos, inscricao.ano, this.anoCorrente);
      const pedido = this.ano();
      this.anos.set(pedido != null && !anos.includes(pedido) ? [...anos, pedido].sort((a, b) => b - a) : anos);
    } catch {
      // Sem os períodos, o seletor fica com o ano corrente e "Todos os anos".
    }
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    const situacao = this.situacao();
    const status = situacao === 'TODAS' ? SITUACOES.map((s) => s.status) : [situacao];
    try {
      const listas = await Promise.all(status.map((s) => this.service.listar(s, this.ano())));
      this.secoes.set(status.map((s, i) => montarSecao(s, listas[i])));
    } catch (e) {
      this.secoes.set([]);
      this.erro.set(mensagemErro(e as HttpErrorResponse, 'Não foi possível carregar as inscrições.'));
    } finally {
      this.carregando.set(false);
    }
  }
}
