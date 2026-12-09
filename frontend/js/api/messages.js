import { apiRequest } from './client.js';

export function startConversation(userId) {
  return apiRequest('/conversations', {
    method: 'POST',
    auth: true,
    body: { user_id: userId },
  });
}

export function getMessages(conversationId) {
  return apiRequest(`/conversations/${conversationId}/messages`, {
    auth: true,
  });
}

export function sendMessage(conversationId, body) {
  return apiRequest(`/conversations/${conversationId}/messages`, {
    method: 'POST',
    auth: true,
    body: { body },
  });
}