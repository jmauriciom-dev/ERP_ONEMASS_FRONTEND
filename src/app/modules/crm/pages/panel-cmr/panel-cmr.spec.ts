import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PanelCmr } from './panel-cmr';

describe('PanelCmr', () => {
  let component: PanelCmr;
  let fixture: ComponentFixture<PanelCmr>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PanelCmr],
    }).compileComponents();

    fixture = TestBed.createComponent(PanelCmr);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
