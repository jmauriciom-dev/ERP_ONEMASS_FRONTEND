import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';

@Component({
  selector: 'app-panel-contabilidad',
  standalone: true,
  imports: [
    RouterLink,
    TieneRolDirective,
  ],
  templateUrl: './panel-contabilidad.html',
  styleUrl: './panel-contabilidad.css',
})
export class PanelContabilidad {}
