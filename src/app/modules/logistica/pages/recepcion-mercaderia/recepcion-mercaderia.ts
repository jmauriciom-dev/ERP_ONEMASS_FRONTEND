import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import {
  AlmacenOpcionDto,
  BitacoraItemDto,
  ClasificacionLotesDto,
  ComprobanteRegistradoDto,
  ComprobanteValidadoDto,
  ConteoRegistradoDto,
  DescargaRegistradaDto,
  DiscrepanciasRegistradasDto,
  GuiaVerificadaDto,
  InspeccionRegistradaDto,
  OrdenIngresoEmitidaDto,
  OrdenPendienteDto,
  RecepcionDto,
  DashboardKpisDto,
  MovimientoSemanalDto
} from '../../models/recepcion.model';
import { RecepcionService, RecepcionBandejaDto } from '../../services/recepcion.service';

export interface PasoRecepcion {
  numero: number;
  slug: string;
  codigo: string;
  titulo: string;
}

export interface InspeccionFormSku {
  sku: string;
  producto: string;
  lote: string;
  fechaVencimiento: string;
  fechaFabricacion: string;
  cantidadLote: number | null;
  cantidadDanada: number;
  empaqueIntegro: boolean;
  sinDanos: boolean;
  observacion: string;
}

function fechaEn(dias: number): string {
  const f = new Date();
  f.setDate(f.getDate() + dias);
  const mes = String(f.getMonth() + 1).padStart(2, '0');
  const dia = String(f.getDate()).padStart(2, '0');
  return `${f.getFullYear()}-${mes}-${dia}`;
}

function horaActual(): string {
  const f = new Date();
  return `${String(f.getHours()).padStart(2, '0')}:${String(f.getMinutes()).padStart(2, '0')}`;
}

