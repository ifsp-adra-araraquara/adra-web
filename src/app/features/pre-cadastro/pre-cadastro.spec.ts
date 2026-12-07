import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { InscricaoAbertaDTO } from '../../shared/models/matricula/Matricula';
import { PreCadastro } from './pre-cadastro';

const INSCRICAO = `${environment.apiUrl}/api/pre-cadastro/inscricao`;

describe('PreCadastro (link público)', () => {
  async function montar(inscricao: InscricaoAbertaDTO): Promise<HTMLElement> {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(PreCadastro);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(INSCRICAO).flush(inscricao);
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('fora do período mostra "Inscrições encerradas" no lugar do formulário, com a data da próxima abertura', async () => {
    const tela = await montar({ ano: 2026, periodoAberto: false, fim: null, abreEm: '2027-01-10' });

    expect(tela.querySelector('h1')?.textContent).toContain('Inscrições encerradas');
    expect(tela.textContent).toContain('10/01/2027');
    expect(tela.textContent).toContain('(16) 3397-7052');
    expect(tela.querySelector('form')).toBeNull();
  });

  it('sem próxima abertura agendada, avisa que não está recebendo inscrições', async () => {
    const tela = await montar({ ano: 2026, periodoAberto: false, fim: null, abreEm: null });

    expect(tela.textContent).toContain('não está recebendo inscrições');
    expect(tela.querySelector('form')).toBeNull();
  });
});
