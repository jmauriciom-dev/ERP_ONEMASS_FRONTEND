import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class Login {

  usuario = '';
  password = '';
  recordarme = false;

  mostrarPassword = signal(false);
  cargando = signal(false);
  errorMsg = signal('');

  constructor(private router: Router) {}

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

    setTimeout(() => {

      if (
        this.usuario === 'admin@mass.pe' &&
        this.password === '123456'
      ) {
        this.router.navigate(['/dashboard']);
      } else {
        this.errorMsg.set('Usuario o contraseña incorrectos.');
      }

      this.cargando.set(false);

    }, 800);
  }
}
