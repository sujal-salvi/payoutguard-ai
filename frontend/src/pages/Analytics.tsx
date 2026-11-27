import React, { useEffect, useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiClient } from '../lib/api';
import { AnalyticsSummary } from '../types';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  PieChart as PieIcon, 
  Scale, 
  DollarSign,
  AlertTriangle,
  Layers,
  HelpCircle
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { LABELS, CLASSIFICATION_FRIENDLY } from '../lib/dictionary';
import { useT } from '../i18n';

export const Analytics: React.FC = () => {
  const { currentRestaurant, selectedOutletId } = useWorkspace();
  const { t } = useT();
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!currentRestaurant) return;

    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const outletParam = selectedOutletId !== 'all' ? `&outlet_id=${selectedOutletId}` : '';
        const data: AnalyticsSummary = await apiClient(
          `/analytics/summary?restaurant_id=${currentRestaurant.id}${outletParam}`
        );
        setSummary(data);
      } catch (err) {
        console.error('Failed to load analytics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [currentRestaurant, selectedOutletId]);

  if (loading || !summary) {
    return (
      <div className="p-8 space-y-6">
        <div className="h-8 bg-slate-200 rounded w-1/4 animate-pulse" />
        <div className="h-64 bg-slate-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Title */}
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-brand-700" />
          {t('analytics_title', 'Business Insights')}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {t('analytics_subtitle', 'Clear trends showing your food sales, what platforms cut from your money, and confirmed payment differences.')}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 block">Total Food Sales Checked</span>
            <span className="text-[10px] text-slate-400" title={LABELS.grossOrderValue.technical}>(Gross Bill)</span>
          </div>
          <span className="text-2xl font-bold text-slate-900 font-mono block mt-1">
            ₹{Number(summary.total_gross_volume).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </span>
          <span className="text-[11px] text-slate-400 mt-1 block">
            Across {summary.total_orders_audited} customer orders
          </span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 block">Confirmed Payment Differences</span>
            <span className="text-[10px] text-slate-400" title={LABELS.verifiedMismatch.technical}>(Short-Paid)</span>
          </div>
          <span className="text-2xl font-bold text-rose-600 font-mono block mt-1">
            ₹{Number(summary.confirmed_mismatches_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </span>
          <span className="text-[11px] text-slate-400 mt-1 block">
            Backed by mathematical proof and your platform contract
          </span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 block">{LABELS.effectiveDeduction.plain}</span>
            <span className="text-[10px] text-slate-400" title={LABELS.effectiveDeduction.technical}>(Take-Rate)</span>
          </div>
          <span className="text-2xl font-bold text-brand-900 font-mono block mt-1">
            {summary.effective_deduction_rate}%
          </span>
          <span className="text-[11px] text-slate-400 mt-1 block">
            Agreed Base: 20% platform share + 2% online fee + 18% GST on fees
          </span>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Payout Timeline */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Money Expected vs Money Received Over Time</h3>
            <p className="text-xs text-slate-500">Compare what you should receive against what platforms credited to your bank</p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.monthly_trends}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} />
                <Tooltip 
                  formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, '']}
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                />
                <Area type="monotone" dataKey="expected" name="Money You Should Receive" stroke="#2563eb" fill="#93c5fd" fillOpacity={0.2} />
                <Area type="monotone" dataKey="actual" name="Money Received" stroke="#10b981" fill="#a7f3d0" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Discrepancy Classifications */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">How Your Orders Were Classified</h3>
            <p className="text-xs text-slate-500">Separating real payment differences from orders still in standard settlement windows</p>
          </div>

          <div className="space-y-3 pt-2">
            {Object.entries(summary.classification_breakdown).map(([classification, count]) => {
              const total = summary.total_orders_audited || 1;
              const pct = ((count / total) * 100).toFixed(1);
              const friendly = CLASSIFICATION_FRIENDLY[classification];
              const labelText = friendly?.label || classification.replace(/_/g, ' ');
              const descText = friendly?.desc || '';

              const color = classification === 'reconciled' ? 'bg-emerald-500' :
                            classification === 'verified_mismatch' ? 'bg-rose-500' :
                            classification === 'pending_settlement' ? 'bg-blue-500' :
                            'bg-amber-500';

              return (
                <div key={classification} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-slate-700 capitalize">
                        {labelText}
                      </span>
                      {descText && (
                        <span className="text-[10px] text-slate-400 ml-1.5 hidden sm:inline">
                          ({descText})
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-slate-500">
                      {count} orders ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div className={`${color} h-2 rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

