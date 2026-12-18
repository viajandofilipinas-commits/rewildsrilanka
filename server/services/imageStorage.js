import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getUploadsDir } from '../middleware/upload.js';

const extensionByMimeType = new Map([
  ['image/jpeg', '.jpg'],
  ['image/jpg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);

let r2Client;

function getStorageMode() {
  const mode = (process.env.IMAGE_STORAGE || 'local').trim().toLowerCase();
  if (mode !== 'local' && mode !== 'r2') {
    throw new Error('IMAGE_STORAGE must be set to either "local" or "r2".');
  }
  return mode;
}

function getR2Configuration() {
  const requiredValues = {
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID?.trim(),
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID?.trim(),
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY?.trim(),
    R2_BUCKET_NAME: process.env.R2_BUCKET_NAME?.trim(),
    R2_PUBLIC_BASE_URL: process.env.R2_PUBLIC_BASE_URL?.trim(),
  };
  const missing = Object.entries(requiredValues)
    .filter(([, value]) => !value)
    .map(([name]) => name);

  if (missing.length > 0) {
    throw new Error(`R2 image storage is missing configuration: ${missing.join(', ')}`);
  }

  const publicBaseUrl = new URL(requiredValues.R2_PUBLIC_BASE_URL);
  if (publicBaseUrl.protocol !== 'https:') {
    throw new Error('R2_PUBLIC_BASE_URL must use HTTPS.');
  }

  return {
    accountId: requiredValues.R2_ACCOUNT_ID,
    accessKeyId: requiredValues.R2_ACCESS_KEY_ID,
    secretAccessKey: requiredValues.R2_SECRET_ACCESS_KEY,
    bucketName: requiredValues.R2_BUCKET_NAME,
    publicBaseUrl: publicBaseUrl.href.replace(/\/+$/, ''),
  };
}

export function validateImageStorageConfig() {
  if (getStorageMode() === 'r2') {
    getR2Configuration();
  }
}

export async function storeUploadedImage(file) {
  if (!file?.buffer || !file?.mimetype) {
    throw new Error('The uploaded image is missing its file data or content type.');
  }

  const extension = extensionByMimeType.get(file.mimetype);
  if (!extension) {
    throw new Error('Only JPG, PNG, WebP, or GIF image files are allowed.');
  }

  const mode = getStorageMode();
  if (mode === 'local') {
    const filename = `${randomUUID()}${extension}`;
    const uploadsDir = getUploadsDir();
    await mkdir(uploadsDir, { recursive: true });
    await writeFile(path.join(uploadsDir, filename), file.buffer, { flag: 'wx' });
    return `/uploads/${filename}`;
  }
  const config = getR2Configuration();
  r2Client ||= new S3Client({
    region: 'auto',
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });

  const key = `images/${randomUUID()}${extension}`;
  await r2Client.send(
    new PutObjectCommand({
      Bucket: config.bucketName,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
      CacheControl: 'public, max-age=31536000, immutable',
    })
  );
  return `${config.publicBaseUrl}/${key}`;
}
