import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { useT } from '../../i18n';
import { 
  LayoutDashboard, 
  FileCheck2, 
  Receipt, 
  GitCommitHorizontal, 
  Scale, 
  BarChart3, 
  FileText, 
  Bot, 
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Store
} from 'lucide-react';

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  openCopilot: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isCollapsed, setIsCollapsed, openCopilot }) => {
  const t = useT();
  const navItems = [
    { name: t('nav_overview', 'My Business Overview'), path: '/', icon: LayoutDashboard },
    { name: t('nav_audit', 'Check My Payouts'), path: '/audit', icon: FileCheck2 },
    { name: t('nav_transactions', 'All Orders & Payments'), path: '/transactions', icon: Receipt },
    { name: t('nav_money_trail', 'Where Did My Money Go?'), path: '/money-trail', icon: GitCommitHorizontal },
    { name: t('nav_disputes', 'Payment Issues & Claims'), path: '/disputes', icon: Scale },
    { name: t('nav_outlets', 'My Outlets'), path: '/outlets', icon: Store },
    { name: t('nav_analytics', 'Business Insights'), path: '/analytics', icon: BarChart3 },
    { name: t('nav_terms', 'My Platform Rates & Agreement'), path: '/terms', icon: FileText },
  ];

  return (
    <aside
      className={`bg-brand-900 text-white flex flex-col transition-all duration-300 relative border-r border-brand-800 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-brand-800">
        <Link
          to="/"
          className="flex items-center space-x-3 overflow-hidden cursor-pointer group hover:opacity-90 transition"
          title={t('nav_overview', 'My Business Overview')}
        >
          <div className="w-9 h-9 rounded-lg bg-accent-blue flex items-center justify-center flex-shrink-0 shadow-sm group-hover:scale-105 transition-transform">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-base tracking-tight text-white flex items-center gap-1.5">
                PayoutGuard <span className="text-xs bg-brand-700 text-brand-200 px-1.5 py-0.5 rounded font-mono">AI</span>
              </span>
              <span className="text-[10px] text-brand-300 font-medium">{t('app_tagline', 'Payout Protection for Restaurants')}</span>
            </div>
          )}
        </Link>
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="text-brand-400 hover:text-white p-1 rounded hover:bg-brand-800 transition"
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-accent-blue text-white shadow-sm'
                    : 'text-brand-200 hover:bg-brand-800 hover:text-white'
                } ${isCollapsed ? 'justify-center px-0' : ''}`
              }
              title={isCollapsed ? item.name : undefined}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {!isCollapsed && <span className="leading-snug">{item.name}</span>}
            </NavLink>
          );
        })}

        {/* Ask PayoutGuard Action Item */}
        <div className="pt-4 mt-4 border-t border-brand-800">
          <NavLink
            to="/copilot"
            onClick={openCopilot}
            className={({ isActive }) =>
              `w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-emerald-300 bg-emerald-950/40 border border-emerald-700/50 hover:bg-emerald-900/50 transition-colors ${
                isActive ? 'ring-2 ring-emerald-400 bg-emerald-900/60 shadow-sm' : ''
              } ${isCollapsed ? 'justify-center px-0' : ''}`
            }
            title={t('nav_copilot', 'Ask PayoutGuard')}
          >
            <Bot className="w-5 h-5 flex-shrink-0 text-emerald-400" />
            {!isCollapsed && (
              <div className="flex items-center justify-between w-full">
                <span>{t('nav_copilot', 'Ask PayoutGuard')}</span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-mono">{t('assistant_badge', 'Assistant')}</span>
              </div>
            )}
          </NavLink>
        </div>
      </nav>

      {/* Footer Tagline */}
      {!isCollapsed && (
        <div className="p-4 border-t border-brand-800 text-[11px] text-brand-300 leading-tight">
          <p className="font-medium text-brand-200">{t('footer_quote', '“Every Order Accounted For. Every Deduction Explained.”')}</p>
          <p className="text-[10px] text-brand-400 mt-1">{t('footer_sub', 'Made for Indian restaurants on Zomato & Swiggy')}</p>
        </div>
      )}
    </aside>
  );
};
