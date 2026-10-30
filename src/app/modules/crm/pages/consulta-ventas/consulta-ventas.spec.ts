import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConsultaVentas } from './consulta-ventas';

describe('ConsultaVentas', () => {
  let component: ConsultaVentas;
  let fixture: ComponentFixture<ConsultaVentas>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConsultaVentas],
    }).compileComponents();

    fixture = TestBed.createComponent(ConsultaVentas);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
