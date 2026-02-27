'use client';

import { useEffect, useState } from 'react';

interface DRELine {
  label: string;
  value: number;
  percentage?: number;
  isSubtotal?: boolean;
  isTotal?: boolean;
  indent?: number;
}

interface DREMonth {
  monthLabel: string;
  receitaBruta: number;
  lucroBruto: number;
  lucroLiquido: number;
  margemBruta: number;
  margemLiquida: number;
  lines: DRELine[];
}

interface DREData {
  dre: {
    meses: DREMonth[];
    consolidado: DREMonth;
    periodo: string;
    totalNotas: number;
  };
}

export default function DREPage() {
  const [data, setData] = useState<DREData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<string>('consolidado');

  useEffect(() => {
    fetch('/api/dre')
      .then(r => r.ok ? r.json() : null)
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const formatBRL = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h2>📊 DRE — Demonstração do Resultado</h2>
          <p>Resultado contábil calculado automaticamente</p>
        </div>
        <div className="empty-state"><div className="spinner" /></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <div className="page-header">
          <h2>📊 DRE — Demonstração do Resultado</h2>
          <p>Resultado contábil calculado automaticamente</p>
        </div>
        <div className="empty-state">
          <div className="empty-state-icon">📊</div>
          <h3>Nenhuma DRE gerada</h3>
          <p>Faça upload de XMLs de NF-e para gerar a DRE automaticamente.</p>
        </div>
      </div>
    );
  }

  const { dre } = data;
  const current = selectedMonth === 'consolidado' 
    ? dre.consolidado 
    : dre.meses.find(m => m.monthLabel === selectedMonth) ?? dre.consolidado;

  return (
    <div>
      <div className="page-header">
        <h2>📊 DRE — Demonstração do Resultado</h2>
        <p>Período: {dre.periodo} — {dre.totalNotas} notas processadas</p>
      </div>

      {/* Month selector */}
      <div className="filter-bar">
        <button 
          className={`filter-btn ${selectedMonth === 'consolidado' ? 'active' : ''}`}
          onClick={() => setSelectedMonth('consolidado')}
        >
          Consolidado
        </button>
        {dre.meses.map(m => (
          <button 
            key={m.monthLabel} 
            className={`filter-btn ${selectedMonth === m.monthLabel ? 'active' : ''}`}
            onClick={() => setSelectedMonth(m.monthLabel)}
          >
            {m.monthLabel}
          </button>
        ))}
      </div>

      {/* Summary Cards */}
      <div className="cards-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 24 }}>
        <div className="metric-card blue">
          <div className="metric-card-label">Receita Bruta</div>
          <div className="metric-card-value" style={{ fontSize: 22 }}>{formatBRL(current.receitaBruta)}</div>
        </div>
        <div className="metric-card green">
          <div className="metric-card-label">Lucro Bruto</div>
          <div className="metric-card-value" style={{ fontSize: 22 }}>{formatBRL(current.lucroBruto)}</div>
          <div className="metric-card-sub">Margem: {current.margemBruta.toFixed(1)}%</div>
        </div>
        <div className="metric-card purple">
          <div className="metric-card-label">Lucro Líquido</div>
          <div className="metric-card-value" style={{ fontSize: 22 }}>{formatBRL(current.lucroLiquido)}</div>
          <div className="metric-card-sub">Margem: {current.margemLiquida.toFixed(1)}%</div>
        </div>
      </div>

      {/* DRE Table */}
      <div className="data-table-container">
        <div className="data-table-header">
          <h3>📋 DRE Detalhada — {selectedMonth === 'consolidado' ? 'Consolidado' : selectedMonth}</h3>
        </div>
        <table className="dre-table">
          <thead>
            <tr>
              <th>Descrição</th>
              <th>Valor (R$)</th>
              <th>%</th>
            </tr>
          </thead>
          <tbody>
            {current.lines.map((line, i) => {
              const isNeg = line.value < 0;
              return (
                <tr 
                  key={i} 
                  className={`${line.isSubtotal ? 'subtotal' : ''} ${line.isTotal ? 'total' : ''} ${isNeg ? 'negative' : ''}`}
                >
                  <td className={line.indent ? `indent-${line.indent}` : ''}>
                    {line.label}
                  </td>
                  <td>{formatBRL(Math.abs(line.value))}</td>
                  <td>{line.percentage !== undefined ? `${line.percentage.toFixed(1)}%` : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* All months comparison */}
      {dre.meses.length > 1 && (
        <div className="data-table-container" style={{ marginTop: 32 }}>
          <div className="data-table-header">
            <h3>📈 Comparativo Mensal</h3>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Mês</th>
                <th style={{ textAlign: 'right' }}>Receita Bruta</th>
                <th style={{ textAlign: 'right' }}>Lucro Bruto</th>
                <th style={{ textAlign: 'right' }}>Lucro Líquido</th>
                <th style={{ textAlign: 'right' }}>Margem Bruta</th>
                <th style={{ textAlign: 'right' }}>Margem Líquida</th>
              </tr>
            </thead>
            <tbody>
              {dre.meses.map((m, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{m.monthLabel}</td>
                  <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatBRL(m.receitaBruta)}</td>
                  <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: m.lucroBruto >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}>{formatBRL(m.lucroBruto)}</td>
                  <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: m.lucroLiquido >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}>{formatBRL(m.lucroLiquido)}</td>
                  <td style={{ textAlign: 'right' }}>{m.margemBruta.toFixed(1)}%</td>
                  <td style={{ textAlign: 'right' }}>{m.margemLiquida.toFixed(1)}%</td>
                </tr>
              ))}
              <tr className="subtotal" style={{ borderTop: '2px solid var(--border-color)' }}>
                <td style={{ fontWeight: 700, color: 'var(--accent-blue)' }}>Consolidado</td>
                <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatBRL(dre.consolidado.receitaBruta)}</td>
                <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--accent-green)' }}>{formatBRL(dre.consolidado.lucroBruto)}</td>
                <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--accent-green)' }}>{formatBRL(dre.consolidado.lucroLiquido)}</td>
                <td style={{ textAlign: 'right', fontWeight: 700 }}>{dre.consolidado.margemBruta.toFixed(1)}%</td>
                <td style={{ textAlign: 'right', fontWeight: 700 }}>{dre.consolidado.margemLiquida.toFixed(1)}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
