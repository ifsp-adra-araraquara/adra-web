import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../core/auth.service';
import { environment } from '../../../../environments/environment';
import { Role } from '../../enum/role.enum';
import { AvisoDTO } from '../../models/aviso/Aviso';
import { Notificacoes } from './notificacoes';

const AVISOS = `${environment.apiUrl}/api/avisos`;
const NOTIFICACOES = `${environment.apiUrl}/api/notificacoes`;

// Dados inventados.
const semanario = (oficina: string): AvisoDTO => ({
  tipo: 'SEMANARIO_PENDENTE',
  titulo: `${oficina} — semanário da semana`,
  detalhe: '2 grupos sem semanário na semana de 23/11',
  assistidoId: null,
  turmaId: null,
  data: '2026-11-23',
});

describe('Notificacoes (sino)', () => {
  let fixture: ComponentFixture<Notificacoes>;
  let http: HttpTestingController;

  const contador = () => (fixture.nativeElement as HTMLElement).querySelector('.contador')?.textContent?.trim() ?? null;

  async function montar(avisos: AvisoDTO[], naoLidas: number): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [Notificacoes],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            currentProfile: signal(Role.COORD),
            currentUserResponse: signal({ usuarioId: 7 }),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(Notificacoes);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(AVISOS).flush(avisos);
    http.expectOne(`${NOTIFICACOES}/nao-lidas`).flush({ total: naoLidas });
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(() => {
    try {
      localStorage.clear();
    } catch {
      // ambiente de teste sem armazenamento
    }
  });
  afterEach(() => http.verify());

  it('abrir o sino zera o contador, mas as pendências e as novas continuam na lista', async () => {
    await montar([semanario('Vôlei'), semanario('Violão')], 1);
    expect(contador()).toBe('3');

    (fixture.nativeElement.querySelector('.sino') as HTMLButtonElement).click();
    http.expectOne(AVISOS).flush([semanario('Vôlei'), semanario('Violão')]);
    http.expectOne((r) => r.url === NOTIFICACOES).flush({
      conteudo: [{ notificacaoId: 1, tipo: 'FALTAS_SEGUIDAS', titulo: 'Aviso novo', mensagem: null, link: null,
        criadoEm: '2026-11-24T07:00:00-03:00', lida: false, envolvidos: [] }],
      pagina: 0, tamanho: 20, totalElementos: 1, totalPaginas: 1,
    });
    await fixture.whenStable();
    http.expectOne(`${NOTIFICACOES}/lidas`).flush(null);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(contador()).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Vôlei — semanário da semana');
    expect(fixture.nativeElement.textContent).toContain('Aviso novo');
  });

  it('uma pendência nova volta a acender o contador', async () => {
    await montar([semanario('Vôlei')], 0);
    (fixture.nativeElement.querySelector('.sino') as HTMLButtonElement).click();
    http.expectOne(AVISOS).flush([semanario('Vôlei')]);
    http.expectOne((r) => r.url === NOTIFICACOES).flush({ conteudo: [], pagina: 0, tamanho: 20, totalElementos: 0, totalPaginas: 1 });
    await fixture.whenStable();
    fixture.componentInstance.fechar();
    fixture.detectChanges();
    expect(contador()).toBeNull();

    // Recarrega (navegação) com uma pendência a mais.
    const avisoService = (fixture.componentInstance as unknown as { avisoService: { carregar(): Promise<void> } }).avisoService;
    const carregando = avisoService.carregar();
    http.expectOne(AVISOS).flush([semanario('Vôlei'), semanario('Ritmo')]);
    await carregando;
    fixture.detectChanges();
    expect(contador()).toBe('1');
  });
});
