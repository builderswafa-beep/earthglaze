import { NextResponse } from 'next/server';
import { getAdminStats } from '../../../../lib/db';
import { requireAdminRequest } from '../../../../lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const stats = getAdminStats();
    return NextResponse.json({ success: true, stats });
  } catch (error) {
    console.error('[Admin Stats] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load analytics.' }, { status: 500 });
  }
}
