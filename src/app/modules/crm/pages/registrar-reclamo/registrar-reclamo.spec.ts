import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RegistrarReclamo } from './registrar-reclamo';

describe('RegistrarReclamo', () => {
  let component: RegistrarReclamo;
  let fixture: ComponentFixture<RegistrarReclamo>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegistrarReclamo],
    }).compileComponents();

    fixture = TestBed.createComponent(RegistrarReclamo);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
