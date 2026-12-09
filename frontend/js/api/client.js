import { API_BASE } from './config.js';
import { getToken } from '../utils/storage.js';

export class ApiError extends Error {
  constructor(message, status = 0, fields = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body = null, auth = false } = options;

  const headers = {
    Accept: 'application/json',
  };

  let payload;

  if (body instanceof FormData) {
    payload = body;
  } else if (body !== null) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  if (auth) {
    const token = getToken();

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: payload,
    });
  } catch {
    throw new ApiError('Tidak bisa terhubung ke server.', 0);
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      data?.error?.message ?? 'Terjadi kesalahan.',
      response.status,
      data?.error?.fields ?? {}
    );
  }

  return data;
}