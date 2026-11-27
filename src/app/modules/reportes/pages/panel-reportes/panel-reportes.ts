import { Component } from '@angular/core';
import { Header } from "../../../../layout/components/header/header";
import { BarraContextoSucursal } from "../../../../shared/components/barra-contexto-sucursal/barra-contexto-sucursal";

@Component({
  imports: [Header, BarraContextoSucursal],
  selector: 'app-panel-reportes',
  styleUrl: './panel-reportes.css',
  templateUrl: './panel-reportes.html',
})
export class PanelReportes {}
