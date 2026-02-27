// ============================================================
// Parser Agent — Parses NF-e XML into structured data
// ============================================================
import { parseStringPromise } from 'xml2js';
import { v4 as uuid } from 'uuid';
import type { NFeData, NFeProduct, AgentLog } from './types';

function safeGet(obj: Record<string, unknown>, ...paths: string[]): string {
  let current: unknown = obj;
  for (const p of paths) {
    if (current && typeof current === 'object' && p in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[p];
    } else {
      return '';
    }
  }
  if (Array.isArray(current)) return String(current[0] ?? '');
  return String(current ?? '');
}

function safeNum(val: string): number {
  const n = parseFloat(val);
  return isNaN(n) ? 0 : n;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function extractProducts(dets: any[]): NFeProduct[] {
  return dets.map((det: any) => {
    const prod = det.prod?.[0] ?? {};
    const icmsGroup = det.imposto?.[0]?.ICMS?.[0] ?? {};
    const icmsInner = Object.values(icmsGroup)[0] as any ?? {};
    const ipiGroup = det.imposto?.[0]?.IPI?.[0] ?? {};
    const ipiInner = (ipiGroup.IPITrib?.[0] ?? ipiGroup.IPINT?.[0] ?? {}) as any;
    const pisGroup = det.imposto?.[0]?.PIS?.[0] ?? {};
    const pisInner = Object.values(pisGroup)[0] as any ?? {};
    const cofinsGroup = det.imposto?.[0]?.COFINS?.[0] ?? {};
    const cofinsInner = Object.values(cofinsGroup)[0] as any ?? {};

    return {
      codigo: safeGet(prod, 'cProd', '0'),
      descricao: safeGet(prod, 'xProd', '0'),
      ncm: safeGet(prod, 'NCM', '0'),
      cfop: safeGet(prod, 'CFOP', '0'),
      unidade: safeGet(prod, 'uCom', '0'),
      quantidade: safeNum(safeGet(prod, 'qCom', '0')),
      valorUnitario: safeNum(safeGet(prod, 'vUnCom', '0')),
      valorTotal: safeNum(safeGet(prod, 'vProd', '0')),
      icms: safeNum(safeGet(icmsInner, 'vICMS', '0')),
      ipi: safeNum(safeGet(ipiInner, 'vIPI', '0')),
      pis: safeNum(safeGet(pisInner, 'vPIS', '0')),
      cofins: safeNum(safeGet(cofinsInner, 'vCOFINS', '0')),
    };
  });
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function parserAgent(xmlContents: string[]): Promise<{ nfes: NFeData[]; logs: AgentLog[] }> {
  const startTime = new Date();
  const logs: AgentLog[] = [];
  const nfes: NFeData[] = [];

  logs.push({
    agentName: 'ParserAgent',
    status: 'running',
    startTime: startTime.toISOString(),
    message: `Iniciando parsing de ${xmlContents.length} arquivo(s) XML...`,
  });

  for (let i = 0; i < xmlContents.length; i++) {
    const xml = xmlContents[i];
    try {
      const result = await parseStringPromise(xml, { explicitArray: true, trim: true });

      // Navigate NF-e structure
      const nfeProc = result.nfeProc ?? result.NFe ?? result;
      const nfe = nfeProc.NFe?.[0] ?? nfeProc;
      const infNFe = nfe.infNFe?.[0] ?? {};
      const ide = infNFe.ide?.[0] ?? {};
      const emit = infNFe.emit?.[0] ?? {};
      const dest = infNFe.dest?.[0] ?? {};
      const dets = infNFe.det ?? [];
      const total = infNFe.total?.[0]?.ICMSTot?.[0] ?? {};

      const nfeData: NFeData = {
        id: uuid(),
        numero: safeGet(ide, 'nNF', '0'),
        serie: safeGet(ide, 'serie', '0'),
        dataEmissao: safeGet(ide, 'dhEmi', '0') || safeGet(ide, 'dEmi', '0'),
        naturezaOperacao: safeGet(ide, 'natOp', '0'),
        chaveAcesso: infNFe.$?.Id?.replace('NFe', '') ?? '',
        emitente: {
          cnpj: safeGet(emit, 'CNPJ', '0'),
          razaoSocial: safeGet(emit, 'xNome', '0'),
          nomeFantasia: safeGet(emit, 'xFant', '0'),
          uf: safeGet(emit, 'enderEmit', '0', 'UF', '0') || '',
          municipio: safeGet(emit, 'enderEmit', '0', 'xMun', '0') || '',
        },
        destinatario: {
          cnpj: safeGet(dest, 'CNPJ', '0') || safeGet(dest, 'CPF', '0'),
          razaoSocial: safeGet(dest, 'xNome', '0'),
          uf: safeGet(dest, 'enderDest', '0', 'UF', '0') || '',
          municipio: safeGet(dest, 'enderDest', '0', 'xMun', '0') || '',
        },
        produtos: extractProducts(dets),
        valorTotal: safeNum(safeGet(total, 'vNF', '0')),
        valorProdutos: safeNum(safeGet(total, 'vProd', '0')),
        valorFrete: safeNum(safeGet(total, 'vFrete', '0')),
        valorDesconto: safeNum(safeGet(total, 'vDesc', '0')),
        valorICMS: safeNum(safeGet(total, 'vICMS', '0')),
        valorIPI: safeNum(safeGet(total, 'vIPI', '0')),
        valorPIS: safeNum(safeGet(total, 'vPIS', '0')),
        valorCOFINS: safeNum(safeGet(total, 'vCOFINS', '0')),
      };

      nfes.push(nfeData);

      logs.push({
        agentName: 'ParserAgent',
        status: 'success',
        startTime: startTime.toISOString(),
        endTime: new Date().toISOString(),
        message: `✅ NF-e #${nfeData.numero} parseada com sucesso — ${nfeData.produtos.length} produtos`,
      });
    } catch (err) {
      logs.push({
        agentName: 'ParserAgent',
        status: 'error',
        startTime: startTime.toISOString(),
        endTime: new Date().toISOString(),
        message: `❌ Erro ao parsear XML ${i + 1}: ${(err as Error).message}`,
      });
    }
  }

  const endTime = new Date();
  logs.push({
    agentName: 'ParserAgent',
    status: 'success',
    startTime: startTime.toISOString(),
    endTime: endTime.toISOString(),
    durationMs: endTime.getTime() - startTime.getTime(),
    message: `Parser Agent finalizado: ${nfes.length}/${xmlContents.length} NF-e(s) processadas`,
  });

  return { nfes, logs };
}
