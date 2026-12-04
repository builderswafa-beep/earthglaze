import { NextResponse } from 'next/server';
import { getProductByIdOrSlug, getAllProducts } from '../../../../lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const product = getProductByIdOrSlug(id);
    if (!product) {
      return NextResponse.json({ success: false, message: 'Product not found.' }, { status: 404 });
    }
    const related = getAllProducts({ includeInactive: false }).filter(
      (p) => String(p.id) !== String(product.id) && p.slug !== product.slug
    );
    return NextResponse.json(
      { success: true, product, related },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('[Product Detail GET] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load product.' }, { status: 500 });
  }
}
