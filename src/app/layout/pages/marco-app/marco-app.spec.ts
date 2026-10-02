import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MarcoApp } from './marco-app';

describe('MarcoApp', () => {
  let component: MarcoApp;
  let fixture: ComponentFixture<MarcoApp>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MarcoApp],
    }).compileComponents();

    fixture = TestBed.createComponent(MarcoApp);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
