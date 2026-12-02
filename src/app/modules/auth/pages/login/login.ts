import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class Login {

  usuario = '';
  password = '';

  mostrarPassword = signal(false);
  cargando = signal(false);
  errorMsg = signal('');

  constructor(private router: Router, private auth: AuthService) {}

  togglePassword(): void {
    this.mostrarPassword.update(v => !v);
  }

  onSubmit(): void {

    this.errorMsg.set('');

    if (!this.usuario.trim() || !this.password.trim()) {
      this.errorMsg.set('Ingresa tu usuario y contraseña.');
      return;
    }

    this.cargando.set(true);

    this.auth.login(this.usuario.trim(), this.password).subscribe({
      next: sesion => {
        this.password = '';
        this.cargando.set(false);
        const requiereCambio = Boolean(
          sesion?.requiereCambioContrasena ?? sesion?.usuario?.requiereCambioContrasena,
        );
        void this.router.navigate([
          requiereCambio ? '/cambiar-contrasena-obligatorio' : '/dashboard',
        ]);
      },
      error: err => { this.errorMsg.set(mensajeDeError(err, 'No se pudo iniciar sesión.')); this.cargando.set(false); },
    });
  }
}
