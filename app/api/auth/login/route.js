import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getDb } from '../../../../lib/db';
import { getAdminEmail, verifyAdminCredentials, createAdminToken } from '../../../../lib/serverAuth';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = (body.email || '').trim().toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return NextResponse.json({ success: false, message: 'Email and password are required.' }, { status: 400 });
    }

    const adminEmail = getAdminEmail();
    if (email === adminEmail) {
      if (!verifyAdminCredentials(email, password)) {
        return NextResponse.json({ success: false, message: 'Invalid administrator email or password.' }, { status: 401 });
      }
      const token = createAdminToken(adminEmail);
      return NextResponse.json({
        success: true,
        token,
        user: { id: 1, name: 'EarthGlaze Admin', email: adminEmail, role: 'admin' },
        message: 'Welcome back, Administrator!',
      });
    }

    const db = getDb();
    const existing = db.prepare('SELECT id, name, email, phone, role, password_hash FROM users WHERE LOWER(email) = ?').get(email);
    if (existing) {
      if (existing.role === 'admin') {
        return NextResponse.json({ success: false, message: 'Invalid administrator credentials.' }, { status: 401 });
      }
      const hash = crypto.createHash('sha256').update(password).digest('hex');
      if (existing.password_hash && existing.password_hash !== hash && existing.password_hash !== password) {
        return NextResponse.json({ success: false, message: 'Invalid email or password.' }, { status: 401 });
      }
      return NextResponse.json({
        success: true,
        token: 'earthglaze_user_token_' + existing.id + '_' + Date.now(),
        user: {
          id: existing.id,
          name: existing.name,
          email: existing.email,
          phone: existing.phone || '',
          role: 'customer',
        },
        message: 'Signed in successfully!',
      });
    }

    return NextResponse.json({ success: false, message: 'No account found with that email. Please register first.' }, { status: 401 });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Invalid request payload.' }, { status: 400 });
  }
}
