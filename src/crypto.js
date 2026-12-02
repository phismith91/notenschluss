// Encrypted backups: PBKDF2-SHA256 + AES-256-GCM. Old CryptoJS files stay readable.
const FORMAT = 'notenschluss-v2';
const ITERATIONS = 600000;

const toBase64 = (bytes) => {
  let text = '';
  for (const b of bytes) text += String.fromCharCode(b);
  return btoa(text);
};
const fromBase64 = (text) => Uint8Array.from(atob(text), c => c.charCodeAt(0));

async function deriveKey(password, salt, iterations) {
  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    throw new Error('Verschlüsselung braucht eine sichere Verbindung (https oder localhost).');
  }
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
}

export async function encryptBackup(data, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, ITERATIONS);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(data)));
  return JSON.stringify({
    format: FORMAT, iterations: ITERATIONS,
    salt: toBase64(salt), iv: toBase64(iv), data: toBase64(new Uint8Array(cipher))
  });
}

export async function decryptBackup(text, password, legacy) {
  if (text.trim().startsWith('{')) {
    const box = JSON.parse(text);
    if (box.format !== FORMAT || box.iterations > 5000000) throw new Error('Unbekanntes Backup-Format');
    const key = await deriveKey(password, fromBase64(box.salt), box.iterations);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(box.iv) }, key, fromBase64(box.data));
    return JSON.parse(new TextDecoder().decode(plain));
  }
  const plain = legacy.AES.decrypt(text.trim(), password).toString(legacy.enc.Utf8);
  if (!plain) throw new Error('Falsches Passwort oder beschädigte Datei');
  return JSON.parse(plain);
}
