import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BandejaSolicitude } from './bandeja-solicitude';

describe('BandejaSolicitude', () => {
  let component: BandejaSolicitude;
  let fixture: ComponentFixture<BandejaSolicitude>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BandejaSolicitude],
    }).compileComponents();

    fixture = TestBed.createComponent(BandejaSolicitude);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
