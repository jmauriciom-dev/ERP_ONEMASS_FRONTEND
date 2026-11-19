import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ProveedorService } from '../../../../core/services/compras/proveedor.service';
import { Proveedor } from '../../../../core/models/compras/proveedor';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth';
import { ROL_GENERAL_PRUEBAS } from '../../../../core/config/acceso.config';

@Component({
  selector: 'app-proveedor-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './proveedor-list.html',
  styleUrl: './proveedor-list.css'
})
export class ProveedorListComponent implements OnInit {
  private proveedorService = inject(ProveedorService);
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  puedeVerPrecios = () => this.auth.tieneRol('GESTOR_MAESTROS', 'ANALISTA_COMPRAS', 'ADMIN_ERP', ROL_GENERAL_PRUEBAS);

  proveedores = signal<Proveedor[]>([]);
  cargando = signal<boolean>(true);
  errorMensaje = signal<string | null>(null);

  // Control del modal y modo edición
  modalAbierto = signal<boolean>(false);
  proveedorSeleccionadoId = signal<number | null>(null);

  proveedorForm: FormGroup = this.fb.group({
    ruc: ['', [Validators.required, Validators.pattern(/^[0-9]{11}$/)]],
    razonSocial: ['', [Validators.required]],
    nombreComercial: [''],
    correo: ['', [Validators.email]],
    telefono: [''],
    direccion: [''],
    monedaCodigo: ['PEN', [Validators.required]],
    condicionPagoDias: [30, [Validators.required, Validators.min(0)]]
  });

  ngOnInit(): void {
    this.cargarProveedores();
  }

  cargarProveedores(): void {
    this.cargando.set(true);
    this.proveedorService.getProveedores().subscribe({
      next: (data) => {
        this.proveedores.set(data);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al obtener proveedores:', err);
        this.errorMensaje.set('No se pudo conectar con el servidor.');
        this.cargando.set(false);
      }
    });
  }

  // Recibe opcionalmente el proveedor seleccionado desde la tabla
  abrirModal(item?: Proveedor): void {
    if (item) {
      this.proveedorSeleccionadoId.set(item.proveedorId);
      this.proveedorForm.patchValue({
        ruc: item.ruc,
        razonSocial: item.razonSocial,
        nombreComercial: item.nombreComercial ?? '',
        correo: item.correo ?? '',
        telefono: item.telefono ?? '',
        direccion: item.direccion ?? '',
        monedaCodigo: item.monedaCodigo,
        condicionPagoDias: item.condicionPagoDias
      });
    } else {
      this.proveedorSeleccionadoId.set(null);
      this.proveedorForm.reset({
        monedaCodigo: 'PEN',
        condicionPagoDias: 30
      });
    }

    this.modalAbierto.set(true);
  }

  cerrarModal(): void {
    this.modalAbierto.set(false);
    this.proveedorSeleccionadoId.set(null);
    this.proveedorForm.reset({
      monedaCodigo: 'PEN',
      condicionPagoDias: 30
    });
  }

  guardarProveedor(): void {
    if (this.proveedorForm.invalid) {
      this.proveedorForm.markAllAsTouched();
      return;
    }

    const payload: Proveedor = this.proveedorForm.value;
    const idEnEdicion = this.proveedorSeleccionadoId();

    if (idEnEdicion) {
      // Modo Actualizar (PUT)
      this.proveedorService.actualizarProveedor(idEnEdicion, payload).subscribe({
        next: () => {
          this.cerrarModal();
          this.cargarProveedores();
        },
        error: (err) => {
          console.error('Error al actualizar proveedor:', err);
          alert('Ocurrió un error al actualizar el proveedor en el servidor.');
        }
      });
    } else {
      // Modo Crear (POST)
      this.proveedorService.crearProveedor(payload).subscribe({
        next: () => {
          this.cerrarModal();
          this.cargarProveedores();
        },
        error: (err) => {
          console.error('Error al registrar proveedor:', err);
          alert('Ocurrió un error al guardar el proveedor en el servidor.');
        }
      });
    }
  }
}
