import { InjectionToken } from '@angular/core';

export const SOLICITUDES_PERSONALES = new InjectionToken<boolean>('Solicitudes personales', {
  providedIn: 'root',
  factory: () => false,
});
