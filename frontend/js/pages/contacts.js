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