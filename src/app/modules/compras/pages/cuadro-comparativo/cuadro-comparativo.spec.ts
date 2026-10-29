import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CuadroComparativo } from './cuadro-comparativo';

describe('CuadroComparativo', () => {
  let component: CuadroComparativo;
  let fixture: ComponentFixture<CuadroComparativo>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CuadroComparativo],
    }).compileComponents();

    fixture = TestBed.createComponent(CuadroComparativo);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
