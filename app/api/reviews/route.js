import { NextResponse } from 'next/server';
import { getDb } from '../../../lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('product_id');
    const db = getDb();
    const rows = productId
      ? db
          .prepare("SELECT r.*, p.name as product_name FROM reviews r LEFT JOIN products p ON (p.id = r.product_id OR p.slug = r.product_id) WHERE r.status = 'approved' AND r.product_id = ? ORDER BY r.display_order ASC, r.id DESC")
          .all(String(productId))
      : db
          .prepare("SELECT r.*, p.name as product_name FROM reviews r LEFT JOIN products p ON (p.id = r.product_id OR p.slug = r.product_id) WHERE r.status = 'approved' ORDER BY r.display_order ASC, r.id DESC")
          .all();

    return NextResponse.json({ success: true, reviews: rows });
  } catch (error) {
    console.error('[Public Reviews GET] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load reviews.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const customerName = String(body.customer_name || '').trim();
    const reviewText = String(body.review_text || '').trim();
    const productId = String(body.product_id || 'manjistha-soap').trim();
    const rating = Math.min(5, Math.max(1, parseInt(body.rating ?? 5, 10) || 5));

    if (!customerName || !reviewText) {
      return NextResponse.json({ success: false, message: 'Name and review comment are required.' }, { status: 400 });
    }

    const db = getDb();
    let verifiedBuyer = 0;
    let orderId = null;
    if (body.order_number) {
      const ord = db.prepare('SELECT id FROM orders WHERE order_number = ?').get(String(body.order_number).trim());
      if (ord) {
        verifiedBuyer = 1;
        orderId = ord.id;
      }
    }

    db.prepare(`
      INSERT INTO reviews (product_id, customer_name, rating, review_text, verified_buyer, status, order_id, is_featured)
      VALUES (?, ?, ?, ?, ?, 'pending', ?, 0)
    `).run(productId, customerName, rating, reviewText, verifiedBuyer, orderId);

    return NextResponse.json({
      success: true,
      message: 'Thank you! Your review has been submitted for moderation.',
    });
  } catch (error) {
    console.error('[Public Reviews POST] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to submit review.' }, { status: 500 });
  }
}
