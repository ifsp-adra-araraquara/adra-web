import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';
import { AtendidoListaEventoDTO } from '../shared/models/lista/ListaEvento';
import { AnoTrabalhoService } from './ano-trabalho.service';

/** Lista de evento/passeio: atendidos ativos hoje nos grupos escolhidos (só o Coordenador). */
@Injectable({ providedIn: 'root' })
export class ListaEventoService {
  private readonly http = inject(HttpClient);
  /** Em outro ano de trabalho, os atendidos daquele ano em cada grupo. */
  private readonly anoTrabalho = inject(AnoTrabalhoService);
  private readonly api = `${environment.apiUrl}/api/listas/evento`;

  atendidos(turmaIds: number[], comResponsavel: boolean): Promise<AtendidoListaEventoDTO[]> {
    return firstValueFrom(
      this.http.get<AtendidoListaEventoDTO[]>(this.api, {
        params: this.anoTrabalho
          .paramAno(new HttpParams())
          .set('turmaIds', turmaIds.join(','))
          .set('comResponsavel', String(comResponsavel)),
      }),
    );
  }
}
