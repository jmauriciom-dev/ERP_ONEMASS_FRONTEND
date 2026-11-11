import { DetalleModulo } from './detalleModulo';
import { ComponentFixture, TestBed } from '@angular/core/testing';


describe('DetalleModulo', () => {
  let component: DetalleModulo;
  let fixture: ComponentFixture<DetalleModulo>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetalleModulo],
    }).compileComponents();

    fixture = TestBed.createComponent(DetalleModulo);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
