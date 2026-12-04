import { NextResponse } from 'next/server';
import { getDb } from '../../../../lib/db';
import { requireAdminRequest } from '../../../../lib/serverAuth';

export const dynamic = 'force-dynamic';

function mapCouponRow(c) {
  return {
    ...c,
    type: c.discount_type === 'percentage' ? 'percent' : c.discount_type,
    value: c.discount_value,
    min_order_amount: c.min_order_value,
    uses_count: c.times_used,
    is_active: Boolean(c.is_active),
  };
}

export async function GET(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM coupons ORDER BY id DESC').all();
    return NextResponse.json({ success: true, coupons: rows.map(mapCouponRow) });
  } catch (error) {
    console.error('[Admin Coupons GET] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load coupons.' }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const code = String(body.code || '').trim().toUpperCase();
    if (!code) {
      return NextResponse.json({ success: false, message: 'Coupon code is required.' }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM coupons WHERE UPPER(code) = ?').get(code);
    if (existing) {
      return NextResponse.json({ success: false, message: 'Coupon code already exists.' }, { status: 400 });
    }

    const rawType = body.discount_type || body.type || 'percentage';
    const discountType = rawType === 'percent' ? 'percentage' : rawType;
    const discountValue = Math.max(0, Number(body.discount_value ?? body.value ?? 10));
    const minOrderValue = Math.max(0, Number(body.min_order_value ?? body.min_order_amount ?? 0));
    const usageLimit = Math.max(1, parseInt(body.usage_limit ?? 100, 10) || 100);
    const isActive = body.is_active === false ? 0 : 1;

    const result = db
      .prepare('INSERT INTO coupons (code, discount_type, discount_value, min_order_value, usage_limit, times_used, is_active) VALUES (?, ?, ?, ?, ?, 0, ?)')
      .run(code, discountType, discountValue, minOrderValue, usageLimit, isActive);

    const created = db.prepare('SELECT * FROM coupons WHERE id = ?').get(result.lastInsertRowid);
    return NextResponse.json({ success: true, coupon: mapCouponRow(created), message: 'Coupon created.' });
  } catch (error) {
    console.error('[Admin Coupons POST] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to create coupon.' }, { status: 500 });
  }
}

export async function PUT(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const { id } = body;
    if (!id) {
      return NextResponse.json({ success: false, message: 'Coupon ID is required.' }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare('SELECT * FROM coupons WHERE id = ?').get(Number(id));
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Coupon not found.' }, { status: 404 });
    }

    const code = body.code ? String(body.code).trim().toUpperCase() : existing.code;
    const rawType = body.discount_type || body.type;
    const discountType = rawType ? (rawType === 'percent' ? 'percentage' : rawType) : existing.discount_type;
    const discountValue =
      body.discount_value !== undefined
        ? Math.max(0, Number(body.discount_value))
        : body.value !== undefined
          ? Math.max(0, Number(body.value))
          : existing.discount_value;
    const minOrderValue =
      body.min_order_value !== undefined
        ? Math.max(0, Number(body.min_order_value))
        : body.min_order_amount !== undefined
          ? Math.max(0, Number(body.min_order_amount))
          : existing.min_order_value;
    const usageLimit = body.usage_limit !== undefined ? Math.max(1, parseInt(body.usage_limit, 10) || 100) : existing.usage_limit;
    const isActive = body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active;

    db.prepare(`
      UPDATE coupons SET code = ?, discount_type = ?, discount_value = ?, min_order_value = ?, usage_limit = ?, is_active = ?
      WHERE id = ?
    `).run(code, discountType, discountValue, minOrderValue, usageLimit, isActive, existing.id);

    const updated = db.prepare('SELECT * FROM coupons WHERE id = ?').get(existing.id);
    return NextResponse.json({ success: true, coupon: mapCouponRow(updated), message: 'Coupon updated.' });
  } catch (error) {
    console.error('[Admin Coupons PUT] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to update coupon.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'Coupon ID is required.' }, { status: 400 });
    }
    const db = getDb();
    db.prepare('DELETE FROM coupons WHERE id = ?').run(Number(id));
    return NextResponse.json({ success: true, message: 'Coupon deleted successfully.' });
  } catch (error) {
    console.error('[Admin Coupons DELETE] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to delete coupon.' }, { status: 500 });
  }
}
