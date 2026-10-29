import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PanelDistribucion } from './panel-distribucion';

describe('PanelDistribucion', () => {
  let component: PanelDistribucion;
  let fixture: ComponentFixture<PanelDistribucion>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PanelDistribucion],
    }).compileComponents();

    fixture = TestBed.createComponent(PanelDistribucion);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
