import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getDb } from '../../../../lib/db';
import { requireAdminRequest } from '../../../../lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const db = getDb();
    const customers = db
      .prepare(`
        SELECT
          u.id, u.name, u.email, u.phone, u.role, u.address, u.city, u.state, u.pincode, u.created_at,
          COUNT(o.id) as orders_count,
          COALESCE(SUM(CASE WHEN o.order_status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) as total_spent
        FROM users u
        LEFT JOIN orders o ON (o.user_id = u.id OR LOWER(o.customer_email) = LOWER(u.email))
        GROUP BY u.id
        ORDER BY u.id DESC
      `)
      .all();

    return NextResponse.json({ success: true, customers });
  } catch (error) {
    console.error('[Admin Customers GET] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load customers.' }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    if (!name || !email) {
      return NextResponse.json({ success: false, message: 'Name and email are required.' }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(email);
    if (existing) {
      return NextResponse.json({ success: false, message: 'Customer with this email already exists.' }, { status: 400 });
    }

    const passwordHash = crypto.createHash('sha256').update(body.password || crypto.randomBytes(12).toString('hex')).digest('hex');
    const role = body.role === 'admin' ? 'admin' : 'customer';

    const result = db
      .prepare('INSERT INTO users (name, email, phone, password_hash, role, address, city, state, pincode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(name, email, String(body.phone || ''), passwordHash, role, String(body.address || ''), String(body.city || ''), String(body.state || ''), String(body.pincode || ''));

    const customer = db
      .prepare('SELECT id, name, email, phone, role, address, city, state, pincode, created_at FROM users WHERE id = ?')
      .get(result.lastInsertRowid);

    return NextResponse.json({
      success: true,
      customer: { ...customer, orders_count: 0, total_spent: 0 },
      message: 'Customer created successfully.',
    });
  } catch (error) {
    console.error('[Admin Customers POST] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to create customer.' }, { status: 500 });
  }
}

export async function PUT(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const { id, name, email, phone, role, address, city, state, pincode } = body;
    if (!id) {
      return NextResponse.json({ success: false, message: 'Customer ID is required.' }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(id));
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Customer not found.' }, { status: 404 });
    }

    db.prepare(`
      UPDATE users SET name = ?, email = ?, phone = ?, role = ?, address = ?, city = ?, state = ?, pincode = ?
      WHERE id = ?
    `).run(
      name !== undefined ? String(name).trim() : existing.name,
      email !== undefined ? String(email).trim().toLowerCase() : existing.email,
      phone !== undefined ? String(phone) : existing.phone,
      role === 'admin' || role === 'customer' ? role : existing.role,
      address !== undefined ? String(address) : existing.address,
      city !== undefined ? String(city) : existing.city,
      state !== undefined ? String(state) : existing.state,
      pincode !== undefined ? String(pincode) : existing.pincode,
      existing.id
    );

    const updated = db
      .prepare('SELECT id, name, email, phone, role, address, city, state, pincode, created_at FROM users WHERE id = ?')
      .get(existing.id);

    return NextResponse.json({ success: true, customer: updated, message: 'Customer updated.' });
  } catch (error) {
    console.error('[Admin Customers PUT] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to update customer.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'Customer ID is required.' }, { status: 400 });
    }
    const db = getDb();
    const target = db.prepare('SELECT id, role FROM users WHERE id = ?').get(Number(id));
    if (target && target.role === 'admin') {
      return NextResponse.json({ success: false, message: 'Cannot delete administrator account.' }, { status: 400 });
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(Number(id));
    return NextResponse.json({ success: true, message: 'Customer deleted successfully.' });
  } catch (error) {
    console.error('[Admin Customers DELETE] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to delete customer.' }, { status: 500 });
  }
}
