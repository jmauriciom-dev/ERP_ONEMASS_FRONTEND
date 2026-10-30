import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';

export type EstadoGuia = 'Pendiente' | 'Válida' | 'No válida';
export type EstadoDocumental = 'Coincide' | 'Exceso en Guía' | 'Faltante en Guía';
export type EstadoConteo = 'Conforme' | 'Faltante' | 'Sobrante';
export type ResultadoLote = 'Aprobado' | 'Observado' | 'Rechazado';
export type EstadoIngreso = 'Aceptado' | 'Aceptado parcial' | 'Bloqueado';

export interface FilaCruce {
  sku: string;
  producto: string;
  cantOC: number;
  cantGRE: number;
  estado: EstadoDocumental;
}

export interface PasoRecepcion {
  numero: number;
  slug: string;
  codigo: string;
  titulo: string;
}

export interface InspeccionSku {
  sku: string;
  lote: string;
  vencimiento: string; // aaaa-mm-dd
  empaqueIntegro: boolean;
  sinDanos: boolean;
}

export interface Discrepancia {
  etapa: string;
  sku: string;
  producto: string;
  tipo: string;
  cantidad: number;
  detalle: string;
}

export interface OrdenIngreso {
  numero: string;
  fecha: string;
  hora: string;
  almacen: string;
  estadoOC: string;
}

// Fecha de hoy más N días, en formato aaaa-mm-dd (datos de prueba)
function fechaEn(dias: number): string {
  const f = new Date();
  f.setDate(f.getDate() + dias);
  const mes = String(f.getMonth() + 1).padStart(2, '0');
  const dia = String(f.getDate()).padStart(2, '0');
  return `${f.getFullYear()}-${mes}-${dia}`;
}

// Hora actual en formato hh:mm (datos de prueba)
function horaActual(): string {
  const f = new Date();
  return `${String(f.getHours()).padStart(2, '0')}:${String(f.getMinutes()).padStart(2, '0')}`;
}

@Component({
  selector: 'app-recepcion-mercaderia',
  templateUrl: './recepcion-mercaderia.html',
  styleUrl: './recepcion-mercaderia.css',
})
export class RecepcionMercaderia {
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  // Los 5 pasos son los 5 subprocesos de PO.02 del documento de modelado
  readonly pasos: PasoRecepcion[] = [
    { numero: 1, slug: 'documental', codigo: 'PO.02.01', titulo: 'Validación documental' },
    { numero: 2, slug: 'conteo', codigo: 'PO.02.02', titulo: 'Conteo físico' },
    { numero: 3, slug: 'calidad', codigo: 'PO.02.03', titulo: 'Calidad y vencimiento' },
    { numero: 4, slug: 'comprobante', codigo: 'PO.02.04', titulo: 'Comprobante de pago' },
    { numero: 5, slug: 'cierre', codigo: 'PO.02.05', titulo: 'Registro y cierre' },
  ];

  // El paso actual lo define la dirección: /inventarios/recepcion/:etapa
  private etapa = toSignal(this.route.paramMap.pipe(map((p) => p.get('etapa'))), {
    initialValue: this.route.snapshot.paramMap.get('etapa'),
  });

  pasoActual = computed(() => this.pasos.find((p) => p.slug === this.etapa())?.numero ?? 1);

  irAPaso(numero: number) {
    const paso = this.pasos.find((p) => p.numero === numero);
    if (paso) {
      this.router.navigate(['/inventarios/recepcion', paso.slug]);
    }
  }

  // =====================================================================
  // PO.02.01 Recepción y validación documental
  // =====================================================================

  // PO.02.01.01 Recibir transporte: registro de llegada (datos de prueba)
  ordenCompra = signal<string>('OC-2026-000231');
  placa = signal<string>('A2B-899');
  transportista = signal<string>('Transportes del Norte');
  fechaLlegada = signal<string>(fechaEn(0));
  horaLlegada = signal<string>(horaActual());
  llegadaRegistrada = signal<boolean>(false);