@Component({
  selector: 'app-recepcion-mercaderia',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './recepcion-mercaderia.html',
  styleUrl: './recepcion-mercaderia.css',
})
export class RecepcionMercaderia implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly recepcionService = inject(RecepcionService);

  readonly pasos: PasoRecepcion[] = [
    { numero: 1, slug: 'documental', codigo: 'PO.02.01', titulo: 'Validación documental' },
    { numero: 2, slug: 'conteo', codigo: 'PO.02.02', titulo: 'Conteo físico' },
    { numero: 3, slug: 'calidad', codigo: 'PO.02.03', titulo: 'Calidad y vencimiento' },
    { numero: 4, slug: 'comprobante', codigo: 'PO.02.04', titulo: 'Comprobante de pago' },
    { numero: 5, slug: 'cierre', codigo: 'PO.02.05', titulo: 'Registro y cierre' },
  ];

  private readonly etapa = toSignal(this.route.paramMap.pipe(map((p) => p.get('etapa'))), {
    initialValue: this.route.snapshot.paramMap.get('etapa'),
  });

  pasoActual = computed(() => this.pasos.find((p) => p.slug === this.etapa())?.numero ?? 1);

  // =====================================================================
  // ESTADÍSTICAS Y KPIs DEL DASHBOARD CEDI (DINÁMICOS Y CONECTADOS A AZURE SQL)
  // =====================================================================
  kpisDashboard = signal<DashboardKpisDto | null>(null);
  movimientosSemanales = signal<MovimientoSemanalDto[]>([]);

  // =====================================================================
  // ESTADO DE LA BANDEJA (RETAIL GRID)
  // =====================================================================
  vistaBandeja = signal<boolean>(true); // Controla si mostramos la tabla o el stepper
  bandejaDatos = signal<RecepcionBandejaDto[]>([]);
  bandejaPagina = signal<number>(1);
  bandejaTotalPaginas = signal<number>(1);
  bandejaFiltroTexto = signal<string>('');
  cargando = signal<boolean>(false);
  errorApi = signal<string | null>(null);
  ordenesPendientes = signal<OrdenPendienteDto[]>([]);
  recepcionActual = signal<RecepcionDto | null>(null);
  bitacora = signal<BitacoraItemDto[]>([]);
  almacenes = signal<AlmacenOpcionDto[]>([]);
  recepcionId = computed(() => this.recepcionActual()?.id ?? null);

  ngOnInit(): void {
    this.cargarCatalogosIniciales();
    this.cargarBandeja();
    this.cargarDashboardKpis(); // <--- Carga dinámica de KPIs y gráficos en vivo
  }

  cargarDashboardKpis(): void {
    this.recepcionService.obtenerDashboardKpis().subscribe({
      next: (kpis) => {
        this.kpisDashboard.set(kpis);
        this.movimientosSemanales.set(kpis.movimientosSemanales || []);
      },
      error: (err) => {
        this.manejarError(err, 'No se pudieron sincronizar las métricas del CEDI.');
      }
    });
  }

  cargarBandeja(): void {
    this.cargando.set(true);
    this.recepcionService.listarBandeja('', this.bandejaFiltroTexto(), this.bandejaPagina()).subscribe({
      next: (res) => {
        this.bandejaDatos.set(res.items);
        this.bandejaTotalPaginas.set(res.totalPaginas || 1);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.manejarError(err, 'Error al cargar la bandeja de recepciones.');
      }
    });
  }

  buscarEnBandeja(texto: string): void {
    this.bandejaFiltroTexto.set(texto);
    this.bandejaPagina.set(1);
    this.cargarBandeja();
  }

  cambiarPagina(delta: number): void {
    const nueva = this.bandejaPagina() + delta;
    if (nueva >= 1 && nueva <= this.bandejaTotalPaginas()) {
      this.bandejaPagina.set(nueva);
      this.cargarBandeja();
    }
  }

  iniciarNuevaRecepcion(): void {
    this.reiniciar();
    this.vistaBandeja.set(false);
  }

  volverABandeja(): void {
    this.vistaBandeja.set(true);
    this.cargarBandeja();
    this.cargarDashboardKpis(); // Refresca métricas al volver a la bandeja principal
    this.reiniciar();
  }

  cargarCatalogosIniciales(): void {
    this.recepcionService.listarOrdenesPendientes().subscribe({
      next: (lista) => {
        this.ordenesPendientes.set(lista);
        if (lista.length > 0 && !this.ordenCompra()) {
          this.seleccionarOrdenPendiente(lista[0].numero);
        }
      },
      error: (err) => this.manejarError(err, 'No se pudieron cargar las órdenes pendientes.'),
    });

    this.recepcionService.listarAlmacenes().subscribe({
      next: (lista) => {
        this.almacenes.set(lista);
        if (lista.length > 0 && this.almacenId() === 0) {
          this.almacenId.set(lista[0].id);
        }
      },
      error: () => {},
    });
  }

  irAPaso(numero: number): void {
    const paso = this.pasos.find((p) => p.numero === numero);
    if (!paso) return;
    this.errorApi.set(null);
    if (numero === 5 && this.recepcionId()) {
      this.cargarResumenDiscrepancias();
    }
    this.router.navigate(['/inventarios/recepcion', paso.slug]);
  }

  seleccionarRecepcionExistente(id: number): void {
    if (!id) return;
    this.cargando.set(true);
    this.errorApi.set(null);
    this.recepcionService.obtener(id).subscribe({
      next: (rec) => {
        this.hidratarDesdeRecepcion(rec);
        this.cargarBitacora(rec.id);
        this.vistaBandeja.set(false);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.manejarError(err, 'No se pudo cargar la recepción seleccionada.');
      },
    });
  }

  private hidratarDesdeRecepcion(rec: RecepcionDto): void {
    this.recepcionActual.set(rec);
    this.ordenCompra.set(rec.numeroOC);
    this.placa.set(rec.placa);
    this.transportista.set(rec.transportista);
    this.conductorNombre.set(rec.conductorNombre);
    this.rucProveedor.set(rec.rucProveedor || '');
    if (rec.guia && rec.guia.includes('-')) {
      const [serie, num] = rec.guia.split('-');
      this.serieGuia.set(serie);
      this.numeroGuia.set(num);
    }
    const inspMap: Record<string, InspeccionFormSku> = {};
    const factMap: Record<string, number | null> = {};
    for (const item of rec.items) {
      inspMap[item.sku] = {
        sku: item.sku,
        producto: item.producto,
        lote: '',
        fechaVencimiento: fechaEn(180),
        fechaFabricacion: '',
        cantidadLote: null,
        cantidadDanada: 0,
        empaqueIntegro: true,
        sinDanos: true,
        observacion: '',
      };
      factMap[item.sku] = item.cantidadOC;
    }
    this.inspeccionForm.set(inspMap);
    this.facturadoForm.set(factMap);
  }

  cargarBitacora(id: number): void {
    this.recepcionService.obtenerBitacora(id).subscribe({
      next: (items) => this.bitacora.set(items),
      error: () => {},
    });
  }

  // =====================================================================
  // PASO 1: PO.02.01 Recepción y validación documental
  // =====================================================================
  ordenCompra = signal<string>('');
  placa = signal<string>('');
  transportista = signal<string>('');
  rucTransportista = signal<string>('');
  conductorNombre = signal<string>('');
  conductorDocumento = signal<string>('');
  fechaLlegada = signal<string>(fechaEn(0));
  horaLlegada = signal<string>(horaActual());
  
  placaValida = computed(() => /^[A-Z0-9]{3}-[A-Z0-9]{3}$/i.test(this.placa().trim()));
  rucTransportistaValido = computed(() => /^\d{11}$/.test(this.rucTransportista().trim()));
  
  llegadaCompleta = computed(
    () =>
      this.ordenCompra().trim() !== '' &&
      this.placaValida() &&
      this.transportista().trim() !== '' &&
      this.rucTransportistaValido() &&
      this.conductorNombre().trim() !== '' &&
      this.conductorDocumento().trim() !== '' &&
      this.fechaLlegada() !== '' &&
      this.horaLlegada() !== '',
  );

  seleccionarOrdenPendiente(numeroOc: string): void {
    this.ordenCompra.set(numeroOc);
    const oc = this.ordenesPendientes().find((o) => o.numero === numeroOc);
    if (oc) {
      this.rucProveedor.set(oc.rucProveedor);
    }
  }

  registrarLlegada(): void {
    if (!this.llegadaCompleta() || this.cargando()) return;
    this.cargando.set(true);
    this.errorApi.set(null);
    const fechaIso = `${this.fechaLlegada()}T${this.horaLlegada()}:00`;
    this.recepcionService
      .registrarLlegada({
        numeroOC: this.ordenCompra().trim(),
        placa: this.placa().trim().toUpperCase(),
        transportista: this.transportista().trim(),
        rucTransportista: this.rucTransportista().trim(),
        conductorNombre: this.conductorNombre().trim(),
        conductorDocumento: this.conductorDocumento().trim(),
        fechaLlegada: fechaIso,
      })
      .subscribe({
        next: (rec) => {
          this.hidratarDesdeRecepcion(rec);
          this.cargarBitacora(rec.id);
          this.cargarCatalogosIniciales();
          this.cargando.set(false);
        },
        error: (err) => {
          this.cargando.set(false);
          this.manejarError(err, 'Error al registrar la llegada del transporte.');
        },
      });
  }

  serieGuia = signal<string>('T001');
  numeroGuia = signal<string>('');
  fechaEmisionGuia = signal<string>(fechaEn(0));
  guiaVerificada = signal<GuiaVerificadaDto | null>(null);
  
  guiaCompleta = computed(
    () =>
      this.recepcionId() !== null &&
      this.serieGuia().trim().length >= 1 &&
      this.numeroGuia().trim().length >= 1,
  );

  consultarSunat(): void {
    const id = this.recepcionId();
    if (!id || !this.guiaCompleta() || this.cargando()) return;
    this.cargando.set(true);
    this.errorApi.set(null);
    this.recepcionService
      .verificarGuia(id, {
        serie: this.serieGuia().trim().toUpperCase(),
        numero: this.numeroGuia().trim(),
        fechaEmision: this.fechaEmisionGuia() || null,
      })
      .subscribe({
        next: (res) => {
          this.guiaVerificada.set(res);
          this.cargarBitacora(id);
          this.cargando.set(false);
        },
        error: (err) => {
          this.cargando.set(false);
          this.manejarError(err, 'Error al verificar la guía de remisión.');
        },
      });
  }

  claseEstadoCotejo(estado: string): string {
    const e = estado.toLowerCase();
    if (e.includes('coincide') || e.includes('conforme')) return 'completa';
    if (e.includes('exceso') || e.includes('rechaz')) return 'observada';
    return 'proceso';
  }

  // =====================================================================
  // PASO 2: PO.02.02 Conteo y verificación física
  // =====================================================================
  readonly muelles = ['Muelle 1', 'Muelle 2', 'Muelle 3', 'Muelle 4'];
  muelle = signal<string>('Muelle 1');
  horaInicio = signal<string>('08:30');
  horaFin = signal<string>('09:15');
  bultos = signal<number | null>(null);
  descargaResultado = signal<DescargaRegistradaDto | null>(null);

  horasValidas = computed(
    () => this.horaInicio() !== '' && this.horaFin() !== '' && this.horaFin() > this.horaInicio(),
  );

  descargaCompleta = computed(
    () =>
      this.recepcionId() !== null &&
      this.horasValidas() &&
      this.bultos() !== null &&
      (this.bultos() ?? 0) > 0,
  );

  registrarDescarga(): void {
    const id = this.recepcionId();
    if (!id || !this.descargaCompleta() || this.cargando()) return;
    this.cargando.set(true);
    this.errorApi.set(null);
    const fechaBase = this.fechaLlegada() || fechaEn(0);
    this.recepcionService
      .registrarDescarga(id, {
        muelle: this.muelle(),
        bultos: this.bultos()!,
        inicioDescarga: `${fechaBase}T${this.horaInicio()}:00`,
        finDescarga: `${fechaBase}T${this.horaFin()}:00`,
      })
      .subscribe({
        next: (res) => {
          this.descargaResultado.set(res);
          this.cargarBitacora(id);
          this.cargando.set(false);
        },
        error: (err) => {
          this.cargando.set(false);
          this.manejarError(err, 'Error al registrar la hoja de descarga.');
        },
      });
  }

  conteoForm = signal<Record<string, number | null>>({});
  conteoResultado = signal<ConteoRegistradoDto | null>(null);
  
  skusParaConteo = computed(() => {
    const desc = this.descargaResultado();
    if (desc && desc.items.length > 0) return desc.items;
    return (this.recepcionActual()?.items ?? []).map((i) => ({
      sku: i.sku,
      producto: i.producto,
      unidad: i.unidad,
      permiteDecimales: i.permiteDecimales,
    }));
  });

  actualizarCantidadContada(sku: string, valor: string): void {
    const num = valor === '' || Number.isNaN(Number(valor)) ? null : Math.max(0, Number(valor));
    this.conteoForm.update((prev) => ({ ...prev, [sku]: num }));
  }

  conteoCompleto = computed(() => {
    const items = this.skusParaConteo();
    return items.length > 0 && items.every((i) => this.conteoForm()[i.sku] != null);
  });

  enviarConteo(): void {
    const id = this.recepcionId();
    if (!id || !this.conteoCompleto() || this.cargando()) return;
    this.cargando.set(true);
    this.errorApi.set(null);
    const items = this.skusParaConteo().map((i) => ({
      sku: i.sku,
      cantidadContada: this.conteoForm()[i.sku] ?? 0,
      observacion: null,
    }));
    this.recepcionService.registrarConteo(id, { items }).subscribe({
      next: (res) => {
        this.conteoResultado.set(res);
        this.cargarBitacora(id);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.manejarError(err, 'Error al registrar el conteo físico.');
      },
    });
  }

  // =====================================================================
  // PASO 3: PO.02.03 Inspección de calidad y vencimiento
  // =====================================================================
  temperatura = signal<number | null>(null);
  evidenciaFoto = signal<string>('');
  inspeccionForm = signal<Record<string, InspeccionFormSku>>({});
  inspeccionResultado = signal<InspeccionRegistradaDto | null>(null);
  clasificacionResultado = signal<ClasificacionLotesDto | null>(null);

  listaInspeccion = computed(() => Object.values(this.inspeccionForm()));

  actualizarInspeccionCampo(sku: string, cambios: Partial<InspeccionFormSku>): void {
    this.inspeccionForm.update((m) => ({
      ...m,
      [sku]: { ...m[sku], ...cambios },
    }));
    this.clasificacionResultado.set(null);
  }

  inspeccionCompleta = computed(() => {
    const lista = this.listaInspeccion();
    return (
      lista.length > 0 &&
      lista.every((i) => i.lote.trim() !== '' && i.fechaVencimiento.trim() !== '')
    );
  });

  ejecutarInspeccionYClasificacion(): void {
    const id = this.recepcionId();
    if (!id || !this.inspeccionCompleta() || this.cargando()) return;
    this.cargando.set(true);
    this.errorApi.set(null);
    const items = this.listaInspeccion().map((i) => ({
      sku: i.sku,
      lote: i.lote.trim(),
      fechaVencimiento: i.fechaVencimiento,
      fechaFabricacion: i.fechaFabricacion || null,
      cantidadLote: i.cantidadLote,
      cantidadDanada: i.cantidadDanada || 0,
      empaqueIntegro: i.empaqueIntegro,
      sinDanos: i.sinDanos,
      observacion: i.observacion || null,
    }));
    this.recepcionService
      .registrarInspeccion(id, {
        temperatura: this.temperatura(),
        evidenciaFoto: this.evidenciaFoto().trim() || null,
        items,
      })
      .subscribe({
        next: (inspRes) => {
          this.inspeccionResultado.set(inspRes);
          this.recepcionService.clasificarLotes(id).subscribe({
            next: (clasRes) => {
              this.clasificacionResultado.set(clasRes);
              this.cargarBitacora(id);
              this.cargando.set(false);
            },
            error: (err) => {
              this.cargando.set(false);
              this.manejarError(err, 'Inspección guardada, pero falló la clasificación FEFO.');
            },
          });
        },
        error: (err) => {
          this.cargando.set(false);
          this.manejarError(err, 'Error al registrar la inspección de calidad.');
        },
      });
  }

  claseLote(resultado: string): string {
    const r = resultado.toLowerCase();
    if (r.includes('aprobado')) return 'completa';
    if (r.includes('observado')) return 'proceso';
    return 'observada';
  }

  // =====================================================================
  // PASO 4: PO.02.04 Comprobante de pago
  // =====================================================================
  serieComprobante = signal<string>('');
  rucProveedor = signal<string>('');
  fechaEmision = signal<string>(fechaEn(0));
  importeComprobante = signal<number | null>(null);
  facturadoForm = signal<Record<string, number | null>>({});
  comprobanteRegistrado = signal<ComprobanteRegistradoDto | null>(null);
  comprobanteValidado = signal<ComprobanteValidadoDto | null>(null);
  
  rucValido = computed(() => /^\d{11}$/.test(this.rucProveedor().trim()));
  serieComprobanteValida = computed(() =>
    /^[A-Za-z][A-Za-z0-9]{3}-\d{1,8}$/.test(this.serieComprobante().trim()),
  );
  
  comprobanteCompleto = computed(() => {
    const items = this.recepcionActual()?.items ?? [];
    return (
      this.recepcionId() !== null &&
      this.serieComprobanteValida() &&
      this.rucValido() &&
      this.fechaEmision() !== '' &&
      (this.importeComprobante() ?? 0) > 0 &&
      items.length > 0 &&
      items.every((i) => this.facturadoForm()[i.sku] != null)
    );
  });

  actualizarCantidadFacturada(sku: string, valor: string): void {
    const num = valor === '' || Number.isNaN(Number(valor)) ? null : Math.max(0, Number(valor));
    this.facturadoForm.update((prev) => ({ ...prev, [sku]: num }));
    this.comprobanteValidado.set(null);
  }

  registrarYValidarComprobante(): void {
    const id = this.recepcionId();
    const rec = this.recepcionActual();
    if (!id || !rec || !this.comprobanteCompleto() || this.cargando()) return;
    this.cargando.set(true);
    this.errorApi.set(null);
    const items = rec.items.map((i) => ({
      sku: i.sku,
      cantidad: this.facturadoForm()[i.sku] ?? 0,
      precioUnitario: null,
    }));
    this.recepcionService
      .registrarComprobante(id, {
        serieNumero: this.serieComprobante().trim().toUpperCase(),
        rucProveedor: this.rucProveedor().trim(),
        fechaEmision: this.fechaEmision(),
        tipoComprobanteCodigo: null,
        importe: this.importeComprobante()!,
        subtotal: null,
        items,
      })
      .subscribe({
        next: (regRes) => {
          this.comprobanteRegistrado.set(regRes);
          this.recepcionService.validarComprobante(id).subscribe({
            next: (valRes) => {
              this.comprobanteValidado.set(valRes);
              this.cargarBitacora(id);
              this.cargando.set(false);
            },
            error: (err) => {
              this.cargando.set(false);
              this.manejarError(err, 'Comprobante registrado, pero falló la validación.');
            },
          });
        },
        error: (err) => {
          this.cargando.set(false);
          this.manejarError(err, 'Error al registrar el comprobante de pago.');
        },
      });
  }

  // =====================================================================
  // PASO 5: PO.02.05 Registro de discrepancias y emisión de Orden de Ingreso
  // =====================================================================
  resumenDiscrepancias = signal<DiscrepanciasRegistradasDto | null>(null);
  evidenciaCierre = signal<string>('');
  observacionesCierre = signal<string>('');
  almacenId = signal<number>(0);
  autorizadoPor = signal<string>('');
  ordenEmitida = signal<OrdenIngresoEmitidaDto | null>(null);

  cargarResumenDiscrepancias(): void {
    const id = this.recepcionId();
    if (!id) return;
    this.recepcionService.obtenerDiscrepancias(id).subscribe({
      next: (res) => this.resumenDiscrepancias.set(res),
      error: (err) => this.manejarError(err, 'No se pudo obtener el resumen de cierre.'),
    });
  }

  guardarDiscrepancias(): void {
    const id = this.recepcionId();
    if (!id || this.cargando()) return;
    this.cargando.set(true);
    this.errorApi.set(null);
    this.recepcionService
      .registrarDiscrepancias(id, {
        evidenciaCierre: this.evidenciaCierre().trim() || null,
        observaciones: this.observacionesCierre().trim() || null,
      })
      .subscribe({
        next: (res) => {
          this.resumenDiscrepancias.set(res);
          this.cargarBitacora(id);
          this.cargando.set(false);
        },
        error: (err) => {
          this.cargando.set(false);
          this.manejarError(err, 'Error al registrar discrepancias y evidencia.');
        },
      });
  }

  puedeEmitirOrden = computed(() => {
    const res = this.resumenDiscrepancias();
    const evidenciaOk = !res?.requiereEvidencia || res.evidenciaRegistrada || this.evidenciaCierre().trim() !== '';
    return (
      this.recepcionId() !== null &&
      this.ordenEmitida() === null &&
      this.almacenId() > 0 &&
      this.autorizadoPor().trim().length >= 3 &&
      evidenciaOk
    );
  });

  emitirOrdenIngreso(): void {
    const id = this.recepcionId();
    if (!id || !this.puedeEmitirOrden() || this.cargando()) return;
    this.cargando.set(true);
    this.errorApi.set(null);
    const res = this.resumenDiscrepancias();
    
    if (res?.hayDiscrepancias && !res.evidenciaRegistrada && this.evidenciaCierre().trim() !== '') {
      this.recepcionService
        .registrarDiscrepancias(id, {
          evidenciaCierre: this.evidenciaCierre().trim(),
          observaciones: this.observacionesCierre().trim() || null,
        })
        .subscribe({
          next: (act) => {
            this.resumenDiscrepancias.set(act);
            this.ejecutarEmisionFinal(id);
          },
          error: (err) => {
            this.cargando.set(false);
            this.manejarError(err, 'No se pudo registrar la evidencia de discrepancias.');
          },
        });
    } else {
      this.ejecutarEmisionFinal(id);
    }
  }

  private ejecutarEmisionFinal(id: number): void {
    this.recepcionService
      .emitirOrdenIngreso(id, {
        almacenId: this.almacenId(),
        autorizadoPor: this.autorizadoPor().trim(),
      })
      .subscribe({
        next: (orden) => {
          this.ordenEmitida.set(orden);
          this.cargarBitacora(id);
          this.cargarCatalogosIniciales();
          this.cargarDashboardKpis(); // Actualiza contadores del CEDI al emitir ingreso
          this.cargando.set(false);
        },
        error: (err) => {
          this.cargando.set(false);
          this.manejarError(err, 'Error al emitir la orden de ingreso.');
        },
      });
  }

  claseIngreso(estado: string): string {
    const e = estado.toLowerCase();
    if (e.includes('parcial')) return 'proceso';
    if (e.includes('aceptado')) return 'completa';
    return 'observada';
  }

  reiniciar(): void {
    this.recepcionActual.set(null);
    this.bitacora.set([]);
    this.errorApi.set(null);
    this.placa.set('');
    this.transportista.set('');
    this.rucTransportista.set('');
    this.conductorNombre.set('');
    this.conductorDocumento.set('');
    this.fechaLlegada.set(fechaEn(0));
    this.horaLlegada.set(horaActual());
    this.serieGuia.set('T001');
    this.numeroGuia.set('');
    this.guiaVerificada.set(null);
    this.descargaResultado.set(null);
    this.conteoForm.set({});
    this.conteoResultado.set(null);
    this.inspeccionForm.set({});
    this.inspeccionResultado.set(null);
    this.clasificacionResultado.set(null);
    this.serieComprobante.set('');
    this.importeComprobante.set(null);
    this.comprobanteRegistrado.set(null);
    this.comprobanteValidado.set(null);
    this.resumenDiscrepancias.set(null);
    this.evidenciaCierre.set('');
    this.observacionesCierre.set('');
    this.autorizadoPor.set('');
    this.ordenEmitida.set(null);
    this.irAPaso(1);
  }

  private manejarError(err: unknown, fallback: string): void {
    const e = err as {
      error?: {
        mensaje?: string;
        detalle?: string;
        title?: string;
        errors?: Record<string, string[]>;
      };
      message?: string;
    };
    if (e?.error?.errors) {
      const primerError = Object.values(e.error.errors).flat()[0];
      if (primerError) {
        this.errorApi.set(primerError);
        return;
      }
    }
    const base = e?.error?.mensaje || e?.error?.title || fallback;
    const detalle = e?.error?.detalle ? ` (${e.error.detalle})` : '';
    this.errorApi.set(`${base}${detalle}`);
  }
}