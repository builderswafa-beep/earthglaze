import { NextResponse } from 'next/server';
import { getDb } from '../../../../lib/db';
import { requireAdminRequest } from '../../../../lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const db = getDb();
    const enquiries = db.prepare('SELECT * FROM contact_enquiries ORDER BY id DESC').all();
    return NextResponse.json({ success: true, enquiries });
  } catch (error) {
    console.error('[Admin Enquiries GET] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load enquiries.' }, { status: 500 });
  }
}

export async function PUT(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const { id, status, admin_notes } = body;
    if (!id) {
      return NextResponse.json({ success: false, message: 'Enquiry ID is required.' }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare('SELECT * FROM contact_enquiries WHERE id = ?').get(Number(id));
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Enquiry not found.' }, { status: 404 });
    }

    const allowed = ['unread', 'new', 'read', 'replied', 'archived'];
    const nextStatus = status && allowed.includes(status) ? status : existing.status;
    const now = new Date().toISOString();
    const repliedAt = nextStatus === 'replied' && existing.status !== 'replied' ? now : existing.replied_at || '';

    db.prepare(`
      UPDATE contact_enquiries SET status = ?, admin_notes = ?, replied_at = ?, updated_at = ?
      WHERE id = ?
    `).run(
      nextStatus,
      admin_notes !== undefined ? String(admin_notes) : existing.admin_notes || '',
      repliedAt,
      now,
      existing.id
    );

    const updated = db.prepare('SELECT * FROM contact_enquiries WHERE id = ?').get(existing.id);
    return NextResponse.json({ success: true, enquiry: updated, message: 'Enquiry updated.' });
  } catch (error) {
    console.error('[Admin Enquiries PUT] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to update enquiry.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'Enquiry ID is required.' }, { status: 400 });
    }
    const db = getDb();
    db.prepare('DELETE FROM contact_enquiries WHERE id = ?').run(Number(id));
    return NextResponse.json({ success: true, message: 'Enquiry deleted.' });
  } catch (error) {
    console.error('[Admin Enquiries DELETE] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to delete enquiry.' }, { status: 500 });
  }
}
