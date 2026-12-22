export const UNAUTHORIZED_EVENT = 'hiive:unauthorized';

export function notifyUnauthorizedApiResponse(path: string, status: number): void {
  if (status === 401 && path.startsWith('/admin') && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
  }
}

export function isClientSessionMissingApiToken(
  sessionUid: string | null,
  backendEnabled: boolean,
  token: string | null
): boolean {
  return Boolean(sessionUid && backendEnabled && !token);
}
