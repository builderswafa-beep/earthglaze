import { NextResponse } from 'next/server';
import { getDb, normalizeAssetUrl } from '../../../../../lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  try {
    const { slug } = await params;
    const db = getDb();
    const post = db
      .prepare('SELECT * FROM blog_posts WHERE slug = ? AND is_published = 1 LIMIT 1')
      .get(String(slug));

    if (!post) {
      return NextResponse.json({ success: false, message: 'Article not found.' }, { status: 404 });
    }

    const related = db
      .prepare('SELECT id, slug, title, category, excerpt, image_url, read_time, published_at FROM blog_posts WHERE is_published = 1 AND slug != ? ORDER BY id DESC LIMIT 3')
      .all(String(slug))
      .map((r) => ({ ...r, image_url: normalizeAssetUrl(r.image_url) }));

    return NextResponse.json(
      {
        success: true,
        post: {
          ...post,
          image_url: normalizeAssetUrl(post.image_url),
          social_image: normalizeAssetUrl(post.social_image),
          is_published: true,
          is_featured: Boolean(post.is_featured),
        },
        related,
      },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('[Public Blog Slug GET] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load article.' }, { status: 500 });
  }
}
