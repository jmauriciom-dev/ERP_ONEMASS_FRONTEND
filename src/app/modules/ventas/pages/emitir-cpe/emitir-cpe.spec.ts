import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EmitirCpe } from './emitir-cpe';

describe('EmitirCpe', () => {
  let component: EmitirCpe;
  let fixture: ComponentFixture<EmitirCpe>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmitirCpe],
    }).compileComponents();

    fixture = TestBed.createComponent(EmitirCpe);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
