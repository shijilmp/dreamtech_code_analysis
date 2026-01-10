// Simple in-memory QR token store
const qrStore = new Map();

function createQR(token, expiresAt) {
  qrStore.set(token, expiresAt);
}

function isValidQR(token) {
  const expiry = qrStore.get(token);
  if (!expiry) return false;

  if (Date.now() > expiry) {
    qrStore.delete(token);
    return false;
  }
  return true;
}

function removeQR(token) {
  qrStore.delete(token);
}

module.exports = { createQR, isValidQR, removeQR };
