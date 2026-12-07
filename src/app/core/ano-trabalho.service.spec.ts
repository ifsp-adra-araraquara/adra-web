import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { Role } from '../shared/enum/role.enum';
import { AnosDeTrabalhoDTO } from '../shared/models/anoletivo/AnoLetivo';
import { AnoTrabalhoService } from './ano-trabalho.service';
import { AuthService } from './auth.service';

const resposta = (anoPadrao: number): AnosDeTrabalhoDTO => ({
  anoPadrao,
  anos: [
    { ano: 2027, inicio: '2027-02-01', fim: '2027-12-17', configurado: true, encerrado: false },
    { ano: 2026, inicio: '2026-01-01', fim: '2026-12-31', configurado: false, encerrado: false },
  ],
});

describe('AnoTrabalhoService', () => {
  const perfil = signal<Role | null>(Role.COORD);
  const usuario = signal<{ usuarioId: number } | null>({ usuarioId: 7 });
  let servico: AnoTrabalhoService;
  let http: HttpTestingController;

  async function carregar(anoPadrao: number): Promise<void> {
    const pedido = servico.carregar();
    http.expectOne((req) => req.url.endsWith('/api/anos-letivos')).flush(resposta(anoPadrao));
    await pedido;
  }

  beforeEach(() => {
    localStorage.clear();
    perfil.set(Role.COORD);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { currentProfile: perfil, currentUserResponse: usuario } },
      ],
    });
    servico = TestBed.inject(AnoTrabalhoService);
    http = TestBed.inject(HttpTestingController);
  });

  it('começa no ano em curso e guarda a escolha por usuário', async () => {
    await carregar(2026);
    expect(servico.ano()).toBe(2026);
    expect(servico.foraDoPadrao()).toBe(false);

    servico.escolher(2027);
    expect(servico.ano()).toBe(2027);
    expect(servico.foraDoPadrao()).toBe(true);
    expect(servico.paramAno().get('ano')).toBe('2027');
    expect(servico.periodoDe(2027)?.inicio).toBe('2027-02-01');

    // Recarregou a página: a escolha continua.
    await carregar(2026);
    expect(servico.ano()).toBe(2027);
  });

  it('volta ao ano em curso quando ele muda (ex.: depois do encerramento)', async () => {
    await carregar(2026);
    servico.escolher(2027);
    await carregar(2027);
    expect(servico.ano()).toBe(2027);
    servico.escolher(2026);
    await carregar(2027);
    // A escolha (2026) foi feita com o padrão 2027: continua valendo.
    expect(servico.ano()).toBe(2026);
  });

  it('Educador Social e Oficineiro ficam sempre no ano em curso, sem mandar o ano', async () => {
    await carregar(2026);
    servico.escolher(2027);
    perfil.set(Role.EDUCADOR);
    expect(servico.podeTrocar()).toBe(false);
    expect(servico.ano()).toBe(2026);
    expect(servico.paramAno().has('ano')).toBe(false);
  });

  it('sem a lista da API, fica no ano corrente', async () => {
    const pedido = servico.carregar();
    http.expectOne((req) => req.url.endsWith('/api/anos-letivos')).flush('erro', { status: 500, statusText: 'Erro' });
    await pedido;
    expect(servico.ano()).toBe(new Date().getFullYear());
  });
});
