import {
  createContact,
  deleteContact,
  getContacts,
  updateContact,
} from '../api/contacts.js';
import { ApiError } from '../api/client.js';
import { clearSession, getToken, getUser } from '../utils/storage.js';

if (!getToken()) {
  window.location.replace('login.html');
}

const user = getUser();
const nameElement = document.querySelector('[data-user-name]');

if (nameElement) {
  nameElement.textContent = user?.name ?? 'Pengguna';
}

document.querySelector('#logout')?.addEventListener('click', () => {
  clearSession();
  window.location.href = 'login.html';
});

const form = document.querySelector('#contact-form');
const phoneInput = form.elements.namedItem('phone');
const aliasInput = form.elements.namedItem('alias');
const statusBox = document.querySelector('#contact-status');
const list = document.querySelector('#contact-list');
const emptyState = document.querySelector('#contact-empty');
const count = document.querySelector('#contact-count');
const template = document.querySelector('#contact-template');

let contacts = [];

function showStatus(message, type = 'success') {
  statusBox.textContent = message;
  statusBox.className = `status status-${type}`;
  statusBox.hidden = false;
}

function clearStatus() {
  statusBox.hidden = true;
  statusBox.textContent = '';
}

function initials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function render() {
  list.replaceChildren();
  emptyState.hidden = contacts.length !== 0;
  count.textContent = `${contacts.length} kontak`;

  for (const contact of contacts) {
    const node = template.content.firstElementChild.cloneNode(true);

    node.querySelector('[data-avatar]').textContent =
      initials(contact.alias || contact.name);

    node.querySelector('[data-name]').textContent = contact.name;
    node.querySelector('[data-phone]').textContent = contact.phone;

    const aliasElement = node.querySelector('[data-alias]');

    if (contact.alias) {
      aliasElement.textContent = `Alias: ${contact.alias}`;
    } else {
      aliasElement.hidden = true;
    }

    const chatLink = node.querySelector('[data-chat]');
    chatLink.href = `chat.html?user=${encodeURIComponent(contact.user_id)}`;

    node.querySelector('[data-edit]').addEventListener('click', () => {
      editContact(contact);
    });

    node.querySelector('[data-delete]').addEventListener('click', () => {
      removeContact(contact);
    });

    list.append(node);
  }
}

async function loadContacts() {
  try {
    const response = await getContacts();
    contacts = response.data.contacts ?? [];
    render();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      clearSession();
      window.location.replace('login.html');
      return;
    }

    showStatus(error.message ?? 'Gagal memuat kontak.', 'error');
  }
}

async function editContact(contact) {
  const alias = window.prompt(
    'Alias baru (kosongkan untuk menghapus alias):',
    contact.alias ?? ''
  );

  if (alias === null) {
    return;
  }

  try {
    await updateContact(contact.id, alias.trim());
    showStatus('Alias berhasil diperbarui.');
    await loadContacts();
  } catch (error) {
    showStatus(error.message ?? 'Gagal memperbarui kontak.', 'error');
  }
}

async function removeContact(contact) {
  const label = contact.alias || contact.name;

  if (!window.confirm(`Hapus kontak ${label}?`)) {
    return;
  }

  try {
    await deleteContact(contact.id);
    showStatus('Kontak berhasil dihapus.');
    await loadContacts();
  } catch (error) {
    showStatus(error.message ?? 'Gagal menghapus kontak.', 'error');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearStatus();

  const phone = phoneInput.value.trim();
  const alias = aliasInput.value.trim();

  if (!/^[0-9]{10,15}$/.test(phone)) {
    showStatus('Nomor HP harus 10-15 digit angka.', 'error');
    phoneInput.focus();
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    await createContact(phone, alias);
    form.reset();
    showStatus('Kontak berhasil ditambahkan.');
    await loadContacts();
  } catch (error) {
    const firstFieldError = Object.values(error.fields ?? {})[0];
    showStatus(firstFieldError || error.message || 'Gagal menambahkan kontak.', 'error');
  } finally {
    submitButton.disabled = false;
  }
});

loadContacts();