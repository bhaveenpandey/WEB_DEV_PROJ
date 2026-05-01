import { LSBEncodingStrategy } from "../js/strategies/LSBEncodingStrategy.js";
import { MetadataEncodingStrategy } from "../js/strategies/MetadataEncodingStrategy.js";

/**
 * Unit Tests for Encoding Strategies
 * Run these in browser console or with a test framework
 */

class TestRunner {
  constructor() {
    this.tests = [];
    this.passed = 0;
    this.failed = 0;
  }

  test(name, fn) {
    this.tests.push({ name, fn });
  }

  async run() {
    console.log("🧪 Running PixelPass Tests...\n");

    for (const test of this.tests) {
      try {
        await test.fn();
        console.log(`✅ ${test.name}`);
        this.passed++;
      } catch (error) {
        console.error(`❌ ${test.name}`);
        console.error(`   ${error.message}`);
        this.failed++;
      }
    }

    console.log(`\n📊 Results: ${this.passed} passed, ${this.failed} failed`);
  }
}

// Helper: Create test ImageData
function createTestImageData(width = 100, height = 100) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // Fill with random pixels
  for (let i = 0; i < width; i++) {
    for (let j = 0; j < height; j++) {
      ctx.fillStyle = `rgb(${Math.random() * 255},${Math.random() * 255},${Math.random() * 255})`;
      ctx.fillRect(i, j, 1, 1);
    }
  }

  return {
    imageData: ctx.getImageData(0, 0, width, height),
    canvas,
  };
}

// Run tests
const runner = new TestRunner();

// Test 1: LSB Encode/Decode
runner.test("LSB: Encode and decode simple message", () => {
  const strategy = new LSBEncodingStrategy();
  const { imageData } = createTestImageData();
  const message = "Hello, PixelPass!";
  const key = "testkey123";

  const encoded = strategy.encode(imageData, message, key);
  const decoded = strategy.decode(encoded, key);

  if (decoded !== message) {
    throw new Error(`Expected "${message}", got "${decoded}"`);
  }
});

// Test 2: LSB with special characters
runner.test("LSB: Handle special characters", () => {
  const strategy = new LSBEncodingStrategy();
  const { imageData } = createTestImageData();
  const message = "🔐 Test with émojis and spëcial chârs! @#$%^&*()";
  const key = "complex_key_!@#";

  const encoded = strategy.encode(imageData, message, key);
  const decoded = strategy.decode(encoded, key);

  if (decoded !== message) {
    throw new Error("Special characters not preserved");
  }
});

// Test 3: Metadata Encode/Decode
runner.test("Metadata: Encode and decode message", () => {
  const strategy = new MetadataEncodingStrategy();
  const { imageData } = createTestImageData();
  const message = "Metadata test message";
  const key = "metakey456";

  const encoded = strategy.encode(imageData, message, key);
  const decoded = strategy.decode(encoded, key);

  if (decoded !== message) {
    throw new Error(`Expected "${message}", got "${decoded}"`);
  }
});

// Test 4: Wrong key fails
runner.test("LSB: Wrong key should fail", () => {
  const strategy = new LSBEncodingStrategy();
  const { imageData } = createTestImageData();
  const message = "Secret message";
  const correctKey = "correctkey";
  const wrongKey = "wrongkey";

  const encoded = strategy.encode(imageData, message, correctKey);
  const decoded = strategy.decode(encoded, wrongKey);

  if (decoded === message) {
    throw new Error("Wrong key should not decode correctly");
  }
});

// Test 5: Capacity check
runner.test("LSB: Respect capacity limits", () => {
  const strategy = new LSBEncodingStrategy();
  const { imageData } = createTestImageData(10, 10); // Small image
  const capacity = strategy.getCapacity(10, 10);
  const longMessage = "a".repeat(capacity + 100);
  const key = "testkey";

  try {
    strategy.encode(imageData, longMessage, key);
    throw new Error("Should have thrown capacity error");
  } catch (error) {
    if (!error.message.includes("too long")) {
      throw error;
    }
  }
});

// Test 6: Empty message
runner.test("LSB: Handle empty message", () => {
  const strategy = new LSBEncodingStrategy();
  const { imageData } = createTestImageData();
  const message = "";
  const key = "testkey";

  const encoded = strategy.encode(imageData, message, key);
  const decoded = strategy.decode(encoded, key);

  if (decoded !== message) {
    throw new Error("Empty message not handled correctly");
  }
});

// Test 7: Long message
runner.test("LSB: Handle long message", () => {
  const strategy = new LSBEncodingStrategy();
  const { imageData } = createTestImageData(200, 200); // Larger image
  const message =
    "Lorem ipsum dolor sit amet, consectetur adipiscing elit. ".repeat(10);
  const key = "longmessagekey";

  const encoded = strategy.encode(imageData, message, key);
  const decoded = strategy.decode(encoded, key);

  if (decoded !== message) {
    throw new Error("Long message not preserved");
  }
});

// Test 8: Image integrity
runner.test("LSB: Image should look similar after encoding", () => {
  const strategy = new LSBEncodingStrategy();
  const { imageData } = createTestImageData();
  const message = "Test message";
  const key = "testkey";

  const original = new Uint8ClampedArray(imageData.data);
  const encoded = strategy.encode(imageData, message, key);

  // Calculate difference (should be minimal - only LSB changes)
  let totalDiff = 0;
  for (let i = 0; i < original.length; i++) {
    totalDiff += Math.abs(original[i] - encoded.data[i]);
  }

  const avgDiff = totalDiff / original.length;

  if (avgDiff > 0.5) {
    // Average change should be tiny
    throw new Error(`Image changed too much: ${avgDiff}`);
  }
});

// Run all tests
runner.run();