  placaValida = computed(() => /^[A-Z0-9]{3}-[A-Z0-9]{3}$/i.test(this.placa().trim()));

  llegadaCompleta = computed(
    () =>
      this.ordenCompra().trim() !== '' &&
      this.placaValida() &&
      this.transportista().trim() !== '' &&
      this.fechaLlegada() !== '' &&
      this.horaLlegada() !== '',
  );

  actualizarLlegada(campo: 'oc' | 'placa' | 'transportista' | 'fecha' | 'hora', valor: string) {
    if (campo === 'oc') this.ordenCompra.set(valor);
    else if (campo === 'placa') this.placa.set(valor.toUpperCase());
    else if (campo === 'transportista') this.transportista.set(valor);
    else if (campo === 'fecha') this.fechaLlegada.set(valor);
    else this.horaLlegada.set(valor);
    this.llegadaRegistrada.set(false);
  }

  registrarLlegada() {
    if (this.llegadaCompleta()) {
      this.llegadaRegistrada.set(true);
    }
  }

  // PO.02.01.02 Verificar guía (simulado; luego vendrá de SUNAT vía backend)
  serieGuia = signal<string>('T001');
  numeroGuia = signal<string>('004562');
  estadoGuia = signal<EstadoGuia>('Pendiente');

  guiaCompleta = computed(() => this.serieGuia().trim() !== '' && this.numeroGuia().trim() !== '');
  guiaValida = computed(() => this.estadoGuia() === 'Válida');
  guiaRechazada = computed(() => this.estadoGuia() === 'No válida');

  actualizarGuia(campo: 'serie' | 'numero', valor: string) {
    if (campo === 'serie') this.serieGuia.set(valor.trim().toUpperCase());
    else this.numeroGuia.set(valor.trim());
    this.estadoGuia.set('Pendiente');
  }

  // Simulación de la consulta a SUNAT: la guía de remisión remitente lleva serie T + 3
  // caracteres (ej. T001) y un número de hasta 8 dígitos. Cualquier otra cosa es no válida.
  consultarSunat() {
    if (!this.guiaCompleta()) return;
    const formatoOk = /^T[A-Z0-9]{3}$/.test(this.serieGuia()) && /^\d{1,8}$/.test(this.numeroGuia());
    this.estadoGuia.set(formatoOk ? 'Válida' : 'No válida');
  }

  // PO.02.01.03 Cotejar documentos (OC vs. GRE por SKU)
  filas = signal<FilaCruce[]>([
    { sku: '10045', producto: 'Arroz Costeño 750g', cantOC: 500, cantGRE: 500, estado: 'Coincide' },
    { sku: '10046', producto: 'Aceite Primor 1L', cantOC: 200, cantGRE: 200, estado: 'Coincide' },
    { sku: '10047', producto: 'Leche Gloria 400g', cantOC: 300, cantGRE: 320, estado: 'Exceso en Guía' },
  ]);

  totalDiferencias = computed(() => this.filas().filter((f) => f.estado !== 'Coincide').length);

  documentosConformes = computed(() => this.guiaValida() && this.totalDiferencias() === 0);

  claseEstado(e: EstadoDocumental): string {
    switch (e) {
      case 'Coincide':
        return 'completa';
      case 'Exceso en Guía':
        return 'observada';
      case 'Faltante en Guía':
        return 'proceso';
      default:
        return '';
    }
  }

  // =====================================================================
  // PO.02.02 Conteo y verificación física
  // =====================================================================

  // PO.02.02.01 Descargar mercadería: hoja de descarga (datos de prueba)
  readonly muelles = ['Muelle 1', 'Muelle 2', 'Muelle 3'];
  muelle = signal<string>(this.muelles[1]);
  horaInicio = signal<string>('08:30');
  horaFin = signal<string>('09:15');
  bultos = signal<number | null>(48);
  descargaRegistrada = signal<boolean>(false);

  horasValidas = computed(
    () => this.horaInicio() !== '' && this.horaFin() !== '' && this.horaFin() > this.horaInicio(),
  );

