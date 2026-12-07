import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { AnoTrabalhoService } from '../ano-trabalho.service';
import { Select, SelectOption } from '../../shared/components/select/select';
import { Icon } from '../../shared/components/icon/icon';
import { TooltipDirective } from '../../shared/components/tooltip/tooltip';

/**
 * Seletor do ano de trabalho no topo (Coordenador e Assistente Social). Fora do ano em curso
 * fica destacado, para ninguém esquecer que está vendo outro ano.
 */
@Component({
  selector: 'app-ano-trabalho-seletor',
  imports: [FormsModule, Select, Icon, TooltipDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (servico.podeTrocar() && opcoes().length > 1) {
      <div class="ano" [class.ano--outro]="servico.foraDoPadrao()">
        <label for="ano-trabalho" class="sr-only">
          Ano de trabalho{{ servico.foraDoPadrao() ? ' (outro ano, não o em curso)' : '' }}
        </label>
        <app-select
          id="ano-trabalho"
          [options]="opcoes()"
          [ngModel]="servico.ano()"
          (ngModelChange)="servico.escolher($event)"
        />
      </div>
    }
    @if (servico.podeDefinirAnoLetivo()) {
      <button
        type="button"
        class="ano-letivo-btn"
        aria-label="Ano letivo (período de atividades)"
        appTooltip="Ano letivo"
        aria-haspopup="dialog"
        (click)="definirAnoLetivo.emit(servico.ano())"
      >
        <app-icon name="calendar" />
      </button>
    }
  `,
  styles: `
    :host { display: flex; align-items: center; }
    .ano { width: 124px; margin-right: 4px; }
    /* O .select global tem min-width de 160px; no topo ele ocupa só a largura do seletor. */
    .ano ::ng-deep .select { min-width: 0; width: 100%; }
    @media (max-width: 719px) {
      .ano { width: 112px; margin-right: 2px; }
      .ano ::ng-deep .select { padding-left: 10px; padding-right: 28px; background-position: right 8px center; }
    }
    .ano-letivo-btn {
      width: 44px; height: 44px; border: none; border-radius: var(--radius-sm);
      background: transparent; color: var(--gray-400); display: grid; place-items: center;
      transition: background .14s, color .14s;
    }
    .ano-letivo-btn:hover { background: var(--gray-100); color: var(--gray-800); }
    .ano-letivo-btn ::ng-deep svg { width: 20px; height: 20px; }
    .ano--outro { border-radius: var(--radius-sm); box-shadow: 0 0 0 2px var(--amber-400); }
  `,
})
export class AnoTrabalhoSeletor {
  protected readonly servico = inject(AnoTrabalhoService);
  /** Pede ao layout para abrir o "Ano letivo" (o modal fica fora do topo, que recorta o que tem dentro). */
  readonly definirAnoLetivo = output<number>();

  protected readonly opcoes = computed<SelectOption<number>[]>(() =>
    this.servico.anos().map((a) => ({
      value: a.ano,
      label: `Ano ${a.ano}`,
    })),
  );
}
