import assert from 'node:assert/strict';
import test from 'node:test';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { seedInitialData } from '../config/seed.js';
import { validateAuthConfig } from '../middleware/auth.js';

function saveEnvironment(keys) {
  return new Map(keys.map((key) => [key, process.env[key]]));
}

function restoreEnvironment(saved) {
  for (const [key, value] of saved) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

test('production requires a strong auth secret', () => {
  const saved = saveEnvironment(['NODE_ENV', 'AUTH_SECRET']);
  process.env.NODE_ENV = 'production';
  process.env.AUTH_SECRET = '';

  try {
    assert.throws(() => validateAuthConfig(), /AUTH_SECRET must contain at least 32 characters/);
    process.env.AUTH_SECRET = 'a'.repeat(32);
    assert.doesNotThrow(() => validateAuthConfig());
  } finally {
    restoreEnvironment(saved);
  }
});

test('production refuses to seed an admin account without an explicit password', () => {
  const saved = saveEnvironment(['NODE_ENV', 'ADMIN_EMAIL', 'ADMIN_PASSWORD']);
  process.env.NODE_ENV = 'production';
  process.env.ADMIN_EMAIL = 'production-test@example.org';
  process.env.ADMIN_PASSWORD = '';
  connectDatabase(':memory:');

  try {
    assert.throws(
      () => seedInitialData(),
      /ADMIN_PASSWORD is required to create the production admin account/
    );
  } finally {
    disconnectDatabase();
    restoreEnvironment(saved);
  }
});
