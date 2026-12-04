import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { getDb } from '../../../lib/db';
import { getUploadsDir } from '../../../lib/storage';
import { requireAdminRequest } from '../../../lib/serverAuth';

export const dynamic = 'force-dynamic';

const ALLOWED_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
const MAX_UPLOAD_BYTES = 6 * 1024 * 1024; // 6 MB

function sanitizeFilename(name) {
  return String(name || 'image')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getMediaUsage(db, url) {
  const cleanUrl = url.split('?')[0];
  const usages = [];

  const prodRows = db
    .prepare('SELECT id, name, image, image_closed, image_open, image_photo FROM products')
    .all();
  for (const p of prodRows) {
    const urls = [p.image, p.image_closed, p.image_open, p.image_photo].map((u) => (u || '').split('?')[0]);
    if (urls.some((u) => u && (u === cleanUrl || u.endsWith(cleanUrl)))) {
      usages.push(`Product: ${p.name}`);
    }
  }

  const cmsRows = db.prepare('SELECT page_key, section_key, published_json, draft_json FROM cms_content').all();
  for (const c of cmsRows) {
    if ((c.published_json || '').includes(cleanUrl) || (c.draft_json || '').includes(cleanUrl)) {
      usages.push(`CMS: ${c.page_key}.${c.section_key}`);
    }
  }

  const blogRows = db.prepare('SELECT title, image_url, social_image FROM blog_posts').all();
  for (const b of blogRows) {
    if ((b.image_url || '').includes(cleanUrl) || (b.social_image || '').includes(cleanUrl)) {
      usages.push(`Blog: ${b.title}`);
    }
  }

  return usages;
}

export async function GET(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM media_library ORDER BY id DESC').all();
    const items = rows.map((item) => ({
      ...item,
      usages: getMediaUsage(db, item.url),
    }));
    return NextResponse.json({ success: true, items });
  } catch (error) {
    console.error('[Media GET] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load media library.' }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const uploadDir = getUploadsDir();
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const contentType = request.headers.get('content-type') || '';
    let buffer = null;
    let originalName = 'upload.png';
    let mimeType = 'image/png';
    let altText = '';
    let pageTag = 'uploads';
    let productTag = '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');
      if (!file || typeof file === 'string') {
        return NextResponse.json({ success: false, message: 'No image file provided.' }, { status: 400 });
      }
      originalName = file.name || 'upload.png';
      mimeType = file.type || 'image/png';
      altText = String(formData.get('alt_text') || '');
      pageTag = String(formData.get('page_tag') || 'uploads');
      productTag = String(formData.get('product_tag') || '');
      buffer = Buffer.from(await file.arrayBuffer());
    } else {
      const body = await request.json().catch(() => ({}));
      const dataUrl = String(body.dataUrl || '');
      const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (!match) {
        return NextResponse.json({ success: false, message: 'Invalid image payload.' }, { status: 400 });
      }
      mimeType = match[1];
      buffer = Buffer.from(match[2], 'base64');
      originalName = body.filename || `upload.${mimeType.split('/')[1]?.replace('svg+xml', 'svg') || 'png'}`;
      altText = String(body.alt_text || '');
      pageTag = String(body.page_tag || 'uploads');
      productTag = String(body.product_tag || '');
    }

    if (!buffer || buffer.length === 0) {
      return NextResponse.json({ success: false, message: 'Empty image file.' }, { status: 400 });
    }
    if (buffer.length > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ success: false, message: 'Image exceeds 6 MB limit.' }, { status: 400 });
    }

    const ext = path.extname(originalName).toLowerCase() || '.png';
    if (!ALLOWED_EXTS.has(ext)) {
      return NextResponse.json(
        { success: false, message: 'Unsupported file type. Allowed: PNG, JPG, JPEG, WebP, SVG.' },
        { status: 400 }
      );
    }

    const baseName = sanitizeFilename(path.basename(originalName, ext)) || 'image';
    const versionStamp = Date.now();
    const finalName = `${baseName}-${versionStamp}${ext}`;
    const destPath = path.join(uploadDir, finalName);
    fs.writeFileSync(destPath, buffer);

    const url = `/api/uploads/${finalName}`;
    const db = getDb();
    const res = db
      .prepare(`
        INSERT INTO media_library (filename, url, mime_type, size_bytes, alt_text, page_tag, product_tag, version)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1)
      `)
      .run(finalName, url, mimeType, buffer.length, altText || baseName.replace(/-/g, ' '), pageTag, productTag);

    const item = db.prepare('SELECT * FROM media_library WHERE id = ?').get(res.lastInsertRowid);
    return NextResponse.json({
      success: true,
      item: { ...item, usages: [] },
      url,
      message: 'Image uploaded to persistent storage.',
    });
  } catch (error) {
    console.error('[Media POST] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to upload image.' }, { status: 500 });
  }
}

export async function PUT(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const { id, alt_text, page_tag, product_tag } = body;
    if (!id) {
      return NextResponse.json({ success: false, message: 'Media ID is required.' }, { status: 400 });
    }
    const db = getDb();
    const existing = db.prepare('SELECT * FROM media_library WHERE id = ?').get(Number(id));
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Media item not found.' }, { status: 404 });
    }

    db.prepare('UPDATE media_library SET alt_text = ?, page_tag = ?, product_tag = ? WHERE id = ?').run(
      alt_text !== undefined ? String(alt_text) : existing.alt_text,
      page_tag !== undefined ? String(page_tag) : existing.page_tag,
      product_tag !== undefined ? String(product_tag) : existing.product_tag,
      existing.id
    );

    const updated = db.prepare('SELECT * FROM media_library WHERE id = ?').get(existing.id);
    return NextResponse.json({ success: true, item: { ...updated, usages: getMediaUsage(db, updated.url) } });
  } catch (error) {
    console.error('[Media PUT] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to update media item.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'Media ID is required.' }, { status: 400 });
    }
    const db = getDb();
    const item = db.prepare('SELECT * FROM media_library WHERE id = ?').get(Number(id));
    if (!item) {
      return NextResponse.json({ success: false, message: 'Media item not found.' }, { status: 404 });
    }

    const usages = getMediaUsage(db, item.url);
    if (usages.length > 0) {
      return NextResponse.json(
        {
          success: false,
          message: `Cannot delete image because it is currently used by: ${usages.join(', ')}`,
          usages,
        },
        { status: 409 }
      );
    }

    if (item.url.startsWith('/uploads/') || item.url.startsWith('/api/uploads/')) {
      const safeName = path.basename(item.url);
      const filePath = path.join(getUploadsDir(), safeName);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    db.prepare('DELETE FROM media_library WHERE id = ?').run(item.id);
    return NextResponse.json({ success: true, message: 'Unused media deleted.' });
  } catch (error) {
    console.error('[Media DELETE] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to delete media item.' }, { status: 500 });
  }
}
