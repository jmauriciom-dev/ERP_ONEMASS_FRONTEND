import { PanelModulo } from './panelModulo';
import{ ComponentFixture, TestBed} from '@angular/core/testing';

describe(PanelModulo, ()=>{
  let component: PanelModulo;
  let fixture: ComponentFixture<PanelModulo>;

  beforeEach(async ()=>{
    await TestBed.configureTestingModule({
        imports: [PanelModulo],
      }).compileComponents();

      fixture = TestBed.createComponent(PanelModulo);
      component = fixture.componentInstance;
      await fixture.whenStable();
  });
  it('shoul create', ()=>{
    expect(component).toBeTruthy();
  })
})
