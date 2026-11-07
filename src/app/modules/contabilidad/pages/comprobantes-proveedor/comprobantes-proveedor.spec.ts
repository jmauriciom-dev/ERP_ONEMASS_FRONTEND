import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ComprobantesProveedor } from './comprobantes-proveedor';

describe('ComprobantesProveedor', () => {
  let component: ComprobantesProveedor;
  let fixture: ComponentFixture<ComprobantesProveedor>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ComprobantesProveedor],
    }).compileComponents();

    fixture = TestBed.createComponent(ComprobantesProveedor);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
