import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { AuthService } from '../../../../core/services/auth';
import { ROLES_ESCRITURA_MAESTROS } from '../../../../core/config/acceso.config';
import { AlmacenService } from '../../../../core/services/maestros/almacen.service';
import { CatalogosService } from '../../../../core/services/compras/catalogos.service';
import { AlmacenDto, AlmacenGuardarDto } from '../../../../core/models/maestros/almacen';
import { SucursalCatalogo } from '../../../../core/models/compras/catalogos';
import { ErrorMaestro, clasificarError } from '../../errores-maestros';

type FiltroEstado = 'TODOS' | 'ACTIVOS' | 'INACTIVOS';
type FiltroSucursal = '' | 'SIN_SUCURSAL' | string;

/** Catálogo de referencia de tipos funcionales de almacén (no restringe valores históricos como CENTRAL o SUR). */
export const TIPOS_ALMACEN_REFERENCIA: readonly string[] = [
  'CEDI',
  'VENTA',
  'RESERVA',
  'RECEPCION',
  'MERMA',
  'CUARENTENA',
  'TRANSITO',
];

@Component({
  selector: 'app-almacenes',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './almacenes.html',
  styleUrls: ['../../maestros.css', './almacenes.css'],
})
export class Almacenes implements OnInit {
  private readonly almacenService = inject(AlmacenService);
  private readonly catalogosService = inject(CatalogosService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  /** Permiso visual. El Backend sigue siendo la autoridad (403). */
  readonly puedeEditar = computed(() => this.auth.tieneRol(...ROLES_ESCRITURA_MAESTROS));

  // ---------- Lista y catálogo ----------
  readonly almacenes = signal<AlmacenDto[]>([]);
  readonly sucursalesCatalogo = signal<SucursalCatalogo[]>([]);
  readonly cargando = signal(true);
  readonly errorLista = signal<string | null>(null);
  readonly mensajeExito = signal<string | null>(null);
  readonly errorCatalogo = signal<string | null>(null);

  // ---------- Filtros ----------
  readonly filtroTexto = signal('');
  readonly filtroSucursal = signal<FiltroSucursal>('');
  readonly filtroEstado = signal<FiltroEstado>('TODOS');

  readonly almacenesFiltrados = computed(() => {
    const texto = this.filtroTexto().trim().toLowerCase();
    const suc = this.filtroSucursal();
    const estado = this.filtroEstado();

    return this.almacenes().filter((a) => {
      const coincideTexto =
        !texto ||
        a.codigo.toLowerCase().includes(texto) ||
        a.nombre.toLowerCase().includes(texto) ||
        (a.sucursalNombre ?? '').toLowerCase().includes(texto) ||
        (a.sucursalCodigo ?? '').toLowerCase().includes(texto);

      const coincideSucursal =
        !suc
          ? true
          : suc === 'SIN_SUCURSAL'
            ? a.sucursalId === null
            : a.sucursalId === Number(suc);

      const coincideEstado =
        estado === 'TODOS' || (estado === 'ACTIVOS' ? a.activo : !a.activo);

      return coincideTexto && coincideSucursal && coincideEstado;
    });
  });

  // ---------- Modal crear / editar ----------
  readonly modalAbierto = signal(false);
  readonly cargandoEdicion = signal(false);
  readonly guardando = signal(false);
  readonly errorModal = signal<string | null>(null);
  readonly almacenEditando = signal<AlmacenDto | null>(null);
  readonly tipoAlmacenActual = signal<string>('');

  /** Conserva cualquier tipo histórico (CENTRAL, SUR, etc.) junto al catálogo de referencia. */
  readonly tiposAlmacenOpciones = computed(() => {
    const actual = this.tipoAlmacenActual().trim();
    if (actual && !TIPOS_ALMACEN_REFERENCIA.includes(actual)) {
      return [actual, ...TIPOS_ALMACEN_REFERENCIA];
    }
    return [...TIPOS_ALMACEN_REFERENCIA];
  });

  readonly almacenForm = this.fb.group({
    codigo: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(20)]),
    nombre: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100)]),
    tipoAlmacen: this.fb.nonNullable.control('', [Validators.maxLength(50)]),
    direccion: this.fb.nonNullable.control('', [Validators.maxLength(200)]),
    ubigeo: this.fb.nonNullable.control('', [Validators.maxLength(10)]),
    tiendaId: this.fb.control<number | null>(null, [Validators.min(1)]),
    capacidadTotalM3: this.fb.nonNullable.control(0, [Validators.min(0)]),
    activo: this.fb.nonNullable.control(true),
    sucursalId: this.fb.control<number | null>(null),
  });

  // ---------- Detalle ----------
  readonly detalleAbierto = signal(false);
  readonly detalleCargando = signal(false);
  readonly detalle = signal<AlmacenDto | null>(null);
  readonly errorDetalle = signal<string | null>(null);

  ngOnInit(): void {
    this.cargarCatalogoSucursales();
    this.cargarAlmacenes();
  }

  cargarCatalogoSucursales(): void {
    this.errorCatalogo.set(null);
    this.catalogosService.sucursales().subscribe({
      next: (lista) => {
        this.sucursalesCatalogo.set(Array.isArray(lista) ? lista : []);
      },
      error: (err) => {
        const error = clasificarError(err, 'No se pudo cargar el catálogo de sucursales.');
        this.errorCatalogo.set(error.mensaje);
        this.atenderSesion(error);
      },
    });
  }

  cargarAlmacenes(): void {
    this.cargando.set(true);
    this.errorLista.set(null);

    const suc = this.filtroSucursal();
    const sucursalIdParam =
      suc && suc !== 'SIN_SUCURSAL' && Number(suc) > 0 ? Number(suc) : undefined;

    this.almacenService.listar({ sucursalId: sucursalIdParam }).subscribe({
      next: (data) => {
        this.almacenes.set(Array.isArray(data) ? data : []);
        this.cargando.set(false);
      },
      error: (err) => {
        const error = clasificarError(err, 'No se pudieron consultar los almacenes.');
        this.errorLista.set(error.mensaje);
        this.cargando.set(false);
        this.atenderSesion(error);
      },
    });
  }

  // ---------- Filtros ----------
  cambiarTexto(valor: string): void { this.filtroTexto.set(valor); }
  cambiarEstado(valor: string): void { this.filtroEstado.set(valor as FiltroEstado); }

  cambiarFiltroSucursal(valor: string): void {
    this.filtroSucursal.set(valor);
    this.cargarAlmacenes();
  }

  limpiarFiltros(): void {
    const recargar = this.filtroSucursal() !== '' && this.filtroSucursal() !== 'SIN_SUCURSAL';
    this.filtroTexto.set('');
    this.filtroSucursal.set('');
    this.filtroEstado.set('TODOS');
    if (recargar) {
      this.cargarAlmacenes();
    }
  }

  // ---------- Crear / editar ----------
  abrirNuevo(): void {
    if (!this.puedeEditar()) return;
    this.almacenEditando.set(null);
    this.tipoAlmacenActual.set('');
    this.errorModal.set(null);
    this.almacenForm.reset({
      codigo: '',
      nombre: '',
      tipoAlmacen: '',
      direccion: '',
      ubigeo: '',
      tiendaId: null,
      capacidadTotalM3: 0,
      activo: true,
      sucursalId: null,
    });
    this.modalAbierto.set(true);
    if (this.sucursalesCatalogo().length === 0) {
      this.cargarCatalogoSucursales();
    }
  }

  abrirEditar(item: AlmacenDto): void {
    if (!this.puedeEditar()) return;
    this.errorModal.set(null);
    this.almacenEditando.set(null);
    this.modalAbierto.set(true);
    this.cargandoEdicion.set(true);

    if (this.sucursalesCatalogo().length === 0) {
      this.cargarCatalogoSucursales();
    }

    this.almacenService.obtener(item.id).subscribe({
      next: (almacen) => {
        this.aplicarEnFormulario(almacen);
        this.cargandoEdicion.set(false);
      },
      error: (err) => {
        const error = clasificarError(err, 'No se pudo cargar el almacén.');
        this.errorModal.set(error.mensaje);
        this.cargandoEdicion.set(false);
        this.atenderSesion(error);
      },
    });
  }

  cerrarModal(): void {
    if (this.guardando()) return;
    this.modalAbierto.set(false);
    this.almacenEditando.set(null);
    this.errorModal.set(null);
  }

  guardarAlmacen(): void {
    if (this.guardando()) return;
    if (this.almacenForm.invalid) {
      this.almacenForm.markAllAsTouched();
      return;
    }

    const editando = this.almacenEditando();
    const payload = this.construirPayload();
    this.guardando.set(true);
    this.errorModal.set(null);

    const peticion = editando
      ? this.almacenService.actualizar(editando.id, payload)
      : this.almacenService.crear(payload);

    peticion.subscribe({
      next: (resultado) => {
        this.guardando.set(false);
        this.modalAbierto.set(false);
        this.almacenEditando.set(null);
        this.mensajeExito.set(
          editando
            ? `Almacén ${resultado.codigo} actualizado correctamente.`
            : `Almacén ${resultado.codigo} registrado correctamente.`,
        );
        this.cargarAlmacenes();
      },
      error: (err) => {
        this.guardando.set(false);
        const error = clasificarError(
          err,
          editando ? 'No fue posible actualizar el almacén.' : 'No fue posible registrar el almacén.',
        );
        this.errorModal.set(error.mensaje);
        this.atenderSesion(error);
      },
    });
  }

  private aplicarEnFormulario(almacen: AlmacenDto): void {
    this.almacenEditando.set(almacen);
    this.tipoAlmacenActual.set(almacen.tipoAlmacen ?? '');
    this.almacenForm.reset({
      codigo: almacen.codigo,
      nombre: almacen.nombre,
      tipoAlmacen: almacen.tipoAlmacen ?? '',
      direccion: almacen.direccion ?? '',
      ubigeo: almacen.ubigeo ?? '',
      tiendaId: almacen.tiendaId,
      capacidadTotalM3: almacen.capacidadTotalM3 ?? 0,
      activo: almacen.activo,
      sucursalId: idONulo(almacen.sucursalId),
    });
  }

  private construirPayload(): AlmacenGuardarDto {
    const v = this.almacenForm.getRawValue();
    return {
      codigo: v.codigo.trim(),
      nombre: v.nombre.trim(),
      tipoAlmacen: v.tipoAlmacen.trim(),
      direccion: v.direccion.trim(),
      ubigeo: v.ubigeo.trim(),
      tiendaId: idONulo(v.tiendaId),
      sucursalId: idONulo(v.sucursalId),
      capacidadTotalM3: Number(v.capacidadTotalM3 ?? 0),
      activo: v.activo,
    };
  }

  // ---------- Detalle ----------
  verDetalle(item: AlmacenDto): void {
    this.detalleAbierto.set(true);
    this.detalleCargando.set(true);
    this.detalle.set(null);
    this.errorDetalle.set(null);
    this.almacenService.obtener(item.id).subscribe({
      next: (almacen) => {
        this.detalle.set(almacen);
        this.detalleCargando.set(false);
      },
      error: (err) => {
        const error = clasificarError(err, 'No se pudo consultar el almacén.');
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

  // ---------- Utilidades ----------
  sucursalEtiqueta(item: AlmacenDto): string {
    if (item.sucursalId === null || (!item.sucursalNombre && !item.sucursalCodigo)) {
      return 'Sin sucursal asignada';
    }
    return item.sucursalNombre ?? item.sucursalCodigo ?? 'Sin sucursal asignada';
  }

  tieneSucursal(item: AlmacenDto): boolean {
    return item.sucursalId !== null && (!!item.sucursalNombre || !!item.sucursalCodigo);
  }

  campoInvalido(nombre: string): boolean {
    const control = this.almacenForm.get(nombre);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  private atenderSesion(error: ErrorMaestro): void {
    if (error.tipo !== 'sesion') return;
    this.auth.salir().subscribe(() => this.router.navigate(['/']));
  }
}

function idONulo(valor: number | string | null | undefined): number | null {
  if (valor === null || valor === undefined || valor === '') return null;
  const numero = Number(valor);
  return !Number.isInteger(numero) || numero <= 0 ? null : numero;
}
