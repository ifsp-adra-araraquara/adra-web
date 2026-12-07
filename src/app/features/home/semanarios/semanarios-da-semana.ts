import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';

import { Badge } from '../../../shared/components/badge/badge';
import { CartaoSemanario } from '../../../shared/components/cartao-semanario/cartao-semanario';
import { Icon } from '../../../shared/components/icon/icon';
import { Modal } from '../../../shared/components/modal/modal';
import { TooltipDirective } from '../../../shared/components/tooltip/tooltip';
import { SemanaDoGrupoDTO } from '../../../shared/models/semanario/SemanaDoGrupo';
import { SemanarioResponseDTO } from '../../../shared/models/semanario/SemanarioResponseDTO';

/**
 * Semanários de uma semana agrupados por grupo: em cada grupo, as oficinas que o atendem, com o
 * semanário enviado (conteúdos, oficineiro, PDF) ou "Pendente". "Ver" abre o semanário completo.
 * Uso: `<app-semanarios-da-semana [grupos]="grupos" (remover)="remover($event)" />`
 */
@Component({
  selector: 'app-semanarios-da-semana',
  imports: [Badge, CartaoSemanario, Icon, Modal, TooltipDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="resumo" role="status">
      <b>{{ enviados() }}</b> {{ enviados() === 1 ? 'enviado' : 'enviados' }}
      @if (pendentes() > 0) {
        · <span class="resumo-pendente"><b>{{ pendentes() }}</b> {{ pendentes() === 1 ? 'pendente' : 'pendentes' }}</span>
      }
    </p>

    <div class="grupos">
      @for (g of grupos(); track g.turmaId) {
        <section class="card grupo" [attr.aria-labelledby]="'grupo-' + g.turmaId">
          <header class="grupo-topo">
            <h2 [id]="'grupo-' + g.turmaId">{{ g.nomeTurma }}</h2>
            <span class="grupo-conta">{{ enviadosDo(g) }} de {{ g.oficinas.length }} enviados</span>
          </header>
          <ul class="oficinas" role="list">
            @for (o of g.oficinas; track o.oficinaId) {
              <li class="oficina" [class.pendente]="!o.semanario">
                <div class="oficina-nome">
                  <b>{{ o.nomeOficina }}</b>
                  <small>{{ o.semanario?.nomeEnviadoPor || o.nomeOficineiro || 'Sem oficineiro' }}</small>
                </div>
                @if (o.semanario; as s) {
                  <p class="conteudo" [title]="s.conteudoPrevisto">{{ s.conteudoPrevisto }}</p>
                  <div class="acoes">
                    @if (o.temMaterial) {
                      <span class="pdf" appTooltip="Tem material para impressão" aria-label="Tem material para impressão">
                        <app-icon name="file-text" [size]="18" />
                      </span>
                    }
                    <button type="button" class="acao" [attr.aria-label]="'Ver semanário de ' + o.nomeOficina" appTooltip="Ver" (click)="detalhe.set(s)">
                      <app-icon name="eye" />
                    </button>
                    <button
                      type="button"
                      class="acao remover"
                      [class.confirmando]="confirmandoId() === s.semanarioId"
                      [attr.aria-label]="confirmandoId() === s.semanarioId ? 'Confirmar remoção' : 'Remover semanário de ' + o.nomeOficina"
                      [appTooltip]="confirmandoId() === s.semanarioId ? 'Clique de novo para confirmar' : 'Remover'"
                      (click)="pedirRemocao(s)"
                    >
                      <app-icon name="trash" />
                    </button>
                  </div>
                } @else {
                  <p class="conteudo conteudo-vazio">Semanário ainda não enviado.</p>
                  <div class="acoes"><app-badge variant="amber" label="Pendente" /></div>
                }
              </li>
            }
          </ul>
        </section>
      }
    </div>

    @if (detalhe(); as s) {
      <app-modal [open]="true" [title]="s.nomeOficina + ' · ' + s.nomeTurma" size="lg" (closed)="detalhe.set(null)">
        <app-cartao-semanario [semanario]="s" />
      </app-modal>
    }
  `,
  styles: `
    :host { display: block; }
    .resumo { margin: 0 0 12px; font-size: 14px; color: var(--gray-600); }
    .resumo b { color: var(--gray-800); }
    .resumo-pendente, .resumo-pendente b { color: var(--amber-600); }
    .grupos { display: grid; gap: 16px; }
    .grupo { padding: 0; overflow: hidden; }
    .grupo-topo { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 12px; padding: 14px 16px 10px; border-bottom: 1px solid var(--gray-100); }
    .grupo-topo h2 { margin: 0; font-size: 15px; font-weight: 600; color: var(--gray-800); }
    .grupo-conta { font-size: 13px; color: var(--gray-600); }
    .oficinas { list-style: none; margin: 0; padding: 0; }
    .oficina {
      display: grid; grid-template-columns: minmax(150px, 220px) minmax(0, 1fr) auto; align-items: center; gap: 6px 20px;
      padding: 12px 16px; border-top: 1px solid var(--gray-100);
    }
    .oficina:first-child { border-top: 0; }
    .oficina.pendente { background: var(--amber-50); }
    .oficina-nome { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .oficina-nome b { font-size: 14px; font-weight: 600; color: var(--gray-800); overflow-wrap: anywhere; }
    .oficina-nome small { font-size: 12.5px; color: var(--gray-600); overflow-wrap: anywhere; }
    .conteudo {
      margin: 0; font-size: 14px; color: var(--gray-800); overflow-wrap: anywhere;
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    }
    .conteudo-vazio { color: var(--gray-600); font-style: italic; }
    .acoes { display: flex; align-items: center; justify-content: flex-end; gap: 4px; }
    .pdf { display: inline-flex; padding: 6px; color: var(--color-adra-green-600); }
    .acao { border: none; background: none; padding: 6px; border-radius: 6px; cursor: pointer; color: var(--gray-600); }
    .acao:hover { background: var(--color-brand-soft); }
    .remover { color: var(--coral-600); }
    .remover.confirmando { background: var(--coral-50); }
    @media (max-width: 640px) {
      .oficina { grid-template-columns: minmax(0, 1fr) auto; }
      .conteudo { grid-column: 1 / -1; grid-row: 2; }
    }
  `,
})
export class SemanariosDaSemana {
  readonly grupos = input.required<SemanaDoGrupoDTO[]>();
  readonly remover = output<SemanarioResponseDTO>();

  protected readonly detalhe = signal<SemanarioResponseDTO | null>(null);
  /** Remoção em dois cliques: 1º marca, 2º confirma (mesmo padrão da tabela). */
  protected readonly confirmandoId = signal<number | null>(null);

  protected readonly enviados = computed(() => this.grupos().reduce((t, g) => t + this.enviadosDo(g), 0));
  protected readonly pendentes = computed(() =>
    this.grupos().reduce((t, g) => t + g.oficinas.length, 0) - this.enviados(),
  );

  protected enviadosDo(grupo: SemanaDoGrupoDTO): number {
    return grupo.oficinas.filter((o) => o.semanario).length;
  }

  protected pedirRemocao(semanario: SemanarioResponseDTO): void {
    if (this.confirmandoId() !== semanario.semanarioId) {
      this.confirmandoId.set(semanario.semanarioId);
      return;
    }
    this.confirmandoId.set(null);
    this.remover.emit(semanario);
  }
}
