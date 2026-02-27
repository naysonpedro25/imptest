// ============================================================
// Orchestrator — Chains all agents in a pipeline
// ============================================================
import { v4 as uuid } from 'uuid';
import { parserAgent } from './parserAgent';
import { classifierAgent } from './classifierAgent';
import { dreBuilderAgent } from './dreBuilderAgent';
import { reportAgent } from './reportAgent';
import type { PipelineResult, AgentLog } from './types';

export async function runPipeline(xmlContents: string[]): Promise<PipelineResult> {
  const pipelineId = uuid();
  const allLogs: AgentLog[] = [];
  const pipelineStart = new Date();

  allLogs.push({
    agentName: 'Orchestrator',
    status: 'running',
    startTime: pipelineStart.toISOString(),
    message: `🚀 Pipeline iniciado (ID: ${pipelineId}) — ${xmlContents.length} arquivo(s) XML`,
  });

  // ─── Step 1: Parser Agent ───
  const parseResult = await parserAgent(xmlContents);
  allLogs.push(...parseResult.logs);

  if (parseResult.nfes.length === 0) {
    allLogs.push({
      agentName: 'Orchestrator',
      status: 'error',
      startTime: pipelineStart.toISOString(),
      endTime: new Date().toISOString(),
      message: '❌ Nenhuma NF-e válida encontrada. Pipeline encerrado.',
    });
    return {
      id: pipelineId,
      timestamp: pipelineStart.toISOString(),
      nfes: [],
      transactions: [],
      dre: {
        periodo: 'Sem dados',
        meses: [],
        consolidado: {
          month: 'consolidado',
          monthLabel: 'Consolidado',
          receitaBruta: 0,
          devolucoes: 0,
          impostosSobreVendas: 0,
          receitaLiquida: 0,
          cmv: 0,
          lucroBruto: 0,
          despesasOperacionais: 0,
          lucroOperacional: 0,
          lucroLiquido: 0,
          margemBruta: 0,
          margemLiquida: 0,
          lines: [],
        },
        totalNotas: 0,
        totalEntradas: 0,
        totalSaidas: 0,
      },
      logs: allLogs,
      summary: {
        totalNotas: 0,
        totalEntradas: 0,
        totalSaidas: 0,
        receitaBruta: 0,
        cmv: 0,
        lucroLiquido: 0,
        margemBruta: 0,
        margemLiquida: 0,
        topProdutos: [],
        periodoInicio: '',
        periodoFim: '',
      },
    };
  }

  // ─── Step 2: Classifier Agent ───
  const classifyResult = classifierAgent(parseResult.nfes);
  allLogs.push(...classifyResult.logs);

  // ─── Step 3: DRE Builder Agent ───
  const dreResult = dreBuilderAgent(classifyResult.transactions);
  allLogs.push(...dreResult.logs);

  // ─── Step 4: Report Agent ───
  const reportResult = reportAgent(classifyResult.transactions, dreResult.dre);
  allLogs.push(...reportResult.logs);

  const pipelineEnd = new Date();
  allLogs.push({
    agentName: 'Orchestrator',
    status: 'success',
    startTime: pipelineStart.toISOString(),
    endTime: pipelineEnd.toISOString(),
    durationMs: pipelineEnd.getTime() - pipelineStart.getTime(),
    message: `✅ Pipeline concluído em ${pipelineEnd.getTime() - pipelineStart.getTime()}ms — ${parseResult.nfes.length} NF-e(s) processadas`,
  });

  return {
    id: pipelineId,
    timestamp: pipelineStart.toISOString(),
    nfes: parseResult.nfes,
    transactions: classifyResult.transactions,
    dre: dreResult.dre,
    logs: allLogs,
    summary: reportResult.summary,
  };
}
