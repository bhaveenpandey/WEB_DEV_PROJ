import { LSBEncodingStrategy } from "./strategies/LSBEncodingStrategy.js";
import { MetadataEncodingStrategy } from "./strategies/MetadataEncodingStrategy.js";
import { ImageProcessor } from "./services/ImageProcessor.js";
import { CryptoService } from "./services/CryptoService.js";

/**
 * Main Application Class
 * Now supports custom user-provided encryption keys
 */
class PixelPassApp {
  constructor() {
    this.strategies = {
      lsb: new LSBEncodingStrategy(),
      metadata: new MetadataEncodingStrategy(),
    };

    this.currentStrategy = this.strategies.lsb;
    this.coverImageData = null;
    this.encryptedImageData = null;

    this.initializeEventListeners();
  }

  initializeEventListeners() {
    // Tab switching
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", (e) =>
        this.switchTab(e.target.dataset.tab),
      );
    });

    // Strategy selection
    document.querySelectorAll('input[name="strategy"]').forEach((radio) => {
      radio.addEventListener("change", (e) => {
        this.currentStrategy = this.strategies[e.target.value];
      });
    });

    // File inputs
    document.getElementById("cover-image").addEventListener("change", (e) => {
      this.handleCoverImageUpload(e.target.files[0]);
    });

    document
      .getElementById("encrypted-image")
      .addEventListener("change", (e) => {
        this.handleEncryptedImageUpload(e.target.files[0]);
      });

    // Message input - character counter
    const messageInput = document.getElementById("secret-message");
    messageInput.addEventListener("input", (e) => {
      document.querySelector(".char-count").textContent =
        `${e.target.value.length} characters`;
    });

    // Encryption key input - show strength indicator
    const encryptionKeyInput = document.getElementById("encryption-key");
    encryptionKeyInput.addEventListener("input", (e) => {
      this.showKeyStrength(e.target.value);
    });

    // Encrypt button
    document.getElementById("encrypt-btn").addEventListener("click", () => {
      this.encryptMessage();
    });

    // Decrypt button
    document.getElementById("decrypt-btn").addEventListener("click", () => {
      this.decryptMessage();
    });

    // Copy message button
    const copyMessageBtn = document.getElementById("copy-message");
    if (copyMessageBtn) {
      copyMessageBtn.addEventListener("click", () => {
        const message =
          document.getElementById("decrypted-message").textContent;
        this.copyToClipboard(message, "Message copied!");
      });
    }
  }

  switchTab(tab) {
    // Update tab buttons
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tab);
    });

    // Update sections
    document.querySelectorAll(".section").forEach((section) => {
      section.classList.toggle("active", section.id === `${tab}-section`);
    });

    // Clear results when switching tabs
    document.getElementById("encrypt-result").style.display = "none";
    document.getElementById("decrypt-result").style.display = "none";
    document.getElementById("decrypt-error").style.display = "none";
  }

  showKeyStrength(key) {
    // Remove existing strength indicator
    const existingIndicator = document.querySelector(".key-strength");
    if (existingIndicator) {
      existingIndicator.remove();
    }

    if (key.length === 0) return;

    const keyInput = document.getElementById("encryption-key");
    const strength = this.calculateKeyStrength(key);

    const indicator = document.createElement("span");
    indicator.className = `key-strength ${strength.class}`;
    indicator.textContent = `Strength: ${strength.text}`;

    keyInput.parentNode.appendChild(indicator);
  }

  calculateKeyStrength(key) {
    if (key.length < 8) {
      return { text: "Too Short (min 8 chars)", class: "weak" };
    }

    let score = 0;
    if (key.length >= 12) score++;
    if (key.length >= 16) score++;
    if (/[a-z]/.test(key)) score++;
    if (/[A-Z]/.test(key)) score++;
    if (/[0-9]/.test(key)) score++;
    if (/[^a-zA-Z0-9]/.test(key)) score++;

    if (score <= 2) return { text: "Weak", class: "weak" };
    if (score <= 4) return { text: "Medium", class: "medium" };
    return { text: "Strong", class: "strong" };
  }

  async handleCoverImageUpload(file) {
    if (!file) return;

    try {
      document.querySelector(".file-name").textContent = file.name;

      const { imageData, canvas, width, height } =
        await ImageProcessor.loadImage(file);
      this.coverImageData = { imageData, canvas, width, height };

      // Show preview
      const preview = document.getElementById("preview-image");
      preview.src = URL.createObjectURL(file);
      preview.style.display = "block";

      // Show capacity
      const capacity = this.currentStrategy.getCapacity(width, height);
      console.log(`✅ Image loaded! Capacity: ${capacity} characters`);
    } catch (error) {
      this.showError("encrypt", error.message);
    }
  }

  async handleEncryptedImageUpload(file) {
    if (!file) return;

    try {
      document.querySelector(".file-name-decrypt").textContent = file.name;

      const { imageData, canvas } = await ImageProcessor.loadImage(file);
      this.encryptedImageData = { imageData, canvas };

      // Show preview
      const preview = document.getElementById("decrypt-preview");
      preview.src = URL.createObjectURL(file);
      preview.style.display = "block";

      console.log("✅ Encrypted image loaded!");
    } catch (error) {
      this.showError("decrypt", error.message);
    }
  }

  async encryptMessage() {
    // Get inputs
    const message = document.getElementById("secret-message").value.trim();
    const customKey = document.getElementById("encryption-key").value.trim();

    // Validation
    if (!message) {
      alert("❌ Please enter a secret message");
      return;
    }

    if (!this.coverImageData) {
      alert("❌ Please upload a cover image");
      return;
    }

    if (!customKey) {
      alert("❌ Please enter an encryption key");
      return;
    }

    if (customKey.length < 8) {
      alert("❌ Encryption key must be at least 8 characters long");
      return;
    }

    try {
      // Show loading state
      const encryptBtn = document.getElementById("encrypt-btn");
      encryptBtn.disabled = true;
      encryptBtn.textContent = "🔄 Encrypting...";

      // Check capacity
      const capacity = this.currentStrategy.getCapacity(
        this.coverImageData.width,
        this.coverImageData.height,
      );

      if (message.length > capacity) {
        throw new Error(
          `Message too long! Maximum ${capacity} characters for this image.`,
        );
      }

      // Encode message with user's custom key
      const encodedImageData = this.currentStrategy.encode(
        this.coverImageData.imageData,
        message,
        customKey,
      );

      // Convert to blob and download
      const blob = await ImageProcessor.imageDataToBlob(
        this.coverImageData.canvas,
        encodedImageData,
      );

      const timestamp = new Date().getTime();
      ImageProcessor.downloadBlob(blob, `pixelpass_encrypted_${timestamp}.png`);

      // Show success result
      document.getElementById("encrypt-result").style.display = "block";

      console.log("✅ Encryption successful!");
    } catch (error) {
      this.showError("encrypt", error.message);
    } finally {
      // Reset button
      const encryptBtn = document.getElementById("encrypt-btn");
      encryptBtn.disabled = false;
      encryptBtn.textContent = "🔐 Encrypt & Download";
    }
  }

  async decryptMessage() {
    const key = document.getElementById("decryption-key").value.trim();

    if (!key) {
      alert("❌ Please enter the decryption key");
      return;
    }

    if (!this.encryptedImageData) {
      alert("❌ Please upload an encrypted image");
      return;
    }

    try {
      // Show loading state
      const decryptBtn = document.getElementById("decrypt-btn");
      decryptBtn.disabled = true;
      decryptBtn.textContent = "🔄 Decrypting...";

      // Hide previous results
      document.getElementById("decrypt-result").style.display = "none";
      document.getElementById("decrypt-error").style.display = "none";

      // Decode message
      const message = this.currentStrategy.decode(
        this.encryptedImageData.imageData,
        key,
      );

      // Show result
      document.getElementById("decrypted-message").textContent = message;
      document.getElementById("decrypt-result").style.display = "block";

      console.log("✅ Decryption successful!");
    } catch (error) {
      document.getElementById("error-text").textContent = error.message;
      document.getElementById("decrypt-error").style.display = "block";
      console.error("❌ Decryption failed:", error.message);
    } finally {
      // Reset button
      const decryptBtn = document.getElementById("decrypt-btn");
      decryptBtn.disabled = false;
      decryptBtn.textContent = "🔓 Decrypt Message";
    }
  }

  showError(section, message) {
    alert(
      `❌ ${section.charAt(0).toUpperCase() + section.slice(1)} Error: ${message}`,
    );
    console.error(`Error in ${section}:`, message);
  }

  copyToClipboard(text, successMessage) {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        alert(successMessage);
      })
      .catch(() => {
        alert("❌ Failed to copy to clipboard");
      });
  }
}

// Initialize app when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  new PixelPassApp();
  console.log("🔐 PixelPass initialized!");
});
