import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../../core/services/sucursal-context.service';
import {
  ClienteListaDto,
  CrearVentaDto,
  VentaListaDto,
} from '../../../../../core/models/finanzas';
import {
  ClientesService,
  ErrorFinanzasService,
  VentasService,
} from '../../../../../core/services/finanzas';
import { AlmacenService } from '../../../../../core/services/maestros/almacen.service';
import { CatalogosService } from '../../../../../core/services/compras/catalogos.service';
import { AlmacenDto } from '../../../../../core/models/maestros/almacen';
import { ProductoCatalogo } from '../../../../../core/models/compras/catalogos';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';

@Component({
  selector: 'app-ventas-fase2',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './ventas-fase2.html',
})
export class VentasFase2 implements OnInit {
  private readonly ventasService = inject(VentasService);
  private readonly clientesService = inject(ClientesService);
  private readonly almacenService = inject(AlmacenService);
  private readonly catalogosService = inject(CatalogosService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cancelarVentas$ = new Subject<void>();
  private readonly cancelarAlmacenes$ = new Subject<void>();

  readonly claseBadge = obtenerClaseBadgeEstado;

  ventas: VentaListaDto[] = [];
  clientes: ClienteListaDto[] = [];
  almacenes: AlmacenDto[] = [];
  productos: ProductoCatalogo[] = [];

  mostrarFormulario = false;
  confirmandoRegistro = false;
  cargando = false;
  guardando = false;
  mensajeError = '';
  mensajeExito = '';

  almacenesCargados = false;
  almacenesError403 = false;
  errorCatalogoAlmacenes = '';
  productosCargados = false;
  productosError403 = false;
  errorCatalogoProductos = '';

  readonly formulario = this.fb.group({
    clienteId: [null as number | null, [Validators.required, Validators.min(1)]],
    almacenId: [null as number | null, [Validators.required, Validators.min(1)]],
    condicionPagoId: [1, [Validators.required, Validators.min(1)]],
    tipoComprobanteCodigo: ['FACTURA', [Validators.required]],
    serie: ['', [Validators.required, Validators.maxLength(10)]],
    numero: ['', [Validators.required, Validators.maxLength(20)]],
    monedaCodigo: ['PEN', [Validators.required]],
    esAnticipo: [false],
    observacion: [''],
    lineas: this.fb.array<FormGroup>([]),
  });

  get lineasFormArray(): FormArray<FormGroup> {
    return this.formulario.controls.lineas;
  }

  get subtotalEstimado(): number {
    return this.redondear2(
      this.lineasFormArray.controls.reduce((acc, g) => {
        const cant = Number(g.get('cantidad')?.value ?? 0);
        const precio = Number(g.get('precioUnitario')?.value ?? 0);
        const desc = Number(g.get('descuento')?.value ?? 0);
        return acc + Math.max(0, cant * precio - desc);
      }, 0),
    );
  }

  get impuestoEstimado(): number {
    return this.redondear2(
      this.lineasFormArray.controls.reduce((acc, g) => {
        const afecto = Boolean(g.get('afectoIgv')?.value);
        if (!afecto) return acc;
        const cant = Number(g.get('cantidad')?.value ?? 0);
        const precio = Number(g.get('precioUnitario')?.value ?? 0);
        const desc = Number(g.get('descuento')?.value ?? 0);
        const base = Math.max(0, cant * precio - desc);
        return acc + base * 0.18;
      }, 0),
    );
  }

  get totalEstimado(): number {
    return this.redondear2(this.subtotalEstimado + this.impuestoEstimado);
  }

  ngOnInit(): void {
    this.sucursalContext.registrarProtectorCambios(
      () => this.mostrarFormulario && this.formulario.dirty,
      this.destroyRef,
    );
    this.cargarCatalogosCorporativos();

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(
        tap(() => {
          this.ventas = [];
          this.almacenes = [];
          this.almacenesCargados = false;
          this.almacenesError403 = false;
          this.errorCatalogoAlmacenes = '';
          this.mostrarFormulario = false;
          this.confirmandoRegistro = false;
          this.mensajeError = '';
          this.cargando = true;
          this.cdr.markForCheck();
        }),
        switchMap((ctx) =>
          forkJoin({
            ventas: this.ventasService.listar(ctx.sucursalId).pipe(
              catchError((err) => {
                this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
                return of([] as VentaListaDto[]);
              }),
            ),
            almacenes: this.almacenService
              .listar({ sucursalId: ctx.sucursalId ?? undefined, soloActivos: true })
              .pipe(
                catchError((err) => {
                  this.almacenesCargados = true;
                  if (err?.status === 403) {
                    this.almacenesError403 = true;
                    this.errorCatalogoAlmacenes =
                      'Sin permiso (403) para consultar el catálogo de almacenes. Solicite autorización o revise su alcance territorial.';
                  } else {
                    this.almacenesError403 = false;
                    this.errorCatalogoAlmacenes = this.errorService.obtenerMensajeUsuario(err);
                  }
                  return of(null as AlmacenDto[] | null);
                }),
              ),
          }).pipe(
            finalize(() => {
              this.cargando = false;
              this.cdr.detectChanges();
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ ventas, almacenes }) => {
        this.ventas = Array.isArray(ventas) ? ventas : [];
        if (almacenes !== null) {
          this.almacenes = Array.isArray(almacenes) ? almacenes : [];
          this.almacenesCargados = true;
          this.almacenesError403 = false;
          this.errorCatalogoAlmacenes = '';
        }
        this.cdr.detectChanges();
      });
  }

  cargarVentas(): void {
    this.cancelarVentas$.next();
    this.cargando = true;
    this.mensajeError = '';
    this.ventas = [];
    const sucursalId = this.sucursalContext.sucursalConsultaEfectivaId();
    this.ventasService
      .listar(sucursalId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (lista) => {
          this.ventas = Array.isArray(lista) ? lista : [];
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  private cargarCatalogosCorporativos(): void {
    this.clientesService.listar().subscribe({
      next: (c) => {
        this.clientes = Array.isArray(c) ? c : [];
        this.cdr.detectChanges();
      },
      error: (err) => {
        if (!this.mensajeError && err?.status === 403) {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        }
      },
    });
    this.catalogosService.productos().subscribe({
      next: (p) => {
        this.productos = Array.isArray(p) ? p : [];
        this.productosCargados = true;
        this.productosError403 = false;
        this.errorCatalogoProductos = '';
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.productosCargados = true;
        this.productos = [];
        if (err?.status === 403) {
          this.productosError403 = true;
          this.errorCatalogoProductos =
            'Sin permiso (403) para consultar el catálogo de productos.';
        } else {
          this.productosError403 = false;
          this.errorCatalogoProductos = this.errorService.obtenerMensajeUsuario(err);
        }
        this.cdr.detectChanges();
      },
    });
  }

  abrirFormulario(): void {
    this.mostrarFormulario = true;
    this.confirmandoRegistro = false;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.lineasFormArray.clear();
    this.agregarLinea();
    this.cdr.markForCheck();
  }

  cancelarFormulario(): void {
    this.mostrarFormulario = false;
    this.confirmandoRegistro = false;
    this.cdr.markForCheck();
  }

  agregarLinea(): void {
    const grupo = this.fb.group({
      productoId: [null as number | null, [Validators.required, Validators.min(1)]],
      cantidad: [1, [Validators.required, Validators.min(0.0001)]],
      precioUnitario: [0, [Validators.required, Validators.min(0.01)]],
      descuento: [0, [Validators.min(0)]],
      afectoIgv: [true],
    });
    this.lineasFormArray.push(grupo);
  }

  eliminarLinea(index: number): void {
    if (this.lineasFormArray.length <= 1) return;
    this.lineasFormArray.removeAt(index);
  }

  tieneProductosDuplicados(): boolean {
    const ids = this.lineasFormArray.controls
      .map((g) => Number(g.get('productoId')?.value))
      .filter((id) => !isNaN(id) && id > 0);
    return new Set(ids).size !== ids.length;
  }

  solicitarConfirmacion(): void {
    this.mensajeError = '';
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.mensajeError = 'Complete todos los campos obligatorios de la venta y sus líneas.';
      return;
    }
    if (this.lineasFormArray.length === 0) {
      this.mensajeError = 'Debe agregar al menos una línea de producto.';
      return;
    }
    if (this.tieneProductosDuplicados()) {
      this.mensajeError = 'No se permiten productos repetidos en las líneas de la venta.';
      return;
    }
    this.confirmandoRegistro = true;
  }

  cancelarConfirmacion(): void {
    this.confirmandoRegistro = false;
  }

  confirmarYRegistrar(): void {
    if (this.guardando) return;
    if (this.formulario.invalid || this.lineasFormArray.length === 0 || this.tieneProductosDuplicados()) {
      this.confirmandoRegistro = false;
      return;
    }

    const raw = this.formulario.getRawValue();
    // Payload estrictamente contractual: no envía sucursalId, costoUnitario ni usuarioId
    const dto: CrearVentaDto = {
      clienteId: Number(raw.clienteId),
      almacenId: Number(raw.almacenId),
      condicionPagoId: Number(raw.condicionPagoId),
      tipoComprobanteCodigo: String(raw.tipoComprobanteCodigo || 'FACTURA'),
      serie: String(raw.serie || '').trim().toUpperCase(),
      numero: String(raw.numero || '').trim(),
      monedaCodigo: String(raw.monedaCodigo || 'PEN'),
      esAnticipo: Boolean(raw.esAnticipo),
      observacion: raw.observacion?.trim() || null,
      lineas: this.lineasFormArray.controls.map((g) => ({
        productoId: Number(g.get('productoId')?.value),
        cantidad: Number(g.get('cantidad')?.value),
        precioUnitario: Number(g.get('precioUnitario')?.value),
        descuento: Number(g.get('descuento')?.value ?? 0),
        afectoIgv: Boolean(g.get('afectoIgv')?.value),
      })),
    };

    this.guardando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.ventasService
      .crear(dto)
      .pipe(
        finalize(() => {
          this.guardando = false;
          this.confirmandoRegistro = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (ventaCreada) => {
          this.mensajeExito = `Venta ${ventaCreada.codigo} registrada correctamente (${ventaCreada.estado}).`;
          this.mostrarFormulario = false;
          this.cargarVentas();
          if (ventaCreada.ventaId > 0) {
            this.router.navigate(['/contabilidad/ventas-cxc/ventas', ventaCreada.ventaId]);
          }
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  private redondear2(val: number): number {
    return Math.round((val + Number.EPSILON) * 100) / 100;
  }
}
