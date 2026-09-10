import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PanelCompra } from './panelCompra';

describe(PanelCompra, ()=>{
  let component: PanelCompra;
  let fixture: ComponentFixture<PanelCompra>;
  beforeEach(async ()=>{
    await TestBed.configureTestingModule({
      imports: [PanelCompra]
    }).compileComponents();

    fixture = TestBed.createComponent(PanelCompra);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });
  it('shoul create', ()=>{
    expect(component).toBeTruthy();
  })
})
