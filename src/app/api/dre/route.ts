// API Route: GET /api/dre
import { NextResponse } from 'next/server';
import { getResult } from '@/lib/store';

export async function GET() {
  const result = getResult();

  if (!result) {
    return NextResponse.json({ error: 'Nenhum dado processado ainda. Faça upload de XMLs primeiro.' }, { status: 404 });
  }

  return NextResponse.json({
    dre: result.dre,
    summary: result.summary,
  });
}
