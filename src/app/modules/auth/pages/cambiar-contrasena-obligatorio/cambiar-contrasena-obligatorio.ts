import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { switchMap } from 'rxjs';
import { AuthService } from '../../../../core/services/auth';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';
import {
  evaluarPoliticaContrasena,
  validarConfirmacionContrasena,
} from '../../../../core/utils/politica-contrasena';

@Component({
  selector: 'app-cambiar-contrasena-obligatorio',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cambiar-contrasena-obligatorio.html',
  styleUrl: './cambiar-contrasena-obligatorio.css',
})
export class CambiarContrasenaObligatorio {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly usuarioActual = computed(() => this.auth.usuario?.() ?? null);

  readonly nuevaContrasena = signal('');
  readonly confirmarContrasena = signal('');
  readonly mostrarNueva = signal(false);
  readonly mostrarConfirmar = signal(false);
  readonly tocadoNueva = signal(false);
  readonly tocadoConfirmar = signal(false);

  readonly procesando = signal(false);
  readonly cerrandoSesion = signal(false);
  readonly errorMsg = signal('');

  readonly evaluacionPolitica = computed(() =>
    evaluarPoliticaContrasena(this.nuevaContrasena(), {
      usuarioName: this.usuarioActual()?.usuarioName,
      correo: this.usuarioActual()?.correo,
    }),
  );

  readonly errorConfirmacion = computed(() =>
    validarConfirmacionContrasena(this.nuevaContrasena(), this.confirmarContrasena()),
  );

  readonly formularioValido = computed(
    () => this.evaluacionPolitica().esValida && this.errorConfirmacion() === null,
  );

  toggleMostrarNueva(): void {
    this.mostrarNueva.update(v => !v);
  }

  toggleMostrarConfirmar(): void {
    this.mostrarConfirmar.update(v => !v);
  }

  onNuevaInput(valor: string): void {
    this.nuevaContrasena.set(valor);
    this.errorMsg.set('');
  }

  onConfirmarInput(valor: string): void {
    this.confirmarContrasena.set(valor);
    this.errorMsg.set('');
  }

  onSubmit(): void {
    this.tocadoNueva.set(true);
    this.tocadoConfirmar.set(true);
    this.errorMsg.set('');

    if (this.procesando() || this.cerrandoSesion() || !this.formularioValido()) {
      return;
    }

    const nueva = this.nuevaContrasena();
    const confirmar = this.confirmarContrasena();

    this.procesando.set(true);
    this.auth
      .cambiarContrasenaObligatorio({
        nuevaContrasena: nueva,
        confirmarContrasena: confirmar,
      })
      .pipe(switchMap(() => this.auth.verificar()))
      .subscribe({
        next: usuario => {
          this.limpiarCamposSensibles();
          this.procesando.set(false);
          if (!usuario) {
            void this.router.navigate(['/']);
            return;
          }
          if (usuario.requiereCambioContrasena) {
            this.errorMsg.set('El cambio de contraseña aún figura pendiente en el servidor.');
            return;
          }
          void this.router.navigate(['/dashboard']);
        },
        error: err => {
          this.procesando.set(false);
          if (err instanceof HttpErrorResponse && err.status === 401) {
            this.limpiarCamposSensibles();
            this.auth.cerrarSesionLocal?.();
            void this.router.navigate(['/']);
            return;
          }
          this.errorMsg.set(mensajeDeError(err, 'No se pudo actualizar la contraseña.'));
        },
      });
  }

  cerrarSesion(): void {
    if (this.procesando() || this.cerrandoSesion()) return;
    this.cerrandoSesion.set(true);
    this.limpiarCamposSensibles();
    this.auth.salir().subscribe({
      next: () => {
        this.cerrandoSesion.set(false);
        void this.router.navigate(['/']);
      },
      error: () => {
        this.cerrandoSesion.set(false);
        this.auth.cerrarSesionLocal?.();
        void this.router.navigate(['/']);
      },
    });
  }

  private limpiarCamposSensibles(): void {
    this.nuevaContrasena.set('');
    this.confirmarContrasena.set('');
    this.mostrarNueva.set(false);
    this.mostrarConfirmar.set(false);
    this.tocadoNueva.set(false);
    this.tocadoConfirmar.set(false);
  }
}
