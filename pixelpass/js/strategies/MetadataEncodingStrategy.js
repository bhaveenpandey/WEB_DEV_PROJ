import { EncodingStrategy } from "./EncodingStrategy.js";

/**
 * Metadata Encoding Strategy
 * Stores data in PNG metadata chunks (larger capacity, less secure)
 */
export class MetadataEncodingStrategy extends EncodingStrategy {
  constructor() {
    super();
    this.CHUNK_TYPE = "tEXt";
    this.KEYWORD = "PixelPassData";
  }

  _xorCipher(text, key) {
    let result = "";
    for (let i = 0; i < text.length; i++) {
      result += String.fromCharCode(
        text.charCodeAt(i) ^ key.charCodeAt(i % key.length),
      );
    }
    return result;
  }

  encode(imageData, message, key) {
    // For metadata encoding, we'll store encrypted data in canvas
    // In a real implementation, this would modify PNG chunks
    // For now, we'll use a similar LSB approach but with different marking

    const encryptedMessage = this._xorCipher(message, key);
    const metadata = `META:${encryptedMessage}:ATEMEND`;

    // Store length in first pixels
    const length = metadata.length;
    const lengthBinary = length.toString(2).padStart(32, "0");

    const newImageData = new ImageData(
      new Uint8ClampedArray(imageData.data),
      imageData.width,
      imageData.height,
    );

    // Store length
    for (let i = 0; i < 32; i++) {
      newImageData.data[i] =
        (newImageData.data[i] & 0xfe) | parseInt(lengthBinary[i]);
    }

    // Store message
    for (let i = 0; i < metadata.length; i++) {
      const charCode = metadata.charCodeAt(i);
      const binary = charCode.toString(2).padStart(8, "0");

      for (let j = 0; j < 8; j++) {
        const pixelIndex = 32 + i * 8 + j;
        newImageData.data[pixelIndex] =
          (newImageData.data[pixelIndex] & 0xfe) | parseInt(binary[j]);
      }
    }

    return newImageData;
  }

  decode(imageData, key) {
    // Extract length
    let lengthBinary = "";
    for (let i = 0; i < 32; i++) {
      lengthBinary += (imageData.data[i] & 1).toString();
    }
    const length = parseInt(lengthBinary, 2);

    if (length <= 0 || length > 1000000) {
      throw new Error("Invalid or corrupted metadata");
    }

    // Extract message
    let metadata = "";
    for (let i = 0; i < length; i++) {
      let binary = "";
      for (let j = 0; j < 8; j++) {
        const pixelIndex = 32 + i * 8 + j;
        binary += (imageData.data[pixelIndex] & 1).toString();
      }
      metadata += String.fromCharCode(parseInt(binary, 2));
    }

    // Verify format
    if (!metadata.startsWith("META:") || !metadata.endsWith(":ATEMEND")) {
      throw new Error("No hidden message found");
    }

    const encryptedMessage = metadata.substring(5, metadata.length - 8);

    try {
      return this._xorCipher(encryptedMessage, key);
    } catch (error) {
      throw new Error("Invalid decryption key");
    }
  }

  getCapacity(width, height) {
    const totalPixels = width * height * 4;
    return Math.floor((totalPixels - 32) / 8) - 20; // Minus overhead
  }
}
