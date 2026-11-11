import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PantallaBase } from './pantalla-base';

describe('PantallaBase', () => {
  let component: PantallaBase;
  let fixture: ComponentFixture<PantallaBase>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PantallaBase],
    }).compileComponents();

    fixture = TestBed.createComponent(PantallaBase);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