  descargaCompleta = computed(
    () => this.horasValidas() && this.bultos() !== null && (this.bultos() ?? 0) > 0,
  );

  actualizarDescarga(campo: 'muelle' | 'inicio' | 'fin' | 'bultos', valor: string) {
    if (campo === 'muelle') this.muelle.set(valor);
    else if (campo === 'inicio') this.horaInicio.set(valor);
    else if (campo === 'fin') this.horaFin.set(valor);
    else {
      this.bultos.set(
        valor === '' || Number.isNaN(Number(valor)) ? null : Math.max(0, Math.floor(Number(valor))),
      );
    }
    this.descargaRegistrada.set(false);
  }

  registrarDescarga() {
    if (this.descargaCompleta()) {
      this.descargaRegistrada.set(true);
    }
  }

  // PO.02.02.02 Contar unidades (conteo ciego: no se muestra la cantidad de la guía)
  conteo = signal<Record<string, number | null>>({});
  contrastado = signal<boolean>(false);

  registrarConteo(sku: string, valor: string) {
    const n =
      valor === '' || Number.isNaN(Number(valor)) ? null : Math.max(0, Math.floor(Number(valor)));
    this.conteo.update((c) => ({ ...c, [sku]: n }));
    this.contrastado.set(false);
  }

  conteoCompleto = computed(() => this.filas().every((f) => this.conteo()[f.sku] != null));

  // PO.02.02.03 Contrastar conteo (conteo vs. guía)
  resultadoConteo = computed(() =>
    this.filas().map((f) => {
      const contada = this.conteo()[f.sku] ?? 0;
      const diferencia = contada - f.cantGRE;
      const estadoConteo: EstadoConteo =
        diferencia === 0 ? 'Conforme' : diferencia < 0 ? 'Faltante' : 'Sobrante';
      return { ...f, contada, diferencia, estadoConteo };
    }),
  );

  diferenciasConteo = computed(
    () => this.resultadoConteo().filter((r) => r.diferencia !== 0).length,
  );

  contrastar() {
    if (this.conteoCompleto()) {
      this.contrastado.set(true);
    }
  }

  claseConteo(e: EstadoConteo): string {
    switch (e) {
      case 'Conforme':
        return 'completa';
      case 'Faltante':
        return 'proceso';
      case 'Sobrante':
        return 'observada';
    }
  }

  // =====================================================================
  // PO.02.03 Inspección de calidad y vencimiento (regla FEFO)
  // =====================================================================

  // Vida útil total en días por SKU (luego vendrá del maestro de productos)
  private readonly vidaUtilTotal: Record<string, number> = {
    '10045': 365,
    '10046': 540,
    '10047': 180,
  };

  // Vida útil mínima para aceptar un lote, en %. Es un supuesto: se confirma y se parametriza.
  readonly vidaUtilMinima = 50;

  private inspeccionInicial(): Record<string, InspeccionSku> {
    return {
      '10045': { sku: '10045', lote: 'L-4501', vencimiento: fechaEn(300), empaqueIntegro: true, sinDanos: true },
      '10046': { sku: '10046', lote: 'L-7782', vencimiento: fechaEn(400), empaqueIntegro: true, sinDanos: true },
      '10047': { sku: '10047', lote: 'L-3310', vencimiento: fechaEn(40), empaqueIntegro: true, sinDanos: true },
    };
  }

  // PO.02.03.01 Inspeccionar calidad + PO.02.03.02 Verificar vencimiento (datos de prueba)
  inspeccion = signal<Record<string, InspeccionSku>>(this.inspeccionInicial());
  clasificado = signal<boolean>(false);

  actualizarInspeccion(sku: string, cambios: Partial<InspeccionSku>) {
    this.inspeccion.update((m) => ({ ...m, [sku]: { ...m[sku], ...cambios } }));
    this.clasificado.set(false);
  }

