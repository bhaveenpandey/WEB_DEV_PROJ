/**
 * CryptoService - Handles key generation
 * Single Responsibility Principle
 */
export class CryptoService {
  /**
   * Generate random encryption key
   */
  static generateKey(length = 32) {
    const chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
    let key = "";
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);

    for (let i = 0; i < length; i++) {
      key += chars[array[i] % chars.length];
    }

    return key;
  }

  /**
   * Validate key format
   */
  static validateKey(key) {
    return key && key.length >= 8;
  }
}
