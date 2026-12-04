import { NextResponse } from 'next/server';
import { getDb, getAllProducts, getProductByIdOrSlug, normalizeAssetUrl } from '../../../../lib/db';
import { requireAdminRequest } from '../../../../lib/serverAuth';

export const dynamic = 'force-dynamic';

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get('all') === '1';
    const products = getAllProducts({ includeInactive });
    return NextResponse.json(
      { success: true, products },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('[Admin Products GET] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load products.' }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const name = String(body.name || '').trim();
    if (!name) {
      return NextResponse.json({ success: false, message: 'Product name is required.' }, { status: 400 });
    }

    const db = getDb();
    const baseSlug = slugify(body.slug || name) || `product-${Date.now()}`;
    const existing = db.prepare('SELECT id FROM products WHERE slug = ? OR id = ?').get(baseSlug, baseSlug);
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
    const id = slug;

    const price = Math.max(0, Number(body.price ?? body.sale_price ?? 0));
    const salePrice = Math.max(0, Number(body.sale_price ?? price));
    const originalPrice = Math.max(salePrice, Number(body.original_price ?? price));
    const stockQty = Math.max(0, parseInt(body.stock_qty ?? 0, 10) || 0);
    const image = normalizeAssetUrl(body.image || body.image_photo || body.image_closed || '/assets/shop_card_manjistha_hd.png');
    const imageClosed = normalizeAssetUrl(body.image_closed || image);
    const imageOpen = normalizeAssetUrl(body.image_open || imageClosed);
    const imagePhoto = normalizeAssetUrl(body.image_photo || image);
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO products (
        id, slug, name, category, price, sale_price, original_price, weight, sku,
        stock_qty, is_featured, is_new, is_active, display_order,
        tagline, description, benefits, ingredients, how_to_use,
        image, image_closed, image_open, image_photo, seo_title, seo_description, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      slug,
      name,
      String(body.category || 'Soaps'),
      price,
      salePrice,
      originalPrice,
      String(body.weight || '100 g'),
      String(body.sku || slug.toUpperCase()),
      stockQty,
      body.is_featured ? 1 : 0,
      body.is_new ? 1 : 0,
      body.is_active === false ? 0 : 1,
      Number(body.display_order || 0),
      String(body.tagline || ''),
      String(body.description || ''),
      String(body.benefits || ''),
      String(body.ingredients || ''),
      String(body.how_to_use || ''),
      image,
      imageClosed,
      imageOpen,
      imagePhoto,
      String(body.seo_title || ''),
      String(body.seo_description || ''),
      now
    );

    if (Array.isArray(body.gallery)) {
      const insertGallery = db.prepare('INSERT INTO product_images (product_id, image_url, display_order) VALUES (?, ?, ?)');
      body.gallery.forEach((url, idx) => {
        const norm = normalizeAssetUrl(typeof url === 'string' ? url : url?.image_url);
        if (norm) insertGallery.run(id, norm, idx);
      });
    }

    const product = getProductByIdOrSlug(id);
    return NextResponse.json({ success: true, product, message: 'Product created.' });
  } catch (error) {
    console.error('[Admin Products POST] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to create product.' }, { status: 500 });
  }
}

export async function PUT(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const idOrSlug = body.id || body.slug;
    if (!idOrSlug) {
      return NextResponse.json({ success: false, message: 'Product ID is required.' }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare('SELECT * FROM products WHERE id = ? OR slug = ?').get(String(idOrSlug), String(idOrSlug));
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Product not found.' }, { status: 404 });
    }

    const price = body.price !== undefined ? Math.max(0, Number(body.price)) : existing.price;
    const salePrice = body.sale_price !== undefined ? Math.max(0, Number(body.sale_price)) : (body.price !== undefined ? price : existing.sale_price);
    const originalPrice = body.original_price !== undefined ? Math.max(0, Number(body.original_price)) : existing.original_price;
    const stockQty = body.stock_qty !== undefined ? Math.max(0, parseInt(body.stock_qty, 10) || 0) : existing.stock_qty;

    const image = body.image !== undefined ? normalizeAssetUrl(body.image) : existing.image;
    const imageClosed = body.image_closed !== undefined ? normalizeAssetUrl(body.image_closed) : existing.image_closed;
    const imageOpen = body.image_open !== undefined ? normalizeAssetUrl(body.image_open) : existing.image_open;
    const imagePhoto = body.image_photo !== undefined ? normalizeAssetUrl(body.image_photo) : (body.image !== undefined ? image : existing.image_photo);
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE products SET
        name = ?, slug = ?, category = ?, price = ?, sale_price = ?, original_price = ?,
        weight = ?, sku = ?, stock_qty = ?, is_featured = ?, is_new = ?, is_active = ?,
        display_order = ?, tagline = ?, description = ?, benefits = ?, ingredients = ?,
        how_to_use = ?, image = ?, image_closed = ?, image_open = ?, image_photo = ?,
        seo_title = ?, seo_description = ?, updated_at = ?
      WHERE id = ?
    `).run(
      body.name !== undefined ? String(body.name).trim() : existing.name,
      body.slug !== undefined ? slugify(body.slug) || existing.slug : existing.slug,
      body.category !== undefined ? String(body.category) : existing.category,
      price,
      salePrice,
      originalPrice,
      body.weight !== undefined ? String(body.weight) : existing.weight,
      body.sku !== undefined ? String(body.sku) : existing.sku,
      stockQty,
      body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : existing.is_featured,
      body.is_new !== undefined ? (body.is_new ? 1 : 0) : existing.is_new,
      body.is_active !== undefined ? (body.is_active ? 1 : 0) : (existing.is_active ?? 1),
      body.display_order !== undefined ? Number(body.display_order) : (existing.display_order ?? 0),
      body.tagline !== undefined ? String(body.tagline) : existing.tagline,
      body.description !== undefined ? String(body.description) : existing.description,
      body.benefits !== undefined ? String(body.benefits) : existing.benefits,
      body.ingredients !== undefined ? String(body.ingredients) : existing.ingredients,
      body.how_to_use !== undefined ? String(body.how_to_use) : existing.how_to_use,
      image,
      imageClosed,
      imageOpen,
      imagePhoto,
      body.seo_title !== undefined ? String(body.seo_title) : (existing.seo_title || ''),
      body.seo_description !== undefined ? String(body.seo_description) : (existing.seo_description || ''),
      now,
      existing.id
    );

    if (Array.isArray(body.gallery)) {
      db.prepare('DELETE FROM product_images WHERE product_id = ?').run(existing.id);
      const insertGallery = db.prepare('INSERT INTO product_images (product_id, image_url, display_order) VALUES (?, ?, ?)');
      body.gallery.forEach((item, idx) => {
        const norm = normalizeAssetUrl(typeof item === 'string' ? item : item?.image_url);
        if (norm) insertGallery.run(existing.id, norm, idx);
      });
    }

    const product = getProductByIdOrSlug(existing.id);
    return NextResponse.json({ success: true, product, message: 'Product updated.' });
  } catch (error) {
    console.error('[Admin Products PUT] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to update product.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'Product ID is required.' }, { status: 400 });
    }
    const db = getDb();
    db.prepare('DELETE FROM products WHERE id = ? OR slug = ?').run(String(id), String(id));
    return NextResponse.json({ success: true, message: 'Product deleted.' });
  } catch (error) {
    console.error('[Admin Products DELETE] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to delete product.' }, { status: 500 });
  }
}
