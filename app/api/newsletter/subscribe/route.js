import { NextResponse } from 'next/server';
import { getDb } from '../../../../lib/db';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ success: false, message: 'Please enter a valid email address.' }, { status: 400 });
    }

    const db = getDb();
    db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (email, source) VALUES (?, ?)').run(
      email,
      String(body.source || 'website')
    );

    return NextResponse.json({
      success: true,
      message: 'Welcome to the EarthGlaze Botanical Journal! You are subscribed.',
    });
  } catch (error) {
    console.error('[Newsletter Subscribe] Error:', error);
    return NextResponse.json({ success: false, message: 'Subscription failed.' }, { status: 500 });
  }
}
