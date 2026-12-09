import { getMessages, sendMessage, startConversation } from '../api/messages.js';
import { ApiError } from '../api/client.js';
import { clearSession, getToken, getUser } from '../utils/storage.js';

if (!getToken()) {
  window.location.replace('login.html');
}

const currentUser = getUser();

if (!currentUser) {
  clearSession();
  window.location.replace('login.html');
}

const params = new URLSearchParams(window.location.search);
const otherId = params.get('user');

if (!otherId) {
  window.location.replace('contacts.html');
}

const messagesElement = document.querySelector('#chat-messages');
const nameElement = document.querySelector('[data-chat-name]');
const avatarElement = document.querySelector('[data-chat-avatar]');
const errorBox = document.querySelector('#chat-error');
const form = document.querySelector('#chat-form');
const input = document.querySelector('#chat-input');
const template = document.querySelector('#message-template');
const currentUserName = document.querySelector('[data-user-name]');

if (currentUserName) {
  currentUserName.textContent = currentUser.name;
}

let conversationId = null;
let pollingId = null;

function initials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function formatTime(value) {
  const date = new Date(value.replace(' ', 'T'));

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
}

function clearError() {
  errorBox.hidden = true;
  errorBox.textContent = '';
}

function handleAuthError(error) {
  if (error instanceof ApiError && error.status === 401) {
    clearSession();
    window.location.replace('login.html');
    return true;
  }

  return false;
}

function renderMessages(messages) {
  messagesElement.replaceChildren();

  for (const message of messages) {
    const node = template.content.firstElementChild.cloneNode(true);

    if (message.sender_id === currentUser.id) {
      node.classList.add('own');
    }

    node.querySelector('[data-body]').textContent = message.body;
    node.querySelector('[data-time]').textContent = formatTime(message.created_at);

    messagesElement.append(node);
  }

  messagesElement.scrollTop = messagesElement.scrollHeight;
}

async function loadMessages() {
  if (!conversationId) {
    return;
  }

  try {
    const response = await getMessages(conversationId);
    renderMessages(response.data.messages ?? []);
    clearError();
  } catch (error) {
    if (handleAuthError(error)) {
      return;
    }

    showError(error.message ?? 'Gagal memuat pesan.');
  }
}

async function init() {
  try {
    const response = await startConversation(otherId);
    conversationId = response.data.conversation.id;

    nameElement.textContent = response.data.other.name;
    avatarElement.textContent = initials(response.data.other.name);

    await loadMessages();

    pollingId = window.setInterval(loadMessages, 3000);
  } catch (error) {
    if (handleAuthError(error)) {
      return;
    }

    showError(error.message ?? 'Gagal membuka percakapan.');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearError();

  const body = input.value.trim();

  if (body === '') {
    return;
  }

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;

  try {
    await sendMessage(conversationId, body);
    input.value = '';
    await loadMessages();
  } catch (error) {
    if (handleAuthError(error)) {
      return;
    }

    showError(error.message ?? 'Gagal mengirim pesan.');
  } finally {
    button.disabled = false;
    input.focus();
  }
});

document.querySelector('#logout')?.addEventListener('click', () => {
  clearSession();
  window.location.href = 'login.html';
});

window.addEventListener('beforeunload', () => {
  if (pollingId) {
    window.clearInterval(pollingId);
  }
});

init();