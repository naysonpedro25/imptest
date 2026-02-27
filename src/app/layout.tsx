'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, Upload, FileText, Cpu, 
  TrendingUp, Activity 
} from 'lucide-react';
import './globals.css';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/upload', label: 'Upload NF-e', icon: Upload },
  { href: '/transactions', label: 'Transações', icon: FileText },
  { href: '/dre', label: 'DRE', icon: TrendingUp },
  { href: '/agents', label: 'Pipeline de Agentes', icon: Cpu },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <title>NF-e Agent — Análise Inteligente de Notas Fiscais</title>
        <meta name="description" content="Sistema multiagente para análise de NF-e e construção de DRE" />
      </head>
      <body>
        <div className="app-layout">
          <Sidebar />
          <main className="main-content">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}

function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">⚡</div>
          <div className="sidebar-logo-text">
            <h1>NF-e Agent</h1>
            <span>Multi-Agent System</span>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section-label">Navegação</div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link 
              key={item.href} 
              href={item.href} 
              className={`sidebar-link ${isActive ? 'active' : ''}`}
            >
              <Icon />
              {item.label}
              {item.href === '/agents' && (
                <span className="sidebar-badge">AI</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-status">
          <Activity size={14} />
          <span>v1.0 MVP — Agentes Ativos</span>
          <div className="sidebar-status-dot" />
        </div>
      </div>
    </aside>
  );
}
