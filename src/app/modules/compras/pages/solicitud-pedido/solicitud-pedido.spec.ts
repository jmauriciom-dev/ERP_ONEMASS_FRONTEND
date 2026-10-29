import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SolicitudPedido } from './solicitud-pedido';

describe('SolicitudPedido', () => {
  let component: SolicitudPedido;
  let fixture: ComponentFixture<SolicitudPedido>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SolicitudPedido],
    }).compileComponents();

    fixture = TestBed.createComponent(SolicitudPedido);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
