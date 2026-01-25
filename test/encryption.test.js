import { describe, it, expect, beforeEach } from 'vitest';
import CryptoJS from 'crypto-js';

// Import the functions from the extended script (CommonJS export)
const { encryptBackup, decryptBackup } = require('../notenschluss-extended');

describe('encrypt/decrypt backup', () => {
  beforeEach(() => {
    // Ensure global CryptoJS available as in browser
    global.window = global.window || {};
    global.window.CryptoJS = CryptoJS;
  });

  it('encrypts and decrypts data with correct password', () => {
    const data = { students: [{ name: 'Max', grades: [] }], categories: [] };
    const pw = 'secret123';
    const encrypted = encryptBackup(data, pw);
    expect(typeof encrypted).toBe('string');

    const decrypted = decryptBackup(encrypted, pw);
    expect(decrypted).toEqual(data);
  });

  it('returns error for wrong password', () => {
    const data = { students: [{ name: 'A' }], categories: [] };
    const pw = 'pw1';
    const encrypted = encryptBackup(data, pw);
    const wrong = decryptBackup(encrypted, 'wrong');
    expect(wrong).toHaveProperty('error');
  });

  it('handles invalid encrypted data gracefully', () => {
    const res = decryptBackup('not-a-valid-encrypted-string', 'pw');
    expect(res).toHaveProperty('error');
  });
});