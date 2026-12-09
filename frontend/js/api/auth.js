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

export function uploadAvatar(file) {
  const data = new FormData();
  data.append('avatar', file);

  return apiRequest('/me/avatar', {
    method: 'POST',
    auth: true,
    body: data,
  });
}

export function deleteAccount(password) {
  return apiRequest('/me', {
    method: 'DELETE',
    auth: true,
    body: { password },
  });
}