export const envConfig = {
  serverURL: process.env.NEXT_PUBLIC_API_BASE || process.env.NEXT_PUBLIC_API_URL || process.env.DOMAIN || 'http://localhost:8000',
};

export const localStorageConfig = {
  accessToken: 'jwt-access-token',
  refreshToken: 'jwt-refresh-token',
};
