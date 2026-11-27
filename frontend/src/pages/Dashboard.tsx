import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiClient } from '../lib/api';
import { AnalyticsSummary, Discrepancy } from '../types';
import { 
  LABELS, 
  CLASSIFICATION_FRIENDLY, 
  CATEGORY_FRIENDLY, 
  PRIORITY_FRIENDLY,
  DISPUTE_STATUS_FRIENDLY 
} from '../lib/dictionary';
import { 
  DollarSign, 
  AlertTriangle, 
  CheckCircle, 
  CheckCircle2,
  Scale, 
  TrendingDown, 
  TrendingUp,
  ArrowUpRight, 
  ShieldAlert,
  Clock,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Search,
  Filter,
  Download,
  Play,
  Info,
  Store,
  Calendar,
  Layers,
  ChevronLeft,
  FileSpreadsheet,
  Check,
  HelpCircle,
  Sparkles,
  Bot,
  Copy,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  BarChart3,
  PieChart as PieChartIcon,
  Activity,
  Receipt
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart, 
  Pie, 
  Cell,
  Line,
  ComposedChart
} from 'recharts';
import { Link, useNavigate } from 'react-router-dom';
import { OutletSelector } from '../components/common/OutletSelector';
import { useT } from '../i18n';

const CATEGORY_COLORS: Record<string, string> = {
  commission_overcharge: '#ef4444',
  missing_settlement: '#f97316',
  duplicate_deduction: '#dc2626',
  unauthorized_deduction: '#eab308',
  delayed_settlement: '#3b82f6',
  cross_period_resolved: '#10b981',
  insufficient_evidence: '#8b5cf6',
  reconciled_exact: '#10b981',
};

const CLASSIFICATION_COLORS: Record<string, string> = {
  reconciled: '#10b981',
  verified_mismatch: '#ef4444',
  potential_discrepancy: '#f97316',
  insufficient_evidence: '#8b5cf6',
  pending_settlement: '#3b82f6',
};

