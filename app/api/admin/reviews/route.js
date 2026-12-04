import { NextResponse } from 'next/server';
import { getDb } from '../../../../lib/db';
import { requireAdminRequest } from '../../../../lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const db = getDb();
    const reviews = db
      .prepare(`
        SELECT r.*, p.name as product_name
        FROM reviews r
        LEFT JOIN products p ON (p.id = r.product_id OR p.slug = r.product_id)
        ORDER BY r.display_order ASC, r.id DESC
      `)
      .all();
    return NextResponse.json({ success: true, reviews });
  } catch (error) {
    console.error('[Admin Reviews GET] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load reviews.' }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const customerName = String(body.customer_name || '').trim();
    const reviewText = String(body.review_text || '').trim();
    const productId = String(body.product_id || 'manjistha-soap').trim();
    const rating = Math.min(5, Math.max(1, parseInt(body.rating ?? 5, 10) || 5));
    if (!customerName || !reviewText) {
      return NextResponse.json({ success: false, message: 'Customer name and review text are required.' }, { status: 400 });
    }

    const db = getDb();
    let verifiedBuyer = body.verified_buyer ? 1 : 0;
    let orderId = body.order_id ? Number(body.order_id) : null;
    if (orderId) {
      const ord = db.prepare('SELECT id FROM orders WHERE id = ?').get(orderId);
      if (ord) verifiedBuyer = 1;
    }

    const result = db
      .prepare(`
        INSERT INTO reviews (product_id, customer_name, rating, review_text, verified_buyer, status, order_id, display_order, is_featured)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        productId,
        customerName,
        rating,
        reviewText,
        verifiedBuyer,
        ['approved', 'pending', 'hidden'].includes(body.status) ? body.status : 'approved',
        orderId,
        Number(body.display_order || 0),
        body.is_featured === false ? 0 : 1
      );

    const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(result.lastInsertRowid);
    return NextResponse.json({ success: true, review, message: 'Review added.' });
  } catch (error) {
    console.error('[Admin Reviews POST] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to create review.' }, { status: 500 });
  }
}

export async function PUT(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const { id } = body;
    if (!id) {
      return NextResponse.json({ success: false, message: 'Review ID is required.' }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare('SELECT * FROM reviews WHERE id = ?').get(Number(id));
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Review not found.' }, { status: 404 });
    }

    db.prepare(`
      UPDATE reviews SET
        product_id = ?, customer_name = ?, rating = ?, review_text = ?,
        verified_buyer = ?, status = ?, display_order = ?, is_featured = ?
      WHERE id = ?
    `).run(
      body.product_id !== undefined ? String(body.product_id) : existing.product_id,
      body.customer_name !== undefined ? String(body.customer_name).trim() : existing.customer_name,
      body.rating !== undefined ? Math.min(5, Math.max(1, parseInt(body.rating, 10) || 5)) : existing.rating,
      body.review_text !== undefined ? String(body.review_text).trim() : existing.review_text,
      body.verified_buyer !== undefined ? (body.verified_buyer ? 1 : 0) : existing.verified_buyer,
      ['approved', 'pending', 'hidden'].includes(body.status) ? body.status : existing.status,
      body.display_order !== undefined ? Number(body.display_order) : existing.display_order,
      body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : existing.is_featured,
      existing.id
    );

    const updated = db.prepare('SELECT * FROM reviews WHERE id = ?').get(existing.id);
    return NextResponse.json({ success: true, review: updated, message: 'Review updated.' });
  } catch (error) {
    console.error('[Admin Reviews PUT] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to update review.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'Review ID is required.' }, { status: 400 });
    }
    const db = getDb();
    db.prepare('DELETE FROM reviews WHERE id = ?').run(Number(id));
    return NextResponse.json({ success: true, message: 'Review deleted.' });
  } catch (error) {
    console.error('[Admin Reviews DELETE] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to delete review.' }, { status: 500 });
  }
}
