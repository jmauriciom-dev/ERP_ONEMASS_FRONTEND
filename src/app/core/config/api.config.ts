export const API_CONFIG = {
  baseUrl:
    typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)
      ? 'http://localhost:5027/api'
      : 'https://erp-onemass-backend-h8d8hwd3dncbbhay.canadacentral-01.azurewebsites.net/api',
} as const;
