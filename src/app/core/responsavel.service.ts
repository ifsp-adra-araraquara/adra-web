import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AnoTrabalhoService } from './ano-trabalho.service';
import { ResponsavelRequestDTO } from '../shared/models/responsavel/ResponsavelRequestDTO';
import { ResponsavelResponseDTO } from '../shared/models/responsavel/ResponsavelResponseDTO';
import { AssistidoVinculadoDTO } from '../shared/models/responsavel/AssistidoVinculadoDTO';

@Injectable({ providedIn: 'root' })
export class ResponsavelService {
  private http = inject(HttpClient);
  private readonly anoTrabalho = inject(AnoTrabalhoService);
  private readonly baseUrl = `${environment.apiUrl}/api/responsaveis`;

  cadastrar(dto: ResponsavelRequestDTO): Observable<ResponsavelResponseDTO> {
    return this.http.post<ResponsavelResponseDTO>(this.baseUrl, dto);
  }

  atualizar(id: number, dto: ResponsavelRequestDTO): Observable<ResponsavelResponseDTO> {
    return this.http.put<ResponsavelResponseDTO>(`${this.baseUrl}/${id}`, dto);
  }

  /** {@code params} leva o ano de trabalho (ver AnoTrabalhoService.paramAno). */
  listar(params?: HttpParams): Observable<ResponsavelResponseDTO[]> {
    return this.http.get<ResponsavelResponseDTO[]>(this.baseUrl, { params });
  }

  /** Assistidos vinculados — pedido só quando a ficha do responsável é aberta. */
  listarAssistidos(id: number): Observable<AssistidoVinculadoDTO[]> {
    // Em outro ano de trabalho, só os atendidos matriculados naquele ano.
    return this.http.get<AssistidoVinculadoDTO[]>(`${this.baseUrl}/${id}/assistidos`, { params: this.anoTrabalho.paramAno() });
  }

  buscarPorId(id: number): Observable<ResponsavelResponseDTO> {
    return this.http.get<ResponsavelResponseDTO>(`${this.baseUrl}/${id}`);
  }

  /** 404 quando nao existe - tratar como "nao encontrado", nao como erro de fato. */
  buscarPorCpf(cpf: string): Observable<ResponsavelResponseDTO> {
    return this.http.get<ResponsavelResponseDTO>(`${this.baseUrl}/cpf/${cpf}`);
  }
}