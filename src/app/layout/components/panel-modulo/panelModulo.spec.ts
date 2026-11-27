import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PanelModulo } from './panelModulo';

describe(PanelModulo, () => {
  let component: PanelModulo;
  let fixture: ComponentFixture<PanelModulo>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PanelModulo],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(PanelModulo);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('shoul create', () => {
    expect(component).toBeTruthy();
  });
});
