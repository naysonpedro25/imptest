'use client';

import { useState, useRef, useCallback } from 'react';
import { Upload, FileText, X, CheckCircle, Loader, Zap } from 'lucide-react';

interface UploadResult {
  success: boolean;
  totalNfes: number;
  totalTransactions: number;
  summary: {
    receitaBruta: number;
    cmv: number;
    lucroLiquido: number;
    totalNotas: number;
  };
  logs: { agentName: string; message: string; status: string }[];
}

export default function UploadPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const xmlFiles = Array.from(newFiles).filter(f => 
      f.name.endsWith('.xml') || f.type === 'text/xml' || f.type === 'application/xml'
    );
    setFiles(prev => [...prev, ...xmlFiles]);
  }, []);

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files);
    }
  }, [addFiles]);

  const handleUpload = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setResult(null);

    const formData = new FormData();
    files.forEach(f => formData.append('files', f));

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      setResult(data);
    } catch (err) {
      console.error(err);
    }
    setProcessing(false);
  };

  const loadSamples = async () => {
    setProcessing(true);
    setResult(null);

    const sampleFiles = [
      '/samples/nfe_venda_jan.xml',
      '/samples/nfe_compra_jan.xml',
      '/samples/nfe_venda_fev.xml',
      '/samples/nfe_compra_fev.xml',
      '/samples/nfe_venda_mar.xml',
    ];

    const xmlContents: string[] = [];
    for (const path of sampleFiles) {
      const res = await fetch(path);
      const text = await res.text();
      xmlContents.push(text);
    }

    // Create form data with sample files
    const formData = new FormData();
    xmlContents.forEach((xml, i) => {
      const blob = new Blob([xml], { type: 'text/xml' });
      formData.append('files', blob, sampleFiles[i].split('/').pop()!);
    });

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      setResult(data);
      setFiles([]);
    } catch (err) {
      console.error(err);
    }
    setProcessing(false);
  };

  const formatBRL = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  return (
    <div>
      <div className="page-header">
        <h2>📤 Upload de NF-e</h2>
        <p>Arraste arquivos XML de NF-e ou clique para selecionar</p>
      </div>

      {result?.success && (
        <div className="success-banner">
          <CheckCircle size={20} />
          <span>
            <strong>{result.totalNfes} NF-e(s)</strong> processadas com sucesso! 
            Receita: {formatBRL(result.summary.receitaBruta)} — 
            Veja o <a href="/" style={{ color: 'inherit', textDecoration: 'underline' }}>Dashboard</a>
          </span>
        </div>
      )}

      {/* Upload Zone */}
      <div 
        className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <div className="upload-zone-icon">
          <Upload size={28} />
        </div>
        <h3>Arraste seus arquivos XML aqui</h3>
        <p>ou clique para selecionar arquivos de NF-e</p>
        <input 
          ref={fileInputRef} 
          type="file" 
          accept=".xml" 
          multiple 
          hidden 
          onChange={e => e.target.files && addFiles(e.target.files)}
        />
        <button className="upload-btn" onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}>
          <Upload size={16} /> Selecionar Arquivos
        </button>
      </div>

      <div style={{ textAlign: 'center', marginTop: 16 }}>
        <button className="sample-btn" onClick={loadSamples} disabled={processing}>
          <Zap size={16} /> Carregar Dados de Exemplo (5 NF-es)
        </button>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="file-list">
          {files.map((f, i) => (
            <div key={i} className="file-item">
              <FileText size={18} className="file-item-icon" />
              <span className="file-item-name">{f.name}</span>
              <span className="file-item-size">{(f.size / 1024).toFixed(1)} KB</span>
              <button className="file-item-remove" onClick={() => removeFile(i)}>
                <X size={16} />
              </button>
            </div>
          ))}

          <button 
            className="upload-btn" 
            onClick={handleUpload} 
            disabled={processing}
            style={{ marginTop: 16 }}
          >
            {processing ? <Loader size={16} className="spinner" /> : <Upload size={16} />}
            {processing ? 'Processando...' : `Processar ${files.length} arquivo(s)`}
          </button>
        </div>
      )}

      {/* Processing */}
      {processing && (
        <div className="processing-overlay">
          <div className="spinner" />
          <h3>🤖 Pipeline de Agentes em Execução...</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>
            Parser → Classifier → DRE Builder → Report
          </p>
        </div>
      )}

      {/* Result Logs */}
      {result?.logs && result.logs.length > 0 && (
        <div style={{ marginTop: 32 }}>
          <h3 style={{ marginBottom: 16, fontSize: 16, fontWeight: 700 }}>📋 Log de Execução do Pipeline</h3>
          <div className="log-list">
            {result.logs.map((log, i) => {
              const agentClass = log.agentName.toLowerCase().replace('agent', '');
              return (
                <div key={i} className="log-item">
                  <span className={`log-agent-label ${agentClass}`}>{log.agentName}</span>
                  <span className="log-message">{log.message}</span>
                  <span className={`badge ${log.status}`}>{log.status}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
