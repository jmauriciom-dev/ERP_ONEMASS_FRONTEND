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
  // Conexión directa a tu backend de Visual Studio 2022
  private apiUrl = 'http://localhost:5027/api/inventario';

  tabActivo: number = 1;
  ubicacionForm: FormGroup;
  mensajeErrorUbicacion: string = '';
  mensajeExitoUbicacion: string = '';
  inventarioKardex: any[] = [];
  auditoriaItems: any[] = [];
  mostrarModuloMermas: boolean = false;
  mermaSeleccionada: string = '';
  observacionesMerma: string = '';

  skusConDiferencia: number = 0;
  impactoFinancieroTotal: number = 0;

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
      lote: ['', Validators.required],
      vencimiento: ['', Validators.required],
      zona: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.cargarKardex();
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
    } else {
      this.tabActivo = 1; 
    }
  }

  cambiarTab(tab: number): void {
    this.tabActivo = tab;
    this.mensajeErrorUbicacion = '';
    this.mensajeExitoUbicacion = '';
  }

  cargarKardex(): void {
    this.http.get<any[]>(`${this.apiUrl}/kardex`).subscribe({
      next: (datos) => {
        this.inventarioKardex = datos;
        this.prepararAuditoria();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.warn('Backend apagado o no responde. Cargando datos de respaldo...', err);
        // Respaldo por si el backend no está corriendo
        if (this.inventarioKardex.length === 0) {
          this.inventarioKardex = [
            { fecha: '2026-11-09', docRef: 'OC-1045', tipo: 'INGRESO', sku: 'MASS-001', descripcion: 'Leche Fresca Bells 1L', precio: 4.50, zona: 'frio', lote: 'L-8472', vencimiento: '2026-11-15', stockActual: 15, estado: 'Quiebre Stock' }
          ];
          this.prepararAuditoria();
          this.cdr.detectChanges();
        }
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
        this.mensajeExitoUbicacion = res.mensaje;
        const zonaActual = datos.zona;
        this.ubicacionForm.reset({ zona: zonaActual });
        // Recargar la tabla Kardex para ver el nuevo ingreso reflejado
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
    this.auditoriaItems = this.inventarioKardex.map(item => ({
      sku: item.sku,
      descripcion: item.descripcion,
      precio: item.precio,
      stockKardex: item.stockActual,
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
        conteoFisico: Number(i.conteoFisico),
        diferencia: Number(i.diferencia)
      }));

    const payload = {
      tipoMerma: this.mermaSeleccionada || 'ROBO',
      observaciones: this.observacionesMerma,
      itemsConDiferencia: itemsFaltantes
    };

    this.http.post<any>(`${this.apiUrl}/regularizar-merma`, payload).subscribe({
      next: () => {
        const perdidaTotal = (this.impactoFinancieroTotal * -1).toFixed(2);
        alert(`Ajuste contable guardado en BD. Se registró una merma valorizada en S/ ${perdidaTotal}. El Kardex ha sido actualizado.`);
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

  volverAAplicaciones(): void {
    this.router.navigate(['/dashboard']); 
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
    csvContent += "SKU,DESCRIPCION,PRECIO UNIT.,STOCK SISTEMA,CONTEO FISICO,DIFERENCIA,PERDIDA (S/)\n";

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