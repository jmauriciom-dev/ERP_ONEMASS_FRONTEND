import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  CuentaPorCobrarDetalleDto,
  MovimientoCuentaPorCobrarDto,
} from '../../../../../core/models/finanzas';
import {
  CuentasPorCobrarService,
  ErrorFinanzasService,
} from '../../../../../core/services/finanzas';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';
import { estaVencidaCuentaPorCobrar } from '../../../../../shared/utils/finanzas-fase2.util';

@Component({
  selector: 'app-cuenta-por-cobrar-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink, FormatoMonedaPipe],
  templateUrl: './cuenta-por-cobrar-detalle.html',
})
export class CuentaPorCobrarDetalle implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly cxcService = inject(CuentasPorCobrarService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly estaVencida = estaVencidaCuentaPorCobrar;

  cuenta: CuentaPorCobrarDetalleDto | null = null;
  movimientos: MovimientoCuentaPorCobrarDto[] = [];
  cargando = false;
  cargandoMovimientos = false;
  mensajeError = '';

  private cuentaId = 0;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      this.mensajeError = 'Identificador de Cuenta por Cobrar no válido.';
      return;
    }
    this.cuentaId = id;
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.cxcService
      .obtenerPorId(this.cuentaId)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (detalle) => {
          this.cuenta = detalle;
          this.cargarMovimientos();
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  private cargarMovimientos(): void {
    this.cargandoMovimientos = true;
    this.cxcService
      .obtenerMovimientos(this.cuentaId)
      .pipe(
        finalize(() => {
          this.cargandoMovimientos = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (movs) => {
          this.movimientos = Array.isArray(movs) ? movs : [];
          this.cdr.detectChanges();
        },
        error: () => {
          this.movimientos = this.cuenta?.movimientos ?? [];
          this.cdr.detectChanges();
        },
      });
  }
}
