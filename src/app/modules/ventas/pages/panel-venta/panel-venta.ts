import { Component } from '@angular/core';
import { Header } from "../../../../layout/components/header/header";
import { TopNav } from '../../../../layout/components/top-nav/top-nav';

@Component({
  imports: [Header,TopNav],
  selector: 'app-panel-venta',
  styleUrl: './panel-venta.css',
  templateUrl: './panel-venta.html',
})
export class PanelVenta {}
