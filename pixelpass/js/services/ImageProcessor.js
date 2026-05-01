/**
 * ImageProcessor - Handles image loading and processing
 * Single Responsibility Principle: Only handles image operations
 */
export class ImageProcessor {
  /**
   * Load image file and convert to ImageData
   */
  static async loadImage(file) {
    return new Promise((resolve, reject) => {
      if (!file.type.match("image/png") && !file.type.match("image/webp")) {
        reject(new Error("Please use PNG or WebP images"));
        return;
      }

      const reader = new FileReader();

      reader.onload = (e) => {
        const img = new Image();

        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;

          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0);

          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

          resolve({
            imageData,
            canvas,
            width: img.width,
            height: img.height,
          });
        };

        img.onerror = () => reject(new Error("Failed to load image"));
        img.src = e.target.result;
      };

      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(file);
    });
  }

  /**
   * Convert ImageData to downloadable blob
   */
  static imageDataToBlob(canvas, imageData) {
    return new Promise((resolve, reject) => {
      const ctx = canvas.getContext("2d");
      ctx.putImageData(imageData, 0, 0);

      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Failed to create image"));
        }
      }, "image/png");
    });
  }

  /**
   * Trigger download of blob
   */
  static downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}
