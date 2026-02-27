// API Route: POST /api/upload
import { NextRequest, NextResponse } from 'next/server';
import { runPipeline } from '@/lib/agents/orchestrator';
import { setResult } from '@/lib/store';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll('files');

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'Nenhum arquivo enviado' }, { status: 400 });
    }

    const xmlContents: string[] = [];
    for (const file of files) {
      if (file instanceof Blob) {
        const text = await file.text();
        xmlContents.push(text);
      }
    }

    if (xmlContents.length === 0) {
      return NextResponse.json({ error: 'Nenhum XML válido encontrado' }, { status: 400 });
    }

    const result = await runPipeline(xmlContents);
    setResult(result);

    return NextResponse.json({
      success: true,
      pipelineId: result.id,
      totalNfes: result.nfes.length,
      totalTransactions: result.transactions.length,
      summary: result.summary,
      logs: result.logs,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Erro ao processar XMLs', details: (error as Error).message },
      { status: 500 }
    );
  }
}
