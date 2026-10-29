import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AutorizacionSolicitudes } from './autorizacion-solicitudes';

describe('AutorizacionSolicitudes', () => {
  let component: AutorizacionSolicitudes;
  let fixture: ComponentFixture<AutorizacionSolicitudes>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AutorizacionSolicitudes],
    }).compileComponents();

    fixture = TestBed.createComponent(AutorizacionSolicitudes);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
