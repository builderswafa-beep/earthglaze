import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getDb } from '../../../../lib/db';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const name = (body.name || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    const phone = (body.phone || '').trim();

    if (!email || !email.includes('@')) {
      return NextResponse.json({ success: false, message: 'Please provide a valid email address.' }, { status: 400 });
    }
    if (!name) {
      return NextResponse.json({ success: false, message: 'Please provide your full name.' }, { status: 400 });
    }
    if (!password || password.length < 6) {
      return NextResponse.json({ success: false, message: 'Password must be at least 6 characters long.' }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(email);
    if (existing) {
      return NextResponse.json({ success: false, message: 'An account with this email already exists.' }, { status: 409 });
    }

    const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
    const result = db
      .prepare('INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)')
      .run(name, email, phone, passwordHash, 'customer');

    const newUser = db
      .prepare('SELECT id, name, email, phone, role FROM users WHERE id = ?')
      .get(result.lastInsertRowid);

    return NextResponse.json({
      success: true,
      token: 'earthglaze_user_token_' + newUser.id + '_' + Date.now(),
      user: newUser,
      message: 'Account created successfully! Welcome to EarthGlaze.',
    });
  } catch (error) {
    console.error('[Register] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to process registration request.' }, { status: 500 });
  }
}
