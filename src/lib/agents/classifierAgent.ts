// ============================================================
// Classifier Agent — Classifies NF-e transactions by CFOP
// ============================================================
import type { NFeData, ClassifiedTransaction, TransactionType, AccountCategory, AgentLog } from './types';

// CFOP classification table
const CFOP_MAP: Record<string, { tipo: TransactionType; categoria: AccountCategory; label: string }> = {
  // SAÍDAS — Vendas
  '5102': { tipo: 'SAIDA', categoria: 'RECEITA_VENDA', label: 'Venda de Mercadoria' },
  '5405': { tipo: 'SAIDA', categoria: 'RECEITA_VENDA', label: 'Venda de Mercadoria (ST)' },
  '5403': { tipo: 'SAIDA', categoria: 'RECEITA_VENDA', label: 'Venda de Mercadoria (ST)' },
  '5101': { tipo: 'SAIDA', categoria: 'RECEITA_VENDA', label: 'Venda de Produção' },
  '6102': { tipo: 'SAIDA', categoria: 'RECEITA_VENDA', label: 'Venda Interestadual' },
  '6101': { tipo: 'SAIDA', categoria: 'RECEITA_VENDA', label: 'Venda Produção Interestadual' },
  '6403': { tipo: 'SAIDA', categoria: 'RECEITA_VENDA', label: 'Venda Interestadual (ST)' },
  '5929': { tipo: 'SAIDA', categoria: 'RECEITA_VENDA', label: 'Venda ao Consumidor (CF-e)' },
  // SAÍDAS — Devoluções
  '5202': { tipo: 'SAIDA', categoria: 'DEVOLUCAO_VENDA', label: 'Devolução de Compra' },
  '5201': { tipo: 'SAIDA', categoria: 'DEVOLUCAO_VENDA', label: 'Devolução de Compra' },
  '6202': { tipo: 'SAIDA', categoria: 'DEVOLUCAO_VENDA', label: 'Devolução Interestadual' },
  // ENTRADAS — Compras
  '1102': { tipo: 'ENTRADA', categoria: 'COMPRA_MERCADORIA', label: 'Compra de Mercadoria' },
  '1101': { tipo: 'ENTRADA', categoria: 'COMPRA_MERCADORIA', label: 'Compra de Produção' },
  '1403': { tipo: 'ENTRADA', categoria: 'COMPRA_MERCADORIA', label: 'Compra de Mercadoria (ST)' },
  '2102': { tipo: 'ENTRADA', categoria: 'COMPRA_MERCADORIA', label: 'Compra Interestadual' },
  '2101': { tipo: 'ENTRADA', categoria: 'COMPRA_MERCADORIA', label: 'Compra Produção Interestadual' },
  '1556': { tipo: 'ENTRADA', categoria: 'COMPRA_MERCADORIA', label: 'Compra Material de Uso' },
  // ENTRADAS — Devoluções
  '1202': { tipo: 'ENTRADA', categoria: 'DEVOLUCAO_VENDA', label: 'Devolução de Venda' },
  '1201': { tipo: 'ENTRADA', categoria: 'DEVOLUCAO_VENDA', label: 'Devolução de Venda' },
  // Transferências
  '5152': { tipo: 'SAIDA', categoria: 'TRANSFERENCIA', label: 'Transferência' },
  '1152': { tipo: 'ENTRADA', categoria: 'TRANSFERENCIA', label: 'Transferência' },
  '5409': { tipo: 'SAIDA', categoria: 'TRANSFERENCIA', label: 'Transferência (ST)' },
  // Remessas
  '5901': { tipo: 'SAIDA', categoria: 'REMESSA', label: 'Remessa para Industrialização' },
  '5902': { tipo: 'SAIDA', categoria: 'REMESSA', label: 'Retorno de Industrialização' },
  '5904': { tipo: 'SAIDA', categoria: 'REMESSA', label: 'Remessa para Venda fora do Estabelecimento' },
  '5905': { tipo: 'SAIDA', categoria: 'REMESSA', label: 'Remessa para Depósito' },
};

function classifyCFOP(cfop: string): { tipo: TransactionType; categoria: AccountCategory; label: string } {
  if (CFOP_MAP[cfop]) return CFOP_MAP[cfop];

  // Fallback based on CFOP prefix
  const prefix = cfop.charAt(0);
  if (prefix === '5' || prefix === '6' || prefix === '7') {
    return { tipo: 'SAIDA', categoria: 'RECEITA_VENDA', label: `Saída CFOP ${cfop}` };
  }
  if (prefix === '1' || prefix === '2' || prefix === '3') {
    return { tipo: 'ENTRADA', categoria: 'COMPRA_MERCADORIA', label: `Entrada CFOP ${cfop}` };
  }
  return { tipo: 'SAIDA', categoria: 'OUTROS', label: `Operação CFOP ${cfop}` };
}

export function classifierAgent(nfes: NFeData[]): { transactions: ClassifiedTransaction[]; logs: AgentLog[] } {
  const startTime = new Date();
  const logs: AgentLog[] = [];
  const transactions: ClassifiedTransaction[] = [];

  logs.push({
    agentName: 'ClassifierAgent',
    status: 'running',
    startTime: startTime.toISOString(),
    message: `Classificando ${nfes.length} NF-e(s) por CFOP...`,
  });

  for (const nfe of nfes) {
    // Get primary CFOP from the first product
    const primaryCfop = nfe.produtos[0]?.cfop ?? '0000';
    const classification = classifyCFOP(primaryCfop);

    const totalImpostos = nfe.valorICMS + nfe.valorIPI + nfe.valorPIS + nfe.valorCOFINS;

    const transaction: ClassifiedTransaction = {
      nfeId: nfe.id,
      numero: nfe.numero,
      dataEmissao: nfe.dataEmissao,
      tipo: classification.tipo,
      categoria: classification.categoria,
      categoriaLabel: classification.label,
      emitente: nfe.emitente,
      destinatario: nfe.destinatario,
      valorTotal: nfe.valorTotal,
      valorProdutos: nfe.valorProdutos,
      impostos: {
        icms: nfe.valorICMS,
        ipi: nfe.valorIPI,
        pis: nfe.valorPIS,
        cofins: nfe.valorCOFINS,
        total: totalImpostos,
      },
      cfopPrincipal: primaryCfop,
      produtos: nfe.produtos,
    };

    transactions.push(transaction);

    logs.push({
      agentName: 'ClassifierAgent',
      status: 'success',
      startTime: startTime.toISOString(),
      message: `NF-e #${nfe.numero} → ${classification.tipo} | ${classification.label} (CFOP ${primaryCfop})`,
    });
  }

  const entradas = transactions.filter(t => t.tipo === 'ENTRADA').length;
  const saidas = transactions.filter(t => t.tipo === 'SAIDA').length;
  const endTime = new Date();

  logs.push({
    agentName: 'ClassifierAgent',
    status: 'success',
    startTime: startTime.toISOString(),
    endTime: endTime.toISOString(),
    durationMs: endTime.getTime() - startTime.getTime(),
    message: `Classifier Agent finalizado: ${entradas} entrada(s), ${saidas} saída(s)`,
  });

  return { transactions, logs };
}
