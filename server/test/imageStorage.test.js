import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { storeUploadedImage, validateImageStorageConfig } from '../services/imageStorage.js';

const r2EnvironmentKeys = [
  'R2_ACCOUNT_ID',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_BUCKET_NAME',
  'R2_PUBLIC_BASE_URL',
];

function saveEnvironment(keys) {
  return new Map(keys.map((key) => [key, process.env[key]]));
}

function restoreEnvironment(saved) {
  for (const [key, value] of saved) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

test('local image storage writes the uploaded bytes and returns an uploads URL', async () => {
  const saved = saveEnvironment(['IMAGE_STORAGE', 'UPLOADS_DIR']);
  const uploadsDir = await mkdtemp(path.join(os.tmpdir(), 'rewild-image-storage-'));
  const buffer = Buffer.from('image bytes');
  process.env.IMAGE_STORAGE = 'local';
  process.env.UPLOADS_DIR = uploadsDir;

  try {
    const url = await storeUploadedImage({ buffer, mimetype: 'image/png' });
    const filename = path.basename(url);
    assert.match(url, /^\/uploads\/[0-9a-f-]+\.png$/);
    assert.deepEqual(await readFile(path.join(uploadsDir, filename)), buffer);
  } finally {
    restoreEnvironment(saved);
    await rm(uploadsDir, { recursive: true, force: true });
  }
});

test('R2 mode requires all bucket and public URL settings', () => {
  const saved = saveEnvironment(['IMAGE_STORAGE', ...r2EnvironmentKeys]);
  process.env.IMAGE_STORAGE = 'r2';
  for (const key of r2EnvironmentKeys) delete process.env[key];

  try {
    assert.throws(
      () => validateImageStorageConfig(),
      /R2 image storage is missing configuration/
    );
  } finally {
    restoreEnvironment(saved);
  }
});
