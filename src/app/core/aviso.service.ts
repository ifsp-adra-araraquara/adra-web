import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { AvisoDTO } from '../shared/models/aviso/Aviso';
import { AuthService } from './auth.service';

/** Prefixo da chave no navegador; cada usuário tem a sua lista de avisos já vistos. */
const PREFIXO_VISTOS = 'adra.avisos-vistos.';

/**
 * Identifica o aviso enquanto ele não muda. O título entra na chave: "3 pré-cadastros"
 * virando "4 pré-cadastros" é novidade e volta a contar no sino.
 */
export function chaveDoAviso(a: AvisoDTO): string {
  return [a.tipo, a.assistidoId ?? '', a.turmaId ?? '', a.data ?? '', a.titulo].join('|');
}

/**
 * FT-18: avisos do usuário logado — /api/avisos. Recarregado a cada navegação (some quando resolvido).
 * O aviso continua na lista até ser resolvido, mas depois de "Limpar" deixa de contar no sino;
 * o "visto" fica só neste navegador.
 */
@Injectable({ providedIn: 'root' })
export class AvisoService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly api = `${environment.apiUrl}/api/avisos`;

  readonly avisos = signal<AvisoDTO[]>([]);
  private readonly vistos = signal<ReadonlySet<string>>(new Set());
  /** Avisos que ainda não foram vistos: só eles contam no sino. */
  readonly naoVistos = computed(() => this.avisos().filter((a) => !this.vistos().has(chaveDoAviso(a))));

  async carregar(): Promise<void> {
    try {
      const avisos = await firstValueFrom(this.http.get<AvisoDTO[]>(this.api));
      this.avisos.set(avisos);
      // Só guarda o visto do que ainda está pendente: a lista não cresce, e o que voltar a aparecer conta de novo.
      const atuais = new Set(avisos.map(chaveDoAviso));
      this.vistos.set(new Set([...this.lerVistos()].filter((c) => atuais.has(c))));
      this.gravarVistos();
    } catch {
      this.avisos.set([]);
    }
  }

  /** Todos os avisos de agora deixam de contar no sino (continuam na lista até serem resolvidos). */
  marcarTodosComoVistos(): void {
    this.vistos.set(new Set(this.avisos().map(chaveDoAviso)));
    this.gravarVistos();
  }

  marcarComoVisto(aviso: AvisoDTO): void {
    this.vistos.update((v) => new Set([...v, chaveDoAviso(aviso)]));
    this.gravarVistos();
  }

  private chaveNoNavegador(): string | null {
    const id = this.auth.currentUserResponse?.()?.usuarioId;
    return id ? PREFIXO_VISTOS + id : null;
  }

  private lerVistos(): string[] {
    const chave = this.chaveNoNavegador();
    if (!chave) return [...this.vistos()];
    try {
      const salvo: unknown = JSON.parse(localStorage.getItem(chave) ?? '[]');
      return Array.isArray(salvo) ? salvo.filter((c): c is string => typeof c === 'string') : [];
    } catch {
      return [];
    }
  }

  private gravarVistos(): void {
    const chave = this.chaveNoNavegador();
    if (!chave) return;
    try {
      localStorage.setItem(chave, JSON.stringify([...this.vistos()]));
    } catch {
      // Navegador sem armazenamento: o visto vale só até recarregar a página.
    }
  }
}
