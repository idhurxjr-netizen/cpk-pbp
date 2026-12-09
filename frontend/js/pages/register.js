import { register } from '../api/auth.js';
import { ApiError } from '../api/client.js';
import { getToken, saveSession } from '../utils/storage.js';

if (getToken()) {
  window.location.replace('contacts.html');
}

const form = document.querySelector('#register-form');
const errorBox = document.querySelector('#form-error');

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
}

function clearError() {
  errorBox.hidden = true;
  errorBox.textContent = '';
}

function markInvalid(fields) {
  for (const field of Object.keys(fields)) {
    const input = form.elements.namedItem(field);

    if (input) {
      input.setAttribute('aria-invalid', 'true');
    }
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearError();

  const nameInput = form.elements.namedItem('name');
  const emailInput = form.elements.namedItem('email');
  const phoneInput = form.elements.namedItem('phone');
  const passwordInput = form.elements.namedItem('password');

  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const phone = phoneInput.value.trim();
  const password = passwordInput.value;

  if (name.length < 2 || /\d/.test(name)) {
    showError('Nama minimal 2 karakter dan tidak boleh mengandung angka.');
    nameInput.focus();
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showError('Format email tidak valid.');
    emailInput.focus();
    return;
  }

  if (!/^[0-9]{10,15}$/.test(phone)) {
    showError('Nomor HP harus 10-15 digit angka.');
    phoneInput.focus();
    return;
  }

  if (password.length < 8) {
    showError('Password minimal 8 karakter.');
    passwordInput.focus();
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  const originalText = submitButton.textContent;

  submitButton.disabled = true;
  submitButton.textContent = 'Membuat akun...';

  try {
    const response = await register({ name, email, phone, password });
    saveSession(response.data.token, response.data.user);
    window.location.href = 'contacts.html';
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.fields) {
        markInvalid(error.fields);
      }

      const firstFieldError = Object.values(error.fields ?? {})[0];
      showError(firstFieldError || error.message);
    } else {
      showError('Terjadi kesalahan. Coba lagi.');
    }
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = originalText;
  }
});