import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PanelContabilidad } from './panel-contabilidad';

describe('PanelContabilidad', () => {
  let component: PanelContabilidad;
  let fixture: ComponentFixture<PanelContabilidad>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PanelContabilidad],
    }).compileComponents();

    fixture = TestBed.createComponent(PanelContabilidad);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
