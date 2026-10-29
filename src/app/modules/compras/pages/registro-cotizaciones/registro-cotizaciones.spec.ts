import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RegistroCotizaciones } from './registro-cotizaciones';

describe('RegistroCotizaciones', () => {
  let component: RegistroCotizaciones;
  let fixture: ComponentFixture<RegistroCotizaciones>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegistroCotizaciones],
    }).compileComponents();

    fixture = TestBed.createComponent(RegistroCotizaciones);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
