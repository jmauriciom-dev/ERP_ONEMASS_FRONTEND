import { Component, OnInit } from '@angular/core';
import { Header } from "../../../../layout/components/header/header";
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({  
  imports: [Header, CommonModule, ReactiveFormsModule, FormsModule],
  selector: 'app-panel-inventario',
  styleUrl: './panel-inventario.css',
  templateUrl: './panel-inventario.html',
})
export class PanelInventario implements OnInit {
  tabActivo: number = 1;
  ubicacionForm: FormGroup;
  mensajeErrorUbicacion: string = '';
  mensajeExitoUbicacion: string = '';
  inventarioKardex: any[] = [];
  auditoriaItems: any[] = [];
  mostrarModuloMermas: boolean = false;
  mermaSeleccionada: string = '';
  observacionesMerma: string = '';

  // Variables para el Dashboard de Auditoría
  skusConDiferencia: number = 0;
  impactoFinancieroTotal: number = 0;

  constructor(private fb: FormBuilder, private router: Router) {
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
    this.prepararAuditoria();
  }

  cambiarTab(tab: number): void {
    this.tabActivo = tab;
    this.mensajeErrorUbicacion = '';
    this.mensajeExitoUbicacion = '';
  }

  registrarUbicacion(): void {
    if (this.ubicacionForm.invalid) {
      this.mensajeErrorUbicacion = 'Complete todos los campos obligatorios para garantizar trazabilidad.';
      return;
    }

    const datos = this.ubicacionForm.value;
    const hoy = new Date().toISOString().split('T')[0];
    
    const nuevoProducto = {
      fecha: hoy,
      docRef: datos.ordenCompra.toUpperCase(),
      tipo: 'INGRESO',
      sku: datos.sku,
      descripcion: 'Producto Recibido por OC',
      precio: 0.00, // Ingreso manual sin precio base
      zona: datos.zona,
      lote: datos.lote,
      vencimiento: datos.vencimiento,
      stockActual: datos.cantidad,
      estado: 'Optimo'
    };

    this.inventarioKardex.unshift(nuevoProducto);
    this.prepararAuditoria();
    
    this.mensajeErrorUbicacion = '';
    this.mensajeExitoUbicacion = `INGRESO generado para el SKU ${datos.sku} asociado a la OC ${datos.ordenCompra}.`;
    
    const zonaActual = datos.zona;
    this.ubicacionForm.reset({ zona: zonaActual });
  }

  cargarKardex(): void {
    if (this.inventarioKardex.length === 0) {
      this.inventarioKardex = [
        { fecha: '2026-10-29', docRef: 'OC-1045', tipo: 'INGRESO', sku: 'MASS-001', descripcion: 'Leche Fresca Bells 1L', precio: 4.50, zona: 'frio', lote: 'L-8472', vencimiento: '2026-11-05', stockActual: 15, estado: 'Quiebre Stock' },
        { fecha: '2026-10-28', docRef: 'VEN-902', tipo: 'SALIDA', sku: 'MASS-002', descripcion: 'Arroz Extra Mass 1Kg', precio: 3.80, zona: 'seco', lote: 'L-1102', vencimiento: '2027-05-12', stockActual: 120, estado: 'Optimo' },
        { fecha: '2026-10-29', docRef: 'OC-1042', tipo: 'INGRESO', sku: 'MASS-003', descripcion: 'Yogurt Fresa 1L', precio: 6.20, zona: 'frio', lote: 'L-9932', vencimiento: '2026-11-01', stockActual: 18, estado: 'Próximo a Vencer' }
      ];
    }
  }

  // --- LÓGICA PARA LIMPIAR EL INPUT DEL SKU ---
  formatearSKU(event: Event): void {
    const input = event.target as HTMLInputElement;
    // Convierte a mayúsculas y elimina cualquier carácter que NO sea letra (A-Z), número (0-9) o guion (-)
    let valorLimpiado = input.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    
    // Actualiza el valor en el formulario reactivo y en la vista
    this.ubicacionForm.get('sku')?.setValue(valorLimpiado, { emitEvent: false });
    input.value = valorLimpiado;
  }

  prevenirNegativos(event: KeyboardEvent): void {
    if (event.key === '-' || event.key === 'e' || event.key === 'E') {
      event.preventDefault();
    }
  }

  // --- LÓGICA PO.03.05 / PO.03.06: AUDITORÍA Y MERMAS ---

  prepararAuditoria(): void {
    this.auditoriaItems = this.inventarioKardex.map(item => ({
      sku: item.sku,
      descripcion: item.descripcion,
      precio: item.precio, // Jalamos el precio para el impacto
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
    this.mostrarModuloMermas = false;
    this.mermaSeleccionada = '';
    this.observacionesMerma = '';
    
    const perdidaTotal = (this.impactoFinancieroTotal * -1).toFixed(2);
    alert(`Ajuste contable aprobado. Se registró una merma valorizada en S/ ${perdidaTotal}. El Kardex ha sido actualizado.`);
    
    this.cargarKardex();
    this.prepararAuditoria();
  }

  volverAAplicaciones(): void {
    // Aquí colocamos la ruta del dashboard principal
    this.router.navigate(['/dashboard']); 
  }

  exportarActaCSV(): void {
    if (this.auditoriaItems.length === 0) {
      alert('No hay datos para exportar.');
      return;
    }

    const fechaG = new Date();
    const fechaFormateada = fechaG.toLocaleDateString('es-PE');
    
    // Cabecera del documento contable
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "ACTA CONTABLE DE AUDITORIA Y MERMAS - TIENDAS MASS\n";
    csvContent += `Fecha de Cierre:,${fechaFormateada}\n`;
    csvContent += `SKUs con Faltantes:,${this.skusConDiferencia}\n`;
    csvContent += `Impacto Financiero Total:,S/ ${Math.abs(this.impactoFinancieroTotal).toFixed(2)}\n\n`;
    
    // Cabecera de la tabla
    csvContent += "SKU,DESCRIPCION,PRECIO UNIT.,STOCK SISTEMA,CONTEO FISICO,DIFERENCIA,PERDIDA (S/)\n";

    // Recorrido de los items auditados
    this.auditoriaItems.forEach(item => {
      const conteo = (item.conteoFisico !== null && item.conteoFisico !== '') ? item.conteoFisico : 'Pendiente';
      const diferencia = item.diferencia !== null ? item.diferencia : '0';
      const impacto = item.impacto ? Math.abs(item.impacto).toFixed(2) : '0.00';
      
      // Evitamos problemas con las comas en las descripciones
      const descLimpia = item.descripcion.replace(/,/g, ''); 
      
      const fila = `${item.sku},${descLimpia},${item.precio},${item.stockKardex},${conteo},${diferencia},${impacto}`;
      csvContent += fila + "\n";
    });

    // Creación y descarga del archivo
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Acta_Mermas_${fechaG.getTime()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}