import { Component } from '@angular/core';
import { Header } from "../../../../layout/components/header/header";
import { BarraContextoSucursal } from "../../../../shared/components/barra-contexto-sucursal/barra-contexto-sucursal";

@Component({
  imports: [Header, BarraContextoSucursal],
  selector: 'app-panel-mantenimiento',
  styleUrl: './panel-mantenimiento.css',
  templateUrl: './panel-mantenimiento.html',
})
export class PanelMantenimiento {}
