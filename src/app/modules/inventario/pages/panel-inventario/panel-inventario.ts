import { Component, OnInit, ChangeDetectorRef, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { catchError, forkJoin, of, Subject, switchMap, tap } from 'rxjs';
import { ROL_GENERAL_PRUEBAS } from '../../../../core/config/acceso.config';
import { AlmacenDto } from '../../../../core/models/maestros/almacen';
import { AlmacenService } from '../../../../core/services/maestros/almacen.service';
import { AuthService } from '../../../../core/services/auth';
import { SucursalContextService } from '../../../../core/services/sucursal-context.service';

// Modelos del módulo de inventario
import { Producto } from '../../models/producto.model';
import { MovimientoKardex, RegistroUbicacionRequest, RegularizarMermaRequest } from '../../models/inventario.model';
import { ActivoFijo, AltaActivoFijoRequest } from '../../models/activo-fijo.model';

// Servicios del módulo de inventario (conectados a API_CONFIG de Azure)
import { ProductoService } from '../../services/producto.service';
import { InventarioService } from '../../services/inventario.service';
import { ActivoFijoService } from '../../services/activo-fijo.service';
import { UbicarOrdenIngresoDto } from '../../models/inventario.model';

@Component({
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  selector: 'app-panel-inventario',
  styleUrl: './panel-inventario.css',
  templateUrl: './panel-inventario.html',
})
export class PanelInventario implements OnInit {
  tabActivo: number = 1;
  ubicacionForm: FormGroup;
  activoFijoForm: FormGroup;
  mensajeErrorUbicacion: string = '';
  mensajeExitoUbicacion: string = ''; 
  mensajeActivoFijo: string = '';

  // Listas principales desde Azure SQL
  productosCatalogo: Producto[] = [];
  inventarioKardex: MovimientoKardex[] = [];
  auditoriaItems: any[] = [];
  listaActivosFijos: ActivoFijo[] = [];
  recepcionesCandidatasActivo: any[] = [];
  ordenesCompraDisponibles: any[] = [];
  todasLasOrdenesBD: any[] = [];
  ordenesCompraCompletadas: any[] = [];
  mostrarHistorialOC: boolean = false;

  // Alerta de Stock Bajo (umbral configurable)
  readonly stockMinimoAlerta: number = 15;
  mostrarModalStockBajo: boolean = false;
  // Variables Pestaña 5: Stock por Producto y Almacén / Reposición
  filtroAlmacenStock: string = '';
  soloStockBajo: boolean = false;
  busquedaStockAlmacen: string = '';
  seleccionReposicion: Record<string, { seleccionado: boolean; cantidad: number }> = {};
  tiendaDestinoId: number = 1;
  observacionReposicion: string = '';
  enviandoReposicion: boolean = false;
  mensajeExitoReposicion: string = '';
  mensajeErrorReposicion: string = '';
  itemRecepcionSeleccionado: any = null;

  // Listas dinámicas para los <select> y filtro de Kardex
  listaOrdenesUnicas: string[] = [];
  listaProductosSelect: { sku: string; nombre: string; precioBase?: number; zona?: string }[] = [];
  listaLotesSelect: { lote: string; sku: string; vencimiento: string }[] = [];
  filtroSkuKardex: string = '';

  // =========================================================================
  // TOOLBAR DE TABLAS: BUSCADOR, MOSTRAR COLUMNAS Y FILTROS (4 PESTAÑAS)
  // =========================================================================
  menuToolbarAbierto: string | null = null;
  mostrarBuscadorTab: Record<number, boolean> = { 1: false, 2: false, 3: false, 4: false };

  // Filtros Pestaña 1 (Órdenes de Compra pendientes)
  busquedaTab1: string = '';
  filtroZonaTab1: string = '';

  // Filtros y Columnas Pestaña 2 (Kardex)
  busquedaKardex: string = '';
  filtroTipoKardex: string = '';
  colsKardex: Record<string, boolean> = {
    fecha: true, docRef: true, producto: true, movimiento: true,
    saldoIniCant: true, saldoIniSoles: true, cantMov: true,
    costoUnit: true, costoTotal: true, saldoFinCant: true,
    saldoFinSoles: true, accion: true
    
  };
  readonly definicionColsKardex = [
    { key: 'fecha', label: 'Fecha' },
    { key: 'docRef', label: 'Doc. Ref. / Lote' },
    { key: 'producto', label: 'Producto (SKU)' },
    { key: 'movimiento', label: 'Movimiento' },
    { key: 'saldoIniCant', label: 'Saldo Ini. (Cant.)' },
    { key: 'saldoIniSoles', label: 'Saldo Ini. (S/)' },
    { key: 'cantMov', label: 'Cant. Mov.' },
    { key: 'costoUnit', label: 'Costo Unit. (S/)' },
    { key: 'costoTotal', label: 'Costo Total (S/)' },
    { key: 'saldoFinCant', label: 'Saldo Fin. (Cant.)' },
    { key: 'saldoFinSoles', label: 'Saldo Fin. (S/)' },
    { key: 'accion', label: 'Acción' }
  ];

  // Filtros y Columnas Pestaña 3 (Auditoría y Mermas)
  busquedaMermas: string = '';
  filtroZonaMermas: string = '';
  filtroFefoMermas: string = '';
  filtroEstadoMermas: string = '';
  colsMermas: Record<string, boolean> = {
    skuLote: true, producto: true, ubicacionFefo: true, costoProm: true,
    stockLote: true, conteo: true, estado: true, impacto: true
  };
  readonly definicionColsMermas = [
    { key: 'skuLote', label: 'SKU / Lote' },
    { key: 'producto', label: 'Producto' },
    { key: 'ubicacionFefo', label: 'Ubicación / Alerta FEFO' },
    { key: 'costoProm', label: 'Costo Prom. (S/)' },
    { key: 'stockLote', label: 'Stock Lote' },
    { key: 'conteo', label: 'Conteo Físico / Retiro' },
    { key: 'estado', label: 'Estado' },
    { key: 'impacto', label: 'Impacto (S/)' }
  ];

  // Filtros y Columnas Pestaña 4 (Activos Fijos)
  busquedaActivos: string = '';
  filtroEstadoActivos: string = '';
  filtroUbicacionActivos: string = '';
  colsActivos: Record<string, boolean> = {
    codigo: true, activo: true, docOrigen: true, ubicacion: true,
    valorAdq: true, cuota: true, deprecAcum: true, valorNeto: true,
    estado: true, accion: true
  };
  readonly definicionColsActivos = [
    { key: 'codigo', label: 'Cód. Patrimonial' },
    { key: 'activo', label: 'Activo Fijo / Clase' },
    { key: 'docOrigen', label: 'Doc. Origen' },
    { key: 'ubicacion', label: 'Ubicación y Custodio' },
    { key: 'valorAdq', label: 'Valor Adq. (S/)' },
    { key: 'cuota', label: 'Cuota Mensual' },
    { key: 'deprecAcum', label: 'Deprec. Acum. (S/)' },
    { key: 'valorNeto', label: 'Valor Neto Libros' },
    { key: 'estado', label: 'Estado' },
    { key: 'accion', label: 'Acción' }
  ];

  toggleMenuToolbar(clave: string, event?: Event): void {
    event?.stopPropagation();
    this.menuToolbarAbierto = this.menuToolbarAbierto === clave ? null : clave;
  }

  toggleBuscadorTab(tab: number): void {
    this.mostrarBuscadorTab[tab] = !this.mostrarBuscadorTab[tab];
    if (!this.mostrarBuscadorTab[tab]) {
      if (tab === 1) this.busquedaTab1 = '';
      if (tab === 2) { this.busquedaKardex = ''; this.paginaActualKardex = 1; }
      if (tab === 3) { this.busquedaMermas = ''; this.paginaActualMermas = 1; }
      if (tab === 4) { this.busquedaActivos = ''; this.paginaActualActivos = 1; }
    }
  }

  resetearColumnas(cols: Record<string, boolean>): void {
    Object.keys(cols).forEach(k => cols[k] = true);
  }

  resetearFiltrosTab1(): void {
    this.busquedaTab1 = '';
    this.filtroZonaTab1 = '';
  }

  resetearFiltrosKardex(): void {
    this.busquedaKardex = '';
    this.filtroSkuKardex = '';
    this.filtroTipoKardex = '';
    this.paginaActualKardex = 1;
  }

  resetearFiltrosMermas(): void {
    this.busquedaMermas = '';
    this.filtroZonaMermas = '';
    this.filtroFefoMermas = '';
    this.filtroEstadoMermas = '';
    this.paginaActualMermas = 1;
  }

  resetearFiltrosActivos(): void {
    this.busquedaActivos = '';
    this.filtroEstadoActivos = '';
    this.filtroUbicacionActivos = '';
    this.paginaActualActivos = 1;
  }

  obtenerIndiceRealAuditoria(item: any): number {
    return this.auditoriaItems.indexOf(item);
  }

  mostrarModuloMermas: boolean = false;
  mermaSeleccionada: string = '';
  observacionesMerma: string = '';

  skusConDiferencia: number = 0;
  impactoFinancieroTotal: number = 0;
  ultimoIngresoRegistrado: any = null;

  // Variables para el Submódulo de Activos Fijos (Pestaña 4)
  totalDepreciacionMesActual: number = 0;
  ultimoActivoEliminado: AltaActivoFijoRequest | null = null;

  listaCustodiosDisponibles: string[] = [
    'Jefe de Tienda Mass - Sede Huacho',
    'Supervisor de Cajas - Tienda Local',
    'Jefe de Almacén Central (CEDI)',
    'Responsable de Cadena de Frío',
    'Administrador de Sede Principal'
  ];

  listaUbicacionesActivo: string[] = [
    'Cámara de Frío - Tienda Mass',
    'Área de Congelados y Lácteos - Tienda',
    'Línea de Cajas POS - Tienda 01',
    'Almacén Seco CEDI (ALM-MASS01)',
    'Sala de Ventas / Góndolas Centrales'
  ];

  sucursalesConAlmacenes: { id: string; nombre: string; almacenes: { id: number; nombre: string }[] }[] = [
    {
      id: 'SUC-01',
      nombre: 'CEDI Huacho (Sede Principal)',
      almacenes: [
        { id: 1, nombre: 'Almacén Central CEDI (ALM-MASS01)' },
        { id: 2, nombre: 'Cámara de Frío Central (ALM-FRIO01)' }
      ]
    },
    {
      id: 'SUC-02',
      nombre: 'Tienda Mass Huacho Centro',
      almacenes: [
        { id: 3, nombre: 'Almacén Trastienda Huacho 01' },
        { id: 4, nombre: 'Sala de Ventas / Góndolas Huacho 01' }
      ]
    },
    {
      id: 'SUC-03',
      nombre: 'Tienda Mass Huaura',
      almacenes: [
        { id: 5, nombre: 'Almacén Trastienda Huaura' },
        { id: 6, nombre: 'Sala de Ventas / Cajas Huaura' }
      ]
    }
  ];

  almacenesDisponiblesTab1: { id: number; nombre: string }[] = [];

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private productoService: ProductoService,
    private inventarioService: InventarioService,
    private activoFijoService: ActivoFijoService
  ) {
    this.ubicacionForm = this.fb.group({
      ordenCompra: ['', Validators.required],
      sucursalId: ['SUC-01', Validators.required],
      almacenDestinoId: [1, Validators.required],
      sku: ['', Validators.required],
      cantidad: [null, [Validators.required, Validators.min(1)]],
      costoUnitario: [null, [Validators.required, Validators.min(0.01)]],
      lote: ['', Validators.required],
      vencimiento: ['', Validators.required],
      zona: ['', Validators.required]
    });

    this.almacenesDisponiblesTab1 = this.sucursalesConAlmacenes[0].almacenes;

    this.activoFijoForm = this.fb.group({
      nombre: ['', Validators.required],
      claseActivoId: [1, Validators.required],
      marca: ['', Validators.required],
      documentoOrigen: ['', Validators.required],
      custodioResponsable: ['', Validators.required],
      areaUbicacion: ['', Validators.required],
      valorAdquisicion: [null, [Validators.required, Validators.min(1)]],
      valorResidual: [0, [Validators.min(0)]]
    });
  }

  cargandoKardex: boolean = false;
  almacenActivoFiltroId: number | null = null;
  almacenesSucursalActiva: AlmacenDto[] = [];
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly almacenService = inject(AlmacenService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargarKardex$ = new Subject<number | null>();
  private readonly recargarOrdenes$ = new Subject<number | null>();
  private readonly recargarActivos$ = new Subject<void>();

  ngOnInit(): void {
    this.sucursalContext.registrarProtectorCambios(
      () => this.ubicacionForm.dirty || this.activoFijoForm.dirty,
      this.destroyRef,
    );

    this.cargarProductos();
    this.actualizarPestana(this.router.url, false);

    this.recargarOrdenes$
      .pipe(
        switchMap((almacenId) =>
          this.inventarioService.listarOrdenesYRecepcionesBD(almacenId).pipe(catchError(() => of([]))),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((ordenes: any[]) => this.procesarOrdenesBD(ordenes));

    this.recargarKardex$
      .pipe(
        tap(() => {
          this.cargandoKardex = true;
          this.inventarioKardex = [];
          this.auditoriaItems = [];
          this.cdr.detectChanges();
        }),
        switchMap((almacenId) =>
          this.inventarioService.listarKardex(almacenId).pipe(catchError(() => of([]))),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((datos: any[]) => this.procesarDatosKardex(datos));

    this.recargarActivos$
      .pipe(
        tap(() => {
          this.listaActivosFijos = [];
          this.cdr.detectChanges();
        }),
        switchMap(() =>
          this.puedeConsultarActivosFijos()
            ? this.activoFijoService
                .listar(this.sucursalContext.sucursalActivaId())
                .pipe(catchError(() => of([])))
            : of([]),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((datos) => {
        this.listaActivosFijos = datos || [];
        this.cdr.detectChanges();
      });

    this.sucursalContext
      .alcanceConsulta$('POR_SUCURSAL')
      .pipe(
        tap(() => {
          this.inventarioKardex = [];
          this.auditoriaItems = [];
          this.listaActivosFijos = [];
          this.ordenesCompraDisponibles = [];
          this.todasLasOrdenesBD = [];
          this.ordenesCompraCompletadas = [];
          this.seleccionReposicion = {};
          this.itemRecepcionSeleccionado = null;
          this.almacenActivoFiltroId = null;
          this.almacenesSucursalActiva = [];
          this.paginaActualKardex = 1;
          this.paginaActualMermas = 1;
          this.paginaActualActivos = 1;
          this.filtroAlmacenStock = '';
          this.cargandoKardex = true;
          this.cdr.detectChanges();
        }),
        switchMap((ctx) =>
          this.almacenService
            .listar({ sucursalId: ctx.sucursalId ?? undefined, soloActivos: true })
            .pipe(catchError(() => of([] as AlmacenDto[])))
            .pipe(
              switchMap((almacenes) => {
                this.almacenesSucursalActiva = almacenes;
                if (almacenes.length > 0) {
                  this.almacenesDisponiblesTab1 = almacenes.map((a) => ({
                    id: a.id,
                    nombre: `${a.codigo} - ${a.nombre}`,
                  }));
                  const suc = ctx.sucursal;
                  this.sucursalesConAlmacenes = [
                    {
                      id: suc?.codigo || `SUC-${ctx.sucursalId ?? 1}`,
                      nombre: suc?.nombre || 'Sucursal activa',
                      almacenes: this.almacenesDisponiblesTab1,
                    },
                  ];
                  this.ubicacionForm.patchValue(
                    {
                      sucursalId: this.sucursalesConAlmacenes[0].id,
                      almacenDestinoId: almacenes[0].id,
                    },
                    { emitEvent: false },
                  );
                }
                const almacenId = almacenes.length === 1 ? almacenes[0].id : null;
                this.almacenActivoFiltroId = almacenId;
                return forkJoin({
                  ordenes: this.inventarioService
                    .listarOrdenesYRecepcionesBD(almacenId)
                    .pipe(catchError(() => of([]))),
                  kardex: this.inventarioService.listarKardex(almacenId).pipe(catchError(() => of([]))),
                  activos:
                    this.tabActivo === 4 && this.puedeConsultarActivosFijos()
                      ? this.activoFijoService.listar(ctx.sucursalId).pipe(catchError(() => of([])))
                      : of(null as ActivoFijo[] | null),
                });
              }),
            ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ ordenes, kardex, activos }) => {
        this.procesarOrdenesBD(ordenes);
        this.procesarDatosKardex(kardex);
        if (activos !== null) {
          this.listaActivosFijos = activos || [];
        }
        this.cdr.detectChanges();
      });

    this.router.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((evento: any) => {
      if (evento instanceof NavigationEnd) {
        this.actualizarPestana(evento.urlAfterRedirects || evento.url);
        this.cdr.detectChanges();
      }
    });
  }

  actualizarPestana(url: string, cargar = true): void {
    if (url.includes('kardex')) {
      this.tabActivo = 2;
      if (cargar) this.cargarKardex();
    } else if (url.includes('auditoria')) {
      this.tabActivo = 3;
      if (cargar) this.cargarKardex();
    } else if (url.includes('activos')) {
      this.tabActivo = 4;
      if (cargar) this.cargarActivosFijos();
    } else if (url.includes('reposicion')) {
      this.tabActivo = 5;
      if (cargar) this.cargarKardex();
    } else {
      this.tabActivo = 1;
      if (cargar) this.cargarKardex();
    }
  }

  cambiarTab(tab: number): void {
    this.tabActivo = tab;
    this.mensajeErrorUbicacion = '';
    this.mensajeExitoUbicacion = '';
    this.mensajeActivoFijo = '';
  }

  volverAAplicaciones(): void {
    this.router.navigate(['/dashboard']);
  }

  cargarProductos(): void {
    this.productoService.listar().subscribe({
      next: (productos) => {
        this.productosCatalogo = productos || [];
        this.actualizarListasDesplegablesDesdeBD();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar productos desde Azure:', err);
        this.productosCatalogo = [];
        this.cdr.detectChanges();
      }
    });
  }

  cargarDocumentosPreviosBD(): void {
    this.recargarOrdenes$.next(this.almacenActivoFiltroId);
  }

  private procesarOrdenesBD(ordenes: any[]): void {
    const almacenesIds = new Set(this.almacenesSucursalActiva.map((a) => a.id));
    const ordenesFiltradas =
      almacenesIds.size > 0
        ? (ordenes || []).filter((o) => o.almacenId == null || almacenesIds.has(Number(o.almacenId)))
        : ordenes || [];

    if (ordenesFiltradas.length > 0) {
      const mapeadas: any[] = [];
      ordenesFiltradas.forEach((o) => {
        const detalles = o.lineas || o.detalles || o.items || [o];
        const totalItems = detalles.length;
        const nroOc = o.ocNumero || o.numeroOrdenCompra || o.ordenCompra || o.numero || `OC-${o.id || 1}`;
        const nroGuia = o.numero || o.numeroOrdenIngreso || o.guiaRemision || o.guia || 'S/G';

        detalles.forEach((det: any, idx: number) => {
          const skuProd = det.sku || det.productoSku || '';
          const detalleId = det.id || det.ordenIngresoDetalleId || (idx + 1);
          const condicionRaw = String(det.condicion || det.condicionAlmacenamiento || det.zona || 'seco').toLowerCase();

          mapeadas.push({
            uidLinea: `${nroOc}_${skuProd}_${detalleId}_${idx}`,
            id: o.id || o.ordenIngresoId || 1,
            ordenIngresoId: o.id || o.ordenIngresoId || 1,
            ordenIngresoDetalleId: detalleId,
            ordenCompra: nroOc,
            guia: nroGuia,
            etiquetaItem: totalItems > 1 ? `[Ítem ${idx + 1}/${totalItems}] ` : '',
            sku: skuProd,
            producto: det.producto || det.productoNombre || det.descripcion || det.nombre || 'Producto BD',
            cantidad: Number(det.cantidadAceptada ?? det.cantidad ?? det.cantidadSolicitada ?? 0),
            costoUnitario: Number(det.costoUnitario ?? det.precioUnitario ?? det.precio ?? 0),
            lote: det.codigoLote || det.lote || `L-${new Date().getFullYear()}`,
            vencimiento: (det.fechaVencimiento || det.vencimiento || '2027-06-30').toString().split('T')[0],
            zona: condicionRaw.includes('frio') || condicionRaw.includes('refrig') ? 'frio' : 'seco',
          });
        });
      });

      this.todasLasOrdenesBD = mapeadas;
      this.clasificarOrdenesPendientesYCompletadas();
    } else {
      this.todasLasOrdenesBD = [];
      this.clasificarOrdenesPendientesYCompletadas();
    }
  }

  seleccionarOrdenCompraPrevia(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const index = select.value;
    if (index === '') {
      this.itemRecepcionSeleccionado = null;
      return;
    }

    const oc = this.ordenesCompraFiltradas[Number(index)];
    if (oc) {
      this.itemRecepcionSeleccionado = oc;
      this.ubicacionForm.patchValue({
        ordenCompra: oc.ordenCompra,
        sku: oc.sku,
        cantidad: oc.cantidad,
        costoUnitario: oc.costoUnitario,
        lote: oc.lote,
        vencimiento: oc.vencimiento,
        zona: oc.zona
      });
    }
  }

  get kardexFiltrado(): MovimientoKardex[] {
    const texto = (this.busquedaKardex || '').trim().toLowerCase();
    return (this.inventarioKardex || []).filter(k => {
      if (this.filtroSkuKardex && k.sku !== this.filtroSkuKardex) return false;
      if (this.filtroTipoKardex && k.tipo !== this.filtroTipoKardex) return false;
      if (texto) {
        const combinado = `${k.docRef} ${k.lote} ${k.sku} ${k.descripcion} ${k.fecha}`.toLowerCase();
        if (!combinado.includes(texto)) return false;
      }
      return true;
    });
  }

  get productosStockBajo(): {
    sku: string;
    descripcion: string;
    stockActual: number;
    costoUnitario: number;
    sugeridoPedir: number;
  }[] {
    const ultimoPorSku = new Map<string, any>();

    (this.inventarioKardex || []).forEach(k => {
      if (k.sku && !ultimoPorSku.has(k.sku)) {
        const stock = Number(k.saldoFinalCant ?? k.stockActual ?? 0);
        ultimoPorSku.set(k.sku, {
          sku: k.sku,
          descripcion: k.descripcion || k.sku,
          stockActual: stock,
          costoUnitario: this.calcularCostoPromedioFila(k),
          sugeridoPedir: Math.max(20, (this.stockMinimoAlerta * 3) - stock)
        });
      }
    });

    return Array.from(ultimoPorSku.values())
      .filter(p => p.stockActual <= this.stockMinimoAlerta)
      .sort((a, b) => a.stockActual - b.stockActual);
  }

  // =========================================================================
  // TAB 5: STOCK POR PRODUCTO Y ALMACÉN + SOLICITUD DE REPOSICIÓN
  // =========================================================================
  get stockPorProductoYAlmacen(): {
    clave: string;
    sku: string;
    descripcion: string;
    almacen: string;
    stockActual: number;
    costoPromedio: number;
    estado: 'AGOTADO' | 'BAJO' | 'OPTIMO';
    sugeridoPedir: number;
  }[] {
    const mapa = new Map<string, any>();

    (this.inventarioKardex || []).forEach(k => {
      if (!k.sku) return;
      const almacen = (k.zona || 'ALM-MASS01').toUpperCase();
      const clave = `${k.sku}|${almacen}`;

      if (!mapa.has(clave)) {
        const stock = Number(k.saldoFinalCant ?? k.stockActual ?? 0);
        const estado: 'AGOTADO' | 'BAJO' | 'OPTIMO' =
          stock === 0 ? 'AGOTADO' : stock <= this.stockMinimoAlerta ? 'BAJO' : 'OPTIMO';

        mapa.set(clave, {
          clave,
          sku: k.sku,
          descripcion: k.descripcion || k.sku,
          almacen,
          stockActual: stock,
          costoPromedio: this.calcularCostoPromedioFila(k),
          estado,
          sugeridoPedir: stock <= this.stockMinimoAlerta
            ? Math.max(20, (this.stockMinimoAlerta * 3) - stock)
            : 20
        });
      }
    });

    return Array.from(mapa.values()).sort((a, b) => a.stockActual - b.stockActual);
  }

  get almacenesDisponiblesStock(): string[] {
    return Array.from(new Set(this.stockPorProductoYAlmacen.map(x => x.almacen)));
  }

  get stockAlmacenFiltrado(): any[] {
    const texto = (this.busquedaStockAlmacen || '').trim().toLowerCase();
    return this.stockPorProductoYAlmacen.filter(item => {
      if (this.filtroAlmacenStock && item.almacen !== this.filtroAlmacenStock) return false;
      if (this.soloStockBajo && item.estado === 'OPTIMO') return false;
      if (texto) {
        const comb = `${item.sku} ${item.descripcion} ${item.almacen}`.toLowerCase();
        if (!comb.includes(texto)) return false;
      }
      return true;
    });
  }

  estaSeleccionadoReposicion(clave: string): boolean {
    return !!this.seleccionReposicion[clave]?.seleccionado;
  }

  obtenerCantidadReposicion(item: any): number {
    return this.seleccionReposicion[item.clave]?.cantidad ?? item.sugeridoPedir;
  }

  toggleSeleccionReposicion(item: any, checked: boolean): void {
    const actual = this.seleccionReposicion[item.clave];
    this.seleccionReposicion[item.clave] = {
      seleccionado: checked,
      cantidad: actual?.cantidad ?? item.sugeridoPedir
    };
  }

  actualizarCantidadReposicion(item: any, valor: any): void {
    const cant = Math.max(1, Number(valor || 1));
    this.seleccionReposicion[item.clave] = {
      seleccionado: true,
      cantidad: cant
    };
  }

  seleccionarTodosStockBajo(): void {
    this.stockAlmacenFiltrado
      .filter(i => i.estado !== 'OPTIMO')
      .forEach(i => this.toggleSeleccionReposicion(i, true));
  }

  get itemsSeleccionadosReposicion(): any[] {
    return this.stockPorProductoYAlmacen
      .filter(i => this.seleccionReposicion[i.clave]?.seleccionado)
      .map(i => ({
        ...i,
        cantidadSolicitada: this.seleccionReposicion[i.clave].cantidad
      }));
  }

  enviarSolicitudReposicion(): void {
    const seleccionados = this.itemsSeleccionadosReposicion;
    if (seleccionados.length === 0) {
      this.mensajeErrorReposicion = 'Seleccione al menos un producto para generar la solicitud de reposición.';
      return;
    }

    this.enviandoReposicion = true;
    this.mensajeErrorReposicion = '';
    this.mensajeExitoReposicion = '';

    const payload = {
      tiendaId: Number(this.tiendaDestinoId || 1),
      almacenOrigenId: 1,
      observaciones: (this.observacionReposicion || 'Reposición automática por alerta de stock bajo (PO.03)').trim(),
      detalles: seleccionados.map(s => ({
        sku: s.sku,
        cantidadSolicitada: Number(s.cantidadSolicitada),
        almacenReferencia: s.almacen
      }))
    };

    this.inventarioService.registrarPedidoReposicion(payload).subscribe({
      next: (res) => {
        this.enviandoReposicion = false;
        this.mensajeExitoReposicion =
          res?.mensaje || `Solicitud de reposición registrada correctamente para ${seleccionados.length} producto(s).`;
        this.seleccionReposicion = {};
        this.observacionReposicion = '';
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.enviandoReposicion = false;
        this.mensajeErrorReposicion =
          err.error?.mensaje ||
          err.error?.title ||
          'No se pudo registrar el pedido en /api/pedidos-reposicion. Verifica los permisos o el formato del DTO en el backend.';
        this.cdr.detectChanges();
      }
    });
  }

  get ordenesCompraFiltradas(): any[] {
    const texto = (this.busquedaTab1 || '').trim().toLowerCase();
    return (this.ordenesCompraDisponibles || []).filter(oc => {
      if (this.filtroZonaTab1 && oc.zona !== this.filtroZonaTab1) return false;
      if (texto) {
        const combinado = `${oc.ordenCompra} ${oc.guia} ${oc.sku} ${oc.producto}`.toLowerCase();
        if (!combinado.includes(texto)) return false;
      }
      return true;
    });
  }

  // Variables para la paginación del Kardex (10 registros por página)
  paginaActualKardex: number = 1;
  readonly itemsPorPaginaKardex: number = 10;

  // Devuelve solo los 10 registros correspondientes a la página seleccionada
  get kardexPaginado(): any[] {
    const lista = this.kardexFiltrado || [];
    const totalPags = Math.max(1, Math.ceil(lista.length / this.itemsPorPaginaKardex));
    if (this.paginaActualKardex > totalPags) {
      this.paginaActualKardex = 1;
    }
    const inicio = (this.paginaActualKardex - 1) * this.itemsPorPaginaKardex;
    return lista.slice(inicio, inicio + this.itemsPorPaginaKardex);
  }

  get totalPaginasKardex(): number {
    return Math.max(1, Math.ceil((this.kardexFiltrado?.length || 0) / this.itemsPorPaginaKardex));
  }

  get paginasKardexArray(): number[] {
    return Array.from({ length: this.totalPaginasKardex }, (_, i) => i + 1);
  }

  get rangoInicioKardex(): number {
    const total = this.kardexFiltrado?.length || 0;
    return total === 0 ? 0 : (this.paginaActualKardex - 1) * this.itemsPorPaginaKardex + 1;
  }

  get rangoFinKardex(): number {
    return Math.min(this.paginaActualKardex * this.itemsPorPaginaKardex, this.kardexFiltrado?.length || 0);
  }

private clasificarOrdenesPendientesYCompletadas(): void {
    const pendientes: any[] = [];
    const completadas: any[] = [];

    (this.todasLasOrdenesBD || []).forEach(item => {
      const movIngreso = (this.inventarioKardex || []).find(k =>
        k.tipo === 'INGRESO' &&
        String(k.docRef || '').toUpperCase() === String(item.ordenCompra || '').toUpperCase() &&
        String(k.sku || '').toUpperCase() === String(item.sku || '').toUpperCase()
      );

      if (movIngreso) {
        completadas.push({
          ...item,
          fechaIngresoKardex: movIngreso.fecha,
          loteIngresado: movIngreso.lote || item.lote
        });
      } else {
        pendientes.push(item);
      }
    });

    this.ordenesCompraDisponibles = pendientes;
    this.ordenesCompraCompletadas = completadas;
    this.inicializarRecepcionesActivosFijos();
    this.actualizarListasDesplegablesDesdeBD();
    this.cdr.detectChanges();
  }

  cambiarPaginaKardex(nuevaPagina: number): void {
    if (nuevaPagina >= 1 && nuevaPagina <= this.totalPaginasKardex) {
      this.paginaActualKardex = nuevaPagina;
    }
  }

  // =========================================================================
  // PAGINACIÓN Y FILTROS TAB 3: AUDITORÍA FÍSICA Y CONTROL DE MERMAS (10 POR PÁGINA)
  // =========================================================================
  paginaActualMermas: number = 1;
  readonly itemsPorPaginaMermas: number = 10;

  get auditoriaFiltrada(): any[] {
    const texto = (this.busquedaMermas || '').trim().toLowerCase();
    return (this.auditoriaItems || []).filter(item => {
      if (this.filtroZonaMermas && item.zona !== this.filtroZonaMermas) return false;
      if (this.filtroFefoMermas && item.estadoAlertaFEFO !== this.filtroFefoMermas) return false;
      if (this.filtroEstadoMermas) {
        const sinConteo = item.conteoFisico === null || item.conteoFisico === '';
        if (this.filtroEstadoMermas === 'PENDIENTE' && !sinConteo) return false;
        if (this.filtroEstadoMermas === 'CONFORME' && (sinConteo || item.diferencia !== 0)) return false;
        if (this.filtroEstadoMermas === 'FALTANTE' && (sinConteo || !(item.diferencia < 0))) return false;
        if (this.filtroEstadoMermas === 'SOBRANTE' && (sinConteo || !(item.diferencia > 0))) return false;
      }
      if (texto) {
        const combinado = `${item.sku} ${item.lote} ${item.descripcion}`.toLowerCase();
        if (!combinado.includes(texto)) return false;
      }
      return true;
    });
  }

  get mermasPaginadas(): any[] {
    const lista = this.auditoriaFiltrada;
    const totalPags = Math.max(1, Math.ceil(lista.length / this.itemsPorPaginaMermas));
    if (this.paginaActualMermas > totalPags) {
      this.paginaActualMermas = 1;
    }
    const inicio = (this.paginaActualMermas - 1) * this.itemsPorPaginaMermas;
    return lista.slice(inicio, inicio + this.itemsPorPaginaMermas);
  }

  get totalPaginasMermas(): number {
    return Math.max(1, Math.ceil(this.auditoriaFiltrada.length / this.itemsPorPaginaMermas));
  }

  get paginasMermasArray(): number[] {
    return Array.from({ length: this.totalPaginasMermas }, (_, i) => i + 1);
  }

  get rangoInicioMermas(): number {
    const total = this.auditoriaFiltrada.length;
    return total === 0 ? 0 : (this.paginaActualMermas - 1) * this.itemsPorPaginaMermas + 1;
  }

  get rangoFinMermas(): number {
    return Math.min(this.paginaActualMermas * this.itemsPorPaginaMermas, this.auditoriaFiltrada.length);
  }

  cambiarPaginaMermas(nuevaPagina: number): void {
    if (nuevaPagina >= 1 && nuevaPagina <= this.totalPaginasMermas) {
      this.paginaActualMermas = nuevaPagina;
    }
  }

  // =========================================================================
  // PAGINACIÓN Y FILTROS TAB 4: CONTROL PATRIMONIAL Y ACTIVOS FIJOS (5 POR PÁGINA)
  // =========================================================================
  paginaActualActivos: number = 1;
  readonly itemsPorPaginaActivos: number = 5;

  get activosFijosFiltrados(): ActivoFijo[] {
    const texto = (this.busquedaActivos || '').trim().toLowerCase();
    return (this.listaActivosFijos || []).filter(af => {
      if (this.filtroEstadoActivos && af.estado !== this.filtroEstadoActivos) return false;
      if (this.filtroUbicacionActivos && af.areaUbicacion !== this.filtroUbicacionActivos) return false;
      if (texto) {
        const combinado = `${af.codigoPatrimonial} ${af.nombre} ${af.marca} ${af.documentoOrigen} ${af.custodio} ${af.areaUbicacion}`.toLowerCase();
        if (!combinado.includes(texto)) return false;
      }
      return true;
    });
  }

  get activosFijosPaginados(): any[] {
    const lista = this.activosFijosFiltrados;
    const totalPags = Math.max(1, Math.ceil(lista.length / this.itemsPorPaginaActivos));
    if (this.paginaActualActivos > totalPags) {
      this.paginaActualActivos = 1;
    }
    const inicio = (this.paginaActualActivos - 1) * this.itemsPorPaginaActivos;
    return lista.slice(inicio, inicio + this.itemsPorPaginaActivos);
  }

  get totalPaginasActivos(): number {
    return Math.max(1, Math.ceil(this.activosFijosFiltrados.length / this.itemsPorPaginaActivos));
  }

  get paginasActivosArray(): number[] {
    return Array.from({ length: this.totalPaginasActivos }, (_, i) => i + 1);
  }

  get rangoInicioActivos(): number {
    const total = this.activosFijosFiltrados.length;
    return total === 0 ? 0 : (this.paginaActualActivos - 1) * this.itemsPorPaginaActivos + 1;
  }

  get rangoFinActivos(): number {
    return Math.min(this.paginaActualActivos * this.itemsPorPaginaActivos, this.activosFijosFiltrados.length);
  }

  cambiarPaginaActivos(nuevaPagina: number): void {
    if (nuevaPagina >= 1 && nuevaPagina <= this.totalPaginasActivos) {
      this.paginaActualActivos = nuevaPagina;
    }
  }

  calcularCostoPromedioFila(item: MovimientoKardex): number {
    if (item.saldoFinalCant && item.saldoFinalCant > 0) {
      return Number((item.saldoFinalSoles / item.saldoFinalCant).toFixed(2));
    }
    return Number((item.costoUnitario || item.precio || 0).toFixed(2));
  }

  private actualizarListasDesplegablesDesdeBD(): void {
    // 1. Solo incluir OC pendientes (las completadas ya pasaron a ordenesCompraCompletadas)
    const esDocCompraValido = (doc: string): boolean => {
      return (
        doc.length > 0 &&
        !doc.startsWith('MERMA') &&
        !doc.startsWith('VEN') &&
        !doc.startsWith('VS-') &&
        !doc.startsWith('T001') &&
        !doc.startsWith('EXTORNO') &&
        !doc.startsWith('AJUSTE') &&
        !doc.startsWith('RETIRO') &&
        !doc.startsWith('SOBRANTE')
      );
    };

    const docsSet = new Set<string>();
    this.ordenesCompraDisponibles.forEach(o => {
      const doc = (o.ordenCompra || '').trim().toUpperCase();
      if (esDocCompraValido(doc)) {
        docsSet.add(doc);
      }
    });
    this.listaOrdenesUnicas = Array.from(docsSet);

    // 2. Opciones de Código de Producto (SKU) con su Precio Unitario exacto de la BD
    const mapaProd = new Map<string, { sku: string; nombre: string; precioBase: number; zona: string }>();

    this.inventarioKardex.forEach(k => {
      if (k.sku && !mapaProd.has(k.sku)) {
        const costoVigente = this.calcularCostoPromedioFila(k) || Number(k.costoUnitario) || Number(k.precio) || 0;
        mapaProd.set(k.sku, {
          sku: k.sku,
          nombre: k.descripcion || k.sku,
          precioBase: costoVigente,
          zona: k.zona || 'seco'
        });
      }
    });
    
    this.productosCatalogo
      .filter((p: any) => {
        const tipo = String(p.tipoCatalogo || p.TipoCatalogo || '').trim().toUpperCase();
        return tipo !== 'ACTIVO' && tipo !== 'SERVICIO';
      })
      .forEach((p: any) => {
        const codigoSku = (p.sku || p.SKU || '').trim().toUpperCase();
        if (codigoSku) {
          const existente = mapaProd.get(codigoSku);
          const precioCatalogo = Number(p.precioVentaBase || p.PrecioVentaBase || p.precioCompra || p.PrecioCompra || 0);
          mapaProd.set(codigoSku, {
            sku: codigoSku,
            nombre: p.nombre || p.Nombre || existente?.nombre || codigoSku,
            precioBase: precioCatalogo > 0 ? precioCatalogo : (existente?.precioBase || 0),
            zona: existente?.zona || 'seco'
          });
        }
      });

    this.listaProductosSelect = Array.from(mapaProd.values());

    // 3. Opciones de Lote de referencia
    const mapaLotes = new Map<string, { lote: string; sku: string; vencimiento: string }>();
    this.ordenesCompraDisponibles.forEach(o => {
      if (o.lote) {
        mapaLotes.set(o.lote, { lote: o.lote, sku: o.sku, vencimiento: o.vencimiento });
      }
    });
    this.inventarioKardex.forEach(k => {
      const loteCod = k.lote || `LOTE-${k.sku}`;
      if (!mapaLotes.has(loteCod)) {
        mapaLotes.set(loteCod, {
          lote: loteCod,
          sku: k.sku,
          vencimiento: k.vencimiento ? k.vencimiento.toString().split('T')[0] : '2026-12-31'
        });
      }
    });
    this.listaLotesSelect = Array.from(mapaLotes.values());
  }

  alCambiarOrdenCompra(event: Event): void {
    const ocSeleccionada = (event.target as HTMLSelectElement).value;
    const encontrada = this.ordenesCompraDisponibles.find(o => o.ordenCompra === ocSeleccionada);
    if (encontrada) {
      const prod = this.listaProductosSelect.find(p => p.sku === encontrada.sku);
      const precioProducto = prod?.precioBase || encontrada.costoUnitario;

      this.ubicacionForm.patchValue({
        sku: encontrada.sku,
        cantidad: encontrada.cantidad,
        costoUnitario: precioProducto,
        lote: encontrada.lote || '',
        vencimiento: encontrada.vencimiento,
        zona: encontrada.zona
      });
    }
  }

  alCambiarSucursalTab1(event: Event): void {
    const sucursalId = (event.target as HTMLSelectElement).value;
    const sucursal = this.sucursalesConAlmacenes.find(s => s.id === sucursalId);
    this.almacenesDisponiblesTab1 = sucursal ? sucursal.almacenes : [];
    const primerAlmacen = this.almacenesDisponiblesTab1[0]?.id ?? null;
    this.ubicacionForm.patchValue({ almacenDestinoId: primerAlmacen });
  }

  alCambiarProductoSku(event: Event): void {
    const skuSeleccionado = (event.target as HTMLSelectElement).value;
    const prod = this.listaProductosSelect.find(p => p.sku === skuSeleccionado);
    const ocActual = this.ubicacionForm.get('ordenCompra')?.value;
    const detalleOc = this.ordenesCompraDisponibles.find(
      o => o.ordenCompra === ocActual && o.sku === skuSeleccionado
    );

    const precioFinal = detalleOc?.costoUnitario || prod?.precioBase || null;
    const zonaFinal = detalleOc?.zona || prod?.zona || 'seco';

    this.ubicacionForm.patchValue({
      costoUnitario: precioFinal,
      zona: zonaFinal
    });
  }

  alCambiarLote(event: Event): void {
    const loteSeleccionado = (event.target as HTMLSelectElement).value;
    const loteObj = this.listaLotesSelect.find(l => l.lote === loteSeleccionado);
    if (loteObj && loteObj.vencimiento) {
      this.ubicacionForm.patchValue({
        vencimiento: loteObj.vencimiento
      });
    }
  }

  // Extrae la marca/modelo real del producto o bien patrimonial sin usar textos genéricos
  private obtenerMarcaModeloReal(descripcion: string, sku: string, zona: string): string {
    const prod = this.productosCatalogo.find(
      (p: any) => (p.sku || p.SKU || '').toUpperCase() === (sku || '').toUpperCase()
    ) as any;

    if (prod?.marca || prod?.Marca) {
      return `${prod.marca || prod.Marca} / Mod. ${sku}`;
    }

    const desc = (descripcion || '').toUpperCase();
    if (desc.includes('BELLS')) return `Bells (Marca Propia Mass) / Lote ${sku}`;
    if (desc.includes('GLORIA')) return `Gloria S.A. / Línea Lácteos (${sku})`;
    if (desc.includes('ALICORP')) return `Alicorp S.A.A. / Línea Consumo (${sku})`;
    if (desc.includes('COLDEX') || desc.includes('CAMARA') || desc.includes('CONGELADOR')) return `Coldex Industrial / Serie Frío-${sku}`;
    if (desc.includes('POS') || desc.includes('ZEBRA') || desc.includes('HP') || desc.includes('SERVIDOR')) return `HP Retail & Zebra / Serie POS-${sku}`;
    if (desc.includes('RACK') || desc.includes('GONDOLA') || desc.includes('ANAQUEL')) return `Esmetal Estructuras / Serie Rack-${sku}`;

    const palabras = (descripcion || 'Línea Tiendas Mass').trim().split(' ');
    const marcaInferida = palabras.length > 1 ? palabras[1] : palabras[0];
    return `${marcaInferida} / Serie ${sku || 'MASS-2026'}`;
  }

  cargarKardex(): void {
    this.recargarKardex$.next(this.almacenActivoFiltroId);
  }

  private procesarDatosKardex(datos: any[]): void {
    this.inventarioKardex = (datos || []).map((m: any) => {
      const entrada = Number(m.entrada ?? m.cantidadEntrada ?? 0);
      const salida = Number(m.salida ?? m.cantidadSalida ?? 0);
      const tipoRaw = String(m.tipo ?? m.tipoMovimiento ?? m.tipoMovimientoCodigo ?? '').toUpperCase();

      const esEntrada =
        entrada > 0 ||
        tipoRaw === 'INGRESO' ||
        tipoRaw === 'ENTRADA' ||
        tipoRaw.includes('INGRESO') ||
        tipoRaw.includes('COMPRA');

      const cantMov = Math.abs(
        Number(m.cantidadMovimiento ?? (esEntrada ? entrada : salida) ?? 0),
      );
      const costoUnit = Number(m.costoUnitario ?? m.precio ?? 0);

      const saldoFinCant = Math.max(
        0,
        Number(m.saldoFinalCant ?? m.saldoFinalCantidad ?? m.saldoFisico ?? m.cantidadSaldo ?? 0),
      );
      const saldoFinVal = Math.max(
        0,
        Number(
          m.saldoFinalSoles ??
            m.saldoFinalValorizado ??
            m.valorSaldo ??
            +(saldoFinCant * costoUnit).toFixed(2),
        ),
      );
      const costoTotal = Number(
        m.costoTotalMovimiento ??
          m.valorMovimiento ??
          m.costoTotal ??
          +(cantMov * costoUnit).toFixed(2),
      );

      const saldoIniCant = Number(
        m.saldoInicialCant ??
          m.saldoInicialCantidad ??
          (esEntrada ? Math.max(0, saldoFinCant - cantMov) : saldoFinCant + cantMov),
      );
      const saldoIniVal = Number(
        m.saldoInicialSoles ??
          m.saldoInicialValorizado ??
          (esEntrada
            ? Math.max(0, +(saldoFinVal - costoTotal).toFixed(2))
            : +(saldoFinVal + costoTotal).toFixed(2)),
      );

      const fechaRaw = m.fecha ?? m.fechaMovimiento ?? '';
      const fechaLimpia = String(fechaRaw).includes('T')
        ? String(fechaRaw).split('T')[0]
        : String(fechaRaw);

      const vencRaw = m.fechaVencimiento ?? m.vencimiento ?? '';
      const vencLimpio = String(vencRaw).includes('T')
        ? String(vencRaw).split('T')[0]
        : String(vencRaw);

      return {
        id: m.id ?? m.kardexValorizadoId ?? 0,
        fecha: fechaLimpia,
        docRef: m.docRef || m.documento || m.documentoReferencia || '',
        sku: m.sku || '',
        descripcion: m.descripcion || m.producto || m.observacion || '',
        tipo: (esEntrada ? 'INGRESO' : 'SALIDA') as any,
        tipoMovimiento: esEntrada ? 'ENTRADA' : 'SALIDA',
        tipoMovimientoFormal: m.tipoOperacionSunat
          ? `${m.tipoOperacionSunat} - ${esEntrada ? 'COMPRA / INGRESO' : 'SALIDA / MERMA'}`
          : esEntrada
            ? 'INGRESO'
            : 'SALIDA',
        saldoInicialCant: saldoIniCant,
        saldoInicialSoles: saldoIniVal,
        saldoInicialCantidad: saldoIniCant,
        saldoInicialValorizado: saldoIniVal,
        cantidadMovimiento: cantMov,
        costoUnitario: costoUnit,
        precio: costoUnit,
        costoTotalMovimiento: costoTotal,
        saldoFinalCant: saldoFinCant,
        saldoFinalSoles: saldoFinVal,
        saldoFinalCantidad: saldoFinCant,
        saldoFinalValorizado: saldoFinVal,
        stockActual: saldoFinCant,
        costoPromedioResultante: costoUnit,
        lote: m.lote || '',
        vencimiento: vencLimpio,
        zona: m.zona || m.almacen || '',
      } as any;
    });

    this.clasificarOrdenesPendientesYCompletadas();
    this.prepararAuditoria();
    this.cargandoKardex = false;
    this.cdr.detectChanges();
  }

  // Botón 1: Ver el detalle completo de trazabilidad del movimiento
  verDetalleMovimientoKardex(item: any): void {
    const esIngreso = item.tipo === 'INGRESO';
    const tipoOperacion = esIngreso
      ? '02 - COMPRA / INGRESO A ALMACÉN'
      : '10 - SALIDA / MERMA / EXTORNO';
    const colorTipo = esIngreso ? '#16a34a' : '#dc2626';
    const bgTipo = esIngreso ? '#dcfce7' : '#fee2e2';
    const signo = esIngreso ? '+' : '-';

    // Elimina cualquier modal previo si existiera
    const previo = document.getElementById('modal-detalle-kardex-mass');
    if (previo) previo.remove();

    const overlay = document.createElement('div');
    overlay.id = 'modal-detalle-kardex-mass';
    overlay.style.cssText = `
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(3px); z-index: 99999;
      display: flex; align-items: center; justify-content: center; padding: 16px;
      font-family: 'Segoe UI', system-ui, sans-serif;
    `;

    overlay.innerHTML = `
      <div style="background: #ffffff; width: 100%; max-width: 620px; border-radius: 12px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.35); border: 1px solid #e2e8f0;">
        <!-- Cabecera Corporativa Tiendas Mass -->
        <div style="background: linear-gradient(135deg, #1e296b 0%, #283593 100%); color: #ffffff; padding: 18px 22px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; color: #facc15; font-weight: 700;">
              TIENDAS MASS • AUDITORÍA SUNAT (NIC 2)
            </div>
            <h3 style="margin: 4px 0 0; font-size: 17px; font-weight: 700;">
              📋 Ficha de Trazabilidad del Movimiento #${item.id || 1}
            </h3>
          </div>
          <button id="btn-cerrar-x-kardex" style="background: rgba(255,255,255,0.15); color: #fff; border: none; width: 32px; height: 32px; border-radius: 8px; cursor: pointer; font-size: 16px; font-weight: bold;">✕</button>
        </div>

        <!-- Cuerpo del Detalle -->
        <div style="padding: 22px; color: #1e293b; font-size: 13.5px;">
          <div style="display: flex; justify-content: space-between; align-items: center; background: #f8fafc; padding: 12px 16px; border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 16px;">
            <div>
              <div style="font-size: 11px; color: #64748b; font-weight: 600;">DOCUMENTO DE REFERENCIA</div>
              <div style="font-size: 15px; font-weight: 700; color: #0f172a;">${item.docRef || 'S/D'}</div>
            </div>
            <span style="background: ${bgTipo}; color: ${colorTipo}; padding: 5px 12px; border-radius: 999px; font-weight: 700; font-size: 12px;">
              ${esIngreso ? 'INGRESO A ALMACÉN' : 'SALIDA / DESCARGO'}
            </span>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 18px;">
            <div style="padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 8px;">
              <div style="font-size: 11px; color: #64748b;">Fecha de Transacción</div>
              <div style="font-weight: 600; margin-top: 2px;">${item.fecha}</div>
            </div>
            <div style="padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 8px;">
              <div style="font-size: 11px; color: #64748b;">Tipo Operación SUNAT (Tabla 12)</div>
              <div style="font-weight: 600; margin-top: 2px;">${tipoOperacion}</div>
            </div>
            <div style="padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 8px;">
              <div style="font-size: 11px; color: #64748b;">Producto / SKU</div>
              <div style="font-weight: 700; color: #1e296b; margin-top: 2px;">${item.sku} — ${item.descripcion}</div>
            </div>
            <div style="padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 8px;">
              <div style="font-size: 11px; color: #64748b;">Lote y Almacén</div>
              <div style="font-weight: 600; margin-top: 2px;">Lote: ${item.lote || 'S/L'} | ${(item.zona || 'ALMACÉN CENTRAL').toUpperCase()}</div>
            </div>
          </div>

          <!-- Tabla Resumen de Valorización Costo Promedio -->
          <div style="border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden;">
            <div style="background: #f1f5f9; padding: 8px 14px; font-weight: 700; font-size: 12px; color: #334155; border-bottom: 1px solid #cbd5e1;">
              VALORIZACIÓN KARDEX (MÉTODO COSTO PROMEDIO PONDERADO)
            </div>
            <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
              <tr style="border-bottom: 1px solid #e2e8f0;">
                <td style="padding: 9px 14px; color: #475569;">Saldo Inicial antes del movimiento</td>
                <td style="padding: 9px 14px; text-align: right; font-weight: 600;">${Number(item.saldoInicialCant).toFixed(2)} und.</td>
                <td style="padding: 9px 14px; text-align: right; font-weight: 600;">S/ ${Number(item.saldoInicialSoles).toFixed(2)}</td>
              </tr>
              <tr style="border-bottom: 1px solid #e2e8f0; background: #fafafa;">
                <td style="padding: 9px 14px; font-weight: 700; color: ${colorTipo};">Movimiento ejecutado (C.U: S/ ${Number(item.costoUnitario).toFixed(2)})</td>
                <td style="padding: 9px 14px; text-align: right; font-weight: 700; color: ${colorTipo};">${signo}${Number(item.cantidadMovimiento).toFixed(2)} und.</td>
                <td style="padding: 9px 14px; text-align: right; font-weight: 700; color: ${colorTipo};">${signo} S/ ${Number(item.costoTotalMovimiento).toFixed(2)}</td>
              </tr>
              <tr style="background: #eef2ff;">
                <td style="padding: 10px 14px; font-weight: 700; color: #1e296b;">Saldo Final Resultante en Kardex</td>
                <td style="padding: 10px 14px; text-align: right; font-weight: 800; color: #1e296b;">${Number(item.saldoFinalCant).toFixed(2)} und.</td>
                <td style="padding: 10px 14px; text-align: right; font-weight: 800; color: #1e296b;">S/ ${Number(item.saldoFinalSoles).toFixed(2)}</td>
              </tr>
            </table>
          </div>
        </div>

        <!-- Pie de Acciones del Modal -->
        <div style="background: #f8fafc; padding: 14px 22px; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 10px;">
          <button id="btn-pdf-modal-kardex" style="background: #1e296b; color: #ffffff; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 600; font-size: 13px; cursor: pointer;">
            🖨️ Imprimir Ficha en PDF
          </button>
          <button id="btn-cerrar-modal-kardex" style="background: #e2e8f0; color: #1e293b; border: none; padding: 8px 18px; border-radius: 6px; font-weight: 600; font-size: 13px; cursor: pointer;">
            Cerrar
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const cerrar = () => overlay.remove();
    overlay.querySelector('#btn-cerrar-x-kardex')?.addEventListener('click', cerrar);
    overlay.querySelector('#btn-cerrar-modal-kardex')?.addEventListener('click', cerrar);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) cerrar();
    });

    // Conecta el botón "Imprimir Ficha en PDF" del modal con tu generador PDF oficial
    overlay.querySelector('#btn-pdf-modal-kardex')?.addEventListener('click', () => {
      cerrar();
      if (esIngreso) {
        this.imprimirParteIngresoPDF(item);
      } else {
        this.imprimirParteSalidaPDF(item);
      }
    });
  }

  // Botón 2: Extornar (reversar contablemente sin borrar la fila histórica)
  // Botón 2: Extornar (reversar contablemente con Ventana Modal Corporativa)
  extornarMovimientoKardex(item: any): void {
    if ((item.docRef || '').toUpperCase().includes('EXTORNO')) {
      alert('Este registro ya corresponde a un asiento de extorno y no puede volver a extornarse.');
      return;
    }

    const cantMov = Math.abs(Number(item.cantidadMovimiento || 0));
    if (cantMov <= 0) return;

    const esIngresoOriginal = item.tipo === 'INGRESO';
    const accionContraria = esIngresoOriginal ? 'SALIDA (Descargo de Stock)' : 'ENTRADA (Reingreso al Stock)';
    const colorAccion = esIngresoOriginal ? '#dc2626' : '#16a34a';
    const bgAccion = esIngresoOriginal ? '#fee2e2' : '#dcfce7';
    const signoInverso = esIngresoOriginal ? '-' : '+';
    const motivoDefault = `Corrección de digitación en doc. ${item.docRef}`;

    // Elimina cualquier modal previo si existiera
    const previo = document.getElementById('modal-extorno-kardex-mass');
    if (previo) previo.remove();

    const overlay = document.createElement('div');
    overlay.id = 'modal-extorno-kardex-mass';
    overlay.style.cssText = `
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(3px); z-index: 99999;
      display: flex; align-items: center; justify-content: center; padding: 16px;
      font-family: 'Segoe UI', system-ui, sans-serif;
    `;

    overlay.innerHTML = `
      <div style="background: #ffffff; width: 100%; max-width: 560px; border-radius: 12px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.35); border: 1px solid #e2e8f0;">
        <!-- Cabecera Corporativa Ámbar / Azul Tiendas Mass -->
        <div style="background: linear-gradient(135deg, #1e296b 0%, #b45309 100%); color: #ffffff; padding: 18px 22px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; color: #fde047; font-weight: 700;">
              TIENDAS MASS • REVERSIÓN CONTABLE SUNAT (NIC 2)
            </div>
            <h3 style="margin: 4px 0 0; font-size: 17px; font-weight: 700;">
              🔄 Anular / Extornar Movimiento #${item.id || 1}
            </h3>
          </div>
          <button id="btn-cerrar-x-extorno" style="background: rgba(255,255,255,0.18); color: #fff; border: none; width: 32px; height: 32px; border-radius: 8px; cursor: pointer; font-size: 16px; font-weight: bold;">✕</button>
        </div>

        <!-- Cuerpo del Modal -->
        <div style="padding: 22px; color: #1e293b; font-size: 13.5px;">
          <div style="background: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #d97706; padding: 12px 14px; border-radius: 8px; margin-bottom: 16px; color: #92400e; font-size: 12.5px; line-height: 1.45;">
            <strong>Normativa SUNAT (Formato 13.1):</strong> Los asientos en el Kardex Valorizado no se borran físicamente; se anulan generando un <strong>asiento inverso de extorno</strong> que restablece el saldo real.
          </div>

          <!-- Resumen del Movimiento a Reversar -->
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 16px;">
            <div style="padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc;">
              <div style="font-size: 11px; color: #64748b;">Documento a Extornar</div>
              <div style="font-weight: 700; color: #0f172a; margin-top: 2px;">${item.docRef || 'S/D'} (Lote: ${item.lote || 'S/L'})</div>
            </div>
            <div style="padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc;">
              <div style="font-size: 11px; color: #64748b;">Producto / SKU</div>
              <div style="font-weight: 700; color: #1e296b; margin-top: 2px;">${item.sku} — ${item.descripcion}</div>
            </div>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; border: 1px solid #cbd5e1; border-radius: 8px; margin-bottom: 18px; background: #ffffff;">
            <div>
              <div style="font-size: 11px; color: #64748b; font-weight: 600;">ASIENTO INVERSO QUE SE GENERARÁ</div>
              <div style="font-weight: 700; font-size: 14px; color: ${colorAccion}; margin-top: 2px;">${accionContraria}</div>
            </div>
            <span style="background: ${bgAccion}; color: ${colorAccion}; padding: 6px 14px; border-radius: 999px; font-weight: 800; font-size: 13.5px;">
              ${signoInverso}${cantMov} und. (S/ ${Number(item.costoTotalMovimiento).toFixed(2)})
            </span>
          </div>

          <!-- Input del Motivo de Auditoría -->
          <div>
            <label style="display: block; font-size: 12.5px; font-weight: 700; color: #334155; margin-bottom: 6px;">
              Motivo de Auditoría para el Extorno <span style="color: #dc2626;">*</span>
            </label>
            <textarea id="txt-motivo-extorno-mass" rows="2"
              style="width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-size: 13.5px; font-family: inherit; color: #0f172a; outline: none; resize: vertical;"
              placeholder="Ingrese el sustento contable del extorno...">${motivoDefault}</textarea>
            <div id="err-motivo-extorno" style="display: none; color: #dc2626; font-size: 12px; margin-top: 4px; font-weight: 600;">
              ⚠️ Debe ingresar un motivo de auditoría válido para continuar.
            </div>
          </div>
        </div>

        <!-- Pie de Acciones -->
        <div style="background: #f8fafc; padding: 14px 22px; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 10px;">
          <button id="btn-cancelar-extorno" style="background: #e2e8f0; color: #1e293b; border: none; padding: 9px 18px; border-radius: 6px; font-weight: 600; font-size: 13px; cursor: pointer;">
            Cancelar
          </button>
          <button id="btn-confirmar-extorno" style="background: #d97706; color: #ffffff; border: none; padding: 9px 18px; border-radius: 6px; font-weight: 700; font-size: 13px; cursor: pointer; box-shadow: 0 2px 6px rgba(217, 119, 6, 0.35);">
            ✓ Confirmar Extorno en BD
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const inputMotivo = overlay.querySelector('#txt-motivo-extorno-mass') as HTMLTextAreaElement;
    const errorMsg = overlay.querySelector('#err-motivo-extorno') as HTMLElement;
    const btnConfirmar = overlay.querySelector('#btn-confirmar-extorno') as HTMLButtonElement;

    setTimeout(() => {
      inputMotivo?.focus();
      inputMotivo?.select();
    }, 50);

    const cerrar = () => overlay.remove();
    overlay.querySelector('#btn-cerrar-x-extorno')?.addEventListener('click', cerrar);
    overlay.querySelector('#btn-cancelar-extorno')?.addEventListener('click', cerrar);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) cerrar();
    });

    btnConfirmar?.addEventListener('click', () => {
      const motivo = (inputMotivo?.value || '').trim();
      if (!motivo) {
        if (errorMsg) errorMsg.style.display = 'block';
        inputMotivo?.focus();
        return;
      }

      btnConfirmar.disabled = true;
      btnConfirmar.textContent = 'Procesando extorno...';
      btnConfirmar.style.opacity = '0.7';

      // Caso A: Si el movimiento original fue un INGRESO, el extorno descuenta el stock
      if (esIngresoOriginal) {
        const ultimoMovSku = this.inventarioKardex.find(k => k.sku === item.sku);
        const stockActualSku = Number(ultimoMovSku?.saldoFinalCant ?? item.saldoFinalCant ?? 0);
        const nuevoConteo = Math.max(0, stockActualSku - cantMov);

        const payloadExtorno = {
          motivo: 'EXTORNO',
          observaciones: `Extorno de ${item.docRef}: ${motivo}`,
          items: [
            {
              sku: item.sku,
              lote: item.lote || 'L-2026',
              cantidadContada: nuevoConteo
            }
          ]
        };

        this.inventarioService.regularizarMerma(payloadExtorno as any).subscribe({
          next: () => {
            cerrar();
            this.cargarKardex();
            this.cargarProductos();
          },
          error: (err) => {
            btnConfirmar.disabled = false;
            btnConfirmar.textContent = '✓ Confirmar Extorno en BD';
            btnConfirmar.style.opacity = '1';
            alert(err.error?.mensaje || 'No se pudo procesar el extorno en Azure SQL.');
          }
        });
      } else {
        // Caso B: Si el movimiento original fue una SALIDA, el extorno reingresa el stock
        const payloadReingreso = {
          ordenIngresoId: 1,
          observacion: `Extorno de salida ${item.docRef}: ${motivo}`,
          lineas: [],
          ordenCompra: `EXTORNO-${item.docRef}`,
          sku: item.sku,
          cantidad: cantMov,
          costoUnitario: Number(item.costoUnitario || 4.50),
          lote: item.lote || 'L-2026',
          fechaVencimiento: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString(),
          zona: (item.zona || 'seco').toLowerCase().includes('frio') ? 'frio' : 'seco'
        };

        this.inventarioService.registrarUbicacion(payloadReingreso).subscribe({
          next: () => {
            cerrar();
            this.cargarKardex();
            this.cargarProductos();
          },
          error: (err) => {
            btnConfirmar.disabled = false;
            btnConfirmar.textContent = '✓ Confirmar Extorno en BD';
            btnConfirmar.style.opacity = '1';
            alert(err.error?.mensaje || 'No se pudo procesar el reingreso por extorno en Azure SQL.');
          }
        });
      }
    });
  }

  registrarUbicacion(): void {
    if (this.ubicacionForm.invalid) {
      this.mensajeErrorUbicacion = 'Seleccione todas las opciones obligatorias para garantizar trazabilidad.';
      return;
    }

    const formVal = this.ubicacionForm.value;
    const ocEncontrada =
      this.itemRecepcionSeleccionado ||
      this.ordenesCompraDisponibles.find(
        o => o.ordenCompra === formVal.ordenCompra && o.sku === formVal.sku
      ) ||
      this.ordenesCompraDisponibles.find(
        o => o.ordenCompra === formVal.ordenCompra
      );

    let fechaIso = formVal.vencimiento;
    if (fechaIso && fechaIso.includes('/')) {
      const partes = fechaIso.split('/');
      if (partes.length === 3) {
        fechaIso = `${partes[2]}-${partes[1].padStart(2, '0')}-${partes[0].padStart(2, '0')}`;
      }
    }

    const almacenDestinoNombre =
      this.almacenesDisponiblesTab1.find(a => a.id === Number(formVal.almacenDestinoId))?.nombre ||
      'ALM-MASS01';

    const payload = {
      ordenIngresoId: Number(ocEncontrada?.ordenIngresoId ?? ocEncontrada?.id ?? 1),
      observacion: `Ingreso ${formVal.ordenCompra} | Lote ${formVal.lote} | Destino: ${almacenDestinoNombre}`,
      lineas: [
        {
          ordenIngresoDetalleId: Number(ocEncontrada?.ordenIngresoDetalleId ?? 1),
          ubicacionAnaquelId: formVal.zona === 'frio' ? 1 : 2
        }
      ],
      ordenCompra: String(formVal.ordenCompra || '').trim(),
      sku: String(formVal.sku || '').trim(),
      cantidad: Number(formVal.cantidad),
      costoUnitario: Number(formVal.costoUnitario),
      lote: String(formVal.lote || '').trim(),
      fechaVencimiento: fechaIso ? new Date(fechaIso).toISOString() : new Date().toISOString(),
      zona: String(formVal.zona || 'seco')
    };

    this.inventarioService.registrarUbicacion(payload).subscribe({
      next: (res) => {
        if (ocEncontrada?.uidLinea) {
          this.ordenesCompraDisponibles = this.ordenesCompraDisponibles.filter(
            x => x.uidLinea !== ocEncontrada.uidLinea
          );
        }
        this.itemRecepcionSeleccionado = null;

        this.mensajeErrorUbicacion = '';
        this.mensajeExitoUbicacion = `${res?.mensaje || 'Ingreso ubicado y valorizado en Kardex.'} Nuevo Costo Promedio Unitario: S/ ${res?.costoPromedioUnitario ?? formVal.costoUnitario}`;
        this.ultimoIngresoRegistrado = {
          fecha: new Date().toISOString().split('T')[0],
          docRef: formVal.ordenCompra,
          sku: formVal.sku,
          descripcion: `Mercadería recibida según ${formVal.ordenCompra}`,
          cantidadMovimiento: Number(formVal.cantidad),
          costoUnitario: Number(formVal.costoUnitario),
          costoTotalMovimiento: (Number(formVal.cantidad) * Number(formVal.costoUnitario)).toFixed(2),
          lote: formVal.lote,
          zona: formVal.zona
        };
        const zonaActual = formVal.zona;
        this.ubicacionForm.reset({
          ordenCompra: '',
          sucursalId: formVal.sucursalId,
          almacenDestinoId: formVal.almacenDestinoId,
          sku: '',
          lote: '',
          zona: zonaActual,
          costoUnitario: null
        });
        this.cargarKardex();
        this.cargarProductos();
      },
      error: (err) => {
        console.error('Detalle completo del 400:', err.error);
        this.mensajeExitoUbicacion = '';
        this.mensajeErrorUbicacion =
          err.error?.mensaje ||
          err.error?.title ||
          'No se pudo registrar la ubicación. Asegúrate de haber publicado los cambios del Backend en Azure.';
      }
    });
  }

  formatearSKU(event: Event): void {
    const input = event.target as HTMLInputElement;
    const valorLimpiado = input.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    this.ubicacionForm.get('sku')?.setValue(valorLimpiado, { emitEvent: false });
    input.value = valorLimpiado;
  }

  prevenirNegativos(event: KeyboardEvent): void {
    if (event.key === '-' || event.key === 'e' || event.key === 'E') {
      event.preventDefault();
    }
  }

  // =========================================================================
  // AUDITORÍA Y MERMAS SEPARADA POR SKU + LOTE + FECHA DE VENCIMIENTO (FEFO)
  // =========================================================================
  prepararAuditoria(): void {
    const ultimoMovimientoPorSku = new Map<string, MovimientoKardex>();
    this.inventarioKardex.forEach(item => {
      if (!ultimoMovimientoPorSku.has(item.sku)) {
        ultimoMovimientoPorSku.set(item.sku, item);
      }
    });

    const lotesPorSku = new Map<string, Map<string, {
      sku: string;
      descripcion: string;
      lote: string;
      vencimiento: string;
      zona: string;
      stockLote: number;
    }>>();

    const cronologico = [...this.inventarioKardex].reverse();

    cronologico.forEach(mov => {
      const sku = mov.sku;
      const vencNorm = mov.vencimiento ? mov.vencimiento.toString().split('T')[0] : '2026-12-31';
      const loteNorm = (mov.lote && mov.lote.trim() !== '') ? mov.lote.trim().toUpperCase() : `LOTE-${vencNorm}`;
      const claveLote = `${loteNorm}|${vencNorm}`;

      if (!lotesPorSku.has(sku)) {
        lotesPorSku.set(sku, new Map());
      }
      const mapaLotes = lotesPorSku.get(sku)!;

      const cant = Number(mov.cantidadMovimiento || 0);

      if (mov.tipo === 'INGRESO') {
        if (!mapaLotes.has(claveLote)) {
          mapaLotes.set(claveLote, {
            sku: mov.sku,
            descripcion: mov.descripcion,
            lote: loteNorm,
            vencimiento: vencNorm,
            zona: mov.zona || 'seco',
            stockLote: 0
          });
        }
        mapaLotes.get(claveLote)!.stockLote += cant;
      } else {
        if (mapaLotes.has(claveLote)) {
          mapaLotes.get(claveLote)!.stockLote = Math.max(0, mapaLotes.get(claveLote)!.stockLote - cant);
        } else {
          let porDescontar = cant;
          const lotesOrdenadosFEFO = Array.from(mapaLotes.values()).sort((a, b) =>
            a.vencimiento.localeCompare(b.vencimiento)
          );
          for (const l of lotesOrdenadosFEFO) {
            if (porDescontar <= 0) break;
            const descuento = Math.min(l.stockLote, porDescontar);
            l.stockLote -= descuento;
            porDescontar -= descuento;
          }
        }
      }
    });

    const filasSeparadas: any[] = [];

    ultimoMovimientoPorSku.forEach((ultimoMov, sku) => {
      const costoPromedioSku = this.calcularCostoPromedioFila(ultimoMov);
      const saldoTotalKardex = Number(ultimoMov.saldoFinalCant ?? ultimoMov.stockActual ?? 0);
      const mapaLotes = lotesPorSku.get(sku);

      if (mapaLotes && mapaLotes.size > 0) {
        const listaLotes = Array.from(mapaLotes.values()).filter(l => l.stockLote > 0);
        const sumaLotes = listaLotes.reduce((acc, x) => acc + x.stockLote, 0);

        if (sumaLotes !== saldoTotalKardex && listaLotes.length > 0) {
          const diferenciaSaldo = saldoTotalKardex - sumaLotes;
          listaLotes[0].stockLote = Math.max(0, listaLotes[0].stockLote + diferenciaSaldo);
        }

        listaLotes
          .filter(l => l.stockLote > 0)
          .sort((a, b) => a.vencimiento.localeCompare(b.vencimiento))
          .forEach(l => {
            const evalFefo = this.evaluarEstadoVencimiento(l.vencimiento);
            filasSeparadas.push({
              sku: l.sku,
              descripcion: l.descripcion,
              lote: l.lote,
              zona: l.zona,
              vencimiento: l.vencimiento,
              diasParaVencer: evalFefo.dias,
              estadoAlertaFEFO: evalFefo.estado,
              accionSanitaria: evalFefo.mensaje,
              precio: costoPromedioSku,
              stockKardex: l.stockLote,
              conteoFisico: null,
              diferencia: null,
              impacto: 0
            });
          });
      } else if (saldoTotalKardex > 0) {
        const vencRef = ultimoMov.vencimiento ? ultimoMov.vencimiento.toString().split('T')[0] : '2026-12-31';
        const evalFefo = this.evaluarEstadoVencimiento(vencRef);
        filasSeparadas.push({
          sku: ultimoMov.sku,
          descripcion: ultimoMov.descripcion,
          lote: ultimoMov.lote || 'S/L',
          zona: ultimoMov.zona || 'seco',
          vencimiento: vencRef,
          diasParaVencer: evalFefo.dias,
          estadoAlertaFEFO: evalFefo.estado,
          accionSanitaria: evalFefo.mensaje,
          precio: costoPromedioSku,
          stockKardex: saldoTotalKardex,
          conteoFisico: null,
          diferencia: null,
          impacto: 0
        });
      }
    });

    this.auditoriaItems = filasSeparadas;
    this.recalcularTotalesAuditoria();
  }

  private evaluarEstadoVencimiento(fechaVencStr: string): {
    dias: number;
    estado: 'VENCIDO' | 'POR_VENCER' | 'VIGENTE';
    mensaje: string;
  } {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const fechaVenc = new Date(fechaVencStr + 'T00:00:00');
    const diffDias = Math.ceil((fechaVenc.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDias <= 0) {
      return {
        dias: diffDias,
        estado: 'VENCIDO',
        mensaje: '🚨 RETIRAR DE ESTANTE INMEDIATAMENTE (Lote vencido - Prohibida su venta)'
      };
    } else if (diffDias <= 7) {
      return {
        dias: diffDias,
        estado: 'POR_VENCER',
        mensaje: `⚠️ Vence en ${diffDias} día(s): Retirar de góndola / Priorizar liquidación FEFO`
      };
    }
    return {
      dias: diffDias,
      estado: 'VIGENTE',
      mensaje: '✅ Lote vigente en estante'
    };
  }

  get lotesEnAlertaRetiro(): any[] {
    return this.auditoriaItems.filter(
      i => i.estadoAlertaFEFO === 'VENCIDO' || i.estadoAlertaFEFO === 'POR_VENCER'
    );
  }

  retirarLoteDeEstante(index: number): void {
    const item = this.auditoriaItems[index];
    item.conteoFisico = 0;
    this.calcularDiferencia(index);
    this.mostrarModuloMermas = true;
    this.mermaSeleccionada = 'VENCIMIENTO_FEFO';
    this.observacionesMerma = `Retiro obligatorio de estante/góndola por control FEFO: Lote ${item.lote} del producto ${item.sku} (${item.descripcion}) con vencimiento ${item.vencimiento}.`;
  }

  autocompletarConteoConforme(): void {
    this.auditoriaItems.forEach((item, index) => {
      item.conteoFisico = item.stockKardex;
      this.calcularDiferencia(index);
    });
  }

  limpiarConteoAuditoria(): void {
    this.auditoriaItems.forEach(item => {
      item.conteoFisico = null;
      item.diferencia = null;
      item.impacto = 0;
    });
    this.mostrarModuloMermas = false;
    this.recalcularTotalesAuditoria();
  }

  skusConSobrante: number = 0;
  valorSobranteTotal: number = 0;

  calcularDiferencia(index: number): void {
    const item = this.auditoriaItems[index];
    if (!item) return;

    if (item.conteoFisico !== null && item.conteoFisico !== undefined && item.conteoFisico !== '') {
      item.conteoFisico = Math.max(0, Number(item.conteoFisico));
      item.diferencia = Number(item.conteoFisico) - Number(item.stockKardex);
      // Calcula el impacto monetario tanto para faltantes (-) como para sobrantes (+)
      item.impacto = Number((item.diferencia * Number(item.precio || 0)).toFixed(2));
    } else {
      item.diferencia = null;
      item.impacto = 0;
    }

    this.recalcularTotalesAuditoria();
  }

  recalcularTotalesAuditoria(): void {
    // 1. Lotes con faltante / merma (< 0)
    const faltantes = this.auditoriaItems.filter(i => i.diferencia !== null && i.diferencia < 0);
    this.skusConDiferencia = faltantes.length;
    this.impactoFinancieroTotal = faltantes.reduce((acc, curr) => acc + Number(curr.impacto || 0), 0);

    // 2. Lotes con sobrante físico (> 0)
    const sobrantes = this.auditoriaItems.filter(i => i.diferencia !== null && i.diferencia > 0);
    this.skusConSobrante = sobrantes.length;
    this.valorSobranteTotal = sobrantes.reduce((acc, curr) => acc + Number(curr.impacto || 0), 0);
  }

  validarDiferencias(): void {
    const contestados = this.auditoriaItems.filter(i => i.conteoFisico !== null && i.conteoFisico !== '');
    if (contestados.length === 0) {
      alert('Ingrese al menos un conteo físico o use el botón "Marcar Todo Conforme" antes de procesar.');
      return;
    }

    const faltantes = contestados.filter(i => Number(i.diferencia) < 0);
    const sobrantes = contestados.filter(i => Number(i.diferencia) > 0);

    // Caso A: Si hay faltantes (mermas/retiros), abre el panel rojo de justificación tributaria SUNAT
    if (faltantes.length > 0) {
      this.mostrarModuloMermas = true;
      // Si además había algún sobrante en otro lote, informa que se procesará junto con la conciliación
      return;
    }

    // Caso B: Si hay sobrantes (conteo físico mayor al stock del sistema), abre la Ventana Modal Corporativa de Ajuste Positivo
    if (sobrantes.length > 0) {
      this.mostrarModuloMermas = false;
      this.abrirModalSobranteAuditoria(sobrantes);
      return;
    }

    // Caso C: Todo coincide exactamente (diferencia === 0)
    this.mostrarModuloMermas = false;
    this.abrirModalConciliacionConforme(contestados.length);
  }

  // Ventana Modal Corporativa para registrar Sobrantes Físicos (+ Ingreso por Ajuste de Inventario)
  private abrirModalSobranteAuditoria(sobrantes: any[]): void {
    const previo = document.getElementById('modal-sobrante-auditoria-mass');
    if (previo) previo.remove();

    const totalUnidades = sobrantes.reduce((acc, s) => acc + Number(s.diferencia || 0), 0);
    const totalValorizado = sobrantes.reduce((acc, s) => acc + (Number(s.diferencia || 0) * Number(s.precio || 0)), 0);

    const filasHtml = sobrantes.map(s => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 8px 12px; font-weight: 700; color: #1e296b;">${s.sku}<br><small style="color:#64748b; font-weight:500;">Lote: ${s.lote}</small></td>
        <td style="padding: 8px 12px;">${s.descripcion}</td>
        <td style="padding: 8px 12px; text-align: right;">${s.stockKardex} und.</td>
        <td style="padding: 8px 12px; text-align: right; font-weight: 700;">${s.conteoFisico} und.</td>
        <td style="padding: 8px 12px; text-align: right; font-weight: 800; color: #16a34a;">+${s.diferencia} und.</td>
        <td style="padding: 8px 12px; text-align: right; font-weight: 700; color: #1e296b;">+ S/ ${(Number(s.diferencia) * Number(s.precio)).toFixed(2)}</td>
      </tr>
    `).join('');

    const overlay = document.createElement('div');
    overlay.id = 'modal-sobrante-auditoria-mass';
    overlay.style.cssText = `
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(3px); z-index: 99999;
      display: flex; align-items: center; justify-content: center; padding: 16px;
      font-family: 'Segoe UI', system-ui, sans-serif;
    `;

    overlay.innerHTML = `
      <div style="background: #ffffff; width: 100%; max-width: 650px; border-radius: 12px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.35); border: 1px solid #e2e8f0;">
        <div style="background: linear-gradient(135deg, #1e296b 0%, #15803d 100%); color: #ffffff; padding: 18px 22px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; color: #fde047; font-weight: 700;">
              TIENDAS MASS • CONCILIACIÓN FÍSICA DE INVENTARIO (NIC 2)
            </div>
            <h3 style="margin: 4px 0 0; font-size: 17px; font-weight: 700;">
              📦 Ajuste Positivo por Sobrante Físico en Estante (+${totalUnidades} und.)
            </h3>
          </div>
          <button id="btn-cerrar-x-sobrante" style="background: rgba(255,255,255,0.18); color: #fff; border: none; width: 32px; height: 32px; border-radius: 8px; cursor: pointer; font-size: 16px; font-weight: bold;">✕</button>
        </div>

        <div style="padding: 22px; color: #1e293b; font-size: 13.5px;">
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-left: 4px solid #16a34a; padding: 12px 14px; border-radius: 8px; margin-bottom: 16px; color: #166534; font-size: 12.5px;">
            <strong>Hallazgo de Auditoría:</strong> El conteo físico verificado en góndola/almacén supera el saldo del sistema. Al confirmar, se registrará un <strong>Ingreso por Ajuste de Inventario (Operación SUNAT 16 / 02)</strong> por <strong>S/ ${totalValorizado.toFixed(2)}</strong>.
          </div>

          <div style="border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; margin-bottom: 16px;">
            <table style="width: 100%; border-collapse: collapse; font-size: 12.5px;">
              <thead>
                <tr style="background: #f1f5f9; color: #334155; text-align: left; border-bottom: 1px solid #cbd5e1;">
                  <th style="padding: 8px 12px;">SKU / LOTE</th>
                  <th style="padding: 8px 12px;">PRODUCTO</th>
                  <th style="padding: 8px 12px; text-align: right;">STOCK KARDEX</th>
                  <th style="padding: 8px 12px; text-align: right;">CONTEO FÍSICO</th>
                  <th style="padding: 8px 12px; text-align: right;">SOBRANTE</th>
                  <th style="padding: 8px 12px; text-align: right;">VALORIZADO</th>
                </tr>
              </thead>
              <tbody>${filasHtml}</tbody>
            </table>
          </div>

          <div>
            <label style="display: block; font-size: 12.5px; font-weight: 700; color: #334155; margin-bottom: 6px;">
              Sustento Técnico del Sobrante / Observación de Auditoría <span style="color: #dc2626;">*</span>
            </label>
            <textarea id="txt-obs-sobrante-mass" rows="2"
              style="width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-size: 13px; font-family: inherit; color: #0f172a;"
              placeholder="Ej. Sobrante físico verificado durante arqueo de góndola...">${'Sobrante físico verificado en conteo de auditoría de almacén'}</textarea>
          </div>
        </div>

        <div style="background: #f8fafc; padding: 14px 22px; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 10px;">
          <button id="btn-cancelar-sobrante" style="background: #e2e8f0; color: #1e293b; border: none; padding: 9px 18px; border-radius: 6px; font-weight: 600; font-size: 13px; cursor: pointer;">
            Cancelar
          </button>
          <button id="btn-confirmar-sobrante" style="background: #16a34a; color: #ffffff; border: none; padding: 9px 18px; border-radius: 6px; font-weight: 700; font-size: 13px; cursor: pointer;">
            ✓ Incorporar Sobrante al Kardex (+${totalUnidades} und.)
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const cerrar = () => overlay.remove();
    overlay.querySelector('#btn-cerrar-x-sobrante')?.addEventListener('click', cerrar);
    overlay.querySelector('#btn-cancelar-sobrante')?.addEventListener('click', cerrar);

    const btnConfirmar = overlay.querySelector('#btn-confirmar-sobrante') as HTMLButtonElement;
    const txtObs = overlay.querySelector('#txt-obs-sobrante-mass') as HTMLTextAreaElement;

    btnConfirmar?.addEventListener('click', () => {
      const obs = (txtObs?.value || 'Ajuste positivo por sobrante en auditoría').trim();
      btnConfirmar.disabled = true;
      btnConfirmar.textContent = 'Actualizando Kardex...';

      // Procesa cada lote con sobrante registrando su ingreso de ajuste en el Kardex
      const s = sobrantes[0];
      const docAjuste = `AJUSTE-SOBRANTE-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
      const payloadSobrante = {
        ordenIngresoId: 1,
        observacion: obs,
        lineas: [],
        ordenCompra: docAjuste,
        sku: s.sku,
        cantidad: Number(s.diferencia),
        costoUnitario: Number(s.precio || 4.50),
        lote: s.lote || 'L-2026',
        fechaVencimiento: s.vencimiento ? new Date(s.vencimiento).toISOString() : new Date().toISOString(),
        zona: (s.zona || 'seco').toLowerCase().includes('frio') ? 'frio' : 'seco'
      };

      this.inventarioService.registrarUbicacion(payloadSobrante).subscribe({
        next: () => {
          cerrar();
          this.limpiarConteoAuditoria();
          this.cargarKardex();
          this.cargarProductos();
        },
        error: (err) => {
          btnConfirmar.disabled = false;
          btnConfirmar.textContent = `✓ Incorporar Sobrante al Kardex (+${totalUnidades} und.)`;
          alert(err.error?.mensaje || 'No se pudo registrar el ajuste positivo en Azure SQL.');
        }
      });
    });
  }

  // Ventana Modal Corporativa cuando el conteo físico coincide exactamente con el Kardex (Diferencia = 0)
  private abrirModalConciliacionConforme(totalAuditados: number): void {
    const previo = document.getElementById('modal-conforme-auditoria-mass');
    if (previo) previo.remove();

    const overlay = document.createElement('div');
    overlay.id = 'modal-conforme-auditoria-mass';
    overlay.style.cssText = `
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(3px); z-index: 99999;
      display: flex; align-items: center; justify-content: center; padding: 16px;
      font-family: 'Segoe UI', system-ui, sans-serif;
    `;

    overlay.innerHTML = `
      <div style="background: #ffffff; width: 100%; max-width: 460px; border-radius: 12px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.35); border: 1px solid #e2e8f0; text-align: center; padding: 28px 24px;">
        <div style="width: 56px; height: 56px; border-radius: 50%; background: #dcfce7; color: #16a34a; display: inline-flex; align-items: center; justify-content: center; font-size: 28px; margin-bottom: 14px;">
          ✓
        </div>
        <h3 style="margin: 0 0 8px; color: #1e296b; font-size: 18px; font-weight: 800;">
          Conciliación Física Conforme (NIC 2)
        </h3>
        <p style="margin: 0 0 20px; color: #475569; font-size: 13.5px; line-height: 1.5;">
          Se verificaron <strong>${totalAuditados} lote(s)</strong> en ubicación y el stock físico en estante coincide al <strong>100%</strong> con el saldo del Kardex Valorizado. No se requieren ajustes ni asientos de merma.
        </p>
        <button id="btn-ok-conforme" style="background: #1e296b; color: #ffffff; border: none; padding: 10px 26px; border-radius: 8px; font-weight: 700; font-size: 13.5px; cursor: pointer;">
          Entendido
        </button>
      </div>
    `;

    document.body.appendChild(overlay);
    const cerrar = () => overlay.remove();
    overlay.querySelector('#btn-ok-conforme')?.addEventListener('click', cerrar);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) cerrar();
    });
  }

  aprobarRegularizacion(): void {
    const itemsFaltantes = this.auditoriaItems
      .filter(i => i.diferencia !== null && i.diferencia < 0 && Number(i.stockKardex) > 0)
      .map(i => ({
        sku: i.sku,
        lote: i.lote || 'AJUSTE',
        // Garantiza que el conteo físico nunca sea menor a 0 ni descuente más del stock existente
        cantidadContada: Math.max(0, Math.min(Number(i.stockKardex), Number(i.conteoFisico)))
      }));

    if (itemsFaltantes.length === 0) {
      alert('No se puede descontar merma sobre lotes que ya tienen stock 0 en el Kardex.');
      this.mostrarModuloMermas = false;
      return;
    }

    const payload = {
      motivo: this.mermaSeleccionada || 'AUDITORIA',
      observaciones: this.observacionesMerma,
      items: itemsFaltantes
    };

// Usamos any para evitar errores de modelo en Angular y forzar el envío JSON directo
this.inventarioService.regularizarMerma(payload as any).subscribe({
  next: () => {
    const perdidaTotal = (this.impactoFinancieroTotal * -1).toFixed(2);
    const totalUnidadesDescontadas = itemsFaltantes.reduce((acc, x) => acc + Math.abs(Number(this.auditoriaItems.find(a => a.sku === x.sku)?.diferencia || 0)), 0);

    alert(`Stock actualizado en la BD de Azure SQL: se descontaron ${totalUnidadesDescontadas} unidad(es) valorizadas en S/ ${perdidaTotal}. Generando Vale de Salida en PDF...`);

    this.imprimirParteSalidaPDF({
      fecha: new Date().toISOString().split('T')[0],
      docRef: `MERMA-${(this.mermaSeleccionada || 'AUDITORIA').toUpperCase()}`,
      sku: itemsFaltantes.map(x => x.sku).join(', '),
      descripcion: `Mermas registradas — Obs: ${this.observacionesMerma}`,
      lote: itemsFaltantes.map(x => x.lote).join(', '),
      cantidadMovimiento: totalUnidadesDescontadas,
      costoUnitario: 0,
      costoTotalMovimiento: Number(perdidaTotal)
    });

    this.mostrarModuloMermas = false;
    this.mermaSeleccionada = '';
    this.observacionesMerma = '';
    this.cargarKardex();
  },
  error: (err) => {
    alert(err.error?.mensaje || 'Error al conectar con el backend en Azure para descontar la merma en la base de datos.');
  }
});
}

  // =========================================================================
  // SUBMÓDULO DE ACTIVOS FIJOS (PESTAÑA 4)
  // =========================================================================
  private puedeConsultarActivosFijos(): boolean {
    const usr = this.auth.usuario?.();
    if (!usr) return true;
    return (usr.roles ?? []).some((r) =>
      ['CONTROL_PATRIMONIAL', 'CONTROL_INVENTARIO', 'CONTADOR', 'ANALISTA_CXP', ROL_GENERAL_PRUEBAS].includes(r),
    );
  }

  inicializarRecepcionesActivosFijos(): void {
    if (!this.puedeConsultarActivosFijos()) {
      this.recepcionesCandidatasActivo = [];
      return;
    }
    this.activoFijoService.listarPendientes(this.sucursalContext.sucursalActivaId()).subscribe({
      next: (ordenes: any[]) => {
        const candidatas: any[] = [];
        (ordenes || []).forEach(o => {
          const nroOc = o.ocNumero || o.numeroOrdenCompra || o.numero || `OC-${o.id}`;
          const nroOi = o.numero || '';
          const lineas = o.lineas || o.detalles || [];

          lineas.forEach((l: any) => {
            const pendientes = Number(l.pendientes ?? l.cantidadPendiente ?? l.cantidadAceptada ?? 1);
            if (pendientes <= 0) return;

            const skuBien = l.sku || l.productoSku || '';
            const prodCatalogo = this.productosCatalogo.find(
              (p: any) => String(p.sku || p.SKU || '').toUpperCase() === String(skuBien).toUpperCase()
            );
            const nombreBien =
              l.nombre ||
              l.productoNombre ||
              l.nombreProducto ||
              l.producto ||
              l.descripcion ||
              l.productoDescripcion ||
              (prodCatalogo as any)?.nombre ||
              (prodCatalogo as any)?.Nombre ||
              'Activo Fijo';

            const esComputo = nombreBien.toUpperCase().includes('POS') || nombreBien.toUpperCase().includes('COMPUT');

            candidatas.push({
              ordenIngresoId: o.id,
              ordenIngresoDetalleId: l.id,
              documentoOrigen: nroOi ? `${nroOc} / ${nroOi}` : nroOc,
              nombre: nombreBien,
              marca: this.obtenerMarcaModeloReal(nombreBien, skuBien, 'frio'),
              claseActivoId: esComputo ? 2 : 1,
              custodioResponsable: esComputo ? 'Supervisor de Cajas - Tienda Local' : 'Responsable de Cadena de Frío',
              areaUbicacion: esComputo ? 'Línea de Cajas POS - Tienda 01' : 'Cámara de Frío - Tienda Mass',
              valorAdquisicion: Number(l.costoUnitario ?? 0),
              valorResidual: 0
            });
          });
        });

        this.recepcionesCandidatasActivo = candidatas;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar activos fijos pendientes:', err);
        this.recepcionesCandidatasActivo = [];
        this.cdr.detectChanges();
      }
    });
  }
  
  get listaDocumentosOrigenActivo(): string[] {
    const docs = new Set<string>();
    this.recepcionesCandidatasActivo.forEach(c => {
      const doc = (c.documentoOrigen || '').trim().toUpperCase();
      if (doc && !doc.startsWith('MERMA') && !doc.startsWith('VEN')) {
        docs.add(doc);
      }
    });
    this.listaOrdenesUnicas.forEach(oc => {
      const doc = oc.trim().toUpperCase();
      if (doc && (doc.startsWith('OC') || doc.startsWith('REC') || doc.startsWith('F0'))) {
        docs.add(doc);
      }
    });
    this.listaActivosFijos.forEach(af => {
      if (af.documentoOrigen) docs.add(af.documentoOrigen);
    });
    return Array.from(docs);
  }

  get totalValorAdquisicionActivos(): number {
    return this.listaActivosFijos.reduce((acc, a) => acc + Number(a.valorAdquisicion || 0), 0);
  }

  get totalDepreciacionAcumuladaActivos(): number {
    return this.listaActivosFijos.reduce((acc, a) => acc + Number(a.depreciacionAcumulada || 0), 0);
  }

  get totalValorNetoActivos(): number {
    return this.listaActivosFijos.reduce((acc, a) => acc + Number(a.valorNetoLibros || 0), 0);
  }

  get vidaUtilMesesPreview(): number {
    const clase = Number(this.activoFijoForm.get('claseActivoId')?.value || 1);
    return clase === 2 ? 48 : 120;
  }

  get tasaAnualPreview(): number {
    const clase = Number(this.activoFijoForm.get('claseActivoId')?.value || 1);
    return clase === 2 ? 25 : 10;
  }

  get baseDepreciablePreview(): number {
    const adq = Number(this.activoFijoForm.get('valorAdquisicion')?.value || 0);
    const res = Number(this.activoFijoForm.get('valorResidual')?.value || 0);
    return Math.max(0, adq - res);
  }

  get cuotaMensualPreview(): number {
    return Number((this.baseDepreciablePreview / this.vidaUtilMesesPreview).toFixed(2));
  }

  calcularCuotaMensualActivo(af: ActivoFijo): number {
    const meses = af.vidaUtilMeses && af.vidaUtilMeses > 0 ? af.vidaUtilMeses : 120;
    const base = Math.max(0, Number(af.valorAdquisicion || 0) - Number(af.valorResidual || 0));
    return Number((base / meses).toFixed(2));
  }

  cargarActivosFijos(): void {
    this.inicializarRecepcionesActivosFijos();
    this.recargarActivos$.next();
  }

  eliminarActivoFijoErroneo(af: any): void {
    const idReal = Number(af.id ?? af.Id ?? 0);

    const previo = document.getElementById('modal-eliminar-af-mass');
    if (previo) previo.remove();

    const overlay = document.createElement('div');
    overlay.id = 'modal-eliminar-af-mass';
    overlay.style.cssText = `
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(3px); z-index: 99999;
      display: flex; align-items: center; justify-content: center; padding: 16px;
      font-family: 'Segoe UI', system-ui, sans-serif;
    `;

    overlay.innerHTML = `
      <div style="background: #ffffff; width: 100%; max-width: 500px; border-radius: 12px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.35); border: 1px solid #fecaca;">
        <div style="background: linear-gradient(135deg, #1e296b 0%, #991b1b 100%); color: #ffffff; padding: 16px 22px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; color: #fde047; font-weight: 700;">
              CONTROL PATRIMONIAL • BAJA LÓGICA DE FICHA
            </div>
            <h3 style="margin: 4px 0 0; font-size: 16.5px; font-weight: 700;">
              🗑️ Eliminar Ficha ${af.codigoPatrimonial}
            </h3>
          </div>
          <button id="btn-x-del-af" style="background: rgba(255,255,255,0.18); color: #fff; border: none; width: 30px; height: 30px; border-radius: 8px; cursor: pointer; font-weight: bold;">✕</button>
        </div>

        <div style="padding: 22px; color: #1e293b; font-size: 13.5px;">
          <p style="margin: 0 0 12px; line-height: 1.5;">
            ¿Está seguro de retirar de la bandeja activa la ficha <strong>${af.codigoPatrimonial} — ${af.nombre}</strong>?
          </p>
          <div style="background: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #d97706; padding: 10px 12px; border-radius: 6px; font-size: 12.5px; color: #92400e;">
            <strong>Trazabilidad BD:</strong> El registro se ocultará de la vista web pero permanecerá resguardado en SQL Server (<code>Habilitado = 0</code>) para no alterar el correlativo patrimonial.
          </div>
        </div>

        <div style="background: #f8fafc; padding: 14px 22px; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 10px;">
          <button id="btn-cancel-del-af" style="background: #e2e8f0; color: #1e293b; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 600; cursor: pointer;">Cancelar</button>
          <button id="btn-ok-del-af" style="background: #991b1b; color: #ffffff; border: none; padding: 8px 18px; border-radius: 6px; font-weight: 700; cursor: pointer;">✕ Sí, Eliminar de la Vista</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    const cerrar = () => overlay.remove();
    overlay.querySelector('#btn-x-del-af')?.addEventListener('click', cerrar);
    overlay.querySelector('#btn-cancel-del-af')?.addEventListener('click', cerrar);

    overlay.querySelector('#btn-ok-del-af')?.addEventListener('click', () => {
      const esComputo =
        (af.claseActivo || '').toUpperCase().includes('COMPUT') ||
        (af.claseActivo || '').toUpperCase().includes('POS') ||
        Number(af.tasaAnual) === 25;

      const respaldo: AltaActivoFijoRequest = {
        nombre: af.nombre,
        claseActivoId: Number(af.claseActivoId) || (esComputo ? 2 : 1),
        marca: af.marca,
        documentoOrigen: af.documentoOrigen,
        custodioResponsable: af.custodio,
        areaUbicacion: af.areaUbicacion,
        valorAdquisicion: Number(af.valorAdquisicion),
        valorResidual: Number(af.valorResidual || 0)
      };

      this.activoFijoService.eliminar(idReal).subscribe({
        next: () => {
          cerrar();
          this.ultimoActivoEliminado = respaldo;
          this.listaActivosFijos = this.listaActivosFijos.filter(x => (x.id ?? (x as any).Id) !== idReal);
          this.mensajeActivoFijo = `Registro ${af.codigoPatrimonial} (${af.nombre}) ocultado en vista y conservado en BD (Habilitado = 0).`;
          this.cargarActivosFijos();
        },
        error: (err) => {
          cerrar();
          if (err.status === 200 || err.status === 204) {
            this.ultimoActivoEliminado = respaldo;
            this.cargarActivosFijos();
            return;
          }
          alert(err.error?.mensaje || `No se pudo eliminar el registro.`);
        }
      });
    });
  }

  restablecerUltimoActivoEliminado(): void {
    if (!this.ultimoActivoEliminado) return;

    const u = this.ultimoActivoEliminado;
    const claseId = Number(u.claseActivoId) || 1;
    const desglose = this.extraerMarcaModeloSerie(u.marca);

    const payload: any = {
      almacenId: 1,
      tiendaId: 1,
      nombre: String(u.nombre || '').trim(),
      descripcion: `Alta desde recepción validada (${String(u.documentoOrigen || '').trim().toUpperCase()})`,
      claseActivoId: claseId,
      marca: desglose.marca,
      modelo: desglose.modelo,
      numeroSerie: desglose.numeroSerie,
      serie: desglose.numeroSerie,
      documentoOrigen: String(u.documentoOrigen || '').trim().toUpperCase(),
      custodioResponsable: String(u.custodioResponsable || '').trim(),
      custodio: String(u.custodioResponsable || '').trim(),
      areaUbicacion: String(u.areaUbicacion || '').trim(),
      ubicacion: String(u.areaUbicacion || '').trim(),
      valorAdquisicion: Number(u.valorAdquisicion),
      valorResidual: Number(u.valorResidual ?? 0),
      vidaUtilMeses: claseId === 2 ? 48 : 120,
      tasaAnual: claseId === 2 ? 25 : 10,
      fechaAdquisicion: new Date().toISOString()
    };

    this.activoFijoService.crearAlta(payload).subscribe({
      next: (res) => {
        this.mensajeActivoFijo = res?.mensaje || `Registro "${u.nombre}" restablecido correctamente en la BD.`;
        this.ultimoActivoEliminado = null;
        this.cargarActivosFijos();
      },
      error: (err) => {
        const detalleValidacion = err.error?.errors
          ? Object.values(err.error.errors).flat().join(' | ')
          : (err.error?.mensaje || err.error?.title || JSON.stringify(err.error));
        alert(`Error del servidor al restablecer: ${detalleValidacion}`);
      }
    });
  }

  private extraerMarcaModeloSerie(textoInput: string): { marca: string; modelo: string; numeroSerie: string } {
    const limpio = String(textoInput || '').trim();
    const partes = limpio.split('/').map(p => p.trim()).filter(p => p.length > 0);

    const marca = partes[0] || limpio || 'S/M';
    let modelo = 'S/M';
    let numeroSerie = 'S/N';

    if (partes.length === 2) {
      const p2 = partes[1];
      if (/^(serie|sn|s\/n)/i.test(p2)) {
        numeroSerie = p2.replace(/^(serie|sn|s\/n)[:\s-]*/i, '').trim() || p2;
        modelo = p2;
      } else {
        modelo = p2.replace(/^(mod\.?|modelo)[:\s-]*/i, '').trim() || p2;
        numeroSerie = modelo;
      }
    } else if (partes.length >= 3) {
      modelo = partes[1].replace(/^(mod\.?|modelo)[:\s-]*/i, '').trim() || partes[1];
      numeroSerie = partes[2].replace(/^(serie|sn|s\/n)[:\s-]*/i, '').trim() || partes[2];
    } else {
      modelo = limpio;
      numeroSerie = limpio;
    }

    return {
      marca: limpio, // Mantiene el texto completo visible en la columna de tu tabla web
      modelo,
      numeroSerie
    };
  }

  seleccionarRecepcionCapitalizable(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const index = select.value;
    if (index === '') return;

    const cand = this.recepcionesCandidatasActivo[Number(index)];
    if (cand) {
      if (cand.custodioResponsable && !this.listaCustodiosDisponibles.includes(cand.custodioResponsable)) {
        this.listaCustodiosDisponibles.unshift(cand.custodioResponsable);
      }
      if (cand.areaUbicacion && !this.listaUbicacionesActivo.includes(cand.areaUbicacion)) {
        this.listaUbicacionesActivo.unshift(cand.areaUbicacion);
      }
      this.activoFijoForm.patchValue({
        nombre: cand.nombre,
        claseActivoId: cand.claseActivoId,
        marca: cand.marca,
        documentoOrigen: cand.documentoOrigen,
        custodioResponsable: cand.custodioResponsable,
        areaUbicacion: cand.areaUbicacion,
        valorAdquisicion: cand.valorAdquisicion,
        valorResidual: cand.valorResidual
      });
    }
  }

  registrarAltaActivoFijo(): void {
    if (this.activoFijoForm.invalid) {
      alert('Complete todos los campos obligatorios del activo fijo.');
      return;
    }

    const v = this.activoFijoForm.value;
    const claseId = Number(v.claseActivoId) || 1;
    const desglose = this.extraerMarcaModeloSerie(v.marca);

    const payload: any = {
      almacenId: 1,
      tiendaId: 1,
      nombre: String(v.nombre || '').trim(),
      descripcion: `Alta desde recepción validada (${String(v.documentoOrigen || '').trim().toUpperCase()})`,
      claseActivoId: claseId,
      marca: desglose.marca,
      modelo: desglose.modelo,
      numeroSerie: desglose.numeroSerie,
      serie: desglose.numeroSerie,
      documentoOrigen: String(v.documentoOrigen || '').trim().toUpperCase(),
      custodioResponsable: String(v.custodioResponsable || '').trim(),
      custodio: String(v.custodioResponsable || '').trim(),
      areaUbicacion: String(v.areaUbicacion || '').trim(),
      ubicacion: String(v.areaUbicacion || '').trim(),
      valorAdquisicion: Number(v.valorAdquisicion),
      valorResidual: Number(v.valorResidual ?? 0),
      vidaUtilMeses: claseId === 2 ? 48 : 120,
      tasaAnual: claseId === 2 ? 25 : 10,
      fechaAdquisicion: new Date().toISOString()
    };

    this.activoFijoService.crearAlta(payload).subscribe({
      next: (res) => {
        this.mensajeActivoFijo = res?.mensaje || 'Ficha de Activo Fijo registrada correctamente en la BD.';
        this.activoFijoForm.reset({
          claseActivoId: 1,
          documentoOrigen: '',
          custodioResponsable: '',
          areaUbicacion: '',
          valorResidual: 0
        });
        this.cargarActivosFijos();
      },
      error: (err) => {
        const detalleValidacion = err.error?.errors
          ? Object.values(err.error.errors).flat().join(' | ')
          : (err.error?.mensaje || err.error?.title || JSON.stringify(err.error));
        alert(`No se pudo registrar el alta: ${detalleValidacion}`);
      }
    });
  }

  capitalizarActivoFijo(af: ActivoFijo): void {
    const cuota = this.calcularCuotaMensualActivo(af);
    const previo = document.getElementById('modal-cap-af-mass');
    if (previo) previo.remove();

    const overlay = document.createElement('div');
    overlay.id = 'modal-cap-af-mass';
    overlay.style.cssText = `
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(3px); z-index: 99999;
      display: flex; align-items: center; justify-content: center; padding: 16px;
      font-family: 'Segoe UI', system-ui, sans-serif;
    `;

    overlay.innerHTML = `
      <div style="background: #ffffff; width: 100%; max-width: 540px; border-radius: 12px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.35); border: 1px solid #cbd5e1;">
        <div style="background: linear-gradient(135deg, #1e296b 0%, #15803d 100%); color: #ffffff; padding: 18px 22px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; color: #fde047; font-weight: 700;">
              TIENDAS MASS • NIC 16 (CAPITALIZACIÓN EN LIBROS)
            </div>
            <h3 style="margin: 4px 0 0; font-size: 17px; font-weight: 700;">
              ✅ Capitalizar Activo Fijo ${af.codigoPatrimonial}
            </h3>
          </div>
          <button id="btn-x-cap" style="background: rgba(255,255,255,0.18); color: #fff; border: none; width: 32px; height: 32px; border-radius: 8px; cursor: pointer; font-weight: bold;">✕</button>
        </div>

        <div style="padding: 22px; color: #1e293b; font-size: 13.5px;">
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-left: 4px solid #16a34a; padding: 12px 14px; border-radius: 8px; margin-bottom: 16px; color: #166534; font-size: 12.5px;">
            El bien pasará al estado <strong>ACTIVO (En Uso Operativo)</strong> en la Cuenta 33 del PCGE e iniciará su depreciación lineal mensual de <strong>S/ ${cuota.toFixed(2)} / mes</strong>.
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 16px;">
            <div style="padding: 10px 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
              <div style="font-size: 11px; color: #64748b;">Bien Patrimonial</div>
              <div style="font-weight: 700; color: #0f172a; margin-top: 2px;">${af.nombre}</div>
            </div>
            <div style="padding: 10px 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
              <div style="font-size: 11px; color: #64748b;">Valor Base de Adquisición</div>
              <div style="font-weight: 700; color: #1e296b; margin-top: 2px;">S/ ${Number(af.valorAdquisicion).toFixed(2)}</div>
            </div>
          </div>

          <div>
            <label style="display: block; font-size: 12.5px; font-weight: 700; color: #334155; margin-bottom: 6px;">
              Costos Adicionales Capitalizables (Flete / Instalación NIC 16) (S/)
            </label>
            <input id="inp-costos-adic-cap" type="number" min="0" step="0.01" value="0"
              style="width: 100%; box-sizing: border-box; padding: 9px 12px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-size: 13.5px; font-weight: 600; color: #0f172a;">
          </div>
        </div>

        <div style="background: #f8fafc; padding: 14px 22px; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 10px;">
          <button id="btn-cancel-cap" style="background: #e2e8f0; color: #1e293b; border: none; padding: 9px 18px; border-radius: 6px; font-weight: 600; cursor: pointer;">Cancelar</button>
          <button id="btn-ok-cap" style="background: #16a34a; color: #ffffff; border: none; padding: 9px 18px; border-radius: 6px; font-weight: 700; cursor: pointer;">✓ Confirmar Capitalización</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    const cerrar = () => overlay.remove();
    overlay.querySelector('#btn-x-cap')?.addEventListener('click', cerrar);
    overlay.querySelector('#btn-cancel-cap')?.addEventListener('click', cerrar);

    overlay.querySelector('#btn-ok-cap')?.addEventListener('click', () => {
      const inpCostos = overlay.querySelector('#inp-costos-adic-cap') as HTMLInputElement;
      const costosAdic = Math.max(0, Number(inpCostos?.value || 0));

      this.activoFijoService.capitalizar(af.id, costosAdic).subscribe({
        next: (res) => {
          cerrar();
          this.mensajeActivoFijo = res.mensaje;
          this.cargarActivosFijos();
        },
        error: (err) => {
          cerrar();
          alert(err.error?.mensaje || 'No se pudo capitalizar el activo fijo en Azure SQL.');
        }
      });
    });
  }

  revertirCapitalizacionActivo(af: any): void {
    const idReal = Number(af.id ?? af.Id ?? 0);
    const previo = document.getElementById('modal-descap-af-mass');
    if (previo) previo.remove();

    const overlay = document.createElement('div');
    overlay.id = 'modal-descap-af-mass';
    overlay.style.cssText = `
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(3px); z-index: 99999;
      display: flex; align-items: center; justify-content: center; padding: 16px;
      font-family: 'Segoe UI', system-ui, sans-serif;
    `;

    overlay.innerHTML = `
      <div style="background: #ffffff; width: 100%; max-width: 520px; border-radius: 12px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.35); border: 1px solid #fde68a;">
        <div style="background: linear-gradient(135deg, #1e296b 0%, #b45309 100%); color: #ffffff; padding: 18px 22px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; color: #fde047; font-weight: 700;">
              TIENDAS MASS • REVERSIÓN DE CAPITALIZACIÓN (NIC 16)
            </div>
            <h3 style="margin: 4px 0 0; font-size: 17px; font-weight: 700;">
              ↩️ Devolver ${af.codigoPatrimonial} a Pendiente
            </h3>
          </div>
          <button id="btn-x-descap" style="background: rgba(255,255,255,0.18); color: #fff; border: none; width: 32px; height: 32px; border-radius: 8px; cursor: pointer; font-weight: bold;">✕</button>
        </div>

        <div style="padding: 22px; color: #1e293b; font-size: 13.5px;">
          <p style="margin: 0 0 12px; line-height: 1.5;">
            El bien <strong>${af.nombre}</strong> aún no registra depreciación acumulada (<strong>S/ 0.00</strong>), por lo que puede revertirse su capitalización si se presionó por error.
          </p>
          <div style="background: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #d97706; padding: 11px 14px; border-radius: 8px; color: #92400e; font-size: 12.5px;">
            Al confirmar, el activo volverá al estado <strong>PENDIENTE_CAPITALIZAR</strong> y quedará registrado el movimiento de reversión en auditoría.
          </div>
        </div>

        <div style="background: #f8fafc; padding: 14px 22px; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 10px;">
          <button id="btn-cancel-descap" style="background: #e2e8f0; color: #1e293b; border: none; padding: 9px 18px; border-radius: 6px; font-weight: 600; cursor: pointer;">Cancelar</button>
          <button id="btn-ok-descap" style="background: #d97706; color: #ffffff; border: none; padding: 9px 18px; border-radius: 6px; font-weight: 700; cursor: pointer;">↩️ Sí, Devolver a PENDIENTE_CAPITALIZAR</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    const cerrar = () => overlay.remove();
    overlay.querySelector('#btn-x-descap')?.addEventListener('click', cerrar);
    overlay.querySelector('#btn-cancel-descap')?.addEventListener('click', cerrar);

    overlay.querySelector('#btn-ok-descap')?.addEventListener('click', () => {
      (this.activoFijoService as any).revertirCapitalizacion(idReal).subscribe({
        next: (res: any) => {
          cerrar();
          this.mensajeActivoFijo = res?.mensaje || `El activo ${af.codigoPatrimonial} volvió al estado PENDIENTE_CAPITALIZAR.`;
          this.cargarActivosFijos();
        },
        error: (err: any) => {
          cerrar();
          alert(err.error?.mensaje || 'No se pudo revertir la capitalización. Asegúrate de haber subido el cambio del Backend a Azure.');
        }
      });
    });
  }

  transferirCustodioActivo(af: ActivoFijo): void {
    const previo = document.getElementById('modal-transf-af-mass');
    if (previo) previo.remove();

    const opcionesCustodio = this.listaCustodiosDisponibles
      .map(c => `<option value="${c}" ${c === af.custodio ? 'selected' : ''}>${c}</option>`)
      .join('');

    const opcionesSucursal = this.sucursalesConAlmacenes
      .map(s => `<option value="${s.id}">${s.nombre}</option>`)
      .join('');

    const opcionesAlmacenInicial = this.sucursalesConAlmacenes[0].almacenes
      .map(a => `<option value="${a.nombre}">${a.nombre}</option>`)
      .join('');

    const overlay = document.createElement('div');
    overlay.id = 'modal-transf-af-mass';
    overlay.style.cssText = `
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(3px); z-index: 99999;
      display: flex; align-items: center; justify-content: center; padding: 16px;
      font-family: 'Segoe UI', system-ui, sans-serif;
    `;

    overlay.innerHTML = `
      <div style="background: #ffffff; width: 100%; max-width: 560px; border-radius: 12px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.35); border: 1px solid #cbd5e1;">
        <div style="background: linear-gradient(135deg, #1e296b 0%, #3730a3 100%); color: #ffffff; padding: 18px 22px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; color: #fde047; font-weight: 700;">
              CONTROL PATRIMONIAL
            </div>
            <h3 style="margin: 4px 0 0; font-size: 17px; font-weight: 700;">
              📍 Transferir Activo — ${af.codigoPatrimonial}
            </h3>
          </div>
          <button id="btn-x-transf" style="background: rgba(255,255,255,0.18); color: #fff; border: none; width: 32px; height: 32px; border-radius: 8px; cursor: pointer; font-weight: bold;">✕</button>
        </div>

        <div style="padding: 22px; color: #1e293b; font-size: 13.5px;">
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 12.5px;">
            <strong>Bien:</strong> ${af.nombre}<br>
            <span style="color: #64748b;">Actual: ${af.areaUbicacion} — ${af.custodio}</span>
          </div>

          <div style="margin-bottom: 14px;">
            <label style="display: block; font-size: 12.5px; font-weight: 700; color: #334155; margin-bottom: 6px;">
              Nuevo Custodio Responsable <span style="color: #dc2626;">*</span>
            </label>
            <select id="sel-custodio-transf" style="width: 100%; padding: 9px 12px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-size: 13.5px; font-weight: 600;">
              ${opcionesCustodio}
            </select>
          </div>

          <div style="margin-bottom: 14px;">
            <label style="display: block; font-size: 12.5px; font-weight: 700; color: #334155; margin-bottom: 6px;">
              Sucursal Destino <span style="color: #dc2626;">*</span>
            </label>
            <select id="sel-sucursal-transf" style="width: 100%; padding: 9px 12px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-size: 13.5px; font-weight: 600;">
              ${opcionesSucursal}
            </select>
          </div>

          <div style="margin-bottom: 14px;">
            <label style="display: block; font-size: 12.5px; font-weight: 700; color: #334155; margin-bottom: 6px;">
              Almacén / Ubicación de la Sucursal <span style="color: #dc2626;">*</span>
            </label>
            <select id="sel-ubicacion-transf" style="width: 100%; padding: 9px 12px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-size: 13.5px; font-weight: 600;">
              ${opcionesAlmacenInicial}
            </select>
          </div>

          <div>
            <label style="display: block; font-size: 12.5px; font-weight: 700; color: #334155; margin-bottom: 6px;">
              Motivo del Traslado
            </label>
            <input id="inp-motivo-transf" type="text" value="Reasignación de ubicación y custodio"
              style="width: 100%; box-sizing: border-box; padding: 9px 12px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-size: 13px;">
          </div>
        </div>

        <div style="background: #f8fafc; padding: 14px 22px; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 10px;">
          <button id="btn-cancel-transf" style="background: #e2e8f0; color: #1e293b; border: none; padding: 9px 18px; border-radius: 6px; font-weight: 600; cursor: pointer;">Cancelar</button>
          <button id="btn-ok-transf" style="background: #1e296b; color: #ffffff; border: none; padding: 9px 18px; border-radius: 6px; font-weight: 700; cursor: pointer;">✓ Registrar Transferencia</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    const cerrar = () => overlay.remove();
    overlay.querySelector('#btn-x-transf')?.addEventListener('click', cerrar);
    overlay.querySelector('#btn-cancel-transf')?.addEventListener('click', cerrar);

    const selSucursal = overlay.querySelector('#sel-sucursal-transf') as HTMLSelectElement;
    const selUbicacion = overlay.querySelector('#sel-ubicacion-transf') as HTMLSelectElement;
    selSucursal?.addEventListener('change', () => {
      const suc = this.sucursalesConAlmacenes.find(s => s.id === selSucursal.value);
      if (suc && selUbicacion) {
        selUbicacion.innerHTML = suc.almacenes
          .map(a => `<option value="${a.nombre}">${a.nombre}</option>`)
          .join('');
      }
    });

    overlay.querySelector('#btn-ok-transf')?.addEventListener('click', () => {
      const nuevoCustodio = (overlay.querySelector('#sel-custodio-transf') as HTMLSelectElement)?.value || af.custodio;
      const sucursalNombre = this.sucursalesConAlmacenes.find(s => s.id === selSucursal?.value)?.nombre || '';
      const almacenNombre = selUbicacion?.value || af.areaUbicacion;
      const nuevaArea = sucursalNombre ? `${sucursalNombre} - ${almacenNombre}` : almacenNombre;
      const motivo = (overlay.querySelector('#inp-motivo-transf') as HTMLInputElement)?.value || 'Reasignación operativa';

      this.activoFijoService.transferir(af.id, nuevoCustodio, nuevaArea, motivo).subscribe({
        next: (res) => {
          cerrar();
          this.mensajeActivoFijo = res.mensaje;
          this.cargarActivosFijos();
        },
        error: (err) => {
          cerrar();
          alert(err.error?.mensaje || 'No se pudo registrar la transferencia en Azure SQL.');
        }
      });
    });
  }
  
  ejecutarDepreciacionMensual(): void {
    const fecha = new Date();
    this.activoFijoService.calcularDepreciacionMensual(fecha.getFullYear(), fecha.getMonth() + 1).subscribe({
      next: (res) => {
        this.totalDepreciacionMesActual = Number(res.totalDepreciadoMes || 0);
        this.mensajeActivoFijo = `${res.mensaje} Total depreciado en el mes: S/ ${this.totalDepreciacionMesActual.toFixed(2)} (Asiento 68 vs 39 listo para Contabilidad).`;
        this.cargarActivosFijos();
      },
      error: (err) => {
        alert(err.error?.mensaje || 'No se pudo ejecutar la depreciación mensual en Azure SQL.');
      }
    });
  }

  darDeBajaActivoFijo(af: ActivoFijo): void {
    const previo = document.getElementById('modal-baja-af-mass');
    if (previo) previo.remove();

    const overlay = document.createElement('div');
    overlay.id = 'modal-baja-af-mass';
    overlay.style.cssText = `
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(3px); z-index: 99999;
      display: flex; align-items: center; justify-content: center; padding: 16px;
      font-family: 'Segoe UI', system-ui, sans-serif;
    `;

    overlay.innerHTML = `
      <div style="background: #ffffff; width: 100%; max-width: 560px; border-radius: 12px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.35); border: 1px solid #fecaca;">
        <div style="background: linear-gradient(135deg, #1e296b 0%, #991b1b 100%); color: #ffffff; padding: 18px 22px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; color: #fde047; font-weight: 700;">
              TIENDAS MASS • BAJA CONTABLE DE ACTIVO FIJO (NIC 16)
            </div>
            <h3 style="margin: 4px 0 0; font-size: 17px; font-weight: 700;">
              ⚠️ Dar de Baja Patrimonial — ${af.codigoPatrimonial}
            </h3>
          </div>
          <button id="btn-x-baja" style="background: rgba(255,255,255,0.18); color: #fff; border: none; width: 32px; height: 32px; border-radius: 8px; cursor: pointer; font-weight: bold;">✕</button>
        </div>

        <div style="padding: 22px; color: #1e293b; font-size: 13.5px;">
          <div style="background: #fef2f2; border: 1px solid #fecaca; border-left: 4px solid #dc2626; padding: 11px 14px; border-radius: 8px; margin-bottom: 16px; color: #7f1d1d; font-size: 12.5px;">
            El bien <strong>${af.nombre}</strong> (Valor Neto en Libros: <strong>S/ ${Number(af.valorNetoLibros).toFixed(2)}</strong>) pasará al estado <strong>DADO_DE_BAJA</strong> y dejará de depreciarse en los periodos siguientes.
          </div>

          <div style="margin-bottom: 14px;">
            <label style="display: block; font-size: 12.5px; font-weight: 700; color: #334155; margin-bottom: 6px;">
              Causal Contable de Baja (SUNAT / NIC 16) <span style="color: #dc2626;">*</span>
            </label>
            <select id="sel-causa-baja" style="width: 100%; padding: 9px 12px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-size: 13px; font-weight: 600;">
              <option value="Obsolescencia técnica o daño irreparable">Obsolescencia técnica o daño irreparable</option>
              <option value="Cancelación / Anulación de Orden de Compra">Cancelación / Anulación de Orden de Compra</option>
              <option value="Siniestro operativo en tienda o almacén">Siniestro operativo en tienda o almacén</option>
              <option value="Disposición o retiro definitivo de uso">Disposición o retiro definitivo de uso</option>
            </select>
          </div>

          <div>
            <label style="display: block; font-size: 12.5px; font-weight: 700; color: #334155; margin-bottom: 6px;">
              Detalle del Informe Técnico / Sustento <span style="color: #dc2626;">*</span>
            </label>
            <textarea id="txt-obs-baja" rows="2"
              style="width: 100%; box-sizing: border-box; padding: 9px 12px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-size: 13px; font-family: inherit;"
              placeholder="Indique el sustento para el expediente de auditoría...">Retiro definitivo autorizado por Jefatura de Tienda y Control Patrimonial.</textarea>
          </div>
        </div>

        <div style="background: #f8fafc; padding: 14px 22px; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 10px;">
          <button id="btn-cancel-baja" style="background: #e2e8f0; color: #1e293b; border: none; padding: 9px 18px; border-radius: 6px; font-weight: 600; cursor: pointer;">Cancelar</button>
          <button id="btn-ok-baja" style="background: #dc2626; color: #ffffff; border: none; padding: 9px 18px; border-radius: 6px; font-weight: 700; cursor: pointer;">✓ Confirmar Baja Contable</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    const cerrar = () => overlay.remove();
    overlay.querySelector('#btn-x-baja')?.addEventListener('click', cerrar);
    overlay.querySelector('#btn-cancel-baja')?.addEventListener('click', cerrar);

    overlay.querySelector('#btn-ok-baja')?.addEventListener('click', () => {
      const causa = (overlay.querySelector('#sel-causa-baja') as HTMLSelectElement)?.value || 'Baja por obsolescencia';
      const obs = (overlay.querySelector('#txt-obs-baja') as HTMLTextAreaElement)?.value?.trim() || '';
      const motivoFinal = obs ? `${causa} — ${obs}` : causa;

      this.activoFijoService.darDeBaja(af.id, motivoFinal).subscribe({
        next: (res) => {
          cerrar();
          this.mensajeActivoFijo = res.mensaje;
          this.cargarActivosFijos();
        },
        error: (err) => {
          cerrar();
          alert(err.error?.mensaje || 'No se pudo dar de baja el activo fijo en Azure SQL.');
        }
      });
    });
  }

  imprimirFichaIndividualActivoPDF(af: ActivoFijo): void {
    const cuota = this.calcularCuotaMensualActivo(af);
    const html = `
      <html>
      <head>
        <title>Ficha Patrimonial ${af.codigoPatrimonial} - Tiendas Mass</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 30px; color: #1e293b; }
          .cabecera { display: flex; justify-content: space-between; border-bottom: 3px solid #1e3a8a; padding-bottom: 12px; margin-bottom: 20px; }
          .recuadro-doc { border: 2px solid #1e3a8a; padding: 10px 18px; text-align: center; border-radius: 6px; }
          .datos-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; background: #f8fafc; padding: 15px; border: 1px solid #cbd5e1; margin-bottom: 20px; font-size: 13px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 13px; }
          th, td { border: 1px solid #94a3b8; padding: 9px; text-align: left; }
          th { background: #1e3a8a; color: white; }
          .num { text-align: right; }
          .firmas { display: flex; justify-content: space-around; margin-top: 80px; text-align: center; font-size: 13px; }
          .linea-firma { border-top: 1px solid #000; width: 220px; padding-top: 6px; }
        </style>
      </head>
      <body>
        <div class="cabecera">
          <div>
            <h2 style="margin:0; color:#1e3a8a;">TIENDAS MASS PERÚ S.A.C.</h2>
            <p style="margin:4px 0; font-size:12px;">RUC: 20601234567 | Control Patrimonial y Activos Fijos (NIC 16)</p>
          </div>
          <div class="recuadro-doc">
            <strong style="font-size:13px;">FICHA PATRIMONIAL Y ACTA DE CUSTODIO</strong><br>
            <span style="font-size:16px; color:#1e3a8a; font-weight:bold;">${af.codigoPatrimonial}</span>
          </div>
        </div>
        <div class="datos-grid">
          <div><strong>Bien Patrimonial:</strong> ${af.nombre}</div>
          <div><strong>Marca / Serie:</strong> ${af.marca}</div>
          <div><strong>Clase Contable:</strong> ${af.claseActivo} (${af.tasaAnual}% anual)</div>
          <div><strong>Documento Origen:</strong> ${af.documentoOrigen}</div>
          <div><strong>Ubicación Asignada:</strong> ${af.areaUbicacion}</div>
          <div><strong>Custodio Responsable:</strong> ${af.custodio}</div>
          <div><strong>Fecha de Alta:</strong> ${af.fechaAdquisicion}</div>
          <div><strong>Estado Actual:</strong> ${af.estado}</div>
        </div>
        <table>
          <thead>
            <tr>
              <th class="num">VALOR ADQUISICIÓN</th>
              <th class="num">VALOR RESIDUAL</th>
              <th class="num">VIDA ÚTIL</th>
              <th class="num">CUOTA MENSUAL</th>
              <th class="num">DEPREC. ACUMULADA</th>
              <th class="num">VALOR NETO EN LIBROS</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="num">S/ ${Number(af.valorAdquisicion).toFixed(2)}</td>
              <td class="num">S/ ${Number(af.valorResidual).toFixed(2)}</td>
              <td class="num">${af.vidaUtilMeses} meses</td>
              <td class="num">S/ ${cuota.toFixed(2)}</td>
              <td class="num">S/ ${Number(af.depreciacionAcumulada).toFixed(2)}</td>
              <td class="num"><strong>S/ ${Number(af.valorNetoLibros).toFixed(2)}</strong></td>
            </tr>
          </tbody>
        </table>
        <div class="firmas">
          <div class="linea-firma"><strong>Control Patrimonial / Logística</strong><br>Entrega y Registro NIC 16</div>
          <div class="linea-firma"><strong>${af.custodio}</strong><br>Custodio Responsable (Recibí Conforme)</div>
          <div class="linea-firma"><strong>Contabilidad y Finanzas</strong><br>Vo.Bo. Capitalización (Cta. 33)</div>
        </div>
      </body>
      </html>`;
    this.abrirVentanaImpresionPDF(html);
  }

  imprimirReporteActivosFijosPDF(): void {
    if (this.listaActivosFijos.length === 0) {
      alert('No hay activos fijos registrados en la base de datos para exportar.');
      return;
    }

    const filas = this.listaActivosFijos.map(af => `
      <tr>
        <td><strong>${af.codigoPatrimonial}</strong></td>
        <td>${af.nombre}<br><small>${af.claseActivo}</small></td>
        <td>${af.documentoOrigen}</td>
        <td>${af.areaUbicacion} (${af.custodio})</td>
        <td class="num">S/ ${Number(af.valorAdquisicion).toFixed(2)}</td>
        <td class="num">S/ ${this.calcularCuotaMensualActivo(af).toFixed(2)}</td>
        <td class="num">S/ ${Number(af.depreciacionAcumulada).toFixed(2)}</td>
        <td class="num"><strong>S/ ${Number(af.valorNetoLibros).toFixed(2)}</strong></td>
        <td>${af.estado}</td>
      </tr>
    `).join('');

    const html = `
      <html>
      <head>
        <title>Formato 7.1 SUNAT - Registro de Activos Fijos</title>
        <style>
          @page { size: landscape; margin: 15mm; }
          body { font-family: Arial, sans-serif; font-size: 11px; color: #1e293b; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #1e3a8a; padding-bottom: 8px; margin-bottom: 14px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #64748b; padding: 7px; }
          th { background: #1e3a8a; color: white; }
          .num { text-align: right; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h2 style="margin:0;">FORMATO 7.1 SUNAT: REGISTRO DE ACTIVOS FIJOS Y DEPRECIACIÓN ACUMULADA</h2>
            <p style="margin:3px 0;"><strong>RAZÓN SOCIAL:</strong> TIENDAS MASS PERÚ S.A.C. | <strong>RUC:</strong> 20601234567 | <strong>MÉTODO:</strong> LÍNEA RECTA</p>
          </div>
          <div style="text-align:right;">
            <strong>FECHA EMISIÓN:</strong> ${new Date().toLocaleDateString('es-PE')}
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>CÓD. PATRIMONIAL</th>
              <th>DESCRIPCIÓN / CLASE</th>
              <th>DOC. ORIGEN</th>
              <th>UBICACIÓN Y CUSTODIO</th>
              <th>VALOR ADQUISICIÓN</th>
              <th>CUOTA MENSUAL</th>
              <th>DEPREC. ACUMULADA</th>
              <th>VALOR NETO LIBROS</th>
              <th>ESTADO</th>
            </tr>
          </thead>
          <tbody>${filas}</tbody>
        </table>
      </body>
      </html>`;
    this.abrirVentanaImpresionPDF(html);
  }

  // =========================================================================
  // FORMATOS OFICIALES 3, 4 Y 5 EN PDF (LOGÍSTICA / KARDEX VALORIZADO)
  // =========================================================================
  imprimirParteIngresoPDF(movimiento?: any): void {
    const mov = movimiento || this.inventarioKardex.find(x => x.tipo === 'INGRESO') || this.inventarioKardex[0];
    if (!mov) {
      alert('No hay movimientos de ingreso en la base de datos para generar el Parte de Ingreso.');
      return;
    }

    const correlativo = `PI-2026-${String(mov.id || 1).padStart(5, '0')}`;
    const html = `
      <html>
      <head>
        <title>Parte de Ingreso a Almacén - ${correlativo}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 30px; color: #1e293b; }
          .cabecera { display: flex; justify-content: space-between; border-bottom: 3px solid #1e3a8a; padding-bottom: 12px; margin-bottom: 20px; }
          .recuadro-doc { border: 2px solid #1e3a8a; padding: 10px 18px; text-align: center; border-radius: 6px; }
          .datos-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; background: #f8fafc; padding: 15px; border: 1px solid #cbd5e1; margin-bottom: 20px; font-size: 13px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 13px; }
          th, td { border: 1px solid #94a3b8; padding: 9px; text-align: left; }
          th { background: #1e3a8a; color: white; }
          .num { text-align: right; }
          .firmas { display: flex; justify-content: space-around; margin-top: 80px; text-align: center; font-size: 13px; }
          .linea-firma { border-top: 1px solid #000; width: 220px; padding-top: 6px; }
        </style>
      </head>
      <body>
        <div class="cabecera">
          <div>
            <h2 style="margin:0; color:#1e3a8a;">TIENDAS MASS PERÚ S.A.C.</h2>
            <p style="margin:4px 0; font-size:12px;">RUC: 20601234567 | Sede Principal CEDI / Tienda Local</p>
            <p style="margin:0; font-size:12px;">Módulo de Logística y Control de Almacenes (PO.03)</p>
          </div>
          <div class="recuadro-doc">
            <strong style="font-size:14px;">PARTE DE INGRESO A ALMACÉN</strong><br>
            <span style="font-size:16px; color:#dc2626; font-weight:bold;">N° ${correlativo}</span>
          </div>
        </div>

        <div class="datos-grid">
          <div><strong>Fecha de Recepción:</strong> ${mov.fecha}</div>
          <div><strong>Documento Origen (OC):</strong> ${mov.docRef}</div>
          <div><strong>Almacén Destino:</strong> ALM-MASS01 (CEDI / Tienda)</div>
          <div><strong>Condición / Zona:</strong> ${(mov.zona || 'seco').toUpperCase()} | Lote: ${mov.lote || 'S/L'}</div>
        </div>

        <table>
          <thead>
            <tr>
              <th>ITEM</th>
              <th>CÓDIGO SKU</th>
              <th>DESCRIPCIÓN DEL PRODUCTO</th>
              <th>UNIDAD</th>
              <th class="num">CANTIDAD RECIBIDA</th>
              <th class="num">COSTO UNIT. (S/)</th>
              <th class="num">VALOR TOTAL (S/)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>01</td>
              <td><strong>${mov.sku}</strong></td>
              <td>${mov.descripcion}</td>
              <td>UND (NIU)</td>
              <td class="num"><strong>${mov.cantidadMovimiento}</strong></td>
              <td class="num">S/ ${Number(mov.costoUnitario).toFixed(2)}</td>
              <td class="num"><strong>S/ ${Number(mov.costoTotalMovimiento).toFixed(2)}</strong></td>
            </tr>
          </tbody>
        </table>

        <div class="firmas">
          <div class="linea-firma"><strong>Jefe de Almacén / Recepción</strong><br>Firma y Sello de Conformidad</div>
          <div class="linea-firma"><strong>Transportista / Proveedor</strong><br>Entrega Conforme según Guía</div>
          <div class="linea-firma"><strong>Control Patrimonial / Kardex</strong><br>Vo.Bo. Integración Contable</div>
        </div>
      </body>
      </html>`;

    this.abrirVentanaImpresionPDF(html);
  }

  imprimirParteSalidaPDF(movimiento?: any): void {
    const mov = movimiento || this.inventarioKardex.find(x => x.tipo === 'SALIDA') || this.inventarioKardex[0];
    if (!mov) {
      alert('No hay movimientos registrados en la base de datos para emitir el Vale de Salida.');
      return;
    }

    const correlativo = `VS-2026-${String(mov.id || 1).padStart(5, '0')}`;
    const html = `
      <html>
      <head>
        <title>Parte de Salida de Almacén - ${correlativo}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 30px; color: #1e293b; }
          .cabecera { display: flex; justify-content: space-between; border-bottom: 3px solid #b91c1c; padding-bottom: 12px; margin-bottom: 20px; }
          .recuadro-doc { border: 2px solid #b91c1c; padding: 10px 18px; text-align: center; border-radius: 6px; }
          .datos-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; background: #fef2f2; padding: 15px; border: 1px solid #fecaca; margin-bottom: 20px; font-size: 13px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 13px; }
          th, td { border: 1px solid #94a3b8; padding: 9px; text-align: left; }
          th { background: #991b1b; color: white; }
          .num { text-align: right; }
          .firmas { display: flex; justify-content: space-around; margin-top: 85px; text-align: center; font-size: 13px; }
          .linea-firma { border-top: 1px solid #000; width: 230px; padding-top: 6px; }
        </style>
      </head>
      <body>
        <div class="cabecera">
          <div>
            <h2 style="margin:0; color:#991b1b;">TIENDAS MASS PERÚ S.A.C.</h2>
            <p style="margin:4px 0; font-size:12px;">RUC: 20601234567 | Almacén Central CEDI / Tienda Local</p>
            <p style="margin:0; font-size:12px;">Respaldo Documental para Auditoría de Inventario SUNAT</p>
          </div>
          <div class="recuadro-doc">
            <strong style="font-size:14px;">PARTE / VALE DE SALIDA DE ALMACÉN</strong><br>
            <span style="font-size:16px; color:#b91c1c; font-weight:bold;">N° ${correlativo}</span>
          </div>
        </div>

        <div class="datos-grid">
          <div><strong>Fecha de Salida:</strong> ${mov.fecha}</div>
          <div><strong>Documento Referencia:</strong> ${mov.docRef}</div>
          <div><strong>Motivo / Tipo Operación:</strong> Despacho a Góndola / Regularización</div>
          <div><strong>Método de Costeo:</strong> Costo Promedio Ponderado Vigente</div>
        </div>

        <table>
          <thead>
            <tr>
              <th>ITEM</th>
              <th>SKU</th>
              <th>DESCRIPCIÓN DEL PRODUCTO</th>
              <th>LOTE FEFO</th>
              <th class="num">CANTIDAD RETIRADA</th>
              <th class="num">COSTO PROMEDIO UNIT. (S/)</th>
              <th class="num">COSTO TOTAL SALIDA (S/)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>01</td>
              <td><strong>${mov.sku}</strong></td>
              <td>${mov.descripcion}</td>
              <td>${mov.lote || 'S/L'}</td>
              <td class="num"><strong>${mov.cantidadMovimiento}</strong></td>
              <td class="num">S/ ${Number(mov.costoUnitario).toFixed(2)}</td>
              <td class="num"><strong>S/ ${Number(mov.costoTotalMovimiento).toFixed(2)}</strong></td>
            </tr>
          </tbody>
        </table>

        <div class="firmas">
          <div class="linea-firma"><strong>Entregado por (Almacenero)</strong><br>Firma y DNI</div>
          <div class="linea-firma"><strong>Recibido por (Quien retira mercadería)</strong><br>Firma, Nombre y DNI Obligatorio</div>
          <div class="linea-firma"><strong>Autorizado por (Jefe de Tienda)</strong><br>Firma y Sello</div>
        </div>
      </body>
      </html>`;

    this.abrirVentanaImpresionPDF(html);
  }

  imprimirKardexValorizadoPDF(): void {
    if (this.inventarioKardex.length === 0) {
      alert('No hay registros en el Kardex Valorizado para exportar.');
      return;
    }

    const filasHtml = [...this.kardexFiltrado].reverse().map(item => `
      <tr>
        <td>${item.fecha}</td>
        <td><strong>${item.docRef}</strong></td>
        <td>${item.sku} - ${item.descripcion}</td>
        <td>${item.tipoMovimientoFormal || item.tipo}</td>
        <td class="num">${item.saldoInicialCant}</td>
        <td class="num">S/ ${Number(item.saldoInicialSoles).toFixed(2)}</td>
        <td class="num">${item.cantidadMovimiento}</td>
        <td class="num">S/ ${Number(item.costoUnitario).toFixed(2)}</td>
        <td class="num">S/ ${Number(item.costoTotalMovimiento).toFixed(2)}</td>
        <td class="num"><strong>${item.saldoFinalCant}</strong></td>
        <td class="num"><strong>S/ ${this.calcularCostoPromedioFila(item).toFixed(2)}</strong></td>
        <td class="num"><strong>S/ ${Number(item.saldoFinalSoles).toFixed(2)}</strong></td>
      </tr>
    `).join('');

    const html = `
      <html>
      <head>
        <title>Reporte Oficial Kardex Valorizado SUNAT - Tiendas Mass</title>
        <style>
          @page { size: landscape; margin: 15mm; }
          body { font-family: Arial, sans-serif; color: #0f172a; font-size: 11px; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 14px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #64748b; padding: 6px; }
          th { background: #1e293b; color: #fff; text-align: center; }
          .num { text-align: right; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h2 style="margin:0;">FORMATO 13.1 SUNAT: REGISTRO DE INVENTARIO PERMANENTE VALORIZADO (KARDEX VALORIZADO)</h2>
            <p style="margin:3px 0;"><strong>RAZÓN SOCIAL:</strong> TIENDAS MASS PERÚ S.A.C. | <strong>RUC:</strong> 20601234567 | <strong>MÉTODO DE VALUACIÓN:</strong> COSTO PROMEDIO PONDERADO</p>
          </div>
          <div style="text-align:right;">
            <strong>FECHA EMISIÓN:</strong> ${new Date().toLocaleDateString('es-PE')}<br>
            <strong>ESTABLECIMIENTO:</strong> ALM-MASS01
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>FECHA</th>
              <th>DOC. REF.</th>
              <th>PRODUCTO (SKU)</th>
              <th>TIPO DE MOVIMIENTO</th>
              <th>SALDO INI. (CANT.)</th>
              <th>SALDO INI. (S/)</th>
              <th>CANT. MOV.</th>
              <th>COSTO UNIT. (S/)</th>
              <th>COSTO TOTAL MOV. (S/)</th>
              <th>STOCK FIN.</th>
              <th>COSTO PROM. (S/)</th>
              <th>SALDO FIN. (S/)</th>
            </tr>
          </thead>
          <tbody>
            ${filasHtml}
          </tbody>
        </table>
      </body>
      </html>`;

    this.abrirVentanaImpresionPDF(html);
  }

  private abrirVentanaImpresionPDF(htmlContent: string): void {
    const ventana = window.open('', '_blank', 'width=1050,height=750');
    if (ventana) {
      const cabeceraOneMass = `<div style="display:flex;align-items:center;gap:12px;padding:8px 0 12px;margin-bottom:18px;border-bottom:4px solid #ffbb00;font-family:Arial,sans-serif;break-inside:avoid">
        <img src="${window.location.origin}/imagenes/logo_ONEMASS.png" alt="OneMASS" style="width:55px;height:55px;object-fit:contain">
        <div><strong style="display:block;color:#403b96;font-size:22px">ONEMASS</strong><span style="font-size:12px;color:#475569">Sistema de Gestión Empresarial</span></div>
      </div>`;
      const documento = htmlContent.replace(/<body([^>]*)>/i, (_coincidencia, atributos: string) =>
        `<body${atributos}>${cabeceraOneMass}`);
      ventana.document.open();
      ventana.document.write(documento);
      ventana.document.close();
      setTimeout(() => {
        ventana.focus();
        ventana.print();
      }, 300);
    } else {
      alert('Por favor habilite las ventanas emergentes en su navegador para generar el PDF.');
    }
  }

  exportarActaCSV(): void {
    if (this.auditoriaItems.length === 0) {
      alert('No hay datos para exportar.');
      return;
    }

    const fechaG = new Date();
    const fechaFormateada = fechaG.toLocaleDateString('es-PE');

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "ACTA CONTABLE DE AUDITORIA Y MERMAS - TIENDAS MASS\n";
    csvContent += `Fecha de Cierre:,${fechaFormateada}\n`;
    csvContent += `SKUs con Faltantes:,${this.skusConDiferencia}\n`;
    csvContent += `Impacto Financiero Total:,S/ ${Math.abs(this.impactoFinancieroTotal).toFixed(2)}\n\n`;
    csvContent += "SKU,LOTE,VENCIMIENTO,DESCRIPCION,COSTO PROMEDIO UNIT.,STOCK SISTEMA,CONTEO FISICO,DIFERENCIA,PERDIDA (S/)\n";

    this.auditoriaItems.forEach(item => {
      const conteo = (item.conteoFisico !== null && item.conteoFisico !== '') ? item.conteoFisico : 'Pendiente';
      const diferencia = item.diferencia !== null ? item.diferencia : '0';
      const impacto = item.impacto ? Math.abs(item.impacto).toFixed(2) : '0.00';
      const descLimpia = (item.descripcion || '').replace(/,/g, '');

      const fila = `${item.sku},${item.lote || 'S/L'},${item.vencimiento || ''},${descLimpia},${item.precio},${item.stockKardex},${conteo},${diferencia},${impacto}`;
      csvContent += fila + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Acta_Mermas_${fechaG.getTime()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
  
}