  private diasRestantes(vencimiento: string): number | null {
    if (!vencimiento) return null;
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const fecha = new Date(vencimiento + 'T00:00:00');
    return Math.round((fecha.getTime() - hoy.getTime()) / 86400000);
  }

  // Registro de la inspección (trazabilidad): no cambia la clasificación del lote
  temperatura = signal<number | null>(null);
  evidenciaFoto = signal<string>('');

  registrarTemperatura(valor: string) {
    this.temperatura.set(valor === '' || Number.isNaN(Number(valor)) ? null : Number(valor));
  }

  datosCompletos = computed(() =>
    this.filas().every((f) => {
      const i = this.inspeccion()[f.sku];
      return i.lote.trim() !== '' && i.vencimiento !== '';
    }),
  );

  // PO.02.03.03 Clasificar lote
  resultadoCalidad = computed(() =>
    this.filas().map((f) => {
      const i = this.inspeccion()[f.sku];
      const dias = this.diasRestantes(i.vencimiento);
      const total = this.vidaUtilTotal[f.sku] ?? 365;
      const vida = dias === null ? null : Math.max(0, Math.round((dias / total) * 100));

      let resultado: ResultadoLote;
      if (!i.sinDanos || (dias !== null && dias <= 0)) {
        resultado = 'Rechazado';
      } else if (!i.empaqueIntegro || vida === null || vida < this.vidaUtilMinima) {
        resultado = 'Observado';
      } else {
        resultado = 'Aprobado';
      }
      return { ...f, ...i, dias, vida, resultado };
    }),
  );

  lotesBloqueados = computed(
    () => this.resultadoCalidad().filter((r) => r.resultado !== 'Aprobado').length,
  );

  clasificarLote() {
    if (this.datosCompletos()) {
      this.clasificado.set(true);
    }
  }

  claseLote(r: ResultadoLote): string {
    switch (r) {
      case 'Aprobado':
        return 'completa';
      case 'Observado':
        return 'proceso';
      case 'Rechazado':
        return 'observada';
    }
  }

  // =====================================================================
  // PO.02.04 Validación del comprobante de pago
  // =====================================================================

  // PO.02.04.01 Recibir comprobante (datos de prueba)
  serieComprobante = signal<string>('E001-000456');
  rucProveedor = signal<string>('20123456789');
  fechaEmision = signal<string>(fechaEn(0));
  facturado = signal<Record<string, number | null>>({ '10045': 500, '10046': 200, '10047': 320 });

  comprobanteValidado = signal<boolean>(false);
  refacturacionSolicitada = signal<boolean>(false);

  rucValido = computed(() => /^\d{11}$/.test(this.rucProveedor()));

  private invalidarComprobante() {
    this.comprobanteValidado.set(false);
    this.refacturacionSolicitada.set(false);
  }

  actualizarComprobante(campo: 'serie' | 'ruc' | 'fecha', valor: string) {
    if (campo === 'serie') this.serieComprobante.set(valor);
    else if (campo === 'ruc') this.rucProveedor.set(valor.trim());
    else this.fechaEmision.set(valor);
    this.invalidarComprobante();
  }

  registrarFacturado(sku: string, valor: string) {
    const n =
      valor === '' || Number.isNaN(Number(valor)) ? null : Math.max(0, Math.floor(Number(valor)));
    this.facturado.update((c) => ({ ...c, [sku]: n }));
    this.invalidarComprobante();
  }

  comprobanteCompleto = computed(
    () =>
      this.serieComprobante().trim() !== '' &&
      this.rucValido() &&
      this.fechaEmision() !== '' &&
      this.filas().every((f) => this.facturado()[f.sku] != null),
  );

  // PO.02.04.02 Cotejar comprobante (vs. guía y conteo) + PO.02.04.03 Verificar facturación (vs. OC)
  resultadoComprobante = computed(() =>
    this.filas().map((f) => {
      const facturada = this.facturado()[f.sku] ?? 0;
      const contada = this.conteo()[f.sku] ?? null; // null si aún no se contó
      const cotejoOk = facturada === f.cantGRE && (contada === null || facturada === contada);
      const exceso = Math.max(0, facturada - f.cantOC); // manda la OC
      return { ...f, facturada, contada, cotejoOk, excedeOC: exceso > 0, exceso };
    }),
  );

