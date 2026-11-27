import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { CopilotDrawer } from './components/CopilotDrawer';
import { Bot, Sparkles } from 'lucide-react';

// Pages
import { Dashboard } from './pages/Dashboard';
import { AuditCenter } from './pages/AuditCenter';
import { Transactions } from './pages/Transactions';
import { MoneyTrail } from './pages/MoneyTrail';
import { Disputes } from './pages/Disputes';
import { Analytics } from './pages/Analytics';
import { CommercialTermsPage } from './pages/CommercialTerms';
import { OutletsPage } from './pages/Outlets';
import { Login } from './pages/Login';
import PayoutGuardLightLanding from './components/ui/payoutguard-light-landing-page';

import { LangProvider, useT } from './i18n';

const MainLayout: React.FC = () => {
  const { isLoading } = useWorkspace();
  const t = useT();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [copilotInitialQuery, setCopilotInitialQuery] = useState<string | undefined>(undefined);
  const location = useLocation();
  const navigate = useNavigate();

  // If path is /copilot or /chatbot, auto-open the copilot drawer
  useEffect(() => {
    if (location.pathname === '/copilot' || location.pathname === '/chatbot') {
      setIsCopilotOpen(true);
    }
  }, [location.pathname]);

  // Global custom event listener to open copilot with grounded prompt
  useEffect(() => {
    const handleOpenCopilot = (e: any) => {
      if (e.detail?.query) {
        setCopilotInitialQuery(e.detail.query);
      }
      setIsCopilotOpen(true);
    };
    window.addEventListener('open-copilot', handleOpenCopilot);
    return () => window.removeEventListener('open-copilot', handleOpenCopilot);
  }, []);

  const handleCloseCopilot = () => {
    setIsCopilotOpen(false);
    // If the URL was /copilot or /chatbot, cleanly revert to /
    if (location.pathname === '/copilot' || location.pathname === '/chatbot') {
      navigate('/', { replace: true });
    }
  };

  const handleOpenCopilot = (query?: string) => {
    if (query) {
      setCopilotInitialQuery(query);
    }
    setIsCopilotOpen(true);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3 text-white">
          <div className="w-8 h-8 border-2 border-brand-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono text-slate-400">Loading PayoutGuard Workspace...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden font-sans relative">
      {/* Sidebar */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        openCopilot={() => handleOpenCopilot()}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Header */}
        <Header openCopilot={() => handleOpenCopilot()} />

        {/* Scrollable View via Outlet */}
        <main className="flex-1 overflow-y-auto relative">
          <Outlet />

          {/* Persistent Floating Chatbot Launcher Button */}
          {!isCopilotOpen && (
            <button
              onClick={() => handleOpenCopilot()}
              title={t('ask_payoutguard', 'Ask PayoutGuard')}
              className="fixed bottom-6 right-6 z-40 bg-gradient-to-r from-brand-900 via-brand-800 to-brand-900 hover:from-brand-800 hover:to-brand-700 text-white pl-4 pr-5 py-3 rounded-full shadow-xl hover:shadow-2xl transition-all duration-200 flex items-center space-x-3 border border-brand-600/50 group hover:scale-105 cursor-pointer backdrop-blur-md"
            >
              <div className="relative flex items-center justify-center w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-400">
                <Bot className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full animate-ping" />
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full" />
              </div>
              <div className="flex flex-col text-left">
                <span className="text-xs font-bold flex items-center gap-1.5 leading-tight text-white">
                  {t('ask_payoutguard', 'Ask PayoutGuard')} <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                </span>
                <span className="text-[10px] text-brand-200 font-medium leading-tight">{t('ai_financial_assistant', 'AI Financial Assistant')}</span>
              </div>
            </button>
          )}
        </main>
      </div>

      {/* AI Copilot Drawer */}
      <CopilotDrawer
        isOpen={isCopilotOpen}
        onClose={handleCloseCopilot}
        initialQuery={copilotInitialQuery}
        onClearInitialQuery={() => setCopilotInitialQuery(undefined)}
      />
    </div>
  );
};

export default function App() {
  return (
    <Router>
      <LangProvider>
        <WorkspaceProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/landing" element={<PayoutGuardLightLanding />} />
            <Route element={<MainLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/copilot" element={<Dashboard />} />
              <Route path="/chatbot" element={<Dashboard />} />
              <Route path="/audit" element={<AuditCenter />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/money-trail" element={<MoneyTrail />} />
              <Route path="/disputes" element={<Disputes />} />
              <Route path="/outlets" element={<OutletsPage />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/terms" element={<CommercialTermsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </WorkspaceProvider>
      </LangProvider>
    </Router>
  );
}
