'use client';

import { useEffect, useState } from 'react';
import { Cpu, FileSearch, Tags, BarChart3, FileOutput, ArrowRight, CheckCircle } from 'lucide-react';

interface AgentLog {
  agentName: string;
  status: string;
  message: string;
  startTime?: string;
  endTime?: string;
  durationMs?: number;
}

interface PipelineData {
  status: string;
  pipelineId?: string;
  timestamp?: string;
  logs: AgentLog[];
  summary?: {
    totalNotas: number;
    receitaBruta: number;
    lucroLiquido: number;
  };
}

const AGENTS = [
  { 
    id: 'orchestrator', 
    name: 'Orchestrator', 
    icon: <Cpu size={28} />, 
    description: 'Coordena o pipeline',
    color: '#f59e0b',
  },
  { 
    id: 'parser', 
    name: 'Parser Agent', 
    icon: <FileSearch size={28} />, 
    description: 'Parseia XML → JSON',
    color: '#3b82f6',
  },
  { 
    id: 'classifier', 
    name: 'Classifier Agent', 
    icon: <Tags size={28} />, 
    description: 'Classifica por CFOP',
    color: '#8b5cf6',
  },
  { 
    id: 'drebuilder', 
    name: 'DRE Builder', 
    icon: <BarChart3 size={28} />, 
    description: 'Constrói DRE',
    color: '#06b6d4',
  },
  { 
    id: 'report', 
    name: 'Report Agent', 
    icon: <FileOutput size={28} />, 
    description: 'Gera relatórios',
    color: '#10b981',
  },
];

export default function AgentsPage() {
  const [data, setData] = useState<PipelineData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/pipeline')
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const hasRun = data?.status === 'completed';

  const getAgentStatus = (agentId: string): 'completed' | 'idle' => {
    if (!hasRun) return 'idle';
    const agentName = agentId.charAt(0).toUpperCase() + agentId.slice(1);
    const agentLogs = data?.logs.filter(l => l.agentName.toLowerCase().includes(agentId)) ?? [];
    return agentLogs.some(l => l.status === 'success') ? 'completed' : 'idle';
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h2>🤖 Pipeline de Agentes</h2>
          <p>Visualização do sistema multiagente</p>
        </div>
        <div className="empty-state"><div className="spinner" /></div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h2>🤖 Pipeline de Agentes</h2>
        <p>
          {hasRun 
            ? `Pipeline executado — ID: ${data?.pipelineId?.substring(0, 8)}...` 
            : 'Faça upload de NF-e para ver o pipeline em ação'}
        </p>
      </div>

      {/* Architecture explanation */}
      <div className="chart-card" style={{ marginBottom: 32 }}>
        <h3>🏗️ Arquitetura do Sistema Multiagente</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.8, marginBottom: 16 }}>
          Nosso sistema usa um <strong>pipeline de agentes especializados</strong> que seguem o padrão 
          <strong> ReAct Loop</strong> (Receive → Process → Validate → Emit). Cada agente é um módulo 
          independente que processa dados de forma determinística e registra todas as ações em um 
          <strong> audit trail</strong> completo.
        </p>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
          Diferente de frameworks como OpenClaw que requerem LLMs externos, nossos agentes são 
          <strong style={{ color: 'var(--accent-blue)' }}> rule-based</strong> — ideais para regras fiscais 
          determinísticas (CFOP, NCM, impostos). Isso garante <strong>100% de precisão</strong> e 
          <strong> zero custo de API</strong>.
        </p>
      </div>

      {/* Pipeline Visual */}
      <div className="chart-card" style={{ marginBottom: 32 }}>
        <h3>⚡ Pipeline de Execução</h3>
        <div className="pipeline-container">
          {AGENTS.map((agent, i) => (
            <div key={agent.id} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div className="pipeline-step">
                <div 
                  className={`pipeline-node ${getAgentStatus(agent.id)}`}
                  style={{ borderColor: hasRun ? agent.color : undefined }}
                >
                  {getAgentStatus(agent.id) === 'completed' ? (
                    <CheckCircle size={28} style={{ color: agent.color }} />
                  ) : (
                    <span style={{ color: agent.color }}>{agent.icon}</span>
                  )}
                </div>
                <div className="pipeline-step-label" style={{ color: agent.color }}>
                  {agent.name}
                </div>
                <div className="pipeline-step-sub">{agent.description}</div>
              </div>
              {i < AGENTS.length - 1 && (
                <div className={`pipeline-arrow ${hasRun ? 'completed' : ''}`}>
                  <ArrowRight size={24} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Agent Details Cards */}
      <div className="cards-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', marginBottom: 32 }}>
        {AGENTS.slice(1).map(agent => (
          <div key={agent.id} className="chart-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div style={{ 
                width: 40, height: 40, borderRadius: 10, 
                background: `${agent.color}20`, color: agent.color,
                display: 'flex', alignItems: 'center', justifyContent: 'center' 
              }}>
                {agent.icon}
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 15 }}>{agent.name}</h3>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{agent.description}</span>
              </div>
              <span className={`badge ${hasRun ? 'success' : 'pending'}`} style={{ marginLeft: 'auto' }}>
                {hasRun ? '✓ Done' : 'Idle'}
              </span>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              {agent.id === 'parser' && 'Recebe XML bruto de NF-e e extrai campos estruturados: emitente, destinatário, produtos, impostos, valores totais.'}
              {agent.id === 'classifier' && 'Analisa o CFOP de cada NF-e e classifica como ENTRADA (compra) ou SAÍDA (venda) com categoria contábil.'}
              {agent.id === 'drebuilder' && 'Calcula Receita Bruta, Deduções, Receita Líquida, CMV, Lucro Bruto e Lucro Líquido por mês.'}
              {agent.id === 'report' && 'Consolida todos os dados, identifica top produtos, calcula margens e gera o relatório final.'}
            </div>
          </div>
        ))}
      </div>

      {/* Execution Logs */}
      {data?.logs && data.logs.length > 0 && (
        <div>
          <h3 style={{ marginBottom: 16, fontSize: 16, fontWeight: 700 }}>📋 Log Completo de Execução</h3>
          <div className="log-list">
            {data.logs.map((log, i) => {
              const agentClass = log.agentName.toLowerCase().replace('agent', '');
              return (
                <div key={i} className="log-item">
                  <span className={`log-agent-label ${agentClass}`}>{log.agentName}</span>
                  <span className="log-message">{log.message}</span>
                  {log.durationMs !== undefined && (
                    <span className="log-time">{log.durationMs}ms</span>
                  )}
                  <span className={`badge ${log.status}`}>{log.status}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!hasRun && (
        <div className="empty-state" style={{ paddingTop: 40 }}>
          <p>⬆️ Faça upload de NF-es para ver o pipeline em execução</p>
        </div>
      )}
    </div>
  );
}
