import { apiRequest } from './client.js';

export function login(email, password) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export function register(data) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: data,
  });
}

export function me() {
  return apiRequest('/me', {
    auth: true,
  });
}