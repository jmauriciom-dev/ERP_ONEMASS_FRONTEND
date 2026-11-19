import { isDevMode } from '@angular/core';

export const environment = {
  production: false,
  apiUrl: isDevMode()
    ? '/api'
    : 'https://erp-onemass-backend-2026-cjdbfbhmbmdhbmg3.chilecentral-01.azurewebsites.net/api',
};
