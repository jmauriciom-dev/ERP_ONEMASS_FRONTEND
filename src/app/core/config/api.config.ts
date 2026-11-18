import { isDevMode } from '@angular/core';

export const API_CONFIG = {
  baseUrl: isDevMode()
    ? '/api'
    : 'https://erp-onemass-backend-2026-cjdbfbhmbmdhbmg3.chilecentral-01.azurewebsites.net/api',
} as const;