export const Dashboard: React.FC = () => {
  const t = useT();
  const { currentRestaurant, outlets, selectedOutletId, setSelectedOutletId, isDemoWorkspace } = useWorkspace();
  const navigate = useNavigate();

  // Filter States
  const [period, setPeriod] = useState<string>('30d');
  const [platform, setPlatform] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [classificationFilter, setClassificationFilter] = useState<string>('all');
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(5);

  // Sorting State
  const [sortField, setSortField] = useState<'priority_score' | 'difference_amount' | 'expected_payout' | 'created_at'>('priority_score');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Data States
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [discrepancies, setDiscrepancies] = useState<Discrepancy[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [activeTooltip, setActiveTooltip] = useState<string | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);

  // Progressive Disclosure: Expand / Collapse States
  const [isAttentionExpanded, setIsAttentionExpanded] = useState<boolean>(true);
  const [expandedCharts, setExpandedCharts] = useState<Record<string, boolean>>({
    trends: true,
    distribution: false,
    deductions: false,
    categories: false,
  });
  const [isMoreMetricsExpanded, setIsMoreMetricsExpanded] = useState<boolean>(false);
  const [isFullTableOpen, setIsFullTableOpen] = useState<boolean>(false);
  const [activeTableTab, setActiveTableTab] = useState<'issues' | 'all'>('issues');

  // Ref to scroll to table on drilldown
  const tableSectionRef = useRef<HTMLDivElement>(null);

  const toggleChart = (key: string) => {
    setExpandedCharts(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleAllCharts = (expand: boolean) => {
    setExpandedCharts({
      trends: expand,
      distribution: expand,
      deductions: expand,
      categories: expand,
    });
  };

  const areAllChartsExpanded = useMemo(() => {
    return Object.values(expandedCharts).every(Boolean);
  }, [expandedCharts]);

  const handleSort = (field: 'priority_score' | 'difference_amount' | 'expected_payout' | 'created_at') => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  // Load Dashboard Data
  const fetchDashboardData = async (isManualRefresh = false) => {
    if (!currentRestaurant) return;
    if (isManualRefresh) setIsRefreshing(true);
    else setLoading(true);
    try {
      const outletParam = selectedOutletId !== 'all' ? `&outlet_id=${selectedOutletId}` : '';
      const platformParam = platform !== 'all' ? `&platform=${platform}` : '';
      const periodParam = period !== 'all' ? `&period=${period}` : '';

      // 1. Fetch Analytics Summary
      const analyticsData: AnalyticsSummary = await apiClient(
        `/analytics/summary?restaurant_id=${currentRestaurant.id}${outletParam}${platformParam}${periodParam}`
      );
      setSummary(analyticsData);

      // 2. Fetch Discrepancies
      const discList: Discrepancy[] = await apiClient(
        `/discrepancies?restaurant_id=${currentRestaurant.id}${outletParam}${platformParam}`
      );
      setDiscrepancies(discList);
      setLastRefreshed(new Date());
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [currentRestaurant, selectedOutletId, platform, period]);

  // Outlets Map for Name Resolution
  const outletMap = useMemo(() => {
    const map = new Map<string, string>();
    outlets.forEach(o => map.set(o.id, o.name));
    return map;
  }, [outlets]);

  // Filtered Priority Queue
  const filteredDiscrepancies = useMemo(() => {
    return discrepancies.filter(d => {
      if (activeTableTab === 'issues' && d.classification === 'reconciled') return false;
      if (classificationFilter !== 'all' && d.classification !== classificationFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesId = d.platform_order_id.toLowerCase().includes(q);
        const matchesCategory = d.category.toLowerCase().includes(q);
        const matchesFriendlyCat = CATEGORY_FRIENDLY[d.category]?.label.toLowerCase().includes(q);
        const matchesReasons = d.priority_reasons?.some(r => r.toLowerCase().includes(q));
        if (!matchesId && !matchesCategory && !matchesFriendlyCat && !matchesReasons) return false;
      }
      return true;
    });
  }, [discrepancies, classificationFilter, searchQuery, activeTableTab]);

  // Sorted Discrepancies
  const sortedDiscrepancies = useMemo(() => {
    return [...filteredDiscrepancies].sort((a, b) => {
      let valA: any = a[sortField];
      let valB: any = b[sortField];
      if (sortField === 'created_at') {
        valA = new Date(valA).getTime();
        valB = new Date(valB).getTime();
      } else {
        valA = Number(valA);
        valB = Number(valB);
      }
      return sortDirection === 'asc' ? valA - valB : valB - valA;
    });
  }, [filteredDiscrepancies, sortField, sortDirection]);

  // Top Actionable Issues (Top 3 for Needs Your Attention)
  const topAttentionIssues = useMemo(() => {
    return discrepancies
      .filter(d => d.classification !== 'reconciled')
      .sort((a, b) => Number(b.priority_score) - Number(a.priority_score))
      .slice(0, 3);
  }, [discrepancies]);

  // Paginated Discrepancies
  const paginatedDiscrepancies = useMemo(() => {
    const startIndex = (page - 1) * pageSize;
    return sortedDiscrepancies.slice(startIndex, startIndex + pageSize);
  }, [sortedDiscrepancies, page, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredDiscrepancies.length / pageSize));

  // Copy Order ID with micro-feedback
  const handleCopyOrder = (orderId: string) => {
    navigator.clipboard.writeText(orderId);
    setCopiedOrderId(orderId);
    setTimeout(() => setCopiedOrderId(null), 2000);
  };

  // Drilldown helper: Focus on specific classification and open full table
  const handleDrilldown = (targetClassification: string) => {
    setClassificationFilter(targetClassification);
    setIsFullTableOpen(true);
    setPage(1);
    setTimeout(() => {
      tableSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  // Export CSV Report in Plain Language
  const handleExportCSV = () => {
    if (!summary || discrepancies.length === 0) return;

    const headers = [
      'Order ID',
      'Platform',
      'Outlet / Branch',
      'Payment Status',
      'What Happened (Reason)',
      'Money You Should Receive (INR)',
      'Money Received (INR)',
      'Payment Difference (INR)',
      'Priority Score',
      'Action Required',
      'Date'
    ];

    const rows = filteredDiscrepancies.map(d => [
      d.platform_order_id,
      d.platform.toUpperCase(),
      outletMap.get(d.outlet_id) || 'General',
      CLASSIFICATION_FRIENDLY[d.classification]?.label || d.classification,
      CATEGORY_FRIENDLY[d.category]?.label || d.category,
      Number(d.expected_payout).toFixed(2),
      Number(d.actual_payout).toFixed(2),
      Number(d.difference_amount).toFixed(2),
      Number(d.priority_score).toFixed(1),
      PRIORITY_FRIENDLY[d.priority_level]?.label || d.priority_level,
      new Date(d.created_at).toLocaleDateString()
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + 
      [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `PayoutGuard_Payment_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Chart Data: Categories
  const categoryChartData = useMemo(() => {
    if (!summary?.discrepancy_categories_breakdown) return [];
    return Object.entries(summary.discrepancy_categories_breakdown).map(([cat, count]) => ({
      name: CATEGORY_FRIENDLY[cat]?.label || cat.replace(/_/g, ' '),
      value: count,
      color: CATEGORY_COLORS[cat] || '#64748b'
    }));
  }, [summary]);

  // Chart Data: Classification
  const classificationChartData = useMemo(() => {
    if (!summary?.classification_breakdown) return [];
    return Object.entries(summary.classification_breakdown).map(([cls, count]) => ({
      name: CLASSIFICATION_FRIENDLY[cls]?.label || cls.replace(/_/g, ' '),
      value: count,
      color: CLASSIFICATION_COLORS[cls] || '#94a3b8'
    }));
  }, [summary]);

  // Chart Data: Deductions Breakdown
  const deductionsChartData = useMemo(() => {
    if (!summary?.deductions_breakdown) return [];
    const labels: Record<string, string> = {
      commission: "Platform's Share (20%)",
      payment_gateway: 'Online Payment Fee (2%)',
      taxes_gst: 'GST on Platform Fees (18%)',
      customer_discounts: 'Discount Paid by You',
      cancellations_refunds: 'Refunds / Cancellations',
      other_deductions: 'Other Charges'
    };
    return Object.entries(summary.deductions_breakdown).map(([key, val]) => ({
      category: labels[key] || key.replace(/_/g, ' '),
      amount: Number(val),
    }));
  }, [summary]);

  if (loading || !summary) {
    return (
      <div className="p-4 sm:p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
        <div className="h-20 bg-slate-200/80 rounded-2xl w-full animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200 p-4 animate-pulse space-y-2 shadow-2xs">
              <div className="h-3.5 bg-slate-200 rounded w-1/2" />
              <div className="h-6 bg-slate-200 rounded w-3/4" />
              <div className="h-2.5 bg-slate-100 rounded w-full" />
            </div>
          ))}
        </div>
        <div className="h-44 bg-white rounded-2xl border border-slate-200 animate-pulse shadow-2xs" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* ============================================================== */}
      {/* LEVEL 1 — TOP SECTION: HEADER & COMMAND BAR */}
      {/* ============================================================== */}
      <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/90 p-5 md:p-6 shadow-xs space-y-4 relative overflow-hidden">
        {/* Subtle brand glow */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-brand-500/5 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                {t('dash_title', LABELS.dashboard.simple)}
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse mr-1.5" />
                {t('live_audit_active', 'Live Audit Active')}
              </span>
            </div>
            <p className="text-xs md:text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
              {t('dash_subtitle', "Here’s how your restaurant payments are looking. Clean summary first, with full details whenever you need them.")}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Refresh Live Data */}
            <button
              onClick={() => fetchDashboardData(true)}
              disabled={isRefreshing}
              title="Refresh settlement & audit calculations"
              className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 shadow-2xs hover:shadow-xs transition flex items-center space-x-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isRefreshing ? 'animate-spin text-brand-600' : ''}`} />
              <span className="hidden sm:inline">{isRefreshing ? t('refreshing', 'Refreshing...') : t('refresh', 'Refresh')}</span>
            </button>

            {/* Download Report Action */}
            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 shadow-2xs hover:shadow-xs transition flex items-center space-x-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>{t('export_csv', 'Export CSV')}</span>
            </button>

            {/* Check My Payouts CTA */}
            <Link
              to="/audit"
              className="px-4 py-2 bg-gradient-to-r from-brand-900 to-brand-800 hover:from-brand-800 hover:to-brand-700 text-white text-xs font-semibold rounded-xl shadow-xs hover:shadow-md transition flex items-center space-x-2"
            >
              <Play className="w-3.5 h-3.5 fill-current text-emerald-400" />
              <span>{t('check_payouts_cta', 'Check My Payouts')}</span>
            </Link>
          </div>
        </div>

        {/* Global Filter Bar */}
        <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Date Range Selector Segmented Control */}
            <div className="inline-flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-1" />
              {(['7d', '30d', 'mtd', 'all'] as const).map(p => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    period === p
                      ? 'bg-white text-brand-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                >
                  {p === '7d' ? t('period_7d', 'Last 7 Days') : p === '30d' ? t('period_30d', 'Last 30 Days') : p === 'mtd' ? t('period_mtd', 'This Month') : t('period_all', 'All Time')}
                </button>
              ))}
            </div>

            {/* Platform Filter */}
            <div className="inline-flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 shadow-2xs">
              <Layers className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-1" />
              {(['all', 'zomato', 'swiggy'] as const).map(plat => (
                <button
                  key={plat}
                  onClick={() => setPlatform(plat)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium capitalize transition-all cursor-pointer ${
                    platform === plat
                      ? plat === 'zomato'
                        ? 'bg-red-50 text-red-700 font-bold border border-red-200 shadow-2xs'
                        : plat === 'swiggy'
                        ? 'bg-orange-50 text-orange-700 font-bold border border-orange-200 shadow-2xs'
                        : 'bg-white text-brand-900 font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                >
                  {plat === 'all' ? t('all_platforms', 'All Platforms') : plat}
                </button>
              ))}
            </div>

            {/* Reusable Outlet Selector Component */}
            <OutletSelector
              selectedOutletId={selectedOutletId}
              onSelectOutlet={setSelectedOutletId}
              showAllOption={true}
              allOptionLabel="All Outlets"
            />
          </div>

          {/* Last Updated Timestamp */}
          <div className="text-[11px] text-slate-400 flex items-center space-x-1.5 font-mono ml-auto">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Updated: {summary.audit_health.last_run_at ? new Date(summary.audit_health.last_run_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        </div>
      </div>

      {/* Fresh Workspace Empty State Banner */}
      {summary.total_orders_audited === 0 && (
        <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-white border border-emerald-200 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-bold text-slate-900">Fresh Clean Workspace Ready</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 uppercase tracking-wider">
                  0 Orders • From Scratch
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-normal">
                You are currently in an isolated fresh restaurant workspace. Upload your Zomato or Swiggy Order Report and Bank Settlement Statement from scratch to check all payouts.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap flex-shrink-0">
            <Link
              to="/audit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs transition flex items-center space-x-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Upload My Files</span>
            </Link>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* LEVEL 1 — 5 PRIMARY COMPACT KPI CARDS */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* KPI 1: Expected Payment */}
        <div 
          onClick={() => navigate('/terms')}
          className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 relative group border-t-4 border-t-blue-500 cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
            <span>{t('kpi_expected', 'Expected Payment')}</span>
            <button 
              type="button"
              onClick={(e) => { e.stopPropagation(); setActiveTooltip(activeTooltip === 'expected' ? null : 'expected'); }}
              className="text-slate-400 hover:text-slate-600 p-0.5"
              title="Click for explanation"
            >
              <Info className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-2 font-extrabold text-2xl text-slate-900 tabular-nums tracking-tight">
            ₹{Number(summary.total_expected_payout).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="mt-2 text-[11px] text-slate-500 flex items-center justify-between border-t border-slate-100 pt-1.5">
            <span>{t('kpi_based_contracts', 'Based on contracts')}:</span>
            <span className="font-semibold text-slate-700 flex items-center">
              <span>{t('kpi_view_rates', 'View rates')}</span>
              <ChevronRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
          {activeTooltip === 'expected' && (
            <div className="absolute z-30 bottom-full left-0 mb-2 p-3 bg-slate-900 text-white text-[11px] rounded-xl shadow-xl w-64 leading-normal">
              <p className="font-bold text-blue-400 mb-1">{t('kpi_expected', 'Expected Payment')}</p>
              {t('kpi_expected_desc', 'The total money your restaurant should receive based on customer orders and configured platform agreement terms.')}
            </div>
          )}
        </div>

        {/* KPI 2: Payments Matched */}
        <div 
          onClick={() => handleDrilldown('all')}
          className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 relative group border-t-4 border-t-emerald-500 cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
            <span>{t('kpi_matched', 'Payments Matched')}</span>
            <button 
              type="button"
              onClick={(e) => { e.stopPropagation(); setActiveTooltip(activeTooltip === 'actual' ? null : 'actual'); }}
              className="text-slate-400 hover:text-slate-600 p-0.5"
              title="Click for explanation"
            >
              <Info className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-2 font-extrabold text-2xl text-emerald-600 tabular-nums tracking-tight">
            ₹{Number(summary.total_actual_payout).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="mt-2 text-[11px] text-slate-500 flex items-center justify-between border-t border-slate-100 pt-1.5">
            <span>{t('nav_transactions', 'Settlement reports')}:</span>
            <span className="font-semibold text-emerald-700 flex items-center">
              <span>{summary.total_orders_audited} {t('kpi_orders_matched', 'orders matched')}</span>
              <ChevronRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
          {activeTooltip === 'actual' && (
            <div className="absolute z-30 bottom-full left-0 mb-2 p-3 bg-slate-900 text-white text-[11px] rounded-xl shadow-xl w-64 leading-normal">
              <p className="font-bold text-emerald-400 mb-1">{t('kpi_matched', 'Payments Matched')}</p>
              {t('kpi_matched_desc', 'Payments found in the platform settlement reports matching your contractual commission terms.')}
            </div>
          )}
        </div>

        {/* KPI 3: Needs Checking */}
        <div 
          onClick={() => handleDrilldown('potential_discrepancy')}
          className="bg-white rounded-2xl border border-rose-200/90 p-4 shadow-2xs hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 relative group border-t-4 border-t-rose-500 bg-rose-50/15 cursor-pointer"
        >
          <div className="flex items-center justify-between text-rose-900 text-xs font-semibold">
            <span>{t('kpi_needs_checking', 'Needs Checking')}</span>
            <button 
              type="button"
              onClick={(e) => { e.stopPropagation(); setActiveTooltip(activeTooltip === 'gap' ? null : 'gap'); }}
              className="text-rose-400 hover:text-rose-600 p-0.5"
              title="Click for explanation"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
            </button>
          </div>
          <div className="mt-2 font-extrabold text-2xl text-rose-600 tabular-nums tracking-tight">
            ₹{Number(summary.net_reconciliation_gap).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="mt-2 text-[11px] text-rose-700 flex items-center justify-between border-t border-rose-100 pt-1.5">
            <span>{t('kpi_under_review', 'Under review')}:</span>
            <span className="font-bold flex items-center">
              <span>{summary.total_flagged_discrepancies} {t('kpi_orders_matched', 'orders')}</span>
              <ChevronRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
          {activeTooltip === 'gap' && (
            <div className="absolute z-30 bottom-full left-0 mb-2 p-3 bg-slate-900 text-white text-[11px] rounded-xl shadow-xl w-64 leading-normal">
              <p className="font-bold text-rose-400 mb-1">{t('kpi_needs_checking', 'Needs Checking')}</p>
              {t('kpi_needs_checking_desc', 'Records requiring verification before a mismatch is confirmed or a claim is raised with the platform.')}
            </div>
          )}
        </div>

        {/* KPI 4: Confirmed Differences */}
        <div 
          onClick={() => handleDrilldown('verified_mismatch')}
          className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 relative group border-t-4 border-t-amber-500 cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
            <span>{t('kpi_confirmed_diff', 'Confirmed Differences')}</span>
            <button 
              type="button"
              onClick={(e) => { e.stopPropagation(); setActiveTooltip(activeTooltip === 'verified' ? null : 'verified'); }}
              className="text-slate-400 hover:text-slate-600 p-0.5"
              title="Click for explanation"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
            </button>
          </div>
          <div className="mt-2 font-extrabold text-2xl text-amber-600 tabular-nums tracking-tight">
            ₹{Number(summary.confirmed_mismatches_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="mt-2 text-[11px] text-slate-500 flex items-center justify-between border-t border-slate-100 pt-1.5">
            <span>{t('kpi_proof_ready', 'Proof ready')}:</span>
            <span className="font-semibold text-amber-700 flex items-center">
              <span>{summary.verified_mismatches_count} {t('kpi_claims', 'claims')}</span>
              <ChevronRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
          {activeTooltip === 'verified' && (
            <div className="absolute z-30 bottom-full left-0 mb-2 p-3 bg-slate-900 text-white text-[11px] rounded-xl shadow-xl w-64 leading-normal">
              <p className="font-bold text-amber-400 mb-1">{t('kpi_confirmed_diff', 'Confirmed Differences')}</p>
              {t('kpi_confirmed_diff_desc', 'Payment differences supported by mathematical evidence, ready for formal dispute claim submission.')}
            </div>
          )}
        </div>

        {/* KPI 5: Open Payment Issues */}
        <div 
          onClick={() => navigate('/disputes')}
          className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 relative group border-t-4 border-t-brand-800 cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
            <span>{t('kpi_open_issues', 'Open Payment Issues')}</span>
            <Scale className="w-3.5 h-3.5 text-brand-700" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-extrabold text-2xl text-slate-900 tabular-nums tracking-tight">
              {summary.open_disputes_count} {t('kpi_claims', 'Claims')}
            </span>
            <span className="text-[10px] font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-full border border-brand-200 font-mono">
              ₹{Number(summary.open_disputes_amount).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500 flex items-center justify-between border-t border-slate-100 pt-1.5">
            <span>{t('kpi_recovered', 'Recovered')}:</span>
            <span className="font-semibold text-emerald-600 flex items-center">
              <span>₹{Number(summary.dispute_summary?.recovered_amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
              <ChevronRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* LEVEL 1 — NEEDS YOUR ATTENTION SECTION (TOP 3 ACTIONABLE ISSUES) */}
      {/* ============================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-4 md:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-sm md:text-base font-bold text-slate-900">
                  {t('needs_attention_title', 'Needs Your Attention')}
                </h2>
                <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                  {summary.total_flagged_discrepancies} {t('actionable_badge', 'Actionable')}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {t('needs_attention_desc', 'Top issues requiring immediate review or claim submission with Zomato and Swiggy.')}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 self-start sm:self-center">
            <button
              onClick={() => {
                setIsFullTableOpen(true);
                setTimeout(() => tableSectionRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
              }}
              className="px-3 py-1.5 text-xs font-semibold bg-brand-50 hover:bg-brand-100 text-brand-800 border border-brand-200 rounded-xl transition flex items-center space-x-1 cursor-pointer"
            >
              <span>{t('view_all_issues', 'View All Issues')} ({discrepancies.filter(d => d.classification !== 'reconciled').length})</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setIsAttentionExpanded(!isAttentionExpanded)}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
              title={isAttentionExpanded ? "Collapse section" : "Expand section"}
            >
              {isAttentionExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {isAttentionExpanded && (
          <div className="divide-y divide-slate-100">
            {topAttentionIssues.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <h3 className="text-sm font-bold text-slate-800">All Payments Are Reconciled!</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  No urgent discrepancies found for this period and outlet selection.
                </p>
              </div>
            ) : (
              topAttentionIssues.map((item) => {
                const priorityInfo = PRIORITY_FRIENDLY[item.priority_level] || {
                  label: item.priority_level.toUpperCase(),
                  badge: 'bg-slate-100 text-slate-700 border-slate-200'
                };
                const categoryInfo = CATEGORY_FRIENDLY[item.category] || {
                  label: item.category.replace(/_/g, ' ')
                };

                return (
                  <div key={item.id} className="p-4 sm:p-5 hover:bg-slate-50/80 transition flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-xs text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">
                          {item.platform_order_id}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase border ${
                          item.platform === 'zomato' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-orange-50 text-orange-700 border-orange-200'
                        }`}>
                          {item.platform}
                        </span>
                        <span className="text-xs text-slate-500">
                          {outletMap.get(item.outlet_id) || 'General Branch'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${priorityInfo.badge}`}>
                          Score: {item.priority_score} — {priorityInfo.label}
                        </span>
                      </div>

                      <div className="text-xs font-semibold text-slate-800 flex items-center space-x-1.5">
                        <span className="text-rose-600 font-bold">Difference: ₹{Number(item.difference_amount).toFixed(2)}</span>
                        <span className="text-slate-300">•</span>
                        <span>{categoryInfo.label}</span>
                      </div>

                      <p className="text-xs text-slate-500 leading-relaxed">
                        Expected payout was <strong className="text-slate-700">₹{Number(item.expected_payout).toFixed(2)}</strong>, but only <strong className="text-slate-700">₹{Number(item.actual_payout).toFixed(2)}</strong> was settled in report.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 self-end md:self-center">
                      <button
                        onClick={() => navigate(`/money-trail?order=${item.platform_order_id}`)}
                        className="px-3 py-1.5 text-xs font-semibold bg-brand-50 hover:bg-brand-100 text-brand-800 border border-brand-200 rounded-xl transition cursor-pointer"
                      >
                        {t('btn_money_trail', 'Inspect Money Trail')}
                      </button>
                      {Number(item.difference_amount) > 0 && (
                        <button
                          onClick={() => navigate('/disputes')}
                          className="px-3 py-1.5 text-xs font-semibold bg-rose-500 hover:bg-rose-600 text-white rounded-xl shadow-2xs transition cursor-pointer"
                        >
                          {t('btn_claim_letter', 'Review Claim Letter')}
                        </button>
                      )}
                      <button
                        onClick={() => window.dispatchEvent(new CustomEvent('open-copilot', { detail: { query: `Why is there a payment difference for order ${item.platform_order_id}?` } }))}
                        title="Ask PayoutGuard AI"
                        className="p-1.5 text-slate-400 hover:text-brand-700 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                      >
                        <Bot className="w-4 h-4 text-brand-700" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* LEVEL 2 — INSIGHTS: CHARTS IN EXPANDABLE SECTIONS */}
      {/* ============================================================== */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {t('payment_insights_title', 'Payment Insights & Trends')}
            </h2>
            <p className="text-xs text-slate-500">
              {t('payment_insights_desc', 'Explore interactive charts. Expand any section below to see detailed visual breakdowns.')}
            </p>
          </div>

          <button
            onClick={() => toggleAllCharts(!areAllChartsExpanded)}
            className="text-xs font-semibold text-brand-700 hover:text-brand-900 px-3 py-1.5 bg-white border border-slate-200 rounded-xl shadow-2xs hover:shadow-xs transition cursor-pointer"
          >
            {areAllChartsExpanded ? t('collapse_all_charts', 'Collapse All Charts') : t('expand_all_charts', 'Expand All Charts')}
          </button>
        </div>

        {/* Section 1: Daily Settlement Trends */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden transition-all">
          <div 
            onClick={() => toggleChart('trends')}
            className="p-4 md:p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50/70 transition"
          >
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Payment Trends (What You Should Get vs What Arrived)
                </h3>
                <p className="text-xs text-slate-500">
                  Daily comparison of contractual expected payout against actual settlement amounts.
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-brand-700 hidden sm:inline">
                {expandedCharts.trends ? 'Collapse' : 'Expand Chart'}
              </span>
              <button 
                type="button"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                {expandedCharts.trends ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {expandedCharts.trends && (
            <div className="p-5 pt-0 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-end space-x-3 text-xs pt-3 pb-2">
                <span className="flex items-center space-x-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                  <span className="text-slate-600">Expected Payout</span>
                </span>
                <span className="flex items-center space-x-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="text-slate-600">Received Settlement</span>
                </span>
                <span className="flex items-center space-x-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="text-slate-600">Variance</span>
                </span>
              </div>

              <div className="h-64 sm:h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart 
                    data={summary.daily_trends.length > 0 ? summary.daily_trends : summary.monthly_trends.map(m => ({
                      date: m.period,
                      expected: m.expected,
                      actual: m.actual,
                      variance: m.discrepancies,
                      orders_count: 5
                    }))} 
                    margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 11, fill: '#64748b' }} 
                      axisLine={false} 
                      tickFormatter={(val: string) => val.length > 8 ? val.slice(5) : val}
                    />
                    <YAxis 
                      tick={{ fontSize: 11, fill: '#64748b' }} 
                      axisLine={false} 
                      tickFormatter={(val: number) => `₹${val >= 1000 ? `${(val/1000).toFixed(0)}k` : val}`}
                    />
                    <Tooltip 
                      formatter={(val: any, name: any) => [
                        `₹${Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
                        name === 'expected' ? 'Expected Payout' : name === 'actual' ? 'Money Received' : 'Difference'
                      ]}
                      labelFormatter={(label: any) => `Date: ${label}`}
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '11px', border: '1px solid #1e293b' }}
                    />
                    <Bar dataKey="expected" name="expected" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={16} />
                    <Bar dataKey="actual" name="actual" fill="#10b981" radius={[6, 6, 0, 0]} barSize={16} />
                    <Line type="monotone" dataKey="variance" name="variance" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 3.5, fill: '#ef4444' }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>

        {/* 2-Column Expandable Grid: Status Distribution & Deductions Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Section 2: Payment Status Distribution */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div 
              onClick={() => toggleChart('distribution')}
              className="p-4 md:p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50/70 transition"
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                  <PieChartIcon className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Payment Status Across Orders
                  </h3>
                  <p className="text-xs text-slate-500">
                    Proportion of orders matched, needing checking, or pending.
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-xs font-semibold text-brand-700 hidden sm:inline">
                  {expandedCharts.distribution ? 'Collapse' : 'Expand'}
                </span>
                <button type="button" className="p-1 rounded-lg text-slate-400">
                  {expandedCharts.distribution ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {expandedCharts.distribution && (
              <div className="p-5 pt-0 border-t border-slate-100 space-y-3">
                <div className="h-52 w-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={classificationChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {classificationChartData.map((entry, index) => (
                          <Cell key={`status-cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(val: any) => [`${val} Order(s)`, 'Count']}
                        contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '11px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-lg font-extrabold text-slate-900 leading-none">
                      {summary.total_orders_audited}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium uppercase mt-0.5">
                      Audited
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-slate-100 pt-3">
                  {classificationChartData.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                        <span className="text-slate-600 truncate max-w-[160px]">{item.name}</span>
                      </div>
                      <span className="font-semibold text-slate-800 tabular-nums">
                        {item.value} ({summary.total_orders_audited > 0 ? ((item.value / summary.total_orders_audited) * 100).toFixed(0) : 0}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Deductions Breakdown */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div 
              onClick={() => toggleChart('deductions')}
              className="p-4 md:p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50/70 transition"
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 border border-purple-200 flex items-center justify-center shrink-0">
                  <Receipt className="w-4 h-4 text-purple-600" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Where Did My Money Go? (Deductions)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Platform commissions, payment gateway fees, GST, and promo cuts.
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-xs font-semibold text-brand-700 hidden sm:inline">
                  {expandedCharts.deductions ? 'Collapse' : 'Expand'}
                </span>
                <button type="button" className="p-1 rounded-lg text-slate-400">
                  {expandedCharts.deductions ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {expandedCharts.deductions && (
              <div className="p-5 pt-0 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between text-xs pt-2">
                  <span className="text-slate-500">Effective Platform Cut</span>
                  <span className="font-bold text-brand-900 bg-brand-50 px-2 py-0.5 rounded-lg border border-brand-200">
                    {summary.effective_deduction_rate}%
                  </span>
                </div>

                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={deductionsChartData} layout="vertical" margin={{ top: 5, right: 30, left: 60, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                      <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickFormatter={val => `₹${val}`} />
                      <YAxis dataKey="category" type="category" tick={{ fontSize: 10, fill: '#475569' }} axisLine={false} width={130} />
                      <Tooltip 
                        formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 'Deducted']}
                        contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '11px' }}
                      />
                      <Bar dataKey="amount" fill="#6366f1" radius={[0, 6, 6, 0]} barSize={16} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Section 4: Types of Payment Differences Found */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div 
            onClick={() => toggleChart('categories')}
            className="p-4 md:p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50/70 transition"
          >
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Payment Difference Types
                </h3>
                <p className="text-xs text-slate-500">
                  Categorized by root cause: commission overcharges, missing settlements, and delayed payouts.
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-brand-700 hidden sm:inline">
                {expandedCharts.categories ? 'Collapse' : 'Expand'}
              </span>
              <button type="button" className="p-1 rounded-lg text-slate-400">
                {expandedCharts.categories ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {expandedCharts.categories && (
            <div className="p-5 pt-0 border-t border-slate-100">
              <div className="h-56 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData} margin={{ top: 10, right: 10, left: -10, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="name" 
                      tick={{ fontSize: 10, fill: '#64748b' }} 
                      axisLine={false} 
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} />
                    <Tooltip 
                      formatter={(val: any) => [`${val} Order(s)`, 'Count']}
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '11px' }}
                    />
                    <Bar dataKey="value" fill="#f59e0b" radius={[6, 6, 0, 0]} barSize={22}>
                      {categoryChartData.map((entry, index) => (
                        <Cell key={`cat-cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* LEVEL 2 — MORE BUSINESS METRICS (SECONDARY KPIS EXPANDABLE) */}
      {/* ============================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <button
          onClick={() => setIsMoreMetricsExpanded(!isMoreMetricsExpanded)}
          className="w-full p-4 md:p-5 flex items-center justify-between hover:bg-slate-50/70 transition text-left cursor-pointer"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4 text-slate-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                More Business Metrics & System Health
              </h3>
              <p className="text-xs text-slate-500">
                Total customer sales, match rate percentage, audit status, and platform deduction totals.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold text-brand-700">
              {isMoreMetricsExpanded ? 'Hide Details' : 'Show Secondary Metrics'}
            </span>
            {isMoreMetricsExpanded ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
          </div>
        </button>

        {isMoreMetricsExpanded && (
          <div className="p-5 pt-0 border-t border-slate-100 space-y-6">
            {/* Secondary KPIs Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-4">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <span className="text-[11px] text-slate-500 block">Total Customer Sales (Gross)</span>
                <span className="text-lg font-bold text-slate-900 tabular-nums">
                  ₹{Number(summary.total_gross_volume).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">Total menu orders</span>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 block">Payment Match Rate</span>
                  <span className="text-[10px] text-slate-400 font-mono">₹1 tolerance</span>
                </div>
                <span className="text-lg font-bold text-emerald-600 tabular-nums">
                  {Number(summary.reconciliation_rate).toFixed(1)}%
                </span>
                <div className="mt-1.5 w-full bg-slate-200 rounded-full h-1 overflow-hidden">
                  <div 
                    className="bg-emerald-500 h-full rounded-full"
                    style={{ width: `${Math.min(100, Math.max(0, Number(summary.reconciliation_rate)))}%` }}
                  />
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <span className="text-[11px] text-slate-500 block">Total Platform Cut</span>
                <span className="text-lg font-bold text-slate-900 tabular-nums">
                  {summary.effective_deduction_rate}%
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">Fees & discounts</span>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <span className="text-[11px] text-slate-500 block">Total Orders Audited</span>
                <span className="text-lg font-bold text-slate-900 tabular-nums">
                  {summary.total_orders_audited}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">Verified across branches</span>
              </div>
            </div>

            {/* Health & Dispute Pipeline Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Payout Check Health */}
              <div className="p-4 bg-slate-50/90 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-bold text-slate-900">Payout Check Health</span>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full border border-emerald-200">
                    System Running
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="p-2 bg-white rounded-lg border border-slate-200/80">
                    <span className="text-[10px] text-slate-400 block">Orders</span>
                    <span className="font-bold text-slate-800">{summary.audit_health?.total_audited || summary.total_orders_audited}</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200/80">
                    <span className="text-[10px] text-slate-400 block">Exact Match</span>
                    <span className="font-bold text-emerald-600">{summary.audit_health?.reconciled_orders || 0}</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200/80">
                    <span className="text-[10px] text-slate-400 block">Missing</span>
                    <span className="font-bold text-rose-600">{summary.audit_health?.missing_settlements || 0}</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200/80">
                    <span className="text-[10px] text-slate-400 block">Late</span>
                    <span className="font-bold text-blue-600">{summary.audit_health?.delayed_settlements || 0}</span>
                  </div>
                </div>
              </div>

              {/* Claims Pipeline */}
              <div className="p-4 bg-slate-50/90 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Scale className="w-4 h-4 text-brand-700" />
                    <span className="text-xs font-bold text-slate-900">Payment Issues & Recovery</span>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 bg-brand-100 text-brand-800 rounded-full border border-brand-200">
                    {summary.dispute_summary?.open_count || summary.open_disputes_count} In Progress
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="p-2 bg-white rounded-lg border border-slate-200/80">
                    <span className="text-[10px] text-slate-400 block">Total Claims</span>
                    <span className="font-bold text-slate-800">{summary.dispute_summary?.total_count || 1}</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200/80">
                    <span className="text-[10px] text-slate-400 block">Won</span>
                    <span className="font-bold text-emerald-600">{summary.dispute_summary?.won_count || 0}</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200/80">
                    <span className="text-[10px] text-slate-400 block">In Review</span>
                    <span className="font-bold text-amber-600">₹{Number(summary.dispute_summary?.pending_amount || summary.open_disputes_amount).toFixed(0)}</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200/80">
                    <span className="text-[10px] text-slate-400 block">Recovered</span>
                    <span className="font-bold text-emerald-600">₹{Number(summary.dispute_summary?.recovered_amount || 0).toFixed(0)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* LEVEL 3 — FULL DETAILS: RECENT ACTIVITY & INTERACTIVE TABLE */}
      {/* ============================================================== */}
      <div ref={tableSectionRef} className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {/* Table Header with Mode Toggle & Tabs */}
        <div className="p-4 md:p-5 border-b border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-slate-900">
                  {isFullTableOpen ? 'All Orders & Audit Records' : 'Recent Payment Activity'}
                </h2>
                <span className="text-[10px] bg-brand-50 text-brand-800 px-2 py-0.5 rounded-full font-semibold border border-brand-200">
                  {isFullTableOpen ? 'Full Data View' : 'Summary Preview'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {isFullTableOpen 
                  ? 'Complete interactive order records with search, filtering, sorting, and 1-click evidence.'
                  : 'A brief preview of orders checked. Click "View Full Data Table" to search and sort all records.'}
              </p>
            </div>

            <div className="flex items-center space-x-2.5 self-start sm:self-center">
              <button
                onClick={() => setIsFullTableOpen(!isFullTableOpen)}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-2xs hover:shadow-xs transition flex items-center space-x-1.5 cursor-pointer"
              >
                {isFullTableOpen ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                    <span>Collapse to Preview</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5 text-brand-600" />
                    <span className="text-brand-900">View Full Data Table</span>
                  </>
                )}
              </button>

              <Link
                to="/transactions"
                className="text-xs text-brand-700 font-semibold hover:text-brand-900 flex items-center space-x-1 px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-200"
              >
                <span>All Orders Page</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Interactive Filters (Always visible or in full view) */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              {/* Tab Selector: Issues vs All */}
              <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
                <button
                  onClick={() => { setActiveTableTab('issues'); setPage(1); }}
                  className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                    activeTableTab === 'issues' ? 'bg-white text-brand-900 font-bold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t('tab_issues', 'Active Issues')} ({discrepancies.filter(d => d.classification !== 'reconciled').length})
                </button>
                <button
                  onClick={() => { setActiveTableTab('all'); setPage(1); }}
                  className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                    activeTableTab === 'all' ? 'bg-white text-brand-900 font-bold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t('tab_all_orders', 'All Checked Orders')} ({discrepancies.length})
                </button>
              </div>

              {/* Search input */}
              <div className="relative min-w-[200px] flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={t('search_placeholder', 'Search order ID or reason...')}
                  value={searchQuery}
                  onChange={e => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-brand-500"
                />
              </div>

              {/* Classification filter */}
              <select
                value={classificationFilter}
                onChange={e => {
                  setClassificationFilter(e.target.value);
                  setPage(1);
                }}
                className="text-xs bg-slate-50 border border-slate-200 text-slate-700 px-3 py-1.5 rounded-xl focus:outline-hidden font-medium cursor-pointer"
              >
                <option value="all">{t('filter_all', 'All Statuses')}</option>
                <option value="verified_mismatch">{t('badge_verified', 'Confirmed Difference')}</option>
                <option value="potential_discrepancy">{t('badge_potential', 'Needs Checking')}</option>
                <option value="insufficient_evidence">Not Enough Info</option>
                <option value="pending_settlement">{t('badge_delayed', 'Another Period')}</option>
                <option value="reconciled">{t('badge_reconciled', 'Reconciled Exact')}</option>
              </select>
            </div>

            {/* Page Size Selector */}
            {isFullTableOpen && (
              <div className="flex items-center space-x-2 text-xs text-slate-500">
                <span>Show:</span>
                <select
                  value={pageSize}
                  onChange={e => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700"
                >
                  <option value={5}>5 records</option>
                  <option value={10}>10 records</option>
                  <option value={25}>25 records</option>
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
              <tr>
                <th 
                  onClick={() => handleSort('priority_score')}
                  className="py-3 px-4 cursor-pointer hover:bg-slate-100 transition select-none"
                  title="Click to sort by priority"
                >
                  <div className="flex items-center space-x-1">
                    <span>Priority</span>
                    {sortField === 'priority_score' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-brand-600" /> : <ArrowDown className="w-3 h-3 text-brand-600" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-300" />
                    )}
                  </div>
                </th>
                <th className="py-3 px-4">{t('th_order_id', 'Order ID')}</th>
                <th className="py-3 px-4">Platform</th>
                <th className="py-3 px-4">{t('outlet_label', 'Branch / Outlet')}</th>
                <th 
                  onClick={() => handleSort('expected_payout')}
                  className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 transition select-none"
                  title="Click to sort by expected payout"
                >
                  <div className="flex items-center justify-end space-x-1">
                    <span>{t('th_expected', 'Expected')}</span>
                    {sortField === 'expected_payout' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-brand-600" /> : <ArrowDown className="w-3 h-3 text-brand-600" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-300" />
                    )}
                  </div>
                </th>
                <th className="py-3 px-4 text-right">{t('th_actual', 'Received')}</th>
                <th 
                  onClick={() => handleSort('difference_amount')}
                  className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 transition select-none"
                  title="Click to sort by difference amount"
                >
                  <div className="flex items-center justify-end space-x-1">
                    <span>{t('th_difference', 'Difference')}</span>
                    {sortField === 'difference_amount' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-brand-600" /> : <ArrowDown className="w-3 h-3 text-brand-600" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-300" />
                    )}
                  </div>
                </th>
                <th className="py-3 px-4">What Happened</th>
                <th className="py-3 px-4">Proof</th>
                <th className="py-3 px-4 text-center">{t('th_actions', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(isFullTableOpen ? paginatedDiscrepancies : sortedDiscrepancies.slice(0, 3)).length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center space-y-1.5">
                      <ShieldCheck className="w-7 h-7 text-emerald-500/60" />
                      <p className="font-medium text-slate-600">No records match your selected filters.</p>
                      <p className="text-[11px] text-slate-400">All payments here are fully accounted for.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                (isFullTableOpen ? paginatedDiscrepancies : sortedDiscrepancies.slice(0, 3)).map((item) => {
                  const priorityInfo = PRIORITY_FRIENDLY[item.priority_level] || {
                    label: item.priority_level.toUpperCase(),
                    badge: 'bg-slate-100 text-slate-700 border-slate-200'
                  };

                  const platformBadge = 
                    item.platform === 'zomato' ? 'bg-red-50 text-red-700 border-red-200' :
                    'bg-orange-50 text-orange-700 border-orange-200';

                  const categoryInfo = CATEGORY_FRIENDLY[item.category] || {
                    label: item.category.replace(/_/g, ' ')
                  };

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition group">
                      {/* Priority Score */}
                      <td className="py-3.5 px-4 font-medium">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-semibold ${priorityInfo.badge}`}>
                          {item.priority_score} — {priorityInfo.label}
                        </span>
                      </td>

                      {/* Order ID with 1-click copy */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-1.5">
                          <span className="font-mono font-bold text-slate-900">{item.platform_order_id}</span>
                          <button
                            onClick={() => handleCopyOrder(item.platform_order_id)}
                            title="Copy Order ID"
                            className="text-slate-300 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                          >
                            {copiedOrderId === item.platform_order_id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Platform */}
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold uppercase ${platformBadge}`}>
                          {item.platform}
                        </span>
                      </td>

                      {/* Outlet */}
                      <td className="py-3.5 px-4 text-slate-600 truncate max-w-[130px]">
                        {outletMap.get(item.outlet_id) || 'Indiranagar Flagship'}
                      </td>

                      {/* Expected */}
                      <td className="py-3.5 px-4 text-right font-mono text-slate-700">
                        ₹{Number(item.expected_payout).toFixed(2)}
                      </td>

                      {/* Credited */}
                      <td className="py-3.5 px-4 text-right font-mono text-slate-700">
                        ₹{Number(item.actual_payout).toFixed(2)}
                      </td>

                      {/* Variance */}
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-600">
                        ₹{Number(item.difference_amount).toFixed(2)}
                      </td>

                      {/* Reason / Category */}
                      <td className="py-3.5 px-4">
                        <span className="text-slate-800 font-medium">
                          {categoryInfo.label}
                        </span>
                      </td>

                      {/* Evidence Status */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 font-semibold">
                          <Check className="w-3 h-3 mr-1" />
                          Proof Ready
                        </span>
                      </td>

                      {/* Actions: Money Trail + Dispute + Ask Copilot */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center space-x-1.5">
                          <button
                            onClick={() => navigate(`/money-trail?order=${item.platform_order_id}`)}
                            title="Inspect 10-step Money Trail"
                            className="px-2 py-1 text-[11px] font-semibold bg-brand-50 hover:bg-brand-100 text-brand-800 rounded-lg border border-brand-200 transition cursor-pointer"
                          >
                            Money Trail
                          </button>
                          {Number(item.difference_amount) > 0 && (
                            <button
                              onClick={() => navigate('/disputes')}
                              title="Prepare Dispute Claim Letter"
                              className="px-2 py-1 text-[11px] font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg border border-rose-200 transition cursor-pointer"
                            >
                              Claim
                            </button>
                          )}
                          <button
                            onClick={() => window.dispatchEvent(new CustomEvent('open-copilot', { detail: { query: `Why is there a payment difference for order ${item.platform_order_id}?` } }))}
                            title="Ask PayoutGuard AI about this order"
                            className="p-1 text-slate-400 hover:text-brand-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                          >
                            <Bot className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer / Pagination */}
        {isFullTableOpen ? (
          <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500">
            <div>
              Showing <span className="font-semibold text-slate-800">{filteredDiscrepancies.length > 0 ? (page - 1) * pageSize + 1 : 0}</span> to{' '}
              <span className="font-semibold text-slate-800">{Math.min(filteredDiscrepancies.length, page * pageSize)}</span> of{' '}
              <span className="font-semibold text-slate-800">{filteredDiscrepancies.length}</span> records
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1 rounded-lg border border-slate-200 hover:bg-white disabled:opacity-40 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-medium">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-1 rounded-lg border border-slate-200 hover:bg-white disabled:opacity-40 transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="p-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Showing preview of 3 records. Total {filteredDiscrepancies.length} records available.
            </span>
            <button
              onClick={() => setIsFullTableOpen(true)}
              className="font-bold text-brand-700 hover:text-brand-900 flex items-center space-x-1 cursor-pointer"
            >
              <span>Expand Full Table</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
