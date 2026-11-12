import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  claseEstado,
  ESTADOS_SOLICITUD,
  etiquetaEstado,
} from '../../../../core/models/compras/estados-compras';
import { SolicitudPedidoLista } from '../../../../core/models/compras/solicitud-pedido';
import { SolicitudPedidoService } from '../../../../core/services/compras/solicitud-pedido.service';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';
import { abrirDocumentoCompras, imprimirSolicitudPedido } from '../../../../core/utils/imprimir-compras';

@Component({
  selector: 'app-bandeja-solicitudes',
  imports: [RouterLink, DatePipe],
  templateUrl: './bandeja-solicitudes.html',
  styleUrl: './bandeja-solicitudes.css',
})
export class BandejaSolicitudes implements OnInit {
  private readonly servicio = inject(SolicitudPedidoService);

  readonly estados = ESTADOS_SOLICITUD;
  readonly filtros = [{ valor: 'TODAS', etiqueta: 'Todas', clase: '' }, ...ESTADOS_SOLICITUD];

  filtro = signal('TODAS');
  solicitudes = signal<SolicitudPedidoLista[]>([]);
  cargando = signal(true);
  error = signal<string | null>(null);

  filas = computed(() =>
    this.filtro() === 'TODAS'
      ? this.solicitudes()
      : this.solicitudes().filter((s) => s.estado === this.filtro())
  );

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.servicio.listar().subscribe({
      next: (datos) => {
        this.solicitudes.set(datos);
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err, 'No se pudieron cargar las solicitudes.'));
        this.cargando.set(false);
      },
    });
  }

  cantidad(valor: string): number {
    return valor === 'TODAS'
      ? this.solicitudes().length
      : this.solicitudes().filter((s) => s.estado === valor).length;
  }

  etiqueta(estado: string): string {
    return etiquetaEstado(this.estados, estado);
  }

  clase(estado: string): string {
    return claseEstado(this.estados, estado);
  }

  imprimir(id: number): void {
    const ventana = abrirDocumentoCompras();
    if (!ventana) {
      this.error.set('Permite las ventanas emergentes para imprimir la solicitud.');
      return;
    }
    ventana.document.write('<p>Cargando solicitud...</p>');
    this.servicio.obtener(id).subscribe({
      next: solicitud => imprimirSolicitudPedido(solicitud, ventana),
      error: err => {
        ventana.close();
        this.error.set(mensajeDeError(err, 'No se pudo cargar la solicitud para imprimir.'));
      },
    });
  }
}
