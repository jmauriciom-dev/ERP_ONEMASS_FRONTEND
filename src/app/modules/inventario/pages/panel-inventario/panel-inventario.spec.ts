import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PanelInventario } from './panel-inventario';

describe('PanelInventario', () => {
  let component: PanelInventario;
  let fixture: ComponentFixture<PanelInventario>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PanelInventario],
    }).compileComponents();

    fixture = TestBed.createComponent(PanelInventario);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
