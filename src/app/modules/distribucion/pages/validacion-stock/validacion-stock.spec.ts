import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ValidacionStock } from './validacion-stock';

describe('ValidacionStock', () => {
  let component: ValidacionStock;
  let fixture: ComponentFixture<ValidacionStock>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ValidacionStock],
    }).compileComponents();

    fixture = TestBed.createComponent(ValidacionStock);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
