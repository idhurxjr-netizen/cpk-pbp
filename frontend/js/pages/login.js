import { login } from '../api/auth.js';
import { ApiError } from '../api/client.js';
import { getToken, saveSession } from '../utils/storage.js';

if (getToken()) {
  window.location.replace('contacts.html');
}

const form = document.querySelector('#login-form');
const errorBox = document.querySelector('#form-error');

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
}

function clearError() {
  errorBox.hidden = true;
  errorBox.textContent = '';
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearError();

  const emailInput = form.elements.namedItem('email');
  const passwordInput = form.elements.namedItem('password');

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (email === '') {
    showError('Email wajib diisi.');
    emailInput.focus();
    return;
  }

  if (password === '') {
    showError('Password wajib diisi.');
    passwordInput.focus();
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  const originalText = submitButton.textContent;

  submitButton.disabled = true;
  submitButton.textContent = 'Memproses...';

  try {
    const response = await login(email, password);
    saveSession(response.data.token, response.data.user);
    window.location.href = 'contacts.html';
  } catch (error) {
    if (error instanceof ApiError) {
      const firstFieldError = Object.values(error.fields)[0];
      showError(firstFieldError || error.message);
    } else {
      showError('Terjadi kesalahan. Coba lagi.');
    }
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = originalText;
  }
});