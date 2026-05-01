import { EncodingStrategy } from "./EncodingStrategy.js";

/**
 * LSB (Least Significant Bit) Encoding Strategy
 * Hides data in the least significant bits of pixel values
 */
export class LSBEncodingStrategy extends EncodingStrategy {
  constructor() {
    super();
    this.MAGIC_NUMBER = "PXP"; // To verify valid encoded image
    this.DELIMITER = "|||END|||";
  }

  /**
   * XOR cipher for basic encryption
   */
  _xorCipher(text, key) {
    let result = "";
    for (let i = 0; i < text.length; i++) {
      result += String.fromCharCode(
        text.charCodeAt(i) ^ key.charCodeAt(i % key.length),
      );
    }
    return result;
  }

  /**
   * Convert string to binary
   */
  _stringToBinary(str) {
    return str
      .split("")
      .map((char) => {
        return char.charCodeAt(0).toString(2).padStart(8, "0");
      })
      .join("");
  }

  /**
   * Convert binary to string
   */
  _binaryToString(binary) {
    const bytes = binary.match(/.{1,8}/g);
    return bytes.map((byte) => String.fromCharCode(parseInt(byte, 2))).join("");
  }

  encode(imageData, message, key) {
    // Encrypt message
    const encryptedMessage = this._xorCipher(message, key);
    const fullMessage = this.MAGIC_NUMBER + encryptedMessage + this.DELIMITER;
    const binary = this._stringToBinary(fullMessage);

    // Check capacity
    const maxBits = imageData.data.length;
    if (binary.length > maxBits) {
      throw new Error(
        `Message too long. Maximum ${Math.floor(maxBits / 8)} characters.`,
      );
    }

    // Clone imageData
    const newImageData = new ImageData(
      new Uint8ClampedArray(imageData.data),
      imageData.width,
      imageData.height,
    );

    // Encode binary into LSBs
    for (let i = 0; i < binary.length; i++) {
      const bit = parseInt(binary[i]);
      // Modify LSB of pixel value
      newImageData.data[i] = (newImageData.data[i] & 0xfe) | bit;
    }

    return newImageData;
  }

  decode(imageData, key) {
    let binary = "";

    // Extract bits from LSBs
    for (let i = 0; i < imageData.data.length; i++) {
      binary += (imageData.data[i] & 1).toString();

      // Check for delimiter every 8 bits
      if (binary.length % 8 === 0) {
        const text = this._binaryToString(binary);
        if (text.includes(this.DELIMITER)) {
          binary = binary.substring(0, binary.length - (binary.length % 8));
          break;
        }
      }
    }

    const extracted = this._binaryToString(binary);

    // Verify magic number
    if (!extracted.startsWith(this.MAGIC_NUMBER)) {
      throw new Error("No hidden message found or corrupted data");
    }

    // Extract and decrypt message
    const endIndex = extracted.indexOf(this.DELIMITER);
    if (endIndex === -1) {
      throw new Error("Message delimiter not found");
    }

    const encryptedMessage = extracted.substring(
      this.MAGIC_NUMBER.length,
      endIndex,
    );

    try {
      const decryptedMessage = this._xorCipher(encryptedMessage, key);
      return decryptedMessage;
    } catch (error) {
      throw new Error("Invalid decryption key");
    }
  }

  getCapacity(width, height) {
    const totalPixels = width * height * 4; // RGBA
    const overhead = (this.MAGIC_NUMBER + this.DELIMITER).length;
    return Math.floor(totalPixels / 8) - overhead - 10; // Safety margin
  }
}
