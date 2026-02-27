// ============================================================
// Agent System Types — NF-e Multi-Agent Pipeline
// ============================================================

export interface AgentLog {
  agentName: string;
  status: 'pending' | 'running' | 'success' | 'error';
  startTime: string;
  endTime?: string;
  durationMs?: number;
  message: string;
  details?: string;
}

export interface AgentResult<T = unknown> {
  success: boolean;
  data: T;
  logs: AgentLog[];
}

// ============================================================
// NF-e Data Structures
// ============================================================

export interface NFeProduct {
  codigo: string;
  descricao: string;
  ncm: string;
  cfop: string;
  unidade: string;
  quantidade: number;
  valorUnitario: number;
  valorTotal: number;
  icms: number;
  ipi: number;
  pis: number;
  cofins: number;
}

export interface NFeEmitente {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string;
  uf: string;
  municipio: string;
}

export interface NFeDestinatario {
  cnpj: string;
  razaoSocial: string;
  uf: string;
  municipio: string;
}

export interface NFeData {
  id: string;
  numero: string;
  serie: string;
  dataEmissao: string;
  emitente: NFeEmitente;
  destinatario: NFeDestinatario;
  produtos: NFeProduct[];
  valorTotal: number;
  valorProdutos: number;
  valorFrete: number;
  valorDesconto: number;
  valorICMS: number;
  valorIPI: number;
  valorPIS: number;
  valorCOFINS: number;
  chaveAcesso: string;
  naturezaOperacao: string;
  rawXml?: string;
}

// ============================================================
// Classification
// ============================================================

export type TransactionType = 'ENTRADA' | 'SAIDA';

export type AccountCategory =
  | 'RECEITA_VENDA'
  | 'DEVOLUCAO_VENDA'
  | 'CMV'
  | 'COMPRA_MERCADORIA'
  | 'TRANSFERENCIA'
  | 'REMESSA'
  | 'OUTROS';

export interface ClassifiedTransaction {
  nfeId: string;
  numero: string;
  dataEmissao: string;
  tipo: TransactionType;
  categoria: AccountCategory;
  categoriaLabel: string;
  emitente: NFeEmitente;
  destinatario: NFeDestinatario;
  valorTotal: number;
  valorProdutos: number;
  impostos: {
    icms: number;
    ipi: number;
    pis: number;
    cofins: number;
    total: number;
  };
  cfopPrincipal: string;
  produtos: NFeProduct[];
}

// ============================================================
// DRE (Demonstração de Resultado do Exercício)
// ============================================================

export interface DRELine {
  label: string;
  value: number;
  percentage?: number;
  isSubtotal?: boolean;
  isTotal?: boolean;
  indent?: number;
}

export interface DREMonth {
  month: string; // "2024-01"
  monthLabel: string; // "Jan/2024"
  receitaBruta: number;
  devolucoes: number;
  impostosSobreVendas: number;
  receitaLiquida: number;
  cmv: number;
  lucroBruto: number;
  despesasOperacionais: number;
  lucroOperacional: number;
  lucroLiquido: number;
  margemBruta: number;
  margemLiquida: number;
  lines: DRELine[];
}

export interface DREReport {
  periodo: string;
  meses: DREMonth[];
  consolidado: DREMonth;
  totalNotas: number;
  totalEntradas: number;
  totalSaidas: number;
}

// ============================================================
// Pipeline
// ============================================================

export interface PipelineResult {
  id: string;
  timestamp: string;
  nfes: NFeData[];
  transactions: ClassifiedTransaction[];
  dre: DREReport;
  logs: AgentLog[];
  summary: ReportSummary;
}

export interface ReportSummary {
  totalNotas: number;
  totalEntradas: number;
  totalSaidas: number;
  receitaBruta: number;
  cmv: number;
  lucroLiquido: number;
  margemBruta: number;
  margemLiquida: number;
  topProdutos: { descricao: string; valor: number }[];
  periodoInicio: string;
  periodoFim: string;
}
