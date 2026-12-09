import { apiRequest } from './client.js';

export function getContacts() {
  return apiRequest('/contacts', {
    auth: true,
  });
}

export function createContact(phone, alias) {
  return apiRequest('/contacts', {
    method: 'POST',
    auth: true,
    body: { phone, alias },
  });
}

export function updateContact(id, alias) {
  return apiRequest(`/contacts/${id}`, {
    method: 'PUT',
    auth: true,
    body: { alias },
  });
}

export function deleteContact(id) {
  return apiRequest(`/contacts/${id}`, {
    method: 'DELETE',
    auth: true,
  });
}