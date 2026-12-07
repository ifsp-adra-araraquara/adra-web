import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { SemanaDoGrupoDTO } from '../../../shared/models/semanario/SemanaDoGrupo';
import { SemanarioResponseDTO } from '../../../shared/models/semanario/SemanarioResponseDTO';
import { SemanariosDaSemana } from './semanarios-da-semana';

// Dados inventados.
const semanario = (id: number, oficina: string, grupo: string, conteudo: string): SemanarioResponseDTO => ({
  semanarioId: id,
  oficinaId: id,
  nomeOficina: oficina,
  turmaId: 1,
  nomeTurma: grupo,
  semanaInicio: '2026-11-23',
  conteudoPrevisto: conteudo,
  objetivos: 'Estratégia teste',
  recursosNecessarios: null,
  nomeEnviadoPor: 'Oficineiro Teste',
  atualizadoEm: '2026-11-23T10:00:00',
});

const grupos: SemanaDoGrupoDTO[] = [
  {
    turmaId: 1,
    nomeTurma: 'Grupo A',
    oficinas: [
      { oficinaId: 1, nomeOficina: 'Vôlei', nomeOficineiro: 'Oficineiro Teste', semanario: semanario(1, 'Vôlei', 'Grupo A', 'Saque e recepção'), temMaterial: true },
      { oficinaId: 2, nomeOficina: 'Xadrez', nomeOficineiro: 'Outro Oficineiro', semanario: null, temMaterial: false },
    ],
  },
  {
    turmaId: 2,
    nomeTurma: 'Grupo B',
    oficinas: [
      { oficinaId: 1, nomeOficina: 'Vôlei', nomeOficineiro: 'Oficineiro Teste', semanario: semanario(3, 'Vôlei', 'Grupo B', 'Toque de bola'), temMaterial: false },
    ],
  },
];

describe('SemanariosDaSemana', () => {
  let fixture: ComponentFixture<SemanariosDaSemana>;
  const el = () => fixture.nativeElement as HTMLElement;
  const texto = () => el().textContent ?? '';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SemanariosDaSemana],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(SemanariosDaSemana);
    fixture.componentRef.setInput('grupos', grupos);
    fixture.detectChanges();
  });

  it('agrupa por grupo, conta enviados e mostra as pendentes', () => {
    expect(texto()).toContain('2 enviados');
    expect(texto()).toContain('1 pendente');
    const titulos = [...el().querySelectorAll('h2')].map((h) => h.textContent?.trim());
    expect(titulos).toEqual(['Grupo A', 'Grupo B']);
    expect(texto()).toContain('1 de 2 enviados');
    expect(texto()).toContain('Saque e recepção');
    expect(texto()).toContain('Semanário ainda não enviado.');
    expect(texto()).toContain('Pendente');
    expect(el().querySelectorAll('.pdf').length).toBe(1);
  });

  it('Ver abre o semanário completo', () => {
    el().querySelector<HTMLButtonElement>('button[aria-label="Ver semanário de Vôlei"]')!.click();
    fixture.detectChanges();
    expect(document.body.textContent).toContain('Estratégia teste');
  });

  it('remover pede confirmação com um segundo clique', () => {
    const removidos: SemanarioResponseDTO[] = [];
    fixture.componentInstance.remover.subscribe((s) => removidos.push(s));
    const botao = () => el().querySelector<HTMLButtonElement>('.remover')!;

    botao().click();
    fixture.detectChanges();
    expect(removidos).toEqual([]);
    expect(botao().getAttribute('aria-label')).toBe('Confirmar remoção');

    botao().click();
    expect(removidos.map((s) => s.semanarioId)).toEqual([1]);
  });
});
