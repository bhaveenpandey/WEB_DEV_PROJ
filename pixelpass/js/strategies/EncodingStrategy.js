/**
 * EncodingStrategy Interface (Strategy Pattern)
 * Following Open/Closed Principle - open for extension, closed for modification
 */
export class EncodingStrategy {
  /**
   * Encode message into image
   * @param {ImageData} imageData - Canvas ImageData object
   * @param {string} message - Message to encode
   * @param {string} key - Encryption key
   * @returns {ImageData} Modified ImageData with encoded message
   */
  encode(imageData, message, key) {
    throw new Error("encode() must be implemented");
  }

  /**
   * Decode message from image
   * @param {ImageData} imageData - Canvas ImageData object
   * @param {string} key - Decryption key
   * @returns {string} Decoded message
   */
  decode(imageData, key) {
    throw new Error("decode() must be implemented");
  }

  /**
   * Calculate maximum message capacity for this strategy
   * @param {number} width - Image width
   * @param {number} height - Image height
   * @returns {number} Maximum message length in characters
   */
  getCapacity(width, height) {
    throw new Error("getCapacity() must be implemented");
  }
}
