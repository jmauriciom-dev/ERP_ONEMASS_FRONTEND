import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GuiaRemision } from './guia-remision';

describe('GuiaRemision', () => {
  let component: GuiaRemision;
  let fixture: ComponentFixture<GuiaRemision>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GuiaRemision],
    }).compileComponents();

    fixture = TestBed.createComponent(GuiaRemision);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
