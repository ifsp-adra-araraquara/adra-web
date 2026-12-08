import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { ChamadaService } from '../../../core/chamada.service';
import { AnoTrabalhoService } from '../../../core/ano-trabalho.service';
import { Role } from '../../../shared/enum/role.enum';
import { StatusChamada } from '../../../shared/enum/StatusChamada';
import { ChamadasDoDiaDTO, GrupoDoDiaDTO, StatusChamadaDiaDTO } from '../../../shared/models/chamada/ChamadaGrupo';
import { hojeISO } from '../../../shared/utils/aula.util';
import { dataBr } from '../../../shared/utils/disciplinar.util';
import { Badge } from '../../../shared/components/badge/badge';
import { Button } from '../../../shared/components/button/button';
import { Icon } from '../../../shared/components/icon/icon';
import { NavegadorData } from '../../../shared/components/navegador-data/navegador-data';
import { Atalho, diasUteisVizinhos, ehFimDeSemana, motivoSemGrupos, tituloDoDia } from './chamada-dia.util';

type Aba = 'dia' | 'pendentes';

/** Quantos dias para trás a aba "Pendentes" procura chamadas não feitas. */
const DIAS_PENDENTES = 60;

/**
 * FT-17 — entrada da chamada: os grupos que têm chamada no dia escolhido,
 * com o status de cada um. Tocar num grupo abre `/chamada/grupo/:turmaId/:data`.
 * Todos navegam entre os dias; quem pode editar cada dia é decidido na tela do grupo.
 * O Coordenador também vê a aba "Pendentes": dias de chamada sem lançamento.
 */
@Component({
  selector: 'app-chamada',
  imports: [Badge, Button, Icon, NavegadorData],
  templateUrl: './chamada.html',
  styleUrl: './chamada.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Chamada implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly chamadaService = inject(ChamadaService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly anoTrabalho = inject(AnoTrabalhoService);
  protected readonly anoCorrente = Number(hojeISO().slice(0, 4));
  /** Ano de trabalho que ainda não começou: não há chamada para fazer, só o aviso de quando começa. */
  readonly anoFuturo = computed(() => (this.anoTrabalho.ano() > this.anoCorrente ? this.anoTrabalho.ano() : null));
  readonly inicioAnoFuturo = computed(() => {
    const ano = this.anoFuturo();
    return ano == null ? null : (this.anoTrabalho.periodoDe(ano)?.inicio ?? `${ano}-01-01`);
  });
  /** Ano que já passou: a chamada abre no último dia daquele ano letivo, para consulta. */
  readonly anoPassado = computed(() => this.anoTrabalho.ano() < this.anoCorrente);
  /** As setas e o seletor de data não saem do ano escolhido no topo. */
  readonly limitesDoAno = computed(() => {
    const ano = this.anoTrabalho.ano();
    return { min: `${ano}-01-01`, max: `${ano}-12-31` };
  });
  private readonly _aoTrocarAno = this.anoTrabalho.aoTrocar(() => {
    this.aba.set('dia');
    this.dataSelecionada.set(this.diaPadraoDoAno());
    if (this.anoFuturo() == null) this.carregarDia();
  });

  readonly hojeISO = hojeISO;
  readonly dataBr = dataBr;
  readonly StatusChamada = StatusChamada;

  readonly ehCoordenador = computed(() => this.auth.currentProfile() === Role.COORD);
  readonly aba = signal<Aba>('dia');
  readonly pendentes = signal<StatusChamadaDiaDTO[]>([]);

  readonly dataSelecionada = signal<string>(hojeISO());
  readonly dia = signal<ChamadasDoDiaDTO | null>(null);
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);

  /** Com o dia da semana: no retroativo o Coordenador sabe se caiu num sábado ou domingo. */
  readonly motivoSemGrupos = computed(() => motivoSemGrupos(this.dataSelecionada()));
  /** Fim de semana: atalhos para a sexta anterior e a segunda seguinte (esta só se não for futura). */
  readonly atalhosDiaUtil = computed<Atalho[]>(() => {
    if (!ehFimDeSemana(this.dataSelecionada())) return [];
    const { anterior, proximo } = diasUteisVizinhos(this.dataSelecionada());
    return proximo.data <= hojeISO() ? [anterior, proximo] : [anterior];
  });
  readonly tituloDia = computed(() =>
    tituloDoDia(this.dataSelecionada(), hojeISO()),
  );

  ngOnInit(): void {
    const data = this.route.snapshot.queryParamMap.get('data');
    this.dataSelecionada.set(data ?? this.diaPadraoDoAno());
    // Painel do Coordenador: "Ver as pendentes" abre direto na aba.
    if (this.ehCoordenador() && this.route.snapshot.queryParamMap.get('aba') === 'pendentes') this.aba.set('pendentes');

    if (this.anoFuturo() == null) this.carregarDia();
    if (this.ehCoordenador()) this.carregarPendentes();
  }

  onDataChange(valor: string): void {
    if (!valor) return;
    this.dataSelecionada.set(valor);
    this.carregarDia();
  }

  abrir(grupo: GrupoDoDiaDTO): void {
    this.router.navigate(['/chamada/grupo', grupo.turmaId, this.dataSelecionada()]);
  }

  abrirPendente(pendente: StatusChamadaDiaDTO): void {
    this.router.navigate(['/chamada/grupo', pendente.turmaId, pendente.data]);
  }

  /** Lista de frequência do mês para imprimir: abre com todos os grupos, um por página. */
  irParaListasFrequencia(): void {
    this.router.navigate(['/chamada/turma', 'todos', 'lista'], { queryParams: { mes: this.anoTrabalho.mesPadrao(hojeISO().slice(0, 7)) } });
  }

  irParaStatusChamadas(): void {
    this.router.navigate(['/chamada/status']);
  }

  /** "Lançada por Maria às 09:12". */
  lancadaPor(grupo: GrupoDoDiaDTO): string {
    if (!grupo.lancadaPorNome) return '';
    const hora = grupo.lancadaEm ? ` às ${grupo.lancadaEm.slice(11, 16)}` : '';
    return `${grupo.lancadaPorNome}${hora}`;
  }

  /** Hoje no ano em curso; o fim do ano letivo num ano que já passou. */
  private diaPadraoDoAno(): string {
    if (!this.anoPassado()) return hojeISO();
    const ano = this.anoTrabalho.ano();
    return this.anoTrabalho.periodoDe(ano)?.fim ?? `${ano}-12-31`;
  }

  private async carregarPendentes(): Promise<void> {
    const [ano, mes, dia] = hojeISO().split('-').map(Number);
    const inicio = new Date(ano, mes - 1, dia - DIAS_PENDENTES);
    const ontem = new Date(ano, mes - 1, dia - 1);
    try {
      const status = await this.chamadaService.carregarStatus(paraISO(inicio), paraISO(ontem));
      this.pendentes.set(status.filter((s) => s.status === StatusChamada.PENDENTE));
    } catch {
      this.pendentes.set([]);
    }
  }

  private async carregarDia(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      this.dia.set(await this.chamadaService.carregarDia(this.dataSelecionada()));
    } catch {
      this.erro.set('Não foi possível carregar os grupos desta data.');
    } finally {
      this.carregando.set(false);
    }
  }
}

function paraISO(data: Date): string {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
}
