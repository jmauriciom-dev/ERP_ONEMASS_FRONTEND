import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PanelVenta } from './panel-venta';

describe('PanelVenta', () => {
  let component: PanelVenta;
  let fixture: ComponentFixture<PanelVenta>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PanelVenta],
    }).compileComponents();

    fixture = TestBed.createComponent(PanelVenta);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
