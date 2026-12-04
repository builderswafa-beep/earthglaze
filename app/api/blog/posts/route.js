import { NextResponse } from 'next/server';
import { getDb, normalizeAssetUrl } from '../../../../lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = getDb();
    const posts = db
      .prepare('SELECT * FROM blog_posts WHERE is_published = 1 ORDER BY is_featured DESC, id DESC')
      .all();
    return NextResponse.json(
      {
        success: true,
        posts: posts.map((p) => ({
          ...p,
          image_url: normalizeAssetUrl(p.image_url),
          image: normalizeAssetUrl(p.image_url),
          social_image: normalizeAssetUrl(p.social_image),
          readTime: p.read_time,
          date: p.published_at,
          is_published: true,
          is_featured: Boolean(p.is_featured),
        })),
      },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('[Public Blog GET] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load blog posts.' }, { status: 500 });
  }
}
