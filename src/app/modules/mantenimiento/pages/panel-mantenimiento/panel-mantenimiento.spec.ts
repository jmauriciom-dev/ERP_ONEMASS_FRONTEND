import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PanelMantenimiento } from './panel-mantenimiento';

describe('PanelMantenimiento', () => {
  let component: PanelMantenimiento;
  let fixture: ComponentFixture<PanelMantenimiento>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PanelMantenimiento],
    }).compileComponents();

    fixture = TestBed.createComponent(PanelMantenimiento);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
