import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PedidoReposicion } from './pedido-reposicion';

describe('PedidoReposicion', () => {
  let component: PedidoReposicion;
  let fixture: ComponentFixture<PedidoReposicion>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PedidoReposicion],
    }).compileComponents();

    fixture = TestBed.createComponent(PedidoReposicion);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
