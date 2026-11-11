import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HojaPicking } from './hoja-picking';

describe('HojaPicking', () => {
  let component: HojaPicking;
  let fixture: ComponentFixture<HojaPicking>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HojaPicking],
    }).compileComponents();

    fixture = TestBed.createComponent(HojaPicking);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
