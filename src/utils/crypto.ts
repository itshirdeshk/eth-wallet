import { Buffer } from "buffer";

if (typeof globalThis.Buffer === "undefined") {
  (globalThis as typeof globalThis & { Buffer: typeof Buffer }).Buffer = Buffer;
}

const PBKDF2_ITERATIONS = 210_000;
const ENCODER = new TextEncoder();
const DECODER = new TextDecoder();

const atobShim = globalThis.atob ?? ((input: string) => Buffer.from(input, "base64").toString("binary"));
const btoaShim = globalThis.btoa ?? ((input: string) => Buffer.from(input, "binary").toString("base64"));

function getCrypto() {
  const runtimeCrypto = globalThis.crypto ?? (globalThis as unknown as { webcrypto?: Crypto }).webcrypto;
  if (!runtimeCrypto) {
    throw new Error("Web Crypto API is not available in this environment");
  }

  if (!runtimeCrypto.subtle) {
    throw new Error("SubtleCrypto is not available");
  }

  return runtimeCrypto.subtle;
}

async function deriveKey(password: string, salt: Uint8Array) {
  const subtle = getCrypto();
  const saltBuffer = salt.buffer.slice(salt.byteOffset, salt.byteOffset + salt.byteLength) as ArrayBuffer;
  const baseKey = await subtle.importKey(
    "raw",
    ENCODER.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return subtle.deriveKey(
    {
      name: "PBKDF2",
      hash: "SHA-256",
  salt: saltBuffer,
      iterations: PBKDF2_ITERATIONS,
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

function randomBytes(length: number) {
  const bytes = new Uint8Array(length);
  (globalThis.crypto ?? (globalThis as unknown as { webcrypto: Crypto }).webcrypto).getRandomValues(bytes);
  return bytes;
}

function toBase64(buffer: ArrayBuffer | Uint8Array) {
  const arr = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < arr.byteLength; i += 1) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoaShim(binary);
}

function fromBase64(base64: string) {
  const binary = atobShim(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export interface EncryptedPayload {
  version: number;
  salt: string;
  iv: string;
  data: string;
}

export async function encryptText(password: string, plaintext: string) {
  const subtle = getCrypto();
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = await deriveKey(password, salt);
  const ciphertext = await subtle.encrypt({ name: "AES-GCM", iv }, key, ENCODER.encode(plaintext));

  const payload: EncryptedPayload = {
    version: 1,
    salt: toBase64(salt),
    iv: toBase64(iv),
    data: toBase64(ciphertext),
  };

  return JSON.stringify(payload);
}

export async function decryptText(password: string, payload: string) {
  const subtle = getCrypto();
  const parsed = JSON.parse(payload) as EncryptedPayload;

  if (parsed.version !== 1) {
    throw new Error("Unsupported payload version");
  }

  const salt = fromBase64(parsed.salt);
  const iv = fromBase64(parsed.iv);
  const data = fromBase64(parsed.data);

  const key = await deriveKey(password, salt);
  const decrypted = await subtle.decrypt({ name: "AES-GCM", iv }, key, data);

  return DECODER.decode(decrypted);
}
