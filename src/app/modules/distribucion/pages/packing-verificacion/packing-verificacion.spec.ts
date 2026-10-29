import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PackingVerificacion } from './packing-verificacion';

describe('PackingVerificacion', () => {
  let component: PackingVerificacion;
  let fixture: ComponentFixture<PackingVerificacion>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PackingVerificacion],
    }).compileComponents();

    fixture = TestBed.createComponent(PackingVerificacion);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
