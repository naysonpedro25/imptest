'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, ArrowDownRight, Filter } from 'lucide-react';

interface Transaction {
  nfeId: string;
  numero: string;
  dataEmissao: string;
  tipo: 'ENTRADA' | 'SAIDA';
  categoria: string;
  categoriaLabel: string;
  emitente: { razaoSocial: string; uf: string };
  destinatario: { razaoSocial: string; uf: string };
  valorTotal: number;
  valorProdutos: number;
  impostos: { icms: number; pis: number; cofins: number; total: number };
  cfopPrincipal: string;
  produtos: { descricao: string; quantidade: number; valorTotal: number }[];
}

type FilterType = 'TODOS' | 'ENTRADA' | 'SAIDA';

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('TODOS');

  useEffect(() => {
    fetch('/api/transactions')
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setTransactions(d.transactions); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filtered = filter === 'TODOS' 
    ? transactions 
    : transactions.filter(t => t.tipo === filter);

  const formatBRL = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const formatDate = (d: string) => {
    try { return new Date(d).toLocaleDateString('pt-BR'); } 
    catch { return d; }
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h2>📑 Transações</h2>
          <p>Notas fiscais classificadas por tipo</p>
        </div>
        <div className="empty-state"><div className="spinner" /></div>
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div>
        <div className="page-header">
          <h2>📑 Transações</h2>
          <p>Notas fiscais classificadas por tipo</p>
        </div>
        <div className="empty-state">
          <div className="empty-state-icon">📑</div>
          <h3>Nenhuma transação encontrada</h3>
          <p>Faça upload de XMLs de NF-e para visualizar as transações classificadas.</p>
        </div>
      </div>
    );
  }

  const totalEntradas = transactions.filter(t => t.tipo === 'ENTRADA').length;
  const totalSaidas = transactions.filter(t => t.tipo === 'SAIDA').length;

  return (
    <div>
      <div className="page-header">
        <h2>📑 Transações</h2>
        <p>{transactions.length} transações classificadas — {totalEntradas} entradas, {totalSaidas} saídas</p>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        <Filter size={16} style={{ color: 'var(--text-muted)', marginRight: 4, marginTop: 8 }} />
        {(['TODOS', 'ENTRADA', 'SAIDA'] as FilterType[]).map(f => (
          <button 
            key={f} 
            className={`filter-btn ${filter === f ? 'active' : ''}`}
            onClick={() => setFilter(f)}
          >
            {f === 'TODOS' ? 'Todos' : f === 'ENTRADA' ? '↓ Entradas' : '↑ Saídas'}
            {f === 'ENTRADA' && ` (${totalEntradas})`}
            {f === 'SAIDA' && ` (${totalSaidas})`}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>NF-e</th>
              <th>Data</th>
              <th>Tipo</th>
              <th>Classificação</th>
              <th>CFOP</th>
              <th>Emitente</th>
              <th>Destinatário</th>
              <th style={{ textAlign: 'right' }}>Valor</th>
              <th style={{ textAlign: 'right' }}>Impostos</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((t, i) => (
              <tr key={i}>
                <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>#{t.numero}</td>
                <td>{formatDate(t.dataEmissao)}</td>
                <td>
                  <span className={`badge ${t.tipo.toLowerCase()}`}>
                    {t.tipo === 'ENTRADA' ? <ArrowDownRight size={12} /> : <ArrowUpRight size={12} />}
                    {t.tipo}
                  </span>
                </td>
                <td>{t.categoriaLabel}</td>
                <td style={{ fontFamily: 'monospace' }}>{t.cfopPrincipal}</td>
                <td>{t.emitente.razaoSocial.substring(0, 25)}</td>
                <td>{t.destinatario.razaoSocial.substring(0, 25)}</td>
                <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontWeight: 600, color: t.tipo === 'SAIDA' ? 'var(--accent-green)' : 'var(--accent-red)' }}>
                  {formatBRL(t.valorTotal)}
                </td>
                <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: 'var(--text-muted)' }}>
                  {formatBRL(t.impostos.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
