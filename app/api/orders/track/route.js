import { NextResponse } from 'next/server';
import { getDb } from '../../../../lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const orderNumber = (searchParams.get('order_number') || '').trim();
    if (!orderNumber) {
      return NextResponse.json({ success: false, message: 'Order number is required.' }, { status: 400 });
    }

    const db = getDb();
    const order = db.prepare('SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?)').get(orderNumber);
    if (!order) {
      return NextResponse.json({ success: false, message: 'Order not found.' }, { status: 404 });
    }

    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    const tracking = db.prepare('SELECT * FROM order_tracking WHERE order_id = ? ORDER BY id ASC').all(order.id);

    return NextResponse.json({
      success: true,
      order: { ...order, status: order.order_status, items, tracking },
    });
  } catch (error) {
    console.error('[Order Track] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to track order.' }, { status: 500 });
  }
}
