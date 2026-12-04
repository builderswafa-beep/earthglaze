import { NextResponse } from 'next/server';
import { getAllProducts } from '../../../lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = (searchParams.get('category') || '').trim().toLowerCase();
    let products = getAllProducts({ includeInactive: false });
    if (category && category !== 'all') {
      products = products.filter((p) => (p.category || '').toLowerCase() === category);
    }
    return NextResponse.json(
      { success: true, products },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('[Public Products GET] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load products.' }, { status: 500 });
  }
}
