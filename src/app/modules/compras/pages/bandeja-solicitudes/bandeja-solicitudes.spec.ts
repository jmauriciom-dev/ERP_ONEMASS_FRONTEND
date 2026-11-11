import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BandejaSolicitudes } from './bandeja-solicitudes';

describe('BandejaSolicitude', () => {
  let component: BandejaSolicitudes;
  let fixture: ComponentFixture<BandejaSolicitudes>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BandejaSolicitudes],
    }).compileComponents();

    fixture = TestBed.createComponent(BandejaSolicitudes);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
