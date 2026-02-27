// API Route: GET /api/pipeline
import { NextResponse } from 'next/server';
import { getResult } from '@/lib/store';

export async function GET() {
  const result = getResult();

  if (!result) {
    return NextResponse.json({
      status: 'idle',
      message: 'Nenhum pipeline executado ainda.',
      logs: [],
    });
  }

  return NextResponse.json({
    status: 'completed',
    pipelineId: result.id,
    timestamp: result.timestamp,
    logs: result.logs,
    summary: result.summary,
  });
}
