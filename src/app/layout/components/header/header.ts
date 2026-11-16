import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth';

@Component({
  imports: [],
  selector: 'app-header',
  styleUrl: './header.css',
  templateUrl: './header.html',
})
export class Header {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  salir() { this.auth.salir().subscribe(() => this.router.navigate(['/'])); }
}
