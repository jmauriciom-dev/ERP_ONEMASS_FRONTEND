import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MarcoApp } from './marco-app';

describe('MarcoApp', () => {
  let component: MarcoApp;
  let fixture: ComponentFixture<MarcoApp>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MarcoApp],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(MarcoApp);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
