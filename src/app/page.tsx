'use client';

import { useEffect, useState } from 'react';
import { 
  DollarSign, TrendingUp, TrendingDown, ShoppingCart, 
  FileText, ArrowUpRight, ArrowDownRight, Package
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend, Area, AreaChart
} from 'recharts';

interface Summary {
  totalNotas: number;
  totalEntradas: number;
  totalSaidas: number;
  receitaBruta: number;
  cmv: number;
  lucroLiquido: number;
  margemBruta: number;
  margemLiquida: number;
  topProdutos: { descricao: string; valor: number }[];
}

interface DREMonth {
  monthLabel: string;
  receitaBruta: number;
  cmv: number;
  lucroBruto: number;
  lucroLiquido: number;
  margemBruta: number;
  receitaLiquida: number;
}

interface DREData {
  dre: { meses: DREMonth[]; consolidado: DREMonth; periodo: string };
  summary: Summary;
}

const COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#ef4444', '#14b8a6'];

function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function DashboardPage() {
  const [data, setData] = useState<DREData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dre')
      .then(r => r.ok ? r.json() : null)
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h2>📊 Dashboard</h2>
          <p>Visão geral contábil e financeira</p>
        </div>
        <div className="empty-state">
          <div className="spinner" />
          <p>Carregando dados...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <div className="page-header">
          <h2>📊 Dashboard</h2>
          <p>Visão geral contábil e financeira</p>
        </div>
        <div className="empty-state">
          <div className="empty-state-icon">📄</div>
          <h3>Nenhum dado disponível</h3>
          <p>Faça upload de arquivos XML de NF-e na página Upload para ver os dados aqui.</p>
        </div>
      </div>
    );
  }

  const { summary, dre } = data;

  const chartData = dre.meses.map(m => ({
    name: m.monthLabel,
    receita: m.receitaBruta,
    cmv: m.cmv,
    lucro: m.lucroLiquido,
    margem: m.margemBruta,
  }));

  const pieData = [
    { name: 'Receita Líquida', value: Math.max(0, dre.consolidado.receitaLiquida - dre.consolidado.lucroBruto) },
    { name: 'Lucro Bruto', value: Math.max(0, dre.consolidado.lucroBruto) },
    { name: 'CMV', value: Math.max(0, dre.consolidado.cmv) },
  ].filter(d => d.value > 0);

  const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) => {
    if (!active || !payload) return null;
    return (
      <div style={{
        background: '#1a1a2e',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 8,
        padding: '12px 16px',
        fontSize: 13,
      }}>
        <p style={{ fontWeight: 600, marginBottom: 8 }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color, margin: '4px 0' }}>
            {p.name}: {formatBRL(p.value)}
          </p>
        ))}
      </div>
    );
  };

  return (
    <div>
      <div className="page-header">
        <h2>📊 Dashboard</h2>
        <p>Período: {dre.periodo} — {summary.totalNotas} notas processadas</p>
      </div>

      {/* Metric Cards */}
      <div className="cards-grid">
        <div className="metric-card blue">
          <div className="metric-card-icon"><DollarSign size={22} /></div>
          <div className="metric-card-label">Receita Bruta</div>
          <div className="metric-card-value">{formatBRL(summary.receitaBruta)}</div>
          <div className="metric-card-sub">
            <ArrowUpRight size={14} style={{ display: 'inline' }} /> {summary.totalSaidas} vendas
          </div>
        </div>

        <div className="metric-card red">
          <div className="metric-card-icon"><ShoppingCart size={22} /></div>
          <div className="metric-card-label">CMV</div>
          <div className="metric-card-value">{formatBRL(summary.cmv)}</div>
          <div className="metric-card-sub">
            <ArrowDownRight size={14} style={{ display: 'inline' }} /> {summary.totalEntradas} compras
          </div>
        </div>

        <div className="metric-card green">
          <div className="metric-card-icon"><TrendingUp size={22} /></div>
          <div className="metric-card-label">Lucro Líquido</div>
          <div className="metric-card-value">{formatBRL(summary.lucroLiquido)}</div>
          <div className="metric-card-sub">
            Margem: {summary.margemLiquida.toFixed(1)}%
          </div>
        </div>

        <div className="metric-card purple">
          <div className="metric-card-icon"><FileText size={22} /></div>
          <div className="metric-card-label">Notas Processadas</div>
          <div className="metric-card-value">{summary.totalNotas}</div>
          <div className="metric-card-sub">
            {summary.totalEntradas} entradas • {summary.totalSaidas} saídas
          </div>
        </div>

        <div className="metric-card amber">
          <div className="metric-card-icon"><TrendingDown size={22} /></div>
          <div className="metric-card-label">Margem Bruta</div>
          <div className="metric-card-value">{summary.margemBruta.toFixed(1)}%</div>
          <div className="metric-card-sub">
            Margem Liq: {summary.margemLiquida.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="charts-grid">
        <div className="chart-card">
          <h3>📈 Receita vs CMV vs Lucro — Mensal</h3>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={chartData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" tick={{ fill: '#9ca3af', fontSize: 12 }} />
              <YAxis tick={{ fill: '#9ca3af', fontSize: 12 }} tickFormatter={v => `R$ ${(v/1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="receita" name="Receita" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="cmv" name="CMV" fill="#ef4444" radius={[4, 4, 0, 0]} />
              <Bar dataKey="lucro" name="Lucro" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>🔄 Composição — Consolidado</h3>
          <ResponsiveContainer width="100%" height={320}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={3}
                dataKey="value"
              >
                {pieData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => formatBRL(value)} />
              <Legend 
                wrapperStyle={{ fontSize: 12, color: '#9ca3af' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Margin trend */}
      {chartData.length > 1 && (
        <div className="chart-card" style={{ marginBottom: 32 }}>
          <h3>📊 Evolução da Margem Bruta (%)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" tick={{ fill: '#9ca3af', fontSize: 12 }} />
              <YAxis tick={{ fill: '#9ca3af', fontSize: 12 }} tickFormatter={v => `${v}%`} />
              <Tooltip formatter={(value: number) => `${value.toFixed(1)}%`} />
              <Area type="monotone" dataKey="margem" name="Margem Bruta" stroke="#8b5cf6" fill="rgba(139,92,246,0.15)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Top Products */}
      {summary.topProdutos.length > 0 && (
        <div className="data-table-container">
          <div className="data-table-header">
            <h3><Package size={18} style={{ display: 'inline', marginRight: 8 }} />Top Produtos por Valor</h3>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Produto</th>
                <th style={{ textAlign: 'right' }}>Valor Total</th>
              </tr>
            </thead>
            <tbody>
              {summary.topProdutos.map((p, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{p.descricao}</td>
                  <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatBRL(p.valor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
