// fetch verso gli endpoint pubblici delle Functions, con tempo massimo ed errori tradotti.
import { config } from '@/config';

import { ApiError, httpErrorKey, toApiError } from './errors';

export const HTTP_TIMEOUT_MS = 20_000;

export function functionsUrl(path: string): string {
  if (!config.functionsBaseUrl) throw new Error('functionsBaseUrl mancante in app.config.ts');
  return `${config.functionsBaseUrl}${path}`;
}

export function queryString(params: Record<string, string | number | undefined>): string {
  const pairs = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== '' && value !== 0)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  return pairs.length > 0 ? `?${pairs.join('&')}` : '';
}

export async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HTTP_TIMEOUT_MS);
  try {
    return await fetch(functionsUrl(path), { ...init, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) throw new ApiError('timeout');
    const translated = toApiError(error);
    // fetch fallisce solo se la richiesta non è andata a buon fine: è la rete.
    throw translated.key === 'generic' ? new ApiError('network', { message: translated.message }) : translated;
  } finally {
    clearTimeout(timer);
  }
}

async function parseJson<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError('generic', { status: response.status });
  }
}

export async function getJson<T>(path: string): Promise<T> {
  const response = await request(path);
  if (!response.ok) throw new ApiError(httpErrorKey(response.status), { status: response.status });
  return parseJson<T>(response);
}

/** Come getJson, ma 404 diventa `null` (la casa o l'evento non esistono). */
export async function getJsonOrNull<T>(path: string): Promise<T | null> {
  const response = await request(path);
  if (response.status === 404) return null;
  if (!response.ok) throw new ApiError(httpErrorKey(response.status), { status: response.status });
  return parseJson<T>(response);
}
