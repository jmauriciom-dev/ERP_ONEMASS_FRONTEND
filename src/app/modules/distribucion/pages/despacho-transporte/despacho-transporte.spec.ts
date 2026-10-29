import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DespachoTransporte } from './despacho-transporte';

describe('DespachoTransporte', () => {
  let component: DespachoTransporte;
  let fixture: ComponentFixture<DespachoTransporte>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DespachoTransporte],
    }).compileComponents();

    fixture = TestBed.createComponent(DespachoTransporte);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
