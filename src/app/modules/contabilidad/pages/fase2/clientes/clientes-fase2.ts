import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  ClienteDetalleDto,
  ClienteListaDto,
  CrearClienteDto,
} from '../../../../../core/models/finanzas';
import {
  ClientesService,
  ErrorFinanzasService,
} from '../../../../../core/services/finanzas';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';

@Component({
  selector: 'app-clientes-fase2',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './clientes-fase2.html',
})
export class ClientesFase2 implements OnInit {
  private readonly clientesService = inject(ClientesService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly claseBadge = obtenerClaseBadgeEstado;

  clientes: ClienteListaDto[] = [];
  clienteSeleccionado: ClienteDetalleDto | null = null;
  mostrarFormulario = false;

  cargando = false;
  guardando = false;
  mensajeError = '';
  mensajeExito = '';

  readonly formulario = this.fb.nonNullable.group({
    tipoDocumento: ['RUC', [Validators.required]],
    numeroDocumento: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(20), Validators.pattern(/^[A-Za-z0-9-]+$/)]],
    razonSocial: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    monedaCodigo: ['PEN', [Validators.required]],
    condicionPagoId: [1, [Validators.required, Validators.min(1)]],
    limiteCredito: [0, [Validators.required, Validators.min(0)]],
  });

  ngOnInit(): void {
    this.cargarClientes();
  }

  cargarClientes(): void {
    this.cargando = true;
    this.mensajeError = '';
    this.clientesService
      .listar()
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (lista) => {
          this.clientes = Array.isArray(lista) ? lista : [];
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  abrirFormulario(): void {
    this.mostrarFormulario = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.formulario.reset({
      tipoDocumento: 'RUC',
      numeroDocumento: '',
      razonSocial: '',
      monedaCodigo: 'PEN',
      condicionPagoId: 1,
      limiteCredito: 0,
    });
  }

  cancelarFormulario(): void {
    this.mostrarFormulario = false;
  }

  verDetalle(cliente: ClienteListaDto): void {
    this.clienteSeleccionado = cliente;
  }

  cerrarDetalle(): void {
    this.clienteSeleccionado = null;
  }

  registrarCliente(): void {
    if (this.guardando) return;
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const raw = this.formulario.getRawValue();
    // Validación de duplicidad local antes de enviar
    const docNormalizado = raw.numeroDocumento.trim().toUpperCase();
    const duplicadoLocal = this.clientes.some(
      (c) =>
        c.tipoDocumento.toUpperCase() === raw.tipoDocumento.toUpperCase() &&
        c.numeroDocumento.trim().toUpperCase() === docNormalizado,
    );
    if (duplicadoLocal) {
      this.mensajeError = `Ya existe un cliente registrado con ${raw.tipoDocumento} ${docNormalizado}.`;
      return;
    }

    const dto: CrearClienteDto = {
      tipoDocumento: raw.tipoDocumento,
      numeroDocumento: raw.numeroDocumento.trim(),
      razonSocial: raw.razonSocial.trim(),
      monedaCodigo: raw.monedaCodigo,
      condicionPagoId: Number(raw.condicionPagoId),
      limiteCredito: Number(raw.limiteCredito),
    };

    this.guardando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.clientesService
      .crear(dto)
      .pipe(
        finalize(() => {
          this.guardando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (creado) => {
          this.mensajeExito = `Cliente "${creado.razonSocial}" registrado correctamente.`;
          this.mostrarFormulario = false;
          this.clienteSeleccionado = creado;
          this.cargarClientes();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }
}
