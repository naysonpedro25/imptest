// ============================================================
// DRE Builder Agent — Builds DRE from classified transactions
// ============================================================
import type { ClassifiedTransaction, DREReport, DREMonth, DRELine, AgentLog } from './types';

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function getMonthKey(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '2024-01';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  } catch {
    return '2024-01';
  }
}

function getMonthLabel(key: string): string {
  const [year, month] = key.split('-');
  const m = parseInt(month, 10) - 1;
  return `${MONTH_NAMES[m]}/${year}`;
}

function buildDRELines(data: {
  receitaBruta: number;
  devolucoes: number;
  impostosSobreVendas: number;
  receitaLiquida: number;
  cmv: number;
  lucroBruto: number;
  despesasOperacionais: number;
  lucroOperacional: number;
  lucroLiquido: number;
}): DRELine[] {
  const rb = data.receitaBruta || 1;
  return [
    { label: 'Receita Bruta de Vendas', value: data.receitaBruta, isSubtotal: true },
    { label: '(-) Devoluções de Vendas', value: -data.devolucoes, indent: 1 },
    { label: '(-) Impostos sobre Vendas', value: -data.impostosSobreVendas, indent: 1 },
    { label: '(=) Receita Líquida', value: data.receitaLiquida, isSubtotal: true, percentage: (data.receitaLiquida / rb) * 100 },
    { label: '(-) CMV — Custo da Mercadoria Vendida', value: -data.cmv, indent: 1 },
    { label: '(=) Lucro Bruto', value: data.lucroBruto, isSubtotal: true, percentage: (data.lucroBruto / rb) * 100 },
    { label: '(-) Despesas Operacionais', value: -data.despesasOperacionais, indent: 1 },
    { label: '(=) Lucro Operacional', value: data.lucroOperacional, isSubtotal: true, percentage: (data.lucroOperacional / rb) * 100 },
    { label: '(=) Lucro Líquido', value: data.lucroLiquido, isTotal: true, percentage: (data.lucroLiquido / rb) * 100 },
  ];
}

export function dreBuilderAgent(transactions: ClassifiedTransaction[]): { dre: DREReport; logs: AgentLog[] } {
  const startTime = new Date();
  const logs: AgentLog[] = [];

  logs.push({
    agentName: 'DREBuilderAgent',
    status: 'running',
    startTime: startTime.toISOString(),
    message: `Construindo DRE a partir de ${transactions.length} transação(ões)...`,
  });

  // Group transactions by month
  const monthMap = new Map<string, ClassifiedTransaction[]>();
  for (const t of transactions) {
    const key = getMonthKey(t.dataEmissao);
    if (!monthMap.has(key)) monthMap.set(key, []);
    monthMap.get(key)!.push(t);
  }

  const meses: DREMonth[] = [];
  const sortedMonths = Array.from(monthMap.keys()).sort();

  // Consolidated totals
  let totalReceitaBruta = 0;
  let totalDevolucoes = 0;
  let totalImpostos = 0;
  let totalCMV = 0;
  let totalEntradas = 0;
  let totalSaidas = 0;

  for (const monthKey of sortedMonths) {
    const txs = monthMap.get(monthKey)!;

    const vendas = txs.filter(t => t.categoria === 'RECEITA_VENDA' && t.tipo === 'SAIDA');
    const devolucoes = txs.filter(t => t.categoria === 'DEVOLUCAO_VENDA');
    const compras = txs.filter(t => t.categoria === 'COMPRA_MERCADORIA' || t.categoria === 'CMV');
    const entradas = txs.filter(t => t.tipo === 'ENTRADA');
    const saidas = txs.filter(t => t.tipo === 'SAIDA');

    const receitaBruta = vendas.reduce((sum, t) => sum + t.valorTotal, 0);
    const devolucoesVal = devolucoes.reduce((sum, t) => sum + t.valorTotal, 0);
    const impostosSobreVendas = vendas.reduce((sum, t) => sum + t.impostos.total, 0);
    const receitaLiquida = receitaBruta - devolucoesVal - impostosSobreVendas;
    const cmv = compras.reduce((sum, t) => sum + t.valorTotal, 0);
    const lucroBruto = receitaLiquida - cmv;
    const despesasOperacionais = receitaBruta * 0.05; // Simplified: 5% operational expenses
    const lucroOperacional = lucroBruto - despesasOperacionais;
    const lucroLiquido = lucroOperacional;

    totalReceitaBruta += receitaBruta;
    totalDevolucoes += devolucoesVal;
    totalImpostos += impostosSobreVendas;
    totalCMV += cmv;
    totalEntradas += entradas.length;
    totalSaidas += saidas.length;

    const monthData = {
      receitaBruta,
      devolucoes: devolucoesVal,
      impostosSobreVendas,
      receitaLiquida,
      cmv,
      lucroBruto,
      despesasOperacionais,
      lucroOperacional,
      lucroLiquido,
    };

    meses.push({
      month: monthKey,
      monthLabel: getMonthLabel(monthKey),
      ...monthData,
      margemBruta: receitaBruta > 0 ? (lucroBruto / receitaBruta) * 100 : 0,
      margemLiquida: receitaBruta > 0 ? (lucroLiquido / receitaBruta) * 100 : 0,
      lines: buildDRELines(monthData),
    });

    logs.push({
      agentName: 'DREBuilderAgent',
      status: 'success',
      startTime: startTime.toISOString(),
      message: `📊 ${getMonthLabel(monthKey)}: Receita R$ ${receitaBruta.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} | Lucro R$ ${lucroLiquido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
    });
  }

  // Build consolidated
  const consolidadoData = {
    receitaBruta: totalReceitaBruta,
    devolucoes: totalDevolucoes,
    impostosSobreVendas: totalImpostos,
    receitaLiquida: totalReceitaBruta - totalDevolucoes - totalImpostos,
    cmv: totalCMV,
    lucroBruto: (totalReceitaBruta - totalDevolucoes - totalImpostos) - totalCMV,
    despesasOperacionais: totalReceitaBruta * 0.05,
    lucroOperacional: (totalReceitaBruta - totalDevolucoes - totalImpostos) - totalCMV - (totalReceitaBruta * 0.05),
    lucroLiquido: (totalReceitaBruta - totalDevolucoes - totalImpostos) - totalCMV - (totalReceitaBruta * 0.05),
  };

  const consolidado: DREMonth = {
    month: 'consolidado',
    monthLabel: 'Consolidado',
    ...consolidadoData,
    margemBruta: totalReceitaBruta > 0 ? (consolidadoData.lucroBruto / totalReceitaBruta) * 100 : 0,
    margemLiquida: totalReceitaBruta > 0 ? (consolidadoData.lucroLiquido / totalReceitaBruta) * 100 : 0,
    lines: buildDRELines(consolidadoData),
  };

  const periodo = sortedMonths.length > 0
    ? `${getMonthLabel(sortedMonths[0])} — ${getMonthLabel(sortedMonths[sortedMonths.length - 1])}`
    : 'Sem dados';

  const endTime = new Date();
  logs.push({
    agentName: 'DREBuilderAgent',
    status: 'success',
    startTime: startTime.toISOString(),
    endTime: endTime.toISOString(),
    durationMs: endTime.getTime() - startTime.getTime(),
    message: `DRE Builder finalizado: ${meses.length} mês(es) calculados | Período: ${periodo}`,
  });

  return {
    dre: {
      periodo,
      meses,
      consolidado,
      totalNotas: transactions.length,
      totalEntradas,
      totalSaidas,
    },
    logs,
  };
}
