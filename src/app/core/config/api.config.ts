import { isDevMode } from '@angular/core';

export const API_CONFIG = {
  baseUrl: isDevMode()
    ? '/api'
    : 'https://erp-onemass-backend-h8d8hwd3dncbbhay.canadacentral-01.azurewebsites.net/api',
} as const;
