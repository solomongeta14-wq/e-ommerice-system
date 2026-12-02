export const webEnv = {
  appName: import.meta.env.VITE_APP_NAME || 'EthioMarket Multi-Vendor Storefront',
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, ''),
  defaultCurrency: import.meta.env.VITE_DEFAULT_CURRENCY || 'ETB',
} as const;
