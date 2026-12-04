import { NextResponse } from 'next/server';
import { getDb, normalizeAssetUrl } from '../../../../lib/db';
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
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const db = getDb();
    const posts = db.prepare('SELECT * FROM blog_posts ORDER BY id DESC').all();
    return NextResponse.json({
      success: true,
      posts: posts.map((p) => ({
        ...p,
        image_url: normalizeAssetUrl(p.image_url),
        social_image: normalizeAssetUrl(p.social_image),
        is_published: Boolean(p.is_published),
        is_featured: Boolean(p.is_featured),
      })),
    });
  } catch (error) {
    console.error('[Admin Blog GET] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load blog posts.' }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const title = String(body.title || '').trim();
    if (!title) {
      return NextResponse.json({ success: false, message: 'Article title is required.' }, { status: 400 });
    }

    const db = getDb();
    const baseSlug = slugify(body.slug || title) || `post-${Date.now()}`;
    const existing = db.prepare('SELECT id FROM blog_posts WHERE slug = ?').get(baseSlug);
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
    const now = new Date().toISOString();

    const result = db
      .prepare(`
        INSERT INTO blog_posts (
          slug, title, category, author, excerpt, content, image_url, read_time,
          published_at, is_published, tags, seo_title, meta_description, image_alt,
          social_image, is_featured, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        slug,
        title,
        String(body.category || 'Skincare Tips'),
        String(body.author || 'EarthGlaze Botanical Team'),
        String(body.excerpt || ''),
        String(body.content || ''),
        normalizeAssetUrl(body.image_url || '/assets/blog_featured_aloe_clean.png'),
        String(body.read_time || '4 min read'),
        String(body.published_at || new Date().toISOString().split('T')[0]),
        body.is_published === false ? 0 : 1,
        String(body.tags || ''),
        String(body.seo_title || title),
        String(body.meta_description || body.excerpt || ''),
        String(body.image_alt || title),
        normalizeAssetUrl(body.social_image || body.image_url || ''),
        body.is_featured ? 1 : 0,
        now
      );

    const post = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(result.lastInsertRowid);
    return NextResponse.json({
      success: true,
      post: { ...post, is_published: Boolean(post.is_published), is_featured: Boolean(post.is_featured) },
      message: 'Article created.',
    });
  } catch (error) {
    console.error('[Admin Blog POST] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to create article.' }, { status: 500 });
  }
}

export async function PUT(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const { id } = body;
    if (!id) {
      return NextResponse.json({ success: false, message: 'Article ID is required.' }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(Number(id));
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Article not found.' }, { status: 404 });
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE blog_posts SET
        slug = ?, title = ?, category = ?, author = ?, excerpt = ?, content = ?,
        image_url = ?, read_time = ?, published_at = ?, is_published = ?,
        tags = ?, seo_title = ?, meta_description = ?, image_alt = ?,
        social_image = ?, is_featured = ?, updated_at = ?
      WHERE id = ?
    `).run(
      body.slug ? slugify(body.slug) || existing.slug : existing.slug,
      body.title !== undefined ? String(body.title).trim() : existing.title,
      body.category !== undefined ? String(body.category) : existing.category,
      body.author !== undefined ? String(body.author) : existing.author,
      body.excerpt !== undefined ? String(body.excerpt) : existing.excerpt,
      body.content !== undefined ? String(body.content) : existing.content,
      body.image_url !== undefined ? normalizeAssetUrl(body.image_url) : existing.image_url,
      body.read_time !== undefined ? String(body.read_time) : existing.read_time,
      body.published_at !== undefined ? String(body.published_at) : existing.published_at,
      body.is_published !== undefined ? (body.is_published ? 1 : 0) : existing.is_published,
      body.tags !== undefined ? String(body.tags) : existing.tags || '',
      body.seo_title !== undefined ? String(body.seo_title) : existing.seo_title || '',
      body.meta_description !== undefined ? String(body.meta_description) : existing.meta_description || '',
      body.image_alt !== undefined ? String(body.image_alt) : existing.image_alt || '',
      body.social_image !== undefined ? normalizeAssetUrl(body.social_image) : existing.social_image || '',
      body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : existing.is_featured || 0,
      now,
      existing.id
    );

    const updated = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(existing.id);
    return NextResponse.json({
      success: true,
      post: { ...updated, is_published: Boolean(updated.is_published), is_featured: Boolean(updated.is_featured) },
      message: 'Article updated.',
    });
  } catch (error) {
    console.error('[Admin Blog PUT] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to update article.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'Article ID is required.' }, { status: 400 });
    }
    const db = getDb();
    db.prepare('DELETE FROM blog_posts WHERE id = ?').run(Number(id));
    return NextResponse.json({ success: true, message: 'Article deleted.' });
  } catch (error) {
    console.error('[Admin Blog DELETE] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to delete article.' }, { status: 500 });
  }
}
