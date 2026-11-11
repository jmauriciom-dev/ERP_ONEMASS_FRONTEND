import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RecepcionTienda } from './recepcion-tienda';

describe('RecepcionTienda', () => {
  let component: RecepcionTienda;
  let fixture: ComponentFixture<RecepcionTienda>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecepcionTienda],
    }).compileComponents();

    fixture = TestBed.createComponent(RecepcionTienda);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
