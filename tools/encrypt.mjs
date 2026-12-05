// Encrypts the private GPA data for the Academic progress page.
// AES-256-GCM with a key derived from GPA_PASSWORD via PBKDF2-SHA256.
// Uses Node's WebCrypto so parameters match the browser code exactly.
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { webcrypto as crypto } from 'node:crypto';

export const ITERATIONS = 600_000;
const DEV_PASSWORD = 'demo-password-2026';

const exists = (p) => access(p).then(() => true, () => false);
const toBase64 = (bytes) => Buffer.from(bytes).toString('base64');

// Reads KEY=VALUE pairs from .env without any dependency.
async function readDotEnv(root) {
  const file = path.join(root, '.env');
  if (!(await exists(file))) return {};
  const vars = {};
  for (const line of (await readFile(file, 'utf8')).split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match) vars[match[1]] = match[2].replace(/^["']|["']$/g, '');
  }
  return vars;
}

export async function encryptProgress(data, password) {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const material = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt'],
  );
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(data)));
  return {
    v: 1,
    kdf: 'PBKDF2-SHA256',
    iterations: ITERATIONS,
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertext)),
  };
}

// Chooses the data source and password, validates them and returns the blob.
export async function buildEncryptedProgress(root) {
  const realFile = path.join(root, 'private', 'gpa.json');
  const exampleFile = path.join(root, 'private', 'gpa.example.json');
  const env = { ...(await readDotEnv(root)), ...process.env };
  const isReal = await exists(realFile);
  let password = env.GPA_PASSWORD || '';

  if (isReal) {
    if (password.length < 16) {
      throw new Error('private/gpa.json found, but GPA_PASSWORD is missing or shorter than 16 characters (set it in .env).');
    }
  } else {
    console.warn('WARNING: private/gpa.json not found — encrypting FAKE data from private/gpa.example.json.');
    if (!password) {
      password = DEV_PASSWORD;
      console.warn(`WARNING: GPA_PASSWORD not set — using development password "${DEV_PASSWORD}". Never use it for a release.`);
    }
  }

  const raw = JSON.parse(await readFile(isReal ? realFile : exampleFile, 'utf8'));
  const data = {
    scale: raw.scale ?? 4,
    semesters: (raw.semesters ?? []).map(({ n, gpa, credits }) => ({ n, gpa, credits })),
  };
  if (!data.semesters.length || !data.semesters.every((s) => Number.isFinite(s.n) && Number.isFinite(s.gpa))) {
    throw new Error('GPA data must contain semesters with numeric "n" and "gpa".');
  }

  const blob = await encryptProgress(data, password);
  blob.source = isReal ? 'real' : 'example';
  return blob;
}
