import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PanelContabilidad } from './panel-contabilidad';

describe('PanelContabilidad', () => {
  let component: PanelContabilidad;
  let fixture: ComponentFixture<PanelContabilidad>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PanelContabilidad],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(PanelContabilidad);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
