import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { CuentaPorPagarLista } from '../../models/cuenta-por-pagar';
import { CuentaPorPagarService } from '../../services/cuenta-por-pagar.service';

@Component({
  selector: 'app-cuentas-por-pagar-lista',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './cuentas-por-pagar-lista.html',
  styleUrl: './cuentas-por-pagar-lista.css',
})
export class CuentasPorPagarLista implements OnInit {
  private readonly service = inject(CuentaPorPagarService);
  private readonly cdr = inject(ChangeDetectorRef);

  cuentas: CuentaPorPagarLista[] = [];
  textoFiltro = '';
  estadoFiltro = '';
  vencimientoFiltro = 'todas';
  cargando = false;
  mensajeError = '';

  ngOnInit(): void {
    this.listar();
  }

  listar(): void {
    if (this.cargando) {
      return;
    }

    this.cargando = true;
    this.mensajeError = '';

    this.service
      .listar()
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: respuesta => {
          this.cuentas = Array.isArray(respuesta) ? respuesta : [];
          this.cdr.detectChanges();
        },
        error: error => {
          console.error('Error al listar cuentas por pagar:', error);
          this.mensajeError =
            error.error?.mensaje ??
            'No fue posible cargar las cuentas por pagar.';
          this.cdr.detectChanges();
        },
      });
  }

  get cuentasFiltradas(): CuentaPorPagarLista[] {
    const texto = this.textoFiltro.trim().toLowerCase();
    const hoy = this.inicioDelDia(new Date());
    const limite = new Date(hoy);
    limite.setDate(limite.getDate() + 7);

    return this.cuentas.filter(cuenta => {
      const coincideTexto =
        !texto ||
        cuenta.codigo.toLowerCase().includes(texto) ||
        cuenta.proveedorNombre.toLowerCase().includes(texto) ||
        cuenta.proveedorRuc.toLowerCase().includes(texto) ||
        cuenta.comprobante.toLowerCase().includes(texto);

      const coincideEstado =
        !this.estadoFiltro ||
        cuenta.estado === this.estadoFiltro;

      const vencimiento = this.inicioDelDia(
        new Date(cuenta.fechaVencimiento)
      );
      const coincideVencimiento =
        this.vencimientoFiltro === 'todas' ||
        (this.vencimientoFiltro === 'vencidas' &&
          vencimiento < hoy) ||
        (this.vencimientoFiltro === 'proximas' &&
          vencimiento >= hoy &&
          vencimiento <= limite);

      return coincideTexto && coincideEstado && coincideVencimiento;
    });
  }

  get estados(): string[] {
    return [...new Set(this.cuentas.map(cuenta => cuenta.estado))];
  }

  esVencida(cuenta: CuentaPorPagarLista): boolean {
    return (
      this.inicioDelDia(new Date(cuenta.fechaVencimiento)) <
      this.inicioDelDia(new Date())
    );
  }

  identificarCuenta(
    _indice: number,
    cuenta: CuentaPorPagarLista
  ): number {
    return cuenta.cuentaPorPagarId;
  }

  formatearEstado(estado: string): string {
    return estado || 'Sin estado';
  }

  private inicioDelDia(fecha: Date): Date {
    fecha.setHours(0, 0, 0, 0);
    return fecha;
  }
}
