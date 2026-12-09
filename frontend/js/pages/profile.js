import { deleteAccount, me, uploadAvatar } from '../api/auth.js';
import { API_BASE } from '../api/config.js';
import { ApiError } from '../api/client.js';
import { clearSession, getToken, getUser, saveSession } from '../utils/storage.js';

if (!getToken()) {
  window.location.replace('login.html');
}

const token = getToken();
let currentUser = getUser();

const nameElement = document.querySelector('[data-profile-name]');
const emailElement = document.querySelector('[data-profile-email]');
const phoneElement = document.querySelector('[data-profile-phone]');
const avatarImage = document.querySelector('#avatar-image');
const avatarInitials = document.querySelector('#avatar-initials');

const avatarForm = document.querySelector('#avatar-form');
const avatarInput = document.querySelector('#avatar');
const avatarError = document.querySelector('#avatar-error');
const avatarStatus = document.querySelector('#avatar-status');

const deleteForm = document.querySelector('#delete-form');
const deletePassword = document.querySelector('#delete-password');
const deleteError = document.querySelector('#delete-error');

function initials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function showAvatarError(message) {
  avatarError.textContent = message;
  avatarError.hidden = false;
  avatarStatus.hidden = true;
}

function showAvatarStatus(message) {
  avatarStatus.textContent = message;
  avatarStatus.className = 'status status-success';
  avatarStatus.hidden = false;
  avatarError.hidden = true;
}

function renderUser(user) {
  currentUser = user;
  saveSession(token, user);

  nameElement.textContent = user.name;
  emailElement.textContent = user.email;
  phoneElement.textContent = user.phone;

  if (user.avatar_path) {
    avatarImage.src = `${API_BASE}/avatars/${encodeURIComponent(user.avatar_path)}`;
    avatarImage.hidden = false;
    avatarInitials.hidden = true;
  } else {
    avatarImage.hidden = true;
    avatarInitials.hidden = false;
    avatarInitials.textContent = initials(user.name);
  }
}

avatarImage.addEventListener('error', () => {
  avatarImage.hidden = true;
  avatarInitials.hidden = false;
  avatarInitials.textContent = initials(currentUser?.name ?? 'Pengguna');
});

async function loadProfile() {
  try {
    const response = await me();
    renderUser(response.data.user);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      clearSession();
      window.location.replace('login.html');
      return;
    }

    showAvatarError(error.message ?? 'Gagal memuat profil.');
  }
}

avatarForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  avatarError.hidden = true;
  avatarStatus.hidden = true;

  const file = avatarInput.files?.[0];

  if (!file) {
    showAvatarError('Pilih file gambar terlebih dahulu.');
    return;
  }

  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    showAvatarError('File harus JPG, PNG, atau WEBP.');
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    showAvatarError('Ukuran gambar maksimal 2 MB.');
    return;
  }

  const button = avatarForm.querySelector('button[type="submit"]');
  button.disabled = true;

  try {
    const response = await uploadAvatar(file);
    renderUser(response.data.user);
    avatarForm.reset();
    showAvatarStatus('Foto profil berhasil diperbarui.');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      clearSession();
      window.location.replace('login.html');
      return;
    }

    showAvatarError(error.message ?? 'Gagal mengunggah foto.');
  } finally {
    button.disabled = false;
  }
});

deleteForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  deleteError.hidden = true;

  const password = deletePassword.value;

  if (password === '') {
    deleteError.textContent = 'Password wajib diisi.';
    deleteError.hidden = false;
    return;
  }

  if (!window.confirm('Yakin ingin menghapus akun? Tindakan ini tidak bisa dibatalkan.')) {
    return;
  }

  const button = deleteForm.querySelector('button[type="submit"]');
  button.disabled = true;

  try {
    await deleteAccount(password);
    clearSession();
    window.location.replace('login.html');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      clearSession();
      window.location.replace('login.html');
      return;
    }

    deleteError.textContent = error.message ?? 'Gagal menghapus akun.';
    deleteError.hidden = false;
  } finally {
    button.disabled = false;
  }
});

document.querySelector('#logout')?.addEventListener('click', () => {
  clearSession();
  window.location.href = 'login.html';
});

loadProfile();