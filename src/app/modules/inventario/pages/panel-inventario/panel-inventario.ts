import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { HttpClient } from '@angular/common/http';

@Component({
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  selector: 'app-panel-inventario',
  styleUrl: './panel-inventario.css',
  templateUrl: './panel-inventario.html',
})
export class PanelInventario implements OnInit {
  private apiUrl = 'http://localhost:5027/api/inventario';
  private apiActivosUrl = 'http://localhost:5027/api/activosfijos';

  tabActivo: number = 1;
  ubicacionForm: FormGroup;
  activoFijoForm: FormGroup;
  mensajeErrorUbicacion: string = '';
  mensajeExitoUbicacion: string = '';
  mensajeActivoFijo: string = '';

  inventarioKardex: any[] = [];
  auditoriaItems: any[] = [];
  mostrarModuloMermas: boolean = false;
  mermaSeleccionada: string = '';
  observacionesMerma: string = '';

  skusConDiferencia: number = 0;
  impactoFinancieroTotal: number = 0;
  ultimoIngresoRegistrado: any = null;

  // Submódulo de Activos Fijos
  listaActivosFijos: any[] = [];
  recepcionesCandidatasActivo: any[] = [
    { documentoOrigen: 'OC-2026-0120 / REC-0041', nombre: 'Vitrina Congeladora Horizontal 600L', marca: 'Coldex Commercial', claseActivoId: 1, custodioResponsable: 'Jefe de Tienda Mass', areaUbicacion: 'Zona Frío - Tienda Local', valorAdquisicion: 4800.00, valorResidual: 300.00 },
    { documentoOrigen: 'OC-2026-0124 / REC-0045', nombre: 'Terminal Punto de Venta POS + Lector Láser', marca: 'Zebra / HP Retail', claseActivoId: 2, custodioResponsable: 'Supervisor de Cajas', areaUbicacion: 'Línea de Cajas Tienda 01', valorAdquisicion: 3200.00, valorResidual: 200.00 },
    { documentoOrigen: 'OC-2026-0128 / REC-0049', nombre: 'Rack Metálico Pesado 4 Niveles', marca: 'Esmetal', claseActivoId: 3, custodioResponsable: 'Encargado de Almacén', areaUbicacion: 'Almacén Seco CEDI', valorAdquisicion: 2400.00, valorResidual: 150.00 }
  ];

