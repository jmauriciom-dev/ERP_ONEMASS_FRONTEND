import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { API_CONFIG } from '../../../../core/config/api.config';
import { ESTADOS_SOLICITUD, etiquetaEstado } from '../../../../core/models/compras/estados-compras';
import { AuthService } from '../../../../core/services/auth';
import {
  MENSAJE_SESION_EXPIRADA,
  mensajeErrorSolicitudPedido,
} from '../../../../core/utils/mensaje-error-solicitud-pedido';

interface SeguimientoPedido {
  solicitud: {
    numero: string;
    sucursalId: number | null;
    sucursalCodigo: string | null;
    sucursalNombre: string | null;
    tipoSucursal: string | null;
    areaSolicitante: string;
    tipo: string;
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
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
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
        if (error instanceof HttpErrorResponse && error.status === 401) {
          this.error.set(MENSAJE_SESION_EXPIRADA);
          this.auth.salir().subscribe(() => void this.router.navigate(['/']));
        } else {
          this.error.set(mensajeErrorSolicitudPedido(error, 'No se pudo consultar el seguimiento.'));
        }
        this.cargando.set(false);
      },
    });
  }

  estado(valor: string): string {
    return etiquetaEstado(ESTADOS_SOLICITUD, valor).replaceAll('_', ' ');
  }
}
