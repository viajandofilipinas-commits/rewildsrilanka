import express from 'express';
import { getDb } from '../config/db.js';
import { createAuthToken, requireAdmin, verifyPassword } from '../middleware/auth.js';

const router = express.Router();

router.post('/login', (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const db = getDb();
    const admin = db.prepare('SELECT * FROM admin_users WHERE email = ?').get(email);
    if (!admin || !verifyPassword(password, admin.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = createAuthToken(admin);
    return res.json({
      token,
      admin: {
        id: String(admin.id),
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/me', requireAdmin, (req, res) => {
  return res.json({ admin: req.admin });
});

export default router;
