import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CrearConciliacionBancariaDto,
  CuentaBancariaDto,
} from '../../../../../../../core/models/finanzas';
import { FormatoMonedaPipe } from '../../../../../../../shared/pipes/formato-moneda.pipe';
import {
  etiquetaCuentaConciliacion,
  MESES_CONCILIACION,
} from '../../../../../../../shared/utils/conciliacion-bancaria.util';

@Component({
  selector: 'app-conciliacion-nueva-form',
  standalone: true,
  imports: [CommonModule, FormsModule, FormatoMonedaPipe],
  templateUrl: './conciliacion-nueva-form.html',
})
export class ConciliacionNuevaForm implements OnChanges {
  @Input() cuentasBancarias: CuentaBancariaDto[] = [];
  @Input() procesando = false;
  @Input() mensajeError = '';

  @Output() guardar = new EventEmitter<CrearConciliacionBancariaDto>();
  @Output() cancelar = new EventEmitter<void>();

  readonly meses = MESES_CONCILIACION;
  confirmando = false;

  form = {
    cuentaBancariaId: 0,
    anio: new Date().getFullYear(),
    mes: new Date().getMonth() + 1,
    saldoInicialBanco: 0,
    saldoFinalExtracto: 0,
    observacion: '',
  };

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['cuentasBancarias'] && !this.form.cuentaBancariaId && this.cuentasActivas.length > 0) {
      this.form.cuentaBancariaId = this.cuentasActivas[0].cuentaBancariaId;
    }
  }

  get cuentasActivas(): CuentaBancariaDto[] {
    return this.cuentasBancarias.filter((c) => c.habilitado);
  }

  get cuentaSeleccionada(): CuentaBancariaDto | null {
    return (
      this.cuentasActivas.find((c) => c.cuentaBancariaId === Number(this.form.cuentaBancariaId)) ??
      null
    );
  }

  get monedaSeleccionada(): string {
    return this.cuentaSeleccionada?.monedaCodigo || 'PEN';
  }

  get errores(): string[] {
    const lista: string[] = [];
    if (!this.form.cuentaBancariaId || this.form.cuentaBancariaId <= 0) {
      lista.push('Selecciona una cuenta bancaria activa.');
    }
    const anio = Number(this.form.anio);
    if (!Number.isInteger(anio) || anio < 2000 || anio > 2100) {
      lista.push('El año debe estar entre 2000 y 2100.');
    }
    const mes = Number(this.form.mes);
    if (!Number.isInteger(mes) || mes < 1 || mes > 12) {
      lista.push('El mes debe estar entre 1 y 12.');
    }
    if (!Number.isFinite(Number(this.form.saldoInicialBanco))) {
      lista.push('El saldo inicial del banco no es válido.');
    }
    if (!Number.isFinite(Number(this.form.saldoFinalExtracto))) {
      lista.push('El saldo final del extracto no es válido.');
    }
    if (this.form.observacion.trim().length > 500) {
      lista.push('La observación no puede superar los 500 caracteres.');
    }
    return lista;
  }

  get formularioValido(): boolean {
    return this.errores.length === 0;
  }

  etiquetaCuenta(cuenta: CuentaBancariaDto): string {
    return etiquetaCuentaConciliacion(
      cuenta.entidadBancariaNombre,
      cuenta.numeroCuentaEnmascarado,
      cuenta.monedaCodigo,
    );
  }

  solicitarConfirmacion(): void {
    if (!this.formularioValido || this.procesando) return;
    this.confirmando = true;
  }

  confirmarCreacion(): void {
    if (!this.formularioValido || this.procesando) return;
    this.confirmando = false;
    this.guardar.emit({
      cuentaBancariaId: Number(this.form.cuentaBancariaId),
      anio: Number(this.form.anio),
      mes: Number(this.form.mes),
      saldoInicialBanco: Math.round(Number(this.form.saldoInicialBanco) * 100) / 100,
      saldoFinalExtracto: Math.round(Number(this.form.saldoFinalExtracto) * 100) / 100,
      observacion: this.form.observacion.trim() || null,
    });
  }
}
