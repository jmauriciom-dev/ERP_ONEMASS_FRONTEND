import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  CuentaPorCobrarListaDto,
  FiltrosCuentaPorCobrar,
} from '../../../../../core/models/finanzas';
import {
  CuentasPorCobrarService,
  ErrorFinanzasService,
} from '../../../../../core/services/finanzas';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';
import { estaVencidaCuentaPorCobrar } from '../../../../../shared/utils/finanzas-fase2.util';

@Component({
  selector: 'app-cuentas-por-cobrar-lista',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FormatoMonedaPipe],
  templateUrl: './cuentas-por-cobrar-lista.html',
})
export class CuentasPorCobrarLista implements OnInit {
  private readonly cxcService = inject(CuentasPorCobrarService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly estaVencida = estaVencidaCuentaPorCobrar;

  cuentas: CuentaPorCobrarListaDto[] = [];
  filtroSucursalId: number | null = null;
  filtroClienteId: number | null = null;
  filtroEstado = '';

  cargando = false;
  mensajeError = '';

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.mensajeError = '';

    const filtros: FiltrosCuentaPorCobrar = {
      sucursalId: this.filtroSucursalId,
      clienteId: this.filtroClienteId,
      estado: this.filtroEstado || null,
    };

    this.cxcService
      .listar(filtros)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (lista) => {
          this.cuentas = Array.isArray(lista) ? lista : [];
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  limpiarFiltros(): void {
    this.filtroSucursalId = null;
    this.filtroClienteId = null;
    this.filtroEstado = '';
    this.cargar();
  }
}
