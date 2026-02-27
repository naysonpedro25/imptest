// API Route: GET /api/transactions
import { NextResponse } from 'next/server';
import { getResult } from '@/lib/store';

export async function GET() {
  const result = getResult();

  if (!result) {
    return NextResponse.json({ error: 'Nenhum dado processado ainda.' }, { status: 404 });
  }

  return NextResponse.json({
    transactions: result.transactions,
    total: result.transactions.length,
  });
}
