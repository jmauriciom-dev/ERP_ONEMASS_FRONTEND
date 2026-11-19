import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { CuentaPorPagarListaDto } from '../../../../core/models/finanzas';
import { CuentasPorPagarService, ErrorFinanzasService } from '../../../../core/services/finanzas';

@Component({
  selector: 'app-cuentas-por-pagar-lista',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './cuentas-por-pagar-lista.html',
  styleUrl: './cuentas-por-pagar-lista.css',
})
export class CuentasPorPagarLista implements OnInit {
  private readonly service = inject(CuentasPorPagarService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  cuentas: CuentaPorPagarListaDto[] = [];
  textoFiltro = '';
  estadoFiltro = '';
  vencimientoFiltro = 'todas';
  cargando = false;
  mensajeError = '';
  requiereRecargar = false;

  ngOnInit(): void {
    this.listar();
  }

  listar(): void {
    if (this.cargando) return;

    this.cargando = true;
    this.mensajeError = '';
    this.requiereRecargar = false;

    this.service
      .listar()
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: respuesta => {
          this.cuentas = Array.isArray(respuesta) ? respuesta : [];
          this.cdr.detectChanges();
        },
        error: error => {
          const det = this.errorService.procesarError(error);
          this.mensajeError = det.mensaje;
          this.requiereRecargar = det.requiereRecargar;
          this.cdr.detectChanges();
        },
      });
  }

  get cuentasFiltradas(): CuentaPorPagarListaDto[] {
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

      const coincideEstado = !this.estadoFiltro || cuenta.estado === this.estadoFiltro;

      const vencimiento = this.inicioDelDia(new Date(cuenta.fechaVencimiento));
      const coincideVencimiento =
        this.vencimientoFiltro === 'todas' ||
        (this.vencimientoFiltro === 'vencidas' && vencimiento < hoy) ||
        (this.vencimientoFiltro === 'proximas' && vencimiento >= hoy && vencimiento <= limite);

      return coincideTexto && coincideEstado && coincideVencimiento;
    });
  }

  get estados(): string[] {
    return [...new Set(this.cuentas.map(cuenta => cuenta.estado))];
  }

  esVencida(cuenta: CuentaPorPagarListaDto): boolean {
    return this.inicioDelDia(new Date(cuenta.fechaVencimiento)) < this.inicioDelDia(new Date());
  }

  identificarCuenta(_indice: number, cuenta: CuentaPorPagarListaDto): number {
    return cuenta.cuentaPorPagarId;
  }

  claseEstado(estado: string, bloqueada: boolean): string {
    if (bloqueada) return 'bg-danger-subtle text-danger border border-danger-subtle';
    switch (estado) {
      case 'Pendiente':
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      case 'ParcialmentePagada':
        return 'bg-info-subtle text-info-emphasis border border-info-subtle';
      case 'Pagada':
        return 'bg-success-subtle text-success border border-success-subtle';
      default:
        return 'bg-secondary-subtle text-secondary';
    }
  }

  private inicioDelDia(fecha: Date): Date {
    const f = new Date(fecha);
    f.setHours(0, 0, 0, 0);
    return f;
  }
}