  // Manda la OC: si se factura más de lo ordenado se rechaza, aunque también difiera de la guía
  cotejoDifiere = computed(() => this.resultadoComprobante().some((r) => !r.cotejoOk));
  comprobanteRechazado = computed(() => this.resultadoComprobante().some((r) => r.excedeOC));
  comprobanteObservado = computed(() => !this.comprobanteRechazado() && this.cotejoDifiere());
  comprobanteConforme = computed(() => !this.comprobanteRechazado() && !this.cotejoDifiere());
  totalExceso = computed(() => this.resultadoComprobante().reduce((s, r) => s + r.exceso, 0));

  validarComprobante() {
    if (this.comprobanteCompleto()) {
      this.comprobanteValidado.set(true);
    }
  }

  solicitarRefacturacion() {
    this.refacturacionSolicitada.set(true);
  }

  // =====================================================================
  // PO.02.05 Registro y cierre de recepción
  // =====================================================================

  evidencia = signal<string>('');
  observaciones = signal<string>('');
  autorizado = signal<boolean>(false);

  readonly almacenes = ['Almacén central CEDI Huacho', 'Almacén de tránsito'];
  almacenDestino = signal<string>(this.almacenes[0]);

  ordenEmitida = signal<OrdenIngreso | null>(null);
  private correlativo = 1245;

  // PO.02.05.01 Registrar discrepancias: se arman solas con lo detectado en los pasos 1 a 4
  discrepancias = computed<Discrepancia[]>(() => {
    const lista: Discrepancia[] = [];

    if (this.guiaRechazada()) {
      lista.push({
        etapa: 'PO.02.01', sku: '—', producto: 'Guía de remisión', tipo: 'Guía no válida',
        cantidad: 0, detalle: 'Sin guía válida no se recepciona',
      });
    }
    for (const f of this.filas()) {
      if (f.estado !== 'Coincide') {
        lista.push({
          etapa: 'PO.02.01', sku: f.sku, producto: f.producto, tipo: f.estado,
          cantidad: Math.abs(f.cantGRE - f.cantOC), detalle: `OC ${f.cantOC} vs. guía ${f.cantGRE}`,
        });
      }
    }
    if (this.contrastado()) {
      for (const r of this.resultadoConteo()) {
        if (r.diferencia !== 0) {
          lista.push({
            etapa: 'PO.02.02', sku: r.sku, producto: r.producto, tipo: r.estadoConteo,
            cantidad: Math.abs(r.diferencia), detalle: `Contada ${r.contada} vs. guía ${r.cantGRE}`,
          });
        }
      }
    }
    if (this.clasificado()) {
      for (const r of this.resultadoCalidad()) {
        if (r.resultado !== 'Aprobado') {
          lista.push({
            etapa: 'PO.02.03', sku: r.sku, producto: r.producto,
            tipo: `Lote ${r.resultado.toLowerCase()}`, cantidad: this.conteo()[r.sku] ?? r.cantGRE,
            detalle: `Lote ${r.lote}, vida útil ${r.vida ?? '—'} %`,
          });
        }
      }
    }
    if (this.comprobanteValidado()) {
      for (const r of this.resultadoComprobante()) {
        if (!r.cotejoOk) {
          lista.push({
            etapa: 'PO.02.04', sku: r.sku, producto: r.producto, tipo: 'Comprobante difiere',
            cantidad: Math.abs(r.facturada - r.cantGRE),
            detalle: `Facturado ${r.facturada}, guía ${r.cantGRE}` +
              (r.contada !== null ? `, contado ${r.contada}` : ''),
          });
        }
        if (r.excedeOC) {
          lista.push({
            etapa: 'PO.02.04', sku: r.sku, producto: r.producto, tipo: 'Facturado sobre la OC',
            cantidad: r.exceso, detalle: `Facturado ${r.facturada} vs. OC ${r.cantOC}`,
          });
        }
      }
    }
    return lista;
  });

