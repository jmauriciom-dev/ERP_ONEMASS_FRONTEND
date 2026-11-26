import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LineaExtractoEntradaDto,
  RegistrarLineasExtractoDto,
} from '../../../../../../../core/models/finanzas';
import { FormatoMonedaPipe } from '../../../../../../../shared/pipes/formato-moneda.pipe';
import {
  plantillaCsvExtracto,
  ResultadoValidacionCsvExtracto,
  validarArchivoCsvExtracto,
  validarEstructuraCsvExtracto,
  validarLineaManualExtracto,
} from '../../../../../../../shared/utils/conciliacion-bancaria.util';
import { descargarBlobCsv } from '../../../../../../../shared/utils/finanzas-fase2.util';
import { fechaHoyIso } from '../../../../../../../shared/utils/finanzas-fase3.util';

@Component({
  selector: 'app-conciliacion-importacion-lineas',
  standalone: true,
  imports: [CommonModule, FormsModule, FormatoMonedaPipe],
  templateUrl: './conciliacion-importacion-lineas.html',
})
export class ConciliacionImportacionLineas {
  private readonly cdr = inject(ChangeDetectorRef);

  @Input() monedaCodigo = 'PEN';
  @Input() bloqueada = false;
  @Input() procesando = false;

  @Output() registrarManual = new EventEmitter<RegistrarLineasExtractoDto>();
  @Output() importarArchivo = new EventEmitter<{ archivo: File; tieneEncabezado: boolean }>();

  modo: 'manual' | 'csv' = 'manual';

  lineasManual: LineaExtractoEntradaDto[] = [this.lineaVacia()];
  confirmandoManual = false;

  archivoSeleccionado: File | null = null;
  contenidoCsvLeido = '';
  tieneEncabezado = true;
  errorArchivo = '';
  resultadoValidacionCsv: ResultadoValidacionCsvExtracto | null = null;
  confirmandoCsv = false;

  get totalCargoManual(): number {
    return Math.round(this.lineasManual.reduce((acc, l) => acc + (Number(l.cargo) || 0), 0) * 100) / 100;
  }

  get totalAbonoManual(): number {
    return Math.round(this.lineasManual.reduce((acc, l) => acc + (Number(l.abono) || 0), 0) * 100) / 100;
  }

  get errorManual(): string | null {
    if (this.lineasManual.length === 0) return 'Agrega al menos una línea del extracto.';
    for (let i = 0; i < this.lineasManual.length; i++) {
      const err = validarLineaManualExtracto(this.lineasManual[i], i + 1);
      if (err) return err;
    }
    return null;
  }

  get puedeEnviarManual(): boolean {
    return !this.bloqueada && !this.procesando && !this.errorManual;
  }

  get puedeEnviarCsv(): boolean {
    return Boolean(
      !this.bloqueada &&
        !this.procesando &&
        this.archivoSeleccionado &&
        !this.errorArchivo &&
        this.resultadoValidacionCsv?.valido,
    );
  }

  agregarFila(): void {
    if (this.bloqueada) return;
    this.lineasManual = [...this.lineasManual, this.lineaVacia()];
  }

  quitarFila(idx: number): void {
    if (this.bloqueada || this.lineasManual.length <= 1) return;
    this.lineasManual = this.lineasManual.filter((_, i) => i !== idx);
  }

  enviarManual(): void {
    if (!this.puedeEnviarManual) return;
    this.confirmandoManual = false;
    const lineas: LineaExtractoEntradaDto[] = this.lineasManual.map((l) => ({
      fecha: l.fecha.trim(),
      referencia: l.referencia.trim(),
      descripcion: l.descripcion.trim(),
      cargo: Math.round(Number(l.cargo || 0) * 100) / 100,
      abono: Math.round(Number(l.abono || 0) * 100) / 100,
    }));
    this.registrarManual.emit({ lineas });
    this.lineasManual = [this.lineaVacia()];
  }

  descargarPlantilla(): void {
    const contenido = `\uFEFF${plantillaCsvExtracto()}`;
    const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
    descargarBlobCsv(blob, 'plantilla-extracto-bancario.csv');
  }

  alSeleccionarArchivo(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.confirmandoCsv = false;
    this.errorArchivo = '';
    this.resultadoValidacionCsv = null;
    this.contenidoCsvLeido = '';
    this.archivoSeleccionado = file;

    if (!file) return;

    const validacionArchivo = validarArchivoCsvExtracto({ name: file.name, size: file.size });
    if (!validacionArchivo.valido) {
      this.errorArchivo = validacionArchivo.error ?? 'Archivo CSV inválido.';
      this.archivoSeleccionado = null;
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      this.contenidoCsvLeido = typeof reader.result === 'string' ? reader.result : '';
      this.revalidarContenidoCsv();
      this.cdr.detectChanges();
    };
    reader.onerror = () => {
      this.errorArchivo = 'No fue posible leer el archivo CSV seleccionado.';
      this.archivoSeleccionado = null;
      this.cdr.detectChanges();
    };
    reader.readAsText(file, 'UTF-8');
  }

  revalidarContenidoCsv(): void {
    if (!this.contenidoCsvLeido) {
      this.resultadoValidacionCsv = null;
      return;
    }
    this.resultadoValidacionCsv = validarEstructuraCsvExtracto(
      this.contenidoCsvLeido,
      this.tieneEncabezado,
    );
  }

  limpiarCsv(): void {
    this.archivoSeleccionado = null;
    this.contenidoCsvLeido = '';
    this.errorArchivo = '';
    this.resultadoValidacionCsv = null;
    this.confirmandoCsv = false;
  }

  enviarCsv(): void {
    if (!this.puedeEnviarCsv || !this.archivoSeleccionado) return;
    const archivo = this.archivoSeleccionado;
    const tieneEncabezado = this.tieneEncabezado;
    this.limpiarCsv();
    this.importarArchivo.emit({ archivo, tieneEncabezado });
  }

  private lineaVacia(): LineaExtractoEntradaDto {
    return {
      fecha: fechaHoyIso(),
      referencia: '',
      descripcion: '',
      cargo: 0,
      abono: 0,
    };
  }
}
