import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { AlmacenCatalogo, ConductorCatalogo, ProductoCatalogo, RutaCatalogo, VehiculoCatalogo } from '../../../../core/models/compras/catalogos';
import { EmpaquePedido, GuiaRemision, HojaPicking, PedidoReposicion, PedidoReposicionLista, RecepcionTienda, TransportePedido, ValidacionStock } from '../../../../core/models/distribucion/distribucion';
import { CatalogosService } from '../../../../core/services/compras/catalogos.service';
import { DistribucionService } from '../../../../core/services/distribucion/distribucion.service';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';

@Component({
  selector: 'app-flujo-distribucion',
  imports: [FormsModule, RouterLink],
  templateUrl: './flujo-distribucion.html',
  styleUrl: './flujo-distribucion.css',
})
export class FlujoDistribucion implements OnInit {
  private readonly api = inject(DistribucionService);
  private readonly catalogos = inject(CatalogosService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cd = inject(ChangeDetectorRef);

  pedidos: PedidoReposicionLista[] = [];
  pedido: PedidoReposicion | null = null;
  stock: ValidacionStock | null = null;
  hoja: HojaPicking | null = null;
  empaque: EmpaquePedido | null = null;
  guia: GuiaRemision | null = null;
  transporte: TransportePedido | null = null;
  recepcion: RecepcionTienda | null = null;
  almacenes: AlmacenCatalogo[] = [];
  productos: ProductoCatalogo[] = [];
  vehiculos: VehiculoCatalogo[] = [];
  conductores: ConductorCatalogo[] = [];
  rutas: RutaCatalogo[] = [];
  filtro = '';
  error = '';
  aviso = '';
  ocupado = false;
  cargando = false;
  nuevoAbierto = false;

  origenId = 0;
  destinoId = 0;
  prioridad: 'NORMAL' | 'URGENTE' = 'NORMAL';
  observacion = '';
  productoId = 0;
  cantidad: number | null = null;
  lineas: { productoId: number; cantidad: number }[] = [];
  operario = '';
  recolectado: Record<number, number | null> = {};
  tipoEmbalaje = '';
  cantidadBultos: number | null = null;
  motivoTraslado = 'Traslado entre establecimientos de la misma empresa';
  vehiculoId = 0;
  conductorId = 0;
  rutaId = 0;
  recibido: Record<number, number | null> = {};
  observacionRecepcion = '';

<<<<<<< HEAD
  get listaFiltrada(): PedidoReposicionLista[] {
    return this.filtro ? this.pedidos.filter(p => p.estado === this.filtro) : this.pedidos;
=======
  get etapa(): string { return this.route.snapshot.routeConfig?.path ?? ''; }

  get tituloEtapa(): string {
    switch (this.etapa) {
      case 'pedidos/nuevo': return 'Pedido de reposición';
      case 'pedidos/validacion': return 'Validación de stock';
      case 'picking/hoja': return 'Hoja de picking';
      case 'picking/packing': return 'Empaque y verificación';
      case 'despacho/guia': return 'Guía de remisión';
      case 'despacho/transporte': return 'Despacho y transporte';
      case 'recepcion/tienda': return 'Recepción en tienda';
      default: return 'Panel de distribución';
    }
  }

  get descripcionEtapa(): string {
    switch (this.etapa) {
      case 'pedidos/nuevo': return 'Registra el pedido de reposición de la tienda.';
      case 'pedidos/validacion': return 'Consulta la disponibilidad en el CEDI y genera la hoja de picking.';
      case 'picking/hoja': return 'Registra y confirma la recolección de productos.';
      case 'picking/packing': return 'Registra el empaque y verifica el pedido.';
      case 'despacho/guia': return 'Emite la guía de remisión del pedido verificado.';
      case 'despacho/transporte': return 'Asigna el transporte y registra el despacho y la llegada.';
      case 'recepcion/tienda': return 'Confirma los productos recibidos en la tienda.';
      default: return 'Consulta los pedidos de reposición y continúa su etapa actual.';
    }
  }

  private get estadosDeLaEtapa(): string[] | null {
    switch (this.etapa) {
      case 'pedidos/validacion': return ['REGISTRADO', 'COMPRA_REQUERIDA', 'STOCK_CONFIRMADO'];
      case 'picking/hoja': return ['EN_PICKING'];
      case 'picking/packing': return ['EN_EMPAQUE'];
      case 'despacho/guia': return ['POR_DESPACHAR'];
      case 'despacho/transporte': return ['POR_DESPACHAR', 'EN_RUTA'];
      case 'recepcion/tienda': return ['EN_RUTA', 'ENTREGADO'];
      default: return null;
    }
  }

  private rutaDelEstado(estado: string): string {
    switch (estado) {
      case 'EN_PICKING': return 'picking/hoja';
      case 'EN_EMPAQUE': return 'picking/packing';
      case 'POR_DESPACHAR': return 'despacho/guia';
      case 'EN_RUTA': return 'despacho/transporte';
      case 'ENTREGADO': return 'recepcion/tienda';
      default: return 'pedidos/validacion';
    }
  }

  rutaActualDelPedido(): string {
    const p = this.pedido;
    const etapa = p?.estado === 'POR_DESPACHAR' && this.guia
      ? 'despacho/transporte'
      : p?.estado === 'EN_RUTA' && this.transporte?.fechaLlegadaReal
        ? 'recepcion/tienda'
        : this.rutaDelEstado(p?.estado ?? '');
    return `/inventarios/distribucion/${etapa}`;
  }

  etapaDisponible(): boolean {
    const p = this.pedido;
    if (!p) return true;
    if (this.etapa === this.rutaDelEstado(p.estado)) return true;
    return (this.etapa === 'despacho/transporte' && p.estado === 'POR_DESPACHAR' && !!this.guia)
      || (this.etapa === 'recepcion/tienda' && p.estado === 'EN_RUTA' && !!this.transporte?.fechaLlegadaReal);
  }

  private irA(etapa: string, id: number): void {
    void this.router.navigate(['/inventarios/distribucion', ...etapa.split('/')], { queryParams: { id } });
  }

  get listaFiltrada(): PedidoReposicionLista[] {
    const estados = this.estadosDeLaEtapa;
    return this.pedidos.filter(p =>
      (estados === null || estados.includes(p.estado)) && (!this.filtro || this.etapa !== '' || p.estado === this.filtro));
>>>>>>> 5999477197a56fbe9a72178dfb2b0b83ddfaac6c
  }
  get recoleccionCompleta(): boolean {
    return !!this.hoja?.detalles.length && this.hoja.detalles.every(l => this.recolectado[l.id] === l.cantidadSolicitada);
  }
  get recepcionCompleta(): boolean {
    return !!this.guia?.detalles.length && this.guia.detalles.every(l => this.recibido[l.productoId] != null && this.recibido[l.productoId]! >= 0);
  }
  get hayDiferencias(): boolean {
    return this.recepcionCompleta && !!this.guia?.detalles.some(l => this.recibido[l.productoId] !== l.cantidad);
  }

  ngOnInit(): void {
<<<<<<< HEAD
    this.nuevoAbierto = this.route.snapshot.routeConfig?.path === 'pedidos/nuevo';
=======
    this.nuevoAbierto = this.etapa === 'pedidos/nuevo';
>>>>>>> 5999477197a56fbe9a72178dfb2b0b83ddfaac6c
    this.catalogos.almacenes().subscribe({ next: v => { this.almacenes = v; this.cd.markForCheck(); }, error: e => this.fallar(e, 'No se cargaron los almacenes.') });
    this.catalogos.productos().subscribe({ next: v => { this.productos = v; this.cd.markForCheck(); }, error: e => this.fallar(e, 'No se cargaron los productos.') });
    this.catalogos.vehiculos().subscribe({ next: v => { this.vehiculos = v; this.cd.markForCheck(); }, error: e => this.fallar(e, 'No se cargó la flota.') });
    this.catalogos.conductores().subscribe({ next: v => { this.conductores = v; this.cd.markForCheck(); }, error: e => this.fallar(e, 'No se cargaron los conductores.') });
    this.catalogos.rutas().subscribe({ next: v => { this.rutas = v; this.cd.markForCheck(); }, error: e => this.fallar(e, 'No se cargaron las rutas.') });
    this.refrescarLista();
<<<<<<< HEAD
    const id = Number(this.route.snapshot.queryParamMap.get('id'));
    if (Number.isSafeInteger(id) && id > 0) this.cargar(id);
=======
    this.route.queryParamMap.subscribe(params => {
      const id = Number(params.get('id'));
      if (Number.isSafeInteger(id) && id > 0) this.cargar(id);
      else { this.pedido = null; this.cd.markForCheck(); }
    });
>>>>>>> 5999477197a56fbe9a72178dfb2b0b83ddfaac6c
  }
  refrescarLista(): void {
    this.api.listar().subscribe({ next: v => { this.pedidos = v; this.cd.markForCheck(); }, error: e => this.fallar(e, 'No se cargaron los pedidos.') });
  }
  seleccionar(id: number): void {
<<<<<<< HEAD
    void this.router.navigate([], { relativeTo: this.route, queryParams: { id }, queryParamsHandling: 'merge' });
    this.cargar(id);
=======
    const estado = this.pedidos.find(p => p.id === id)?.estado ?? '';
    this.irA(this.etapa || this.rutaDelEstado(estado), id);
>>>>>>> 5999477197a56fbe9a72178dfb2b0b83ddfaac6c
  }
  cargar(id: number): void {
    this.error = ''; this.aviso = ''; this.cargando = true;
    this.pedido = null;
    this.stock = null; this.hoja = null; this.empaque = null;
    this.guia = null; this.transporte = null; this.recepcion = null;
    this.api.obtener(id).subscribe({
      next: p => {
        this.pedido = p; this.cargando = false;
        if (['EN_PICKING', 'EN_EMPAQUE', 'POR_DESPACHAR', 'EN_RUTA', 'ENTREGADO'].includes(p.estado)) {
          this.api.hoja(id).subscribe({ next: h => {
            this.hoja = h;
            this.recolectado = Object.fromEntries(h.detalles.map(l => [l.id, l.cantidadRecolectada]));
            this.cd.markForCheck();
          }, error: e => this.falloDetalle(e) });
        }
        if (['EN_EMPAQUE', 'POR_DESPACHAR', 'EN_RUTA', 'ENTREGADO'].includes(p.estado)) {
          this.api.empaque(id).subscribe({ next: e => { this.empaque = e; this.cd.markForCheck(); }, error: e => this.falloDetalle(e) });
        }
        if (['POR_DESPACHAR', 'EN_RUTA', 'ENTREGADO'].includes(p.estado)) {
          this.api.guia(id).subscribe({ next: g => {
            this.guia = g;
            this.recibido = Object.fromEntries(g.detalles.map(l => [l.productoId, null]));
            this.cd.markForCheck();
          }, error: e => this.falloDetalle(e) });
          this.api.transporte(id).subscribe({ next: t => { this.transporte = t; this.cd.markForCheck(); }, error: e => this.falloDetalle(e) });
        }
        if (p.estado === 'ENTREGADO') {
          this.api.recepcion(id).subscribe({ next: r => { this.recepcion = r; this.cd.markForCheck(); }, error: e => this.falloDetalle(e) });
        }
        this.cd.markForCheck();
      },
      error: e => { this.cargando = false; this.pedido = null; this.fallar(e, 'No se pudo cargar el pedido.'); },
    });
  }
  private falloDetalle(e: unknown): void {
    if (e instanceof HttpErrorResponse && e.status === 404) return;
    this.fallar(e, 'No se pudo cargar el detalle del pedido.');
  }
  private fallar(e: unknown, texto: string): void { this.error = mensajeDeError(e, texto); this.cd.markForCheck(); }
<<<<<<< HEAD
  private ejecutar<T>(request: Observable<T>, exito: string, id: number): void {
    this.error = ''; this.aviso = ''; this.ocupado = true;
    request.subscribe({
      next: () => { this.ocupado = false; this.cargar(id); this.refrescarLista(); this.aviso = exito; this.cd.markForCheck(); },
=======
  private ejecutar<T>(request: Observable<T>, exito: string, id: number, siguiente?: string): void {
    this.error = ''; this.aviso = ''; this.ocupado = true;
    request.subscribe({
      next: () => {
        this.ocupado = false;
        this.refrescarLista();
        if (siguiente) this.irA(siguiente, id);
        else { this.cargar(id); this.aviso = exito; this.cd.markForCheck(); }
      },
>>>>>>> 5999477197a56fbe9a72178dfb2b0b83ddfaac6c
      error: e => { this.ocupado = false; this.fallar(e, 'No se completó la operación.'); },
    });
  }
  nombreProducto(id: number): string {
    const p = this.productos.find(x => x.id === id);
    return p ? `${p.sku} · ${p.nombre}` : String(id);
  }
  agregarLinea(): void {
    if (!this.productoId || !this.cantidad || this.cantidad <= 0 || !Number.isFinite(this.cantidad)) return;
    const linea = this.lineas.find(l => l.productoId === this.productoId);
    if (linea) linea.cantidad += this.cantidad;
    else this.lineas = [...this.lineas, { productoId: this.productoId, cantidad: this.cantidad }];
    this.productoId = 0; this.cantidad = null;
  }
  crear(): void {
    if (!this.origenId || !this.destinoId || this.origenId === this.destinoId || !this.lineas.length || this.ocupado) return;
    this.error = ''; this.ocupado = true;
    this.api.crear({ almacenOrigenId: this.origenId, almacenDestinoId: this.destinoId,
      prioridad: this.prioridad, observacion: this.observacion.trim() || null, detalles: this.lineas }).subscribe({
<<<<<<< HEAD
      next: p => { this.ocupado = false; this.lineas = []; this.observacion = ''; this.refrescarLista(); this.seleccionar(p.id); this.aviso = `Pedido ${p.numero} registrado.`; this.cd.markForCheck(); },
=======
      next: p => { this.ocupado = false; this.lineas = []; this.observacion = ''; this.refrescarLista(); this.irA('pedidos/validacion', p.id); },
>>>>>>> 5999477197a56fbe9a72178dfb2b0b83ddfaac6c
      error: e => { this.ocupado = false; this.fallar(e, 'No se pudo registrar el pedido.'); },
    });
  }
  validar(): void {
    const p = this.pedido; if (!p || this.ocupado) return;
    this.error = ''; this.aviso = ''; this.ocupado = true;
    this.api.validarStock(p.id).subscribe({
      next: stock => {
        this.stock = stock;
        this.ocupado = false;
        this.aviso = stock.hayStock ? 'Stock confirmado. Ya se puede generar la hoja de picking.' : 'Stock insuficiente. Se requiere compra.';
        this.api.obtener(p.id).subscribe({ next: actualizado => { this.pedido = actualizado; this.cd.markForCheck(); }, error: e => this.fallar(e, 'No se pudo actualizar el pedido.') });
        this.refrescarLista();
        this.cd.markForCheck();
      },
      error: e => { this.ocupado = false; this.fallar(e, 'No se pudo validar el stock.'); },
    });
  }
<<<<<<< HEAD
  generarHoja(): void { const p = this.pedido; if (p && this.operario.trim()) this.ejecutar(this.api.generarHoja(p.id, this.operario.trim()), 'Hoja generada.', p.id); }
=======
  generarHoja(): void { const p = this.pedido; if (p && this.operario.trim()) this.ejecutar(this.api.generarHoja(p.id, this.operario.trim()), 'Hoja generada.', p.id, 'picking/hoja'); }
>>>>>>> 5999477197a56fbe9a72178dfb2b0b83ddfaac6c
  guardarRecoleccion(): void {
    const p = this.pedido, h = this.hoja; if (!p || !h) return;
    const lineas = h.detalles.map(l => ({ hojaPickingDetalleId: l.id, cantidadRecolectada: Number(this.recolectado[l.id]) }));
    if (lineas.some(l => !Number.isFinite(l.cantidadRecolectada) || l.cantidadRecolectada < 0 ||
      l.cantidadRecolectada > (h.detalles.find(d => d.id === l.hojaPickingDetalleId)?.cantidadSolicitada ?? 0))) {
      this.error = 'Revisa las cantidades recolectadas.'; return;
    }
    this.ejecutar(this.api.guardarRecoleccion(p.id, lineas), 'Recolección guardada.', p.id);
  }
<<<<<<< HEAD
  confirmarRecoleccion(): void { const p = this.pedido; if (p) this.ejecutar(this.api.confirmarRecoleccion(p.id), 'Recolección confirmada.', p.id); }
  registrarEmpaque(): void { const p = this.pedido; if (p && this.tipoEmbalaje.trim() && this.cantidadBultos && this.cantidadBultos > 0) this.ejecutar(this.api.registrarEmpaque(p.id, this.tipoEmbalaje.trim(), this.cantidadBultos), 'Empaque registrado.', p.id); }
  verificarEmpaque(): void { const p = this.pedido; if (p) this.ejecutar(this.api.verificarEmpaque(p.id), 'Pedido verificado.', p.id); }
  emitirGuia(): void { const p = this.pedido; if (p) this.ejecutar(this.api.emitirGuia(p.id, this.motivoTraslado.trim()), 'Guía emitida.', p.id); }
  asignar(): void { const p = this.pedido; if (p && this.vehiculoId && this.conductorId && this.rutaId) this.ejecutar(this.api.asignarTransporte(p.id, this.vehiculoId, this.conductorId, this.rutaId), 'Transporte asignado.', p.id); }
  despachar(): void { const p = this.pedido; if (p) this.ejecutar(this.api.despachar(p.id), 'Pedido despachado.', p.id); }
  llegada(): void { const p = this.pedido; if (p) this.ejecutar(this.api.registrarLlegada(p.id), 'Llegada registrada.', p.id); }
=======
  confirmarRecoleccion(): void { const p = this.pedido; if (p) this.ejecutar(this.api.confirmarRecoleccion(p.id), 'Recolección confirmada.', p.id, 'picking/packing'); }
  registrarEmpaque(): void { const p = this.pedido; if (p && this.tipoEmbalaje.trim() && this.cantidadBultos && this.cantidadBultos > 0) this.ejecutar(this.api.registrarEmpaque(p.id, this.tipoEmbalaje.trim(), this.cantidadBultos), 'Empaque registrado.', p.id); }
  verificarEmpaque(): void { const p = this.pedido; if (p) this.ejecutar(this.api.verificarEmpaque(p.id), 'Pedido verificado.', p.id, 'despacho/guia'); }
  emitirGuia(): void { const p = this.pedido; if (p) this.ejecutar(this.api.emitirGuia(p.id, this.motivoTraslado.trim()), 'Guía emitida.', p.id, 'despacho/transporte'); }
  asignar(): void { const p = this.pedido; if (p && this.vehiculoId && this.conductorId && this.rutaId) this.ejecutar(this.api.asignarTransporte(p.id, this.vehiculoId, this.conductorId, this.rutaId), 'Transporte asignado.', p.id); }
  despachar(): void { const p = this.pedido; if (p) this.ejecutar(this.api.despachar(p.id), 'Pedido despachado.', p.id); }
  llegada(): void { const p = this.pedido; if (p) this.ejecutar(this.api.registrarLlegada(p.id), 'Llegada registrada.', p.id, 'recepcion/tienda'); }
>>>>>>> 5999477197a56fbe9a72178dfb2b0b83ddfaac6c
  todoConforme(): void { this.recibido = Object.fromEntries((this.guia?.detalles ?? []).map(l => [l.productoId, l.cantidad])); }
  confirmarRecepcion(): void {
    const p = this.pedido, g = this.guia; if (!p || !g || !this.recepcionCompleta) return;
    if (this.hayDiferencias && this.observacionRecepcion.trim().length < 10) {
      this.error = 'Describe las diferencias en al menos 10 caracteres.'; return;
    }
    this.ejecutar(this.api.registrarRecepcion(p.id, g.detalles.map(l => ({
      productoId: l.productoId, cantidadRecibida: Number(this.recibido[l.productoId]),
    })), this.observacionRecepcion.trim() || null), 'Recepción confirmada.', p.id);
  }
}
