import { NextResponse } from 'next/server';
import { getDb } from '../../../../lib/db';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const phone = String(body.phone || '').trim();
    const subject = String(body.subject || 'General Enquiry').trim();
    const message = String(body.message || '').trim();

    if (!name || !email || !message) {
      return NextResponse.json(
        { success: false, message: 'Please provide your name, email, and message.' },
        { status: 400 }
      );
    }

    const db = getDb();
    const result = db
      .prepare('INSERT INTO contact_enquiries (name, email, phone, subject, message, status) VALUES (?, ?, ?, ?, ?, ?)')
      .run(name, email, phone, subject, message, 'unread');

    return NextResponse.json({
      success: true,
      id: result.lastInsertRowid,
      message: 'Thank you for reaching out! Our botanical team will respond to your query shortly.',
    });
  } catch (e) {
    console.error('[Contact Submit] Error:', e);
    return NextResponse.json({ success: false, message: 'Submission error' }, { status: 500 });
  }
}
