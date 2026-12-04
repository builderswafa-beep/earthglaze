import { NextResponse } from 'next/server';
import { getDb, getProductByIdOrSlug } from '../../../../lib/db';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const customerName = String(body.customer_name || body.name || '').trim();
    const customerEmail = String(body.customer_email || body.email || '').trim().toLowerCase();
    const customerPhone = String(body.customer_phone || body.phone || '').trim();
    const shippingAddress = String(body.shipping_address || body.address || '').trim();
    const city = String(body.city || '').trim();
    const state = String(body.state || '').trim();
    const pincode = String(body.pincode || '').trim();
    const paymentMethod = String(body.payment_method || 'cod').trim();
    const couponCode = String(body.coupon_code || '').trim().toUpperCase();
    const items = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !customerEmail || !customerPhone || !shippingAddress || items.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Please provide complete shipping details and at least one item.' },
        { status: 400 }
      );
    }

    const db = getDb();

    // Validate items & compute subtotal strictly on the server
    let subtotal = 0;
    const validatedItems = [];
    for (const item of items) {
      const qty = Math.max(1, parseInt(item.quantity ?? 1, 10) || 1);
      const prod = getProductByIdOrSlug(item.product_id || item.slug || item.id);
      if (prod) {
        if (prod.stock_qty < qty) {
          return NextResponse.json(
            { success: false, message: `Insufficient stock for ${prod.name} (available: ${prod.stock_qty}).` },
            { status: 400 }
          );
        }
        const unitPrice = Number(prod.sale_price || prod.price);
        subtotal += unitPrice * qty;
        validatedItems.push({
          product_id: prod.id,
          product_name: prod.name,
          price: unitPrice,
          quantity: qty,
          total: unitPrice * qty,
          image_url: prod.image || prod.image_closed,
        });
      } else {
        const unitPrice = Math.max(0, Number(item.price || 0));
        subtotal += unitPrice * qty;
        validatedItems.push({
          product_id: String(item.product_id || item.id || 'custom'),
          product_name: String(item.name || item.product_name || 'EarthGlaze Product'),
          price: unitPrice,
          quantity: qty,
          total: unitPrice * qty,
          image_url: String(item.image || item.image_url || '/assets/shop_card_manjistha_hd.png'),
        });
      }
    }

    // Server-side coupon validation
    let discount = 0;
    let appliedCoupon = null;
    if (couponCode) {
      const coupon = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = ? AND is_active = 1').get(couponCode);
      if (coupon && subtotal >= (coupon.min_order_value || 0) && coupon.times_used < (coupon.usage_limit || 999999)) {
        if (coupon.discount_type === 'percentage' || coupon.discount_type === 'percent') {
          discount = Math.round((subtotal * coupon.discount_value) / 100);
        } else {
          discount = Math.min(subtotal, Number(coupon.discount_value || 0));
        }
        appliedCoupon = coupon.code;
      }
    }

    const shippingFee = subtotal - discount >= 499 ? 0 : 49;
    const totalAmount = Math.max(0, subtotal - discount + shippingFee);
    const orderNumber = `EG${Math.floor(10000 + Math.random() * 90000)}`;
    const now = new Date().toISOString();

    db.exec('BEGIN');
    try {
      const orderResult = db
        .prepare(`
          INSERT INTO orders (
            order_number, customer_name, customer_email, customer_phone,
            shipping_address, city, state, pincode,
            subtotal, discount, coupon_code, shipping_fee, total_amount,
            payment_method, payment_status, order_status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          orderNumber,
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          city || 'India',
          state || '',
          pincode || '',
          subtotal,
          discount,
          appliedCoupon,
          shippingFee,
          totalAmount,
          paymentMethod,
          paymentMethod === 'cod' ? 'pending' : 'paid',
          'processing',
          now,
          now
        );

      const orderId = orderResult.lastInsertRowid;
      const insertItem = db.prepare(`
        INSERT INTO order_items (order_id, product_id, product_name, price, quantity, total, image_url)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      const decStock = db.prepare('UPDATE products SET stock_qty = MAX(0, stock_qty - ?) WHERE id = ?');

      for (const vi of validatedItems) {
        insertItem.run(orderId, vi.product_id, vi.product_name, vi.price, vi.quantity, vi.total, vi.image_url);
        decStock.run(vi.quantity, vi.product_id);
      }

      if (appliedCoupon) {
        db.prepare('UPDATE coupons SET times_used = times_used + 1 WHERE UPPER(code) = ?').run(appliedCoupon);
      }

      db.prepare(`
        INSERT INTO order_tracking (order_id, stage, title, status_time, is_completed)
        VALUES (?, 'placed', 'Order Placed & Confirmed', ?, 1)
      `).run(orderId, now);

      db.exec('COMMIT');

      const createdOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      return NextResponse.json({
        success: true,
        order: { ...createdOrder, status: createdOrder.order_status, items: validatedItems },
        message: 'Order placed successfully!',
      });
    } catch (innerErr) {
      db.exec('ROLLBACK');
      throw innerErr;
    }
  } catch (error) {
    console.error('[Checkout Process] Error:', error);
    return NextResponse.json({ success: false, message: 'Checkout failed.' }, { status: 500 });
  }
}
