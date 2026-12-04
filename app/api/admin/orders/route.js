import { NextResponse } from 'next/server';
import { getDb } from '../../../../lib/db';
import { requireAdminRequest } from '../../../../lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const db = getDb();
    const orders = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
    const itemStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
    const trackStmt = db.prepare('SELECT * FROM order_tracking WHERE order_id = ? ORDER BY id ASC');

    const enriched = orders.map((o) => ({
      ...o,
      status: o.order_status,
      items: itemStmt.all(o.id),
      tracking: trackStmt.all(o.id),
    }));

    return NextResponse.json({ success: true, orders: enriched });
  } catch (error) {
    console.error('[Admin Orders GET] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load orders.' }, { status: 500 });
  }
}

export async function PUT(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const { id, status, order_status, payment_status, tracking_number, delivery_notes, shipping_address } = body;
    if (!id) {
      return NextResponse.json({ success: false, message: 'Order ID is required.' }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare('SELECT * FROM orders WHERE id = ? OR order_number = ?').get(String(id), String(id));
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Order not found.' }, { status: 404 });
    }

    const nextStatus = status || order_status || existing.order_status;
    const nextPayment = payment_status || existing.payment_status;
    const nextTracking = tracking_number !== undefined ? tracking_number : existing.tracking_number;
    const nextNotes = delivery_notes !== undefined ? delivery_notes : existing.delivery_notes;
    const nextAddress = shipping_address !== undefined ? shipping_address : existing.shipping_address;
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE orders SET
        order_status = ?, payment_status = ?, tracking_number = ?,
        delivery_notes = ?, shipping_address = ?, updated_at = ?
      WHERE id = ?
    `).run(nextStatus, nextPayment, nextTracking, nextNotes, nextAddress, now, existing.id);

    if (nextStatus !== existing.order_status) {
      db.prepare(`
        INSERT INTO order_tracking (order_id, stage, title, status_time, is_completed)
        VALUES (?, ?, ?, ?, 1)
      `).run(existing.id, nextStatus, `Order marked as ${nextStatus}`, now);
    }

    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(existing.id);
    return NextResponse.json({
      success: true,
      order: { ...updated, status: updated.order_status },
      message: 'Order updated successfully.',
    });
  } catch (error) {
    console.error('[Admin Orders PUT] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to update order.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'Order ID is required.' }, { status: 400 });
    }
    const db = getDb();
    db.prepare('DELETE FROM orders WHERE id = ? OR order_number = ?').run(String(id), String(id));
    return NextResponse.json({ success: true, message: 'Order deleted successfully.' });
  } catch (error) {
    console.error('[Admin Orders DELETE] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to delete order.' }, { status: 500 });
  }
}
