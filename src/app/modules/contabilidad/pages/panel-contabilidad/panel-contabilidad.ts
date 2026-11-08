import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-panel-contabilidad',
  standalone: true,
  imports: [
    RouterLink
  ],
  templateUrl: './panel-contabilidad.html',
  styleUrl: './panel-contabilidad.css',
})
export class PanelContabilidad {}
