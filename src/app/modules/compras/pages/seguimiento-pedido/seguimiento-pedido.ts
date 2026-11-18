import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { API_CONFIG } from '../../../../core/config/api.config';
import { ESTADOS_SOLICITUD, etiquetaEstado } from '../../../../core/models/compras/estados-compras';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';

interface SeguimientoPedido {
  solicitud: {
    numero: string; areaSolicitante: string; tipo: string;
    fechaSolicitud: string; estado: string; fechaDecision: string | null;
  };
  cotizaciones: { numero: string; estado: string; fechaSolicitud: string }[];
  ordenes: { numero: string; estado: string; fechaEmision: string }[];
}

@Component({
  selector: 'app-seguimiento-pedido',
  imports: [FormsModule, DatePipe, RouterLink],
  templateUrl: './seguimiento-pedido.html',
  styleUrl: './seguimiento-pedido.css',
})
export class SeguimientoPedidoPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly ruta = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  numero = '';
  datos = signal<SeguimientoPedido | null>(null);
  cargando = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.numero = this.ruta.snapshot.queryParamMap.get('numero') ?? '';
    if (this.numero) this.consultar();
  }

  consultar(): void {
    const numero = this.numero.trim().toUpperCase();
    if (!numero || this.cargando()) return;
    this.numero = numero;
    this.datos.set(null);
    this.error.set('');
    this.cargando.set(true);
    this.http.get<SeguimientoPedido>(
      API_CONFIG.baseUrl + '/solicitudes-area/seguimiento/' + encodeURIComponent(numero),
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: datos => { this.datos.set(datos); this.cargando.set(false); },
      error: error => {
        this.error.set(mensajeDeError(error, 'No se pudo consultar el seguimiento.'));
        this.cargando.set(false);
      },
    });
  }

  estado(valor: string): string {
    return etiquetaEstado(ESTADOS_SOLICITUD, valor).replaceAll('_', ' ');
  }
}
