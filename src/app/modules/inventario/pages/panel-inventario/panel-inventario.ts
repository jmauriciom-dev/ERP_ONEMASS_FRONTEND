import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd, ActivatedRoute } from '@angular/router';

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

  // Listas dinámicas para los <select> y filtro de Kardex
  listaOrdenesUnicas: string[] = [];
  listaProductosSelect: { sku: string; nombre: string; precioBase?: number; zona?: string }[] = [];
  listaLotesSelect: { lote: string; sku: string; vencimiento: string }[] = [];
  filtroSkuKardex: string = '';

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
      sku: ['', Validators.required],
      cantidad: [null, [Validators.required, Validators.min(1)]],
      costoUnitario: [null, [Validators.required, Validators.min(0.01)]],
      lote: ['', Validators.required],
      vencimiento: ['', Validators.required],
      zona: ['', Validators.required]
    });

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

  ngOnInit(): void {
    this.cargarProductos();
    this.cargarDocumentosPreviosBD();
    this.cargarKardex();
    this.cargarActivosFijos();
    this.actualizarPestana(this.router.url);

    this.router.events.subscribe((evento: any) => {
      if (evento instanceof NavigationEnd) {
        this.actualizarPestana(evento.urlAfterRedirects || evento.url);
        this.cdr.detectChanges();
      }
    });

    this.route.url.subscribe(() => {
      this.actualizarPestana(this.router.url);
      this.cdr.detectChanges();
    });
  }

  actualizarPestana(url: string): void {
    if (url.includes('kardex')) {
      this.tabActivo = 2;
    } else if (url.includes('auditoria')) {
      this.tabActivo = 3;
    } else if (url.includes('activos')) {
      this.tabActivo = 4;
    } else {
      this.tabActivo = 1;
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
    // 1. Intentar traer primero las órdenes de ingreso pendientes de ubicar (traen OrdenIngresoId y OrdenIngresoDetalleId reales)
    this.inventarioService.listarOrdenesYRecepcionesBD().subscribe({
      next: (ordenes: any[]) => {
        if (ordenes && ordenes.length > 0) {
          const mapeadas: any[] = [];
          ordenes.forEach(o => {
            const detalles = o.lineas || o.detalles || o.items || [o];
            detalles.forEach((det: any) => {
              mapeadas.push({
                id: o.ordenIngresoId || o.id || 1,
                ordenIngresoId: o.ordenIngresoId || o.id || 1,
                ordenIngresoDetalleId: det.ordenIngresoDetalleId || det.id || 1,
                ordenCompra: o.numeroOrdenCompra || o.numero || o.codigo || o.ordenCompra || `OC-${o.id || 1}`,
                guia: o.numeroOrdenIngreso || o.guiaRemision || o.guia || 'S/G',
                sku: det.productoSku || det.sku || 'MASS-001',
                producto: det.productoNombre || det.producto || det.descripcion || det.nombre || 'Producto BD',
                cantidad: det.cantidadAceptada || det.cantidad || det.cantidadSolicitada || 10,
                costoUnitario: det.costoUnitario || det.precioUnitario || det.precio || 4.50,
                lote: det.codigoLote || det.lote || `L-${new Date().getFullYear()}`,
                vencimiento: (det.fechaVencimiento || det.vencimiento || '2027-06-30').toString().split('T')[0],
                zona: (det.condicionAlmacenamiento || det.zona || 'seco').toString().toLowerCase().includes('frio') ? 'frio' : 'seco'
              });
            });
          });
          if (mapeadas.length > 0) {
            this.ordenesCompraDisponibles = mapeadas;
            this.inicializarRecepcionesActivosFijos();
            this.actualizarListasDesplegablesDesdeBD();
            this.cdr.detectChanges();
          }
        }
      },
      error: () => {}
    });
  }

  seleccionarOrdenCompraPrevia(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const index = select.value;
    if (index === '') return;

    const oc = this.ordenesCompraDisponibles[Number(index)];
    if (oc) {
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
    if (!this.filtroSkuKardex) {
      return this.inventarioKardex;
    }
    return this.inventarioKardex.filter(k => k.sku === this.filtroSkuKardex);
  }

  calcularCostoPromedioFila(item: MovimientoKardex): number {
    if (item.saldoFinalCant && item.saldoFinalCant > 0) {
      return Number((item.saldoFinalSoles / item.saldoFinalCant).toFixed(2));
    }
    return Number((item.costoUnitario || item.precio || 0).toFixed(2));
  }

  private actualizarListasDesplegablesDesdeBD(): void {
    // 1. Solo incluir documentos de INGRESO / COMPRA (excluir MERMA, VEN y SALIDAS)
    const docsSet = new Set<string>();
    this.ordenesCompraDisponibles.forEach(o => {
      const doc = (o.ordenCompra || '').trim().toUpperCase();
      if (doc && !doc.startsWith('MERMA') && !doc.startsWith('VEN') && !doc.startsWith('T001')) {
        docsSet.add(doc);
      }
    });
    this.inventarioKardex.forEach(k => {
      const doc = (k.docRef || '').trim().toUpperCase();
      if (
        k.tipo === 'INGRESO' &&
        doc &&
        !doc.startsWith('MERMA') &&
        !doc.startsWith('VEN') &&
        !doc.startsWith('VS-') &&
        !doc.startsWith('T001')
      ) {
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

    this.productosCatalogo.forEach((p: any) => {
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
    this.inventarioService.listarKardex().subscribe({
      next: (datos: any[]) => {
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
            Number(m.cantidadMovimiento ?? (esEntrada ? entrada : salida) ?? 0)
          );
          const costoUnit = Number(m.costoUnitario ?? m.precio ?? 0);

          const saldoFinCant = Number(
            m.saldoFinalCant ?? m.saldoFinalCantidad ?? m.saldoFisico ?? m.cantidadSaldo ?? 0
          );
          const saldoFinVal = Number(
            m.saldoFinalSoles ?? m.saldoFinalValorizado ?? m.valorSaldo ?? +(saldoFinCant * costoUnit).toFixed(2)
          );
          const costoTotal = Number(
            m.costoTotalMovimiento ?? m.valorMovimiento ?? m.costoTotal ?? +(cantMov * costoUnit).toFixed(2)
          );

          const saldoIniCant = Number(
            m.saldoInicialCant ??
              m.saldoInicialCantidad ??
              (esEntrada ? Math.max(0, saldoFinCant - cantMov) : saldoFinCant + cantMov)
          );
          const saldoIniVal = Number(
            m.saldoInicialSoles ??
              m.saldoInicialValorizado ??
              (esEntrada
                ? Math.max(0, +(saldoFinVal - costoTotal).toFixed(2))
                : +(saldoFinVal + costoTotal).toFixed(2))
          );

          const fechaRaw = m.fecha ?? m.fechaMovimiento ?? new Date().toISOString();
          const fechaLimpia = String(fechaRaw).includes('T')
            ? String(fechaRaw).split('T')[0]
            : String(fechaRaw);

          return {
            id: m.id ?? m.kardexValorizadoId ?? 0,
            fecha: fechaLimpia,
            docRef: m.docRef || m.documento || m.documentoReferencia || 'OC-ALM',
            sku: m.sku || '',
            descripcion: m.descripcion || m.producto || m.observacion || '',
            tipo: (esEntrada ? 'INGRESO' : 'SALIDA') as any,
            tipoMovimiento: esEntrada ? 'ENTRADA' : 'SALIDA',
            tipoMovimientoFormal: m.tipoOperacionSunat
              ? `${m.tipoOperacionSunat} - ${esEntrada ? 'COMPRA / INGRESO' : 'SALIDA / MERMA'}`
              : (esEntrada ? 'INGRESO' : 'SALIDA'),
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
            lote: m.lote || 'S/L',
            vencimiento: m.vencimiento || '2027-06-30',
            zona: m.zona || m.almacen || 'ALM-MASS01'
          } as any;
        });

        this.actualizarListasDesplegablesDesdeBD();
        this.prepararAuditoria();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar Kardex:', err);
        this.cdr.detectChanges();
      }
    });
  }

  // Botón 1: Ver el detalle completo de trazabilidad del movimiento
  verDetalleMovimientoKardex(item: any): void {
    const tipoOperacion = item.tipo === 'INGRESO'
      ? '02 - COMPRA / INGRESO A ALMACÉN'
      : '10 - SALIDA / MERMA / EXTORNO';

    const detalle =
      `📋 TRAZABILIDAD DEL MOVIMIENTO KARDEX (NIC 2 - SUNAT)\n` +
      `--------------------------------------------------------\n` +
      `• ID Registro Kardex: #${item.id || 1}\n` +
      `• Fecha de Transacción: ${item.fecha}\n` +
      `• Documento Referencia: ${item.docRef}\n` +
      `• Producto / SKU: ${item.sku} — ${item.descripcion}\n` +
      `• Lote y Ubicación: Lote ${item.lote || 'S/L'} | Zona: ${(item.zona || 'ALM-MASS01').toUpperCase()}\n` +
      `• Tipo Operación SUNAT: ${tipoOperacion}\n` +
      `--------------------------------------------------------\n` +
      `• Saldo Inicial: ${item.saldoInicialCant} und. (S/ ${Number(item.saldoInicialSoles).toFixed(2)})\n` +
      `• Cantidad Movimiento: ${item.tipo === 'INGRESO' ? '+' : '-'}${item.cantidadMovimiento} und. a S/ ${Number(item.costoUnitario).toFixed(2)} c/u\n` +
      `• Valor Total Movimiento: S/ ${Number(item.costoTotalMovimiento).toFixed(2)}\n` +
      `• Saldo Final Resultante: ${item.saldoFinalCant} und. (S/ ${Number(item.saldoFinalSoles).toFixed(2)})`;

    alert(detalle);
  }

  // Botón 2: Extornar (reversar contablemente sin borrar la fila histórica)
  extornarMovimientoKardex(item: any): void {
    if ((item.docRef || '').toUpperCase().includes('EXTORNO')) {
      alert('Este registro ya corresponde a un asiento de extorno y no puede volver a extornarse.');
      return;
    }

    const accionContraria = item.tipo === 'INGRESO' ? 'SALIDA (Descargo)' : 'ENTRADA (Reingreso)';
    const motivo = prompt(
      `🔄 EXTORNO CONTABLE SUNAT (NIC 2)\n` +
      `Se generará un asiento inverso de ${accionContraria} por ${item.cantidadMovimiento} und. de ${item.sku} (Lote: ${item.lote}) para anular el efecto de ${item.docRef}.\n\n` +
      `Ingrese el motivo de auditoría para el extorno:`,
      `Corrección de digitación en doc. ${item.docRef}`
    );

    if (!motivo || !motivo.trim()) return;

    const cantMov = Math.abs(Number(item.cantidadMovimiento || 0));
    if (cantMov <= 0) return;

    // Caso A: Si el movimiento original fue un INGRESO, el extorno descuenta el stock
    if (item.tipo === 'INGRESO') {
      const ultimoMovSku = this.inventarioKardex.find(k => k.sku === item.sku);
      const stockActualSku = Number(ultimoMovSku?.saldoFinalCant ?? item.saldoFinalCant ?? 0);
      const nuevoConteo = Math.max(0, stockActualSku - cantMov);

      const payloadExtorno = {
        motivo: 'EXTORNO',
        observaciones: `Extorno de ${item.docRef}: ${motivo.trim()}`,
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
          alert(`Extorno aplicado con éxito. Se generó el asiento inverso de SALIDA por ${cantMov} und. de ${item.sku}.`);
          this.cargarKardex();
          this.cargarProductos();
        },
        error: (err) => {
          alert(err.error?.mensaje || 'No se pudo procesar el extorno en Azure SQL.');
        }
      });
    } else {
      // Caso B: Si el movimiento original fue una SALIDA, el extorno reingresa el stock
      const payloadReingreso = {
        ordenIngresoId: 1,
        observacion: `Extorno de salida ${item.docRef}: ${motivo.trim()}`,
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
          alert(`Extorno aplicado con éxito. Se reingresaron ${cantMov} und. de ${item.sku} al Kardex.`);
          this.cargarKardex();
          this.cargarProductos();
        },
        error: (err) => {
          alert(err.error?.mensaje || 'No se pudo procesar el reingreso por extorno en Azure SQL.');
        }
      });
    }
  }

  registrarUbicacion(): void {
    if (this.ubicacionForm.invalid) {
      this.mensajeErrorUbicacion = 'Seleccione todas las opciones obligatorias para garantizar trazabilidad.';
      return;
    }

    const formVal = this.ubicacionForm.value;
    const ocEncontrada =
      this.ordenesCompraDisponibles.find(
        o => o.ordenCompra === formVal.ordenCompra && o.sku === formVal.sku
      ) ||
      this.ordenesCompraDisponibles.find(
        o => o.ordenCompra === formVal.ordenCompra
      );

    // Convertir fecha dd/mm/yyyy o yyyy-mm-dd a formato ISO válido para C# DateTime
    let fechaIso = formVal.vencimiento;
    if (fechaIso && fechaIso.includes('/')) {
      const partes = fechaIso.split('/');
      if (partes.length === 3) {
        fechaIso = `${partes[2]}-${partes[1].padStart(2, '0')}-${partes[0].padStart(2, '0')}`;
      }
    }

    const payload = {
      ordenIngresoId: Number(ocEncontrada?.ordenIngresoId ?? ocEncontrada?.id ?? 1),
      observacion: `Ingreso según ${formVal.ordenCompra} - Lote ${formVal.lote}`,
      lineas: [
        {
          ordenIngresoDetalleId: Number(ocEncontrada?.ordenIngresoDetalleId ?? 1),
          ubicacionAnaquelId: formVal.zona === 'frio' ? 2 : 1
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
        this.ubicacionForm.reset({ ordenCompra: '', sku: '', lote: '', zona: zonaActual, costoUnitario: null });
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

  calcularDiferencia(index: number): void {
    const item = this.auditoriaItems[index];

    if (item.conteoFisico !== null && item.conteoFisico !== undefined && item.conteoFisico !== '') {
      item.diferencia = Number(item.conteoFisico) - Number(item.stockKardex);
      item.impacto = item.diferencia < 0 ? (item.diferencia * item.precio) : 0;
    } else {
      item.diferencia = null;
      item.impacto = 0;
    }

    this.recalcularTotalesAuditoria();
  }

  recalcularTotalesAuditoria(): void {
    this.skusConDiferencia = this.auditoriaItems.filter(i => i.diferencia !== null && i.diferencia < 0).length;
    this.impactoFinancieroTotal = this.auditoriaItems.reduce((acc, curr) => acc + (curr.impacto || 0), 0);
  }

  validarDiferencias(): void {
    const pendientes = this.auditoriaItems.filter(i => i.conteoFisico === null || i.conteoFisico === '');
    if (pendientes.length === this.auditoriaItems.length) {
      alert('Ingrese al menos un conteo físico o use el botón "Marcar Todo Conforme" antes de procesar.');
      return;
    }

    if (this.skusConDiferencia > 0) {
      this.mostrarModuloMermas = true;
    } else {
      this.mostrarModuloMermas = false;
      alert('Conciliación física conforme: el stock físico en ubicación coincide con el Kardex Valorizado.');
    }
  }

  aprobarRegularizacion(): void {
const itemsFaltantes = this.auditoriaItems
  .filter(i => i.diferencia !== null && i.diferencia < 0)
  .map(i => ({
    sku: i.sku,
    lote: i.lote || 'AJUSTE',
    cantidadContada: Number(i.conteoFisico)
  }));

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
  inicializarRecepcionesActivosFijos(): void {
    const palabrasActivo = [
      'CAMARA', 'FRIGORIFIC', 'CONGELADOR', 'EXHIBIDOR', 'COMPUTADOR',
      'POS', 'LAPTOP', 'SERVIDOR', 'IMPRESORA', 'RACK', 'GONDOLA',
      'ANAQUEL', 'MONTACARGA', 'BALANZA', 'AIRE', 'EQUIPO', 'MOBILIARIO'
    ];

    this.recepcionesCandidatasActivo = this.ordenesCompraDisponibles
      .filter(o => palabrasActivo.some(pal => (o.producto || '').toUpperCase().includes(pal)))
      .map(o => ({
        documentoOrigen: o.ordenCompra,
        nombre: o.producto,
        marca: this.obtenerMarcaModeloReal(o.producto, o.sku, o.zona),
        claseActivoId: (o.producto || '').toUpperCase().includes('POS') || (o.producto || '').toUpperCase().includes('COMPUT') ? 2 : 1,
        custodioResponsable: 'Jefe de Tienda Mass - Sede Huacho',
        areaUbicacion: 'Cámara de Frío - Tienda Mass',
        valorAdquisicion: Number(o.cantidad * o.costoUnitario),
        valorResidual: 0
      }));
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
    this.activoFijoService.listar().subscribe({
      next: (datos) => {
        this.listaActivosFijos = datos || [];
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar activos fijos desde Azure:', err);
        this.listaActivosFijos = [];
        this.cdr.detectChanges();
      }
    });
  }

  eliminarActivoFijoErroneo(af: any): void {
    const idReal = Number(af.id ?? af.Id ?? 0);
    if (!confirm(`¿Desea eliminar el registro ${af.codigoPatrimonial} (${af.nombre})?`)) {
      return;
    }

    // Captura dinámicamente los datos reales del registro antes de borrarlo en la BD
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
        this.ultimoActivoEliminado = respaldo;
        this.listaActivosFijos = this.listaActivosFijos.filter(x => (x.id ?? (x as any).Id) !== idReal);
        this.mensajeActivoFijo = `Registro ${af.codigoPatrimonial} (${af.nombre}) eliminado correctamente de la BD.`;
        this.cargarActivosFijos();
      },
      error: (err) => {
        if (err.status === 200 || err.status === 204) {
          this.ultimoActivoEliminado = respaldo;
          this.cargarActivosFijos();
          return;
        }
        alert(`No se pudo borrar en el servidor remoto (Código HTTP ${err.status || 'Red'}).`);
      }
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
    this.activoFijoService.capitalizar(af.id, 0).subscribe({
      next: (res) => {
        this.mensajeActivoFijo = res.mensaje;
        this.cargarActivosFijos();
      },
      error: (err) => {
        alert(err.error?.mensaje || 'No se pudo capitalizar el activo fijo en Azure SQL.');
      }
    });
  }

  transferirCustodioActivo(af: ActivoFijo): void {
    const nuevoCustodio = prompt(`Ingrese el nuevo Custodio Responsable para ${af.codigoPatrimonial}:`, af.custodio);
    if (!nuevoCustodio) return;
    const nuevaArea = prompt(`Ingrese la nueva Ubicación / Sede para ${af.codigoPatrimonial}:`, af.areaUbicacion) || af.areaUbicacion;

    this.activoFijoService.transferir(af.id, nuevoCustodio, nuevaArea, 'Reasignación operativa de custodio').subscribe({
      next: (res) => {
        this.mensajeActivoFijo = res.mensaje;
        this.cargarActivosFijos();
      },
      error: (err) => {
        alert(err.error?.mensaje || 'No se pudo registrar la transferencia en Azure SQL.');
      }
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
    const motivo = prompt(`Indique el motivo contable de baja para ${af.codigoPatrimonial} (Obsolescencia / Siniestro):`, 'Baja por obsolescencia técnica');
    if (!motivo) return;

    this.activoFijoService.darDeBaja(af.id, motivo).subscribe({
      next: (res) => {
        this.mensajeActivoFijo = res.mensaje;
        this.cargarActivosFijos();
      },
      error: (err) => {
        alert(err.error?.mensaje || 'No se pudo dar de baja el activo fijo en Azure SQL.');
      }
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
      ventana.document.open();
      ventana.document.write(htmlContent);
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