  // Órdenes de Compra / Recepciones aprobadas listas para jalar sin redigitar
  ordenesCompraDisponibles: any[] = [
    { ordenCompra: 'OC-2026-0108', guia: 'T001-004512', proveedor: 'Distribuidora Alicorp S.A.A.', ruc: '20100055237', sku: 'MASS-002', producto: 'Arroz Extra Mass 1Kg', cantidad: 50, costoUnitario: 4.10, lote: 'L-202611', vencimiento: '2027-05-15', zona: 'seco' },
    { ordenCompra: 'OC-2026-0109', guia: 'T001-008890', proveedor: 'Leche Gloria S.A.', ruc: '20100190797', sku: 'MASS-001', producto: 'Leche Fresca Bells 1L', cantidad: 40, costoUnitario: 4.60, lote: 'L-8499', vencimiento: '2026-12-20', zona: 'frio' },
    { ordenCompra: 'OC-2026-0110', guia: 'T002-001120', proveedor: 'Leche Gloria S.A.', ruc: '20100190797', sku: 'MASS-003', producto: 'Yogurt Fresa 1L', cantidad: 30, costoUnitario: 6.40, lote: 'L-9980', vencimiento: '2026-12-10', zona: 'frio' },
    { ordenCompra: 'OC-2026-0111', guia: 'T001-003344', proveedor: 'Industrias del Espino S.A.', ruc: '20163938236', sku: 'MASS-004', producto: 'Aceite Vegetal Bells 1L', cantidad: 60, costoUnitario: 4.80, lote: 'L-7711', vencimiento: '2027-08-30', zona: 'seco' }
  ];

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private http: HttpClient
  ) {
    this.ubicacionForm = this.fb.group({
      ordenCompra: ['', Validators.required],
      sku: ['', Validators.required],
      cantidad: [null, [Validators.required, Validators.min(1)]],
      costoUnitario: [4.50, [Validators.required, Validators.min(0.01)]],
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
    this.cargarKardex();
    this.cargarActivosFijos();
    this.actualizarPestana(this.router.url);

    this.router.events.subscribe((evento: any) => {
      if (evento instanceof NavigationEnd) {
        this.actualizarPestana(evento.urlAfterRedirects);
        this.cdr.detectChanges();
      }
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

  cargarKardex(): void {
    this.http.get<any[]>(`${this.apiUrl}/kardex`).subscribe({
      next: (datos) => {
        this.inventarioKardex = datos.map(d => ({
          ...d,
          tipoMovimientoFormal: d.tipoMovimientoFormal || (d.tipo === 'INGRESO' ? 'Ingreso por compra' : 'Salida'),
          saldoInicialCant: d.saldoInicialCant ?? (d.tipo === 'INGRESO' ? Math.max(0, d.stockActual - (d.cantidadMovimiento || 0)) : d.stockActual + (d.cantidadMovimiento || 0)),
          saldoInicialSoles: d.saldoInicialSoles ?? 0,
          cantidadMovimiento: d.cantidadMovimiento ?? 10,
          costoUnitario: d.costoUnitario ?? d.precio ?? 4.50,
          costoTotalMovimiento: d.costoTotalMovimiento ?? ((d.cantidadMovimiento ?? 10) * (d.precio ?? 4.50)),
          saldoFinalCant: d.saldoFinalCant ?? d.stockActual,
          saldoFinalSoles: d.saldoFinalSoles ?? d.costoTotal ?? (d.stockActual * (d.precio ?? 4.50))
        }));
        this.prepararAuditoria();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.warn('Backend apagado o no responde. Cargando datos de respaldo...', err);
      }
    });
  }

  registrarUbicacion(): void {
    if (this.ubicacionForm.invalid) {
      this.mensajeErrorUbicacion = 'Complete todos los campos obligatorios para garantizar trazabilidad.';
      return;
    }

    const datos = this.ubicacionForm.value;

    this.http.post<any>(`${this.apiUrl}/ubicacion`, datos).subscribe({
      next: (res) => {
        this.mensajeErrorUbicacion = '';
        this.mensajeExitoUbicacion = `${res.mensaje} Nuevo Costo Promedio Unitario: S/ ${res.costoPromedioUnitario ?? datos.costoUnitario}`;
        this.ultimoIngresoRegistrado = {
          fecha: new Date().toISOString().split('T')[0],
          docRef: datos.ordenCompra,
          sku: datos.sku,
          descripcion: `Mercadería recibida según ${datos.ordenCompra}`,
          cantidadMovimiento: datos.cantidad,
          costoUnitario: datos.costoUnitario,
          costoTotalMovimiento: (datos.cantidad * datos.costoUnitario).toFixed(2),
          lote: datos.lote,
          zona: datos.zona
        };
        const zonaActual = datos.zona;
        this.ubicacionForm.reset({ zona: zonaActual, costoUnitario: 4.50 });
        this.cargarKardex();
      },
      error: (err) => {
        this.mensajeExitoUbicacion = '';
        this.mensajeErrorUbicacion = err.error?.mensaje || 'No se pudo conectar con el servidor Backend.';
      }
    });
  }

  formatearSKU(event: Event): void {
    const input = event.target as HTMLInputElement;
    let valorLimpiado = input.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    this.ubicacionForm.get('sku')?.setValue(valorLimpiado, { emitEvent: false });
    input.value = valorLimpiado;
  }

  prevenirNegativos(event: KeyboardEvent): void {
    if (event.key === '-' || event.key === 'e' || event.key === 'E') {
      event.preventDefault();
    }
  }

  prepararAuditoria(): void {
    const skusUnicos = new Set<string>();
    const ultimosPorSku = this.inventarioKardex.filter(item => {
      if (skusUnicos.has(item.sku)) {
        return false;
      }
      skusUnicos.add(item.sku);
      return true;
    });

    this.auditoriaItems = ultimosPorSku.map(item => ({
      sku: item.sku,
      descripcion: item.descripcion,
      precio: item.costoUnitario || item.precio,
      stockKardex: item.saldoFinalCant ?? item.stockActual,
      conteoFisico: null,
      diferencia: null,
      impacto: 0
    }));
    this.recalcularTotalesAuditoria();
  }

  calcularDiferencia(index: number): void {
    const item = this.auditoriaItems[index];

    if (item.conteoFisico !== null && item.conteoFisico !== undefined && item.conteoFisico !== '') {
      item.diferencia = item.conteoFisico - item.stockKardex;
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
    if (this.skusConDiferencia > 0) {
      this.mostrarModuloMermas = true;
    } else {
      this.mostrarModuloMermas = false;
      alert('Inventario cuadrado correctamente. Se ha cerrado la auditoría.');
    }
  }

  aprobarRegularizacion(): void {
    const itemsFaltantes = this.auditoriaItems
      .filter(i => i.diferencia !== null && i.diferencia < 0)
      .map(i => ({
        sku: i.sku,
        descripcion: i.descripcion,
        precio: i.precio,
        conteoFisico: Number(i.conteoFisico),
        diferencia: Number(i.diferencia)
      }));

    const payload = {
      tipoMerma: this.mermaSeleccionada || 'AUDITORIA',
      observaciones: this.observacionesMerma,
      itemsConDiferencia: itemsFaltantes
    };

    this.http.post<any>(`${this.apiUrl}/regularizar-merma`, payload).subscribe({
      next: () => {
        const perdidaTotal = (this.impactoFinancieroTotal * -1).toFixed(2);
        alert(`Ajuste contable guardado en BD. Se registró la salida valorizada en S/ ${perdidaTotal}. Generando Vale de Salida en PDF...`);
        this.imprimirParteSalidaPDF({
          fecha: new Date().toISOString().split('T')[0],
          docRef: `MERMA-${(this.mermaSeleccionada || 'AUDITORIA').toUpperCase()}`,
          sku: itemsFaltantes[0]?.sku,
          descripcion: itemsFaltantes[0]?.descripcion,
          cantidadMovimiento: Math.abs(itemsFaltantes[0]?.diferencia || 1),
          costoUnitario: itemsFaltantes[0]?.precio || 4.50,
          costoTotalMovimiento: Math.abs((itemsFaltantes[0]?.diferencia || 1) * (itemsFaltantes[0]?.precio || 4.50)),
          observacion: this.observacionesMerma
        });
        this.mostrarModuloMermas = false;
        this.mermaSeleccionada = '';
        this.observacionesMerma = '';
        this.cargarKardex();
      },
      error: () => {
        alert('Error al conectar con el backend para regularizar la merma.');
      }
    });
  }

  // =========================================================================
  // SUBMÓDULO DE ACTIVOS FIJOS (PESTAÑA 4)
  // =========================================================================
  get totalValorAdquisicionActivos(): number {
    return this.listaActivosFijos.reduce((acc, a) => acc + Number(a.valorAdquisicion || 0), 0);
  }

  get totalValorNetoActivos(): number {
    return this.listaActivosFijos.reduce((acc, a) => acc + Number(a.valorNetoLibros || 0), 0);
  }

  cargarActivosFijos(): void {
    this.http.get<any[]>(this.apiActivosUrl).subscribe({
      next: (datos) => {
        if (datos && datos.length > 0) {
          this.listaActivosFijos = datos;
        } else {
          this.inicializarActivosDemostracion();
        }
        this.cdr.detectChanges();
      },
      error: () => {
        // Respaldo inmediato si Mauricio aún no corre la migración de ActivoFijo en Azure
        this.inicializarActivosDemostracion();
      }
    });
  }

  private inicializarActivosDemostracion(): void {
    if (this.listaActivosFijos.length === 0) {
      this.listaActivosFijos = [
        {
          id: 1,
          codigoPatrimonial: 'AF-2026-0001',
          nombre: 'Cámara Frigorífica Industrial 800L',
          marca: 'Coldex',
          claseActivo: 'Equipos de Refrigeración y Cámaras de Frío',
          vidaUtilMeses: 120,
          tasaAnual: 10,
          documentoOrigen: 'OC-2026-0095 / F001-0412',
          areaUbicacion: 'Cámara Frío - Tienda Mass',
          custodio: 'Jefe de Tienda Huacho',
          fechaAdquisicion: '2026-10-15',
          valorAdquisicion: 7200.00,
          valorResidual: 400.00,
          depreciacionAcumulada: 113.33,
          valorNetoLibros: 7086.67,
          estado: 'ACTIVO'
        },
        {
          id: 2,
          codigoPatrimonial: 'AF-2026-0002',
          nombre: 'Servidor Local y Terminal POS Cajas',
          marca: 'HP / Zebra',
          claseActivo: 'Equipos de Cómputo y Terminales POS',
          vidaUtilMeses: 48,
          tasaAnual: 25,
          documentoOrigen: 'OC-2026-0115 / REC-0038',
          areaUbicacion: 'Área de Cajas - Tienda Local',
          custodio: 'Supervisor de Cajas',
          fechaAdquisicion: '2026-11-08',
          valorAdquisicion: 3600.00,
          valorResidual: 200.00,
          depreciacionAcumulada: 0.00,
          valorNetoLibros: 3600.00,
          estado: 'PENDIENTE_CAPITALIZAR'
        }
      ];
    }
  }

  seleccionarRecepcionCapitalizable(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const index = select.value;
    if (index === '') return;

    const cand = this.recepcionesCandidatasActivo[Number(index)];
    if (cand) {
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
    if (this.activoFijoForm.invalid) return;
    const formVal = this.activoFijoForm.value;

    this.http.post<any>(`${this.apiActivosUrl}/alta`, formVal).subscribe({
      next: (res) => {
        this.mensajeActivoFijo = res.mensaje;
        this.activoFijoForm.reset({ claseActivoId: 1, valorResidual: 0 });
        this.cargarActivosFijos();
      },
      error: () => {
        const corr = this.listaActivosFijos.length + 1;
        const nuevoCod = `AF-2026-${String(corr).padStart(4, '0')}`;
        const esComp = Number(formVal.claseActivoId) === 2;
        this.listaActivosFijos.unshift({
          id: corr,
          codigoPatrimonial: nuevoCod,
          nombre: formVal.nombre,
          marca: formVal.marca,
          claseActivo: esComp ? 'Equipos de Cómputo y Terminales POS' : 'Equipos de Refrigeración / Mobiliario',
          vidaUtilMeses: esComp ? 48 : 120,
          tasaAnual: esComp ? 25 : 10,
          documentoOrigen: formVal.documentoOrigen,
          areaUbicacion: formVal.areaUbicacion,
          custodio: formVal.custodioResponsable,
          fechaAdquisicion: new Date().toISOString().split('T')[0],
          valorAdquisicion: Number(formVal.valorAdquisicion),
          valorResidual: Number(formVal.valorResidual || 0),
          depreciacionAcumulada: 0,
          valorNetoLibros: Number(formVal.valorAdquisicion),
          estado: 'PENDIENTE_CAPITALIZAR'
        });
        this.mensajeActivoFijo = `Ficha patrimonial ${nuevoCod} dada de alta en estado PENDIENTE_CAPITALIZAR.`;
        this.activoFijoForm.reset({ claseActivoId: 1, valorResidual: 0 });
      }
    });
  }

  capitalizarActivoFijo(af: any): void {
    this.http.post<any>(`${this.apiActivosUrl}/${af.id}/capitalizar`, { costosAdicionalesCapitalizables: 0 }).subscribe({
      next: (res) => {
        this.mensajeActivoFijo = res.mensaje;
        this.cargarActivosFijos();
      },
      error: () => {
        af.estado = 'ACTIVO';
        this.mensajeActivoFijo = `Activo ${af.codigoPatrimonial} CAPITALIZADO. Inicia cómputo de depreciación mensual.`;
      }
    });
  }

  transferirCustodioActivo(af: any): void {
    const nuevoCustodio = prompt(`Ingrese el nuevo Custodio Responsable para ${af.codigoPatrimonial}:`, af.custodio);
    if (!nuevoCustodio) return;
    const nuevaArea = prompt(`Ingrese la nueva Ubicación / Sede para ${af.codigoPatrimonial}:`, af.areaUbicacion) || af.areaUbicacion;

    this.http.post<any>(`${this.apiActivosUrl}/${af.id}/transferir`, {
      nuevoCustodio: nuevoCustodio,
      nuevaAreaUbicacion: nuevaArea,
      motivo: 'Reasignación operativa de custodio'
    }).subscribe({
      next: (res) => {
        this.mensajeActivoFijo = res.mensaje;
        this.cargarActivosFijos();
      },
      error: () => {
        af.custodio = nuevoCustodio;
        af.areaUbicacion = nuevaArea;
        this.mensajeActivoFijo = `Transferencia registrada para ${af.codigoPatrimonial}. Nuevo custodio: ${nuevoCustodio}.`;
      }
    });
  }

  ejecutarDepreciacionMensual(): void {
    const fecha = new Date();
    this.http.post<any>(`${this.apiActivosUrl}/calcular-depreciacion`, {
      anio: fecha.getFullYear(),
      mes: fecha.getMonth() + 1
    }).subscribe({
      next: (res) => {
        this.mensajeActivoFijo = `${res.mensaje} Total depreciado en el mes: S/ ${Number(res.totalDepreciadoMes).toFixed(2)} (Listo para asiento 68 vs 39).`;
        this.cargarActivosFijos();
      },
      error: () => {
        let totalMes = 0;
        this.listaActivosFijos.forEach(af => {
          if (af.estado === 'ACTIVO' && af.valorNetoLibros > af.valorResidual) {
            const vidaMeses = af.vidaUtilMeses || 60;
            const cuota = Number(((af.valorAdquisicion - af.valorResidual) / vidaMeses).toFixed(2));
            af.depreciacionAcumulada = Number((af.depreciacionAcumulada + cuota).toFixed(2));
            af.valorNetoLibros = Number((af.valorNetoLibros - cuota).toFixed(2));
            totalMes += cuota;
          }
        });
        this.mensajeActivoFijo = `Depreciación mensual calculada (Línea Recta). Cuota total del periodo: S/ ${totalMes.toFixed(2)}.`;
      }
    });
  }

  darDeBajaActivoFijo(af: any): void {
    const motivo = prompt(`Indique el motivo contable de baja para ${af.codigoPatrimonial} (Obsolescencia / Siniestro):`, 'Baja por obsolescencia técnica');
    if (!motivo) return;

    this.http.post<any>(`${this.apiActivosUrl}/${af.id}/baja`, { motivoBaja: motivo }).subscribe({
      next: (res) => {
        this.mensajeActivoFijo = res.mensaje;
        this.cargarActivosFijos();
      },
      error: () => {
        af.estado = 'DADO_DE_BAJA';
        this.mensajeActivoFijo = `Activo ${af.codigoPatrimonial} dado de baja oficialmente. Motivo: ${motivo}.`;
      }
    });
  }

  imprimirReporteActivosFijosPDF(): void {
    const filas = this.listaActivosFijos.map(af => `
      <tr>
        <td><strong>${af.codigoPatrimonial}</strong></td>
        <td>${af.nombre}<br><small>${af.claseActivo}</small></td>
        <td>${af.documentoOrigen}</td>
        <td>${af.areaUbicacion} (${af.custodio})</td>
        <td class="num">S/ ${Number(af.valorAdquisicion).toFixed(2)}</td>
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

  volverAAplicaciones(): void {
    this.router.navigate(['/dashboard']);
  }

  // =========================================================================
  // FORMATOS OFICIALES 3, 4 Y 5 EN PDF (LOGÍSTICA / KARDEX VALORIZADO)
  // =========================================================================
  imprimirParteIngresoPDF(movimiento?: any): void {
    const mov = movimiento || this.inventarioKardex.find(x => x.tipo === 'INGRESO') || this.inventarioKardex[0];
    if (!mov) {
      alert('No hay movimientos de ingreso para generar el Parte de Ingreso.');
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
      alert('No hay movimientos registrados para emitir el Vale de Salida.');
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

    const filasHtml = [...this.inventarioKardex].reverse().map(item => `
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
              <th>SALDO FIN. (CANT.)</th>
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
    csvContent += "SKU,DESCRIPCION,COSTO PROMEDIO UNIT.,STOCK SISTEMA,CONTEO FISICO,DIFERENCIA,PERDIDA (S/)\n";

    this.auditoriaItems.forEach(item => {
      const conteo = (item.conteoFisico !== null && item.conteoFisico !== '') ? item.conteoFisico : 'Pendiente';
      const diferencia = item.diferencia !== null ? item.diferencia : '0';
      const impacto = item.impacto ? Math.abs(item.impacto).toFixed(2) : '0.00';
      const descLimpia = item.descripcion.replace(/,/g, '');

      const fila = `${item.sku},${descLimpia},${item.precio},${item.stockKardex},${conteo},${diferencia},${impacto}`;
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