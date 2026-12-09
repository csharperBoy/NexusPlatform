// src/
/**
 * Holder سراسری و سنکرون برای access token.
 * چرا جدا؟ تا axiosClient بتواند بدون circular import
 * (AuthContext → identityApi → axiosClient → AuthContext) توکن را بخواند.
 */

let inMemoryAccessToken: string | null = null;

export function getInMemoryToken(): string | null {
  return inMemoryAccessToken;
}

export function setInMemoryToken(token: string | null): void {
  inMemoryAccessToken = token;
}