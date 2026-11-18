import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { AuthService } from '../../../../core/services/auth';
import { ROLES_ESCRITURA_MAESTROS } from '../../../../core/config/acceso.config';
import { SucursalService } from '../../../../core/services/maestros/sucursal.service';
import {
  ActualizarSucursalDto,
  CrearSucursalDto,
  SucursalDetalleDto,
  SucursalListaDto,
  TIPOS_SUCURSAL,
  TipoSucursal,
} from '../../../../core/models/maestros/sucursal';
import { ErrorMaestro, clasificarError } from '../../errores-maestros';

type FiltroEstado = 'TODOS' | 'ACTIVAS' | 'INACTIVAS';

@Component({
  selector: 'app-sucursales',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './sucursales.html',
  styleUrls: ['../../maestros.css', './sucursales.css'],
})
export class Sucursales implements OnInit {
  private readonly sucursalService = inject(SucursalService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly tipos = TIPOS_SUCURSAL;

  /** Permiso visual. El Backend sigue siendo la autoridad (403). */
  readonly puedeEditar = computed(() => this.auth.tieneRol(...ROLES_ESCRITURA_MAESTROS));

  // ---------- Lista ----------
  readonly sucursales = signal<SucursalListaDto[]>([]);
  readonly cargando = signal(true);
  readonly errorLista = signal<string | null>(null);
  readonly mensajeExito = signal<string | null>(null);
  readonly mensajeAccion = signal<string | null>(null);
  readonly procesandoId = signal<number | null>(null);

  // ---------- Filtros ----------
  readonly filtroTexto = signal('');
  readonly filtroTipo = signal<TipoSucursal | ''>('');
  readonly filtroEstado = signal<FiltroEstado>('TODOS');
  readonly incluirDeshabilitadas = signal(false);

  readonly sucursalesFiltradas = computed(() => {
    const texto = this.filtroTexto().trim().toLowerCase();
    const tipo = this.filtroTipo();
    const estado = this.filtroEstado();
    return this.sucursales().filter((s) =>
      (!texto || s.codigo.toLowerCase().includes(texto) || s.nombre.toLowerCase().includes(texto)) &&
      (!tipo || s.tipoSucursal === tipo) &&
      (estado === 'TODOS' || (estado === 'ACTIVAS' ? s.activo : !s.activo)));
  });

  // ---------- Modal crear / editar ----------
  readonly modalAbierto = signal(false);
  readonly cargandoEdicion = signal(false);
  readonly guardando = signal(false);
  readonly errorModal = signal<string | null>(null);
  /** Detalle vigente en edición: conserva el RowVersion que se enviará en el PUT. */
  readonly sucursalEditando = signal<SucursalDetalleDto | null>(null);

  readonly sucursalForm = this.fb.group({
    codigo: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(20)]),
    nombre: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(120)]),
    tipoSucursal: this.fb.nonNullable.control<TipoSucursal | ''>('', [Validators.required]),
    codigoEstablecimientoSunat: this.fb.nonNullable.control('', [Validators.maxLength(10)]),
    direccion: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(200)]),
    ubigeo: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(10)]),
    telefono: this.fb.nonNullable.control('', [Validators.maxLength(30)]),
    centroCostoId: this.fb.control<number | null>(null, [Validators.min(1)]),
    activo: this.fb.nonNullable.control(true),
  });

  // ---------- Detalle ----------
  readonly detalleAbierto = signal(false);
  readonly detalleCargando = signal(false);
  readonly detalle = signal<SucursalDetalleDto | null>(null);
  readonly errorDetalle = signal<string | null>(null);

  ngOnInit(): void {
    this.cargarSucursales();
  }

  cargarSucursales(): void {
    this.cargando.set(true);
    this.errorLista.set(null);
    this.sucursalService.listar({ incluirDeshabilitadas: this.incluirDeshabilitadas() }).subscribe({
      next: (data) => {
        this.sucursales.set(Array.isArray(data) ? data : []);
        this.cargando.set(false);
      },
      error: (err) => {
        const error = clasificarError(err, 'No se pudieron consultar las sucursales.');
        this.errorLista.set(error.mensaje);
        this.cargando.set(false);
        this.atenderSesion(error);
      },
    });
  }

  // ---------- Filtros ----------
  cambiarTexto(valor: string): void { this.filtroTexto.set(valor); }
  cambiarTipo(valor: string): void { this.filtroTipo.set(valor as TipoSucursal | ''); }
  cambiarEstado(valor: string): void { this.filtroEstado.set(valor as FiltroEstado); }
  cambiarIncluirDeshabilitadas(valor: boolean): void {
    this.incluirDeshabilitadas.set(valor);
    this.cargarSucursales();
  }
  limpiarFiltros(): void {
    this.filtroTexto.set('');
    this.filtroTipo.set('');
    this.filtroEstado.set('TODOS');
    if (this.incluirDeshabilitadas()) {
      this.incluirDeshabilitadas.set(false);
      this.cargarSucursales();
    }
  }

  // ---------- Crear / editar ----------
  abrirNueva(): void {
    if (!this.puedeEditar()) return;
    this.sucursalEditando.set(null);
    this.errorModal.set(null);
    this.sucursalForm.reset({
      codigo: '', nombre: '', tipoSucursal: '', codigoEstablecimientoSunat: '',
      direccion: '', ubigeo: '', telefono: '', centroCostoId: null, activo: true,
    });
    this.modalAbierto.set(true);
  }

  /** Carga el detalle vigente para editar con el RowVersion actual. */
  abrirEditar(item: SucursalListaDto): void {
    if (!this.puedeEditar()) return;
    this.errorModal.set(null);
    this.sucursalEditando.set(null);
    this.modalAbierto.set(true);
    this.cargandoEdicion.set(true);
    this.sucursalService.obtener(item.id).subscribe({
      next: (detalle) => {
        this.aplicarDetalleEnFormulario(detalle);
        this.cargandoEdicion.set(false);
      },
      error: (err) => {
        const error = clasificarError(err, 'No se pudo cargar la sucursal.');
        this.errorModal.set(error.mensaje);
        this.cargandoEdicion.set(false);
        this.atenderSesion(error);
      },
    });
  }

  cerrarModal(): void {
    if (this.guardando()) return;
    this.modalAbierto.set(false);
    this.sucursalEditando.set(null);
    this.errorModal.set(null);
  }

  guardarSucursal(): void {
    if (this.guardando()) return;
    if (this.sucursalForm.invalid) {
      this.sucursalForm.markAllAsTouched();
      return;
    }

    const editando = this.sucursalEditando();
    this.guardando.set(true);
    this.errorModal.set(null);

    const peticion = editando
      ? this.sucursalService.actualizar(editando.id, this.construirActualizacion(editando.rowVersion))
      : this.sucursalService.crear(this.construirCreacion());

    peticion.subscribe({
      next: (resultado) => {
        this.guardando.set(false);
        this.modalAbierto.set(false);
        this.sucursalEditando.set(null);
        this.mensajeExito.set(editando
          ? `Sucursal ${resultado.codigo} actualizada correctamente.`
          : `Sucursal ${resultado.codigo} registrada correctamente.`);
        this.cargarSucursales();
      },
      error: (err) => {
        this.guardando.set(false);
        const error = clasificarError(err, editando
          ? 'No fue posible actualizar la sucursal.'
          : 'No fue posible registrar la sucursal.');
        this.errorModal.set(error.mensaje);
        this.atenderSesion(error);
        if (error.tipo === 'concurrencia' && editando) {
          this.recargarTrasConflicto(editando.id);
        }
      },
    });
  }

  /** Conflicto de RowVersion: recarga el registro vigente, no reintenta ni sobrescribe. */
  private recargarTrasConflicto(id: number): void {
    this.cargandoEdicion.set(true);
    this.sucursalService.obtener(id).subscribe({
      next: (detalle) => {
        this.aplicarDetalleEnFormulario(detalle);
        this.cargandoEdicion.set(false);
        this.cargarSucursales();
      },
      error: (err) => {
        this.cargandoEdicion.set(false);
        this.atenderSesion(clasificarError(err, 'No se pudo recargar la sucursal.'));
      },
    });
  }

  private aplicarDetalleEnFormulario(detalle: SucursalDetalleDto): void {
    this.sucursalEditando.set(detalle);
    this.sucursalForm.reset({
      codigo: detalle.codigo,
      nombre: detalle.nombre,
      tipoSucursal: detalle.tipoSucursal,
      codigoEstablecimientoSunat: detalle.codigoEstablecimientoSunat ?? '',
      direccion: detalle.direccion,
      ubigeo: detalle.ubigeo,
      telefono: detalle.telefono ?? '',
      centroCostoId: detalle.centroCostoId,
      activo: detalle.activo,
    });
  }

  private construirCreacion(): CrearSucursalDto {
    const v = this.sucursalForm.getRawValue();
    return {
      codigo: v.codigo.trim(),
      nombre: v.nombre.trim(),
      tipoSucursal: v.tipoSucursal as TipoSucursal,
      codigoEstablecimientoSunat: textoONulo(v.codigoEstablecimientoSunat),
      direccion: v.direccion.trim(),
      ubigeo: v.ubigeo.trim(),
      telefono: textoONulo(v.telefono),
      centroCostoId: idONulo(v.centroCostoId),
      activo: v.activo,
    };
  }

  private construirActualizacion(rowVersion: string): ActualizarSucursalDto {
    return { ...this.construirCreacion(), rowVersion };
  }

  // ---------- Detalle ----------
  verDetalle(item: SucursalListaDto): void {
    this.detalleAbierto.set(true);
    this.detalleCargando.set(true);
    this.detalle.set(null);
    this.errorDetalle.set(null);
    this.sucursalService.obtener(item.id).subscribe({
      next: (detalle) => {
        this.detalle.set({ ...detalle, almacenes: Array.isArray(detalle.almacenes) ? detalle.almacenes : [] });
        this.detalleCargando.set(false);
      },
      error: (err) => {
        const error = clasificarError(err, 'No se pudo consultar la sucursal.');
        this.errorDetalle.set(error.mensaje);
        this.detalleCargando.set(false);
        this.atenderSesion(error);
      },
    });
  }

  cerrarDetalle(): void {
    this.detalleAbierto.set(false);
    this.detalle.set(null);
  }

  // ---------- Deshabilitar ----------
  deshabilitar(item: SucursalListaDto): void {
    if (!this.puedeEditar() || this.procesandoId() !== null) return;
    const confirmado = window.confirm(
      `¿Deshabilitar la sucursal ${item.codigo} - ${item.nombre}?\n\n` +
      'No se puede deshabilitar una sucursal con almacenes activos vinculados.');
    if (!confirmado) return;

    this.procesandoId.set(item.id);
    this.mensajeAccion.set(null);
    this.mensajeExito.set(null);
    this.sucursalService.deshabilitar(item.id, item.rowVersion).subscribe({
      next: (respuesta) => {
        this.procesandoId.set(null);
        this.mensajeExito.set(respuesta?.mensaje ?? 'Sucursal deshabilitada correctamente.');
        this.cargarSucursales();
      },
      error: (err) => {
        this.procesandoId.set(null);
        const error = clasificarError(err, 'No fue posible deshabilitar la sucursal.');
        this.mensajeAccion.set(error.mensaje);
        this.atenderSesion(error);
        if (error.tipo === 'concurrencia') this.cargarSucursales();
      },
    });
  }

  // ---------- Utilidades de vista ----------
  estadoTexto(s: { activo: boolean; habilitado: boolean }): string {
    if (!s.habilitado) return 'Deshabilitada';
    return s.activo ? 'Activa' : 'Inactiva';
  }

  estadoClase(s: { activo: boolean; habilitado: boolean }): string {
    if (!s.habilitado) return 'badge-inactivo';
    return s.activo ? 'badge-activo' : 'badge-advertencia';
  }

  centroCostoTexto(s: { centroCostoCodigo: string | null; centroCostoNombre: string | null }): string {
    if (!s.centroCostoCodigo && !s.centroCostoNombre) return '-';
    return [s.centroCostoCodigo, s.centroCostoNombre].filter(Boolean).join(' - ');
  }

  campoInvalido(nombre: string): boolean {
    const control = this.sucursalForm.get(nombre);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  /** 401: usa el flujo existente de AuthService (salir limpia la sesión) y vuelve al login. */
  private atenderSesion(error: ErrorMaestro): void {
    if (error.tipo !== 'sesion') return;
    this.auth.salir().subscribe(() => this.router.navigate(['/']));
  }
}

function textoONulo(valor: string | null | undefined): string | null {
  const limpio = (valor ?? '').trim();
  return limpio ? limpio : null;
}

function idONulo(valor: number | string | null | undefined): number | null {
  const numero = Number(valor);
  return valor === null || valor === undefined || valor === '' || !Number.isInteger(numero) || numero <= 0
    ? null
    : numero;
}
