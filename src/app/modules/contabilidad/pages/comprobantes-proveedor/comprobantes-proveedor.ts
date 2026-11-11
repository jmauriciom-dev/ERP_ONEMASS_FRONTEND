import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import {
  ComprobanteProveedorLista
} from '../../models/comprobante-proveedor';

import {
  ComprobanteProveedorService
} from '../../services/comprobante-proveedor.service';

@Component({
  selector: 'app-comprobantes-proveedor',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
  ],
  templateUrl: './comprobantes-proveedor.html',
  styleUrl: './comprobantes-proveedor.css',
})
export class ComprobantesProveedor implements OnInit {
  private readonly comprobanteService =
    inject(ComprobanteProveedorService);

  comprobantes: ComprobanteProveedorLista[] = [];

  cargando = false;
  mensajeError = '';

  textoBusqueda = '';
  monedaSeleccionada = '';
  estadoSeleccionado = '';

  ngOnInit(): void {
    this.listar();
  }

  get comprobantesFiltrados():
    ComprobanteProveedorLista[] {

    const texto = this.textoBusqueda
      .trim()
      .toLowerCase();

    return this.comprobantes.filter(item => {
      const coincideTexto =
        texto.length === 0 ||
        item.proveedorNombre
          .toLowerCase()
          .includes(texto) ||
        item.proveedorRuc
          .toLowerCase()
          .includes(texto) ||
        item.serie
          .toLowerCase()
          .includes(texto) ||
        item.numero
          .toLowerCase()
          .includes(texto) ||
        item.tipoComprobanteNombre
          .toLowerCase()
          .includes(texto);

      const coincideMoneda =
        this.monedaSeleccionada.length === 0 ||
        item.monedaCodigo ===
          this.monedaSeleccionada;

      const coincideEstado =
        this.estadoSeleccionado.length === 0 ||
        String(item.habilitado) ===
          this.estadoSeleccionado;

      return (
        coincideTexto &&
        coincideMoneda &&
        coincideEstado
      );
    });
  }

  listar(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.comprobanteService
      .listar()
      .pipe(
        finalize(() => {
          this.cargando = false;
        })
      )
      .subscribe({
        next: respuesta => {
          this.comprobantes = respuesta;
        },
        error: error => {
          console.error(
            'Error al listar comprobantes:',
            error
          );

          this.mensajeError =
            'No fue posible cargar los comprobantes de proveedores.';
        },
      });
  }

  limpiarFiltros(): void {
    this.textoBusqueda = '';
    this.monedaSeleccionada = '';
    this.estadoSeleccionado = '';
  }

  identificarComprobante(
    _indice: number,
    item: ComprobanteProveedorLista
  ): number {
    return item.comprobanteProveedorId;
  }
}
