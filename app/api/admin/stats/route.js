import { NextResponse } from 'next/server';
import { requireAdminRequest } from '../../../../lib/serverAuth';

export async function GET(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  return NextResponse.json({
    success: true,
    stats: {
      total_sales: '0.00',
      total_orders: 0,
      total_customers: 0,
      orders_by_status: {
        pending: 0,
        processing: 0,
        shipped: 0,
        delivered: 0,
        cancelled: 0,
      },
    },
  });
}
