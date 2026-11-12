import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RecepcionMercaderia } from './recepcion-mercaderia';

describe('RecepcionMercaderia', () => {
  let component: RecepcionMercaderia;
  let fixture: ComponentFixture<RecepcionMercaderia>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecepcionMercaderia],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(RecepcionMercaderia);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});