  hayDiscrepancias = computed(() => this.discrepancias().length > 0);

  // PO.02.05.02 Emitir orden de ingreso: solo ingresa lo efectivamente aceptado
  itemsIngreso = computed(() =>
    this.filas().map((f) => {
      const contada = this.conteo()[f.sku] ?? f.cantGRE; // sin conteo se toma la guía
      const insp = this.resultadoCalidad().find((r) => r.sku === f.sku);
      const bloqueado =
        this.guiaRechazada() || (this.clasificado() && !!insp && insp.resultado !== 'Aprobado');
      const aceptada = bloqueado ? 0 : Math.min(contada, f.cantOC); // manda la OC
      const estado: EstadoIngreso = bloqueado
        ? 'Bloqueado'
        : aceptada < f.cantOC
          ? 'Aceptado parcial'
          : 'Aceptado';
      return { ...f, lote: this.inspeccion()[f.sku].lote, contada, aceptada, estado };
    }),
  );

  totalAceptado = computed(() => this.itemsIngreso().reduce((s, i) => s + i.aceptada, 0));
  totalOrdenado = computed(() => this.filas().reduce((s, f) => s + f.cantOC, 0));

  estadoOC = computed(() =>
    this.totalAceptado() === 0
      ? 'Sin ingreso'
      : this.totalAceptado() >= this.totalOrdenado()
        ? 'Recepcionada total'
        : 'Recepcionada parcial',
  );

  puedeEmitir = computed(
    () =>
      !this.ordenEmitida() &&
      this.autorizado() &&
      (!this.hayDiscrepancias() || this.evidencia().trim() !== ''),
  );

  emitirOrden() {
    if (!this.puedeEmitir()) return;
    const ahora = new Date();
    const numero = `OI-${ahora.getFullYear()}-${String(this.correlativo).padStart(6, '0')}`;
    this.correlativo += 1;
    // PO.02.05.03 Notificar recepción: se notifica a PO.03, PA.03 y PO.01 al emitir la orden
    this.ordenEmitida.set({
      numero,
      fecha: ahora.toLocaleDateString('es-PE'),
      hora: ahora.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
      almacen: this.almacenDestino(),
      estadoOC: this.estadoOC(),
    });
  }

  claseIngreso(e: EstadoIngreso): string {
    switch (e) {
      case 'Aceptado':
        return 'completa';
      case 'Aceptado parcial':
        return 'proceso';
      case 'Bloqueado':
        return 'observada';
    }
  }

  reiniciar() {
    this.ordenCompra.set('OC-2026-000231');
    this.placa.set('A2B-899');
    this.transportista.set('Transportes del Norte');
    this.fechaLlegada.set(fechaEn(0));
    this.horaLlegada.set(horaActual());
    this.llegadaRegistrada.set(false);
    this.serieGuia.set('T001');
    this.numeroGuia.set('004562');
    this.estadoGuia.set('Pendiente');
    this.muelle.set(this.muelles[1]);
    this.horaInicio.set('08:30');
    this.horaFin.set('09:15');
    this.bultos.set(48);
    this.descargaRegistrada.set(false);
    this.temperatura.set(null);
    this.evidenciaFoto.set('');
    this.conteo.set({});
    this.contrastado.set(false);
    this.inspeccion.set(this.inspeccionInicial());
    this.clasificado.set(false);
    this.serieComprobante.set('E001-000456');
    this.rucProveedor.set('20123456789');
    this.fechaEmision.set(fechaEn(0));
    this.facturado.set({ '10045': 500, '10046': 200, '10047': 320 });
    this.comprobanteValidado.set(false);
    this.refacturacionSolicitada.set(false);
    this.evidencia.set('');
    this.observaciones.set('');
    this.autorizado.set(false);
    this.almacenDestino.set(this.almacenes[0]);
    this.ordenEmitida.set(null);
    this.irAPaso(1);
  }
}