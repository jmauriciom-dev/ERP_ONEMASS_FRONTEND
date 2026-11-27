import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  ClienteListaDto,
  CrearCobranzaClienteDto,
  CuentaBancariaDto,
} from '../../../../../core/models/finanzas';
import {
  ClientesService,
  CobranzasClienteService,
  CuentasBancariasService,
  ErrorFinanzasService,
} from '../../../../../core/services/finanzas';
import { ContextoSucursalFinanzasService } from '../../../../../core/services/finanzas/contexto-sucursal-finanzas.service';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';

@Component({
  selector: 'app-registrar-cobranza',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TieneRolDirective],
  templateUrl: './registrar-cobranza.html',
})
export class RegistrarCobranza implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly cobranzasService = inject(CobranzasClienteService);
  private readonly clientesService = inject(ClientesService);
  private readonly cuentasBancariasService = inject(CuentasBancariasService);
  private readonly contextoSucursal = inject(ContextoSucursalFinanzasService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  readonly mediosBancarios: ReadonlyArray<{ codigo: string; nombre: string }> = [
    { codigo: 'TRANSFERENCIA', nombre: 'Transferencia bancaria' },
    { codigo: 'DEPOSITO', nombre: 'Depósito en cuenta' },
    { codigo: 'CHEQUE', nombre: 'Cheque bancario' },
    { codigo: 'TARJETA', nombre: 'Tarjeta / Abono POS bancario' },
  ];

  clientes: ClienteListaDto[] = [];
  cuentasBancarias: CuentaBancariaDto[] = [];

  guardando = false;
  confirmando = false;
  mensajeError = '';
  mensajeExito = '';

  readonly formulario = this.fb.group({
    clienteId: [null as number | null, [Validators.required, Validators.min(1)]],
    sucursalId: [null as number | null, [Validators.required, Validators.min(1)]],
    sucursalContableId: [null as number | null, [Validators.required, Validators.min(1)]],
    monedaCodigo: ['PEN', [Validators.required]],
    importeRecibido: [null as number | null, [Validators.required, Validators.min(0.01)]],
    medioPagoCodigo: ['TRANSFERENCIA', [Validators.required]],
    cuentaBancariaId: [null as number | null, [Validators.required, Validators.min(1)]],
    referencia: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    observacion: [''],
  });

  ngOnInit(): void {
    this.contextoSucursal.registrarProtectorCambios?.(
      () => this.formulario.dirty && !this.guardando,
      this.destroyRef,
    );

    const aplicarSucursal = (sucursalActiva: number | null) => {
      if (sucursalActiva && sucursalActiva > 0) {
        this.formulario.patchValue({
          sucursalId: sucursalActiva,
          sucursalContableId: sucursalActiva,
        });
      }
      this.confirmando = false;
      this.mensajeError = '';
      this.cdr.detectChanges();
    };

    if (typeof this.contextoSucursal.alcanceConsulta$ === 'function') {
      this.contextoSucursal
        .alcanceConsulta$('POR_SUCURSAL')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((ctx) => aplicarSucursal(ctx.sucursalId));
    } else {
      aplicarSucursal(this.contextoSucursal.sucursalActivaId());
    }

    this.clientesService.listar().subscribe({
      next: (c) => {
        this.clientes = Array.isArray(c) ? c : [];
        this.cdr.detectChanges();
      },
      error: () => {},
    });

    this.cuentasBancariasService.listar().subscribe({
      next: (cb) => {
        this.cuentasBancarias = Array.isArray(cb) ? cb.filter((x) => x.habilitado) : [];
        this.cdr.detectChanges();
      },
      error: () => {},
    });
  }

  solicitarConfirmacion(): void {
    this.mensajeError = '';
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.mensajeError = 'Complete todos los campos obligatorios con valores válidos.';
      return;
    }

    const medio = String(this.formulario.controls.medioPagoCodigo.value || '').trim().toUpperCase();
    if (medio === 'EFECTIVO') {
      this.mensajeError = 'Las cobranzas en efectivo estarán disponibles cuando se implemente Caja.';
      return;
    }

    this.confirmando = true;
  }

  cancelarConfirmacion(): void {
    this.confirmando = false;
  }

  registrar(): void {
    if (this.guardando) return;
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.confirmando = false;
      return;
    }

    const raw = this.formulario.getRawValue();
    const medio = String(raw.medioPagoCodigo || '').trim().toUpperCase();
    if (medio === 'EFECTIVO') {
      this.mensajeError = 'Las cobranzas en efectivo estarán disponibles cuando se implemente Caja.';
      this.confirmando = false;
      return;
    }

    const dto: CrearCobranzaClienteDto = {
      clienteId: Number(raw.clienteId),
      sucursalId: Number(raw.sucursalId),
      sucursalContableId: Number(raw.sucursalContableId),
      monedaCodigo: String(raw.monedaCodigo || 'PEN'),
      importeRecibido: Number(raw.importeRecibido),
      medioPagoCodigo: medio,
      cuentaBancariaId: Number(raw.cuentaBancariaId),
      referencia: String(raw.referencia || '').trim().toUpperCase(),
      observacion: raw.observacion?.trim() || null,
    };

    this.guardando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.cobranzasService
      .registrar(dto)
      .pipe(
        finalize(() => {
          this.guardando = false;
          this.confirmando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (creada) => {
          this.mensajeExito = `Cobranza #${creada.cobranzaClienteId} registrada en estado ${creada.estado}.`;
          if (creada.cobranzaClienteId > 0) {
            this.router.navigate([
              '/contabilidad/ventas-cxc/cobranzas',
              creada.cobranzaClienteId,
            ]);
          }
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }
}
