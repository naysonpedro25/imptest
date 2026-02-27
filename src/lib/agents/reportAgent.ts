// ============================================================
// Report Agent — Generates summary report from pipeline data
// ============================================================
import type { ClassifiedTransaction, DREReport, ReportSummary, AgentLog } from './types';

export function reportAgent(
  transactions: ClassifiedTransaction[],
  dre: DREReport
): { summary: ReportSummary; logs: AgentLog[] } {
  const startTime = new Date();
  const logs: AgentLog[] = [];

  logs.push({
    agentName: 'ReportAgent',
    status: 'running',
    startTime: startTime.toISOString(),
    message: 'Gerando relatório consolidado...',
  });

  // Top products by value
  const productMap = new Map<string, number>();
  for (const t of transactions) {
    for (const p of t.produtos) {
      const current = productMap.get(p.descricao) ?? 0;
      productMap.set(p.descricao, current + p.valorTotal);
    }
  }
  const topProdutos = Array.from(productMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([descricao, valor]) => ({ descricao, valor }));

  // Date range
  const dates = transactions
    .map(t => t.dataEmissao)
    .filter(Boolean)
    .sort();

  const summary: ReportSummary = {
    totalNotas: transactions.length,
    totalEntradas: transactions.filter(t => t.tipo === 'ENTRADA').length,
    totalSaidas: transactions.filter(t => t.tipo === 'SAIDA').length,
    receitaBruta: dre.consolidado.receitaBruta,
    cmv: dre.consolidado.cmv,
    lucroLiquido: dre.consolidado.lucroLiquido,
    margemBruta: dre.consolidado.margemBruta,
    margemLiquida: dre.consolidado.margemLiquida,
    topProdutos,
    periodoInicio: dates[0] ?? '',
    periodoFim: dates[dates.length - 1] ?? '',
  };

  const endTime = new Date();
  logs.push({
    agentName: 'ReportAgent',
    status: 'success',
    startTime: startTime.toISOString(),
    endTime: endTime.toISOString(),
    durationMs: endTime.getTime() - startTime.getTime(),
    message: `Relatório gerado: ${summary.totalNotas} notas, R$ ${summary.receitaBruta.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} receita bruta, margem líquida ${summary.margemLiquida.toFixed(1)}%`,
  });

  return { summary, logs };
}
