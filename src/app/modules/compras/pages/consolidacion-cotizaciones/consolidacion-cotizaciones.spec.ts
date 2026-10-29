import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConsolidacionCotizaciones } from './consolidacion-cotizaciones';

describe('ConsolidacionCotizaciones', () => {
  let component: ConsolidacionCotizaciones;
  let fixture: ComponentFixture<ConsolidacionCotizaciones>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConsolidacionCotizaciones],
    }).compileComponents();

    fixture = TestBed.createComponent(ConsolidacionCotizaciones);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
