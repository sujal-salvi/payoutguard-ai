import React, { useEffect, useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiClient } from '../lib/api';
import { CommercialTerms } from '../types';
import { FileText, ShieldCheck, Calendar, Percent, Plus, CheckCircle2 } from 'lucide-react';
import { LABELS } from '../lib/dictionary';
import { useT } from '../i18n';

export const CommercialTermsPage: React.FC = () => {
  const { currentRestaurant, selectedOutletId } = useWorkspace();
  const { t } = useT();
  const [termsList, setTermsList] = useState<CommercialTerms[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!currentRestaurant) return;

    const fetchTerms = async () => {
      setLoading(true);
      try {
        const list: CommercialTerms[] = await apiClient(
          `/terms?restaurant_id=${currentRestaurant.id}`
        );
        setTermsList(list);
      } catch (err) {
        console.error('Failed to load commercial terms:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchTerms();
  }, [currentRestaurant]);

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-5xl mx-auto">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <FileText className="w-6 h-6 text-brand-700" />
            {t('terms_title', 'My Platform Rates & Agreement')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t('terms_subtitle', 'Your official agreed rates with Zomato and Swiggy. PayoutGuard AI uses these exact numbers to verify whether every order was paid correctly.')}
          </p>
        </div>
      </div>

      {/* Terms Cards */}
      <div className="space-y-4">
        {termsList.map((term) => (
          <div
            key={term.id}
            className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 gap-2">
              <div className="flex items-center space-x-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <h3 className="text-sm font-bold text-slate-900">{term.name}</h3>
                <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono font-semibold">
                  Agreement v{term.version}
                </span>
                <span className="text-[10px] bg-brand-50 text-brand-800 px-2 py-0.5 rounded font-semibold uppercase">
                  {term.platform}
                </span>
              </div>

              <div className="flex items-center space-x-1.5 text-xs text-slate-500 font-mono">
                <Calendar className="w-3.5 h-3.5" />
                <span>Active Period: {term.effective_from} {term.effective_to ? `to ${term.effective_to}` : 'to Present'}</span>
              </div>
            </div>

            {/* Grid of Terms Rates */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-400 block text-[11px] font-medium">{LABELS.commission.plain}</span>
                <span className="text-base font-bold text-slate-900 font-mono mt-0.5 block">
                  {(Number(term.commission_rate) * 100).toFixed(1)}%
                </span>
                <span className="text-[10px] text-slate-500 capitalize">
                  Calculated on {term.commission_basis.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-400 block text-[11px] font-medium">{LABELS.paymentGatewayFee.plain}</span>
                <span className="text-base font-bold text-slate-900 font-mono mt-0.5 block">
                  {(Number(term.payment_gateway_fee_rate) * 100).toFixed(1)}%
                </span>
                <span className="text-[10px] text-slate-500">Customer payment charge</span>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-400 block text-[11px] font-medium">{LABELS.gstOnAggregatorFees.plain}</span>
                <span className="text-base font-bold text-slate-900 font-mono mt-0.5 block">
                  {(Number(term.gst_rate) * 100).toFixed(1)}%
                </span>
                <span className="text-[10px] text-slate-500">Govt. tax on platform services</span>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-400 block text-[11px] font-medium">Fixed Order Charge</span>
                <span className="text-base font-bold text-slate-900 font-mono mt-0.5 block">
                  ₹{Number(term.fixed_fee_per_order).toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-500">Per delivered food order</span>
              </div>
            </div>

            {/* Contract Clauses */}
            {term.terms_metadata && (
              <div className="text-xs text-slate-600 bg-slate-50/70 p-3 rounded-lg border border-slate-100 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Official Agreement Reference & Rules:</span>
                <p className="font-mono text-slate-700">Contract Agreement ID: {term.terms_metadata.contract_ref || 'ZOM-AGR-2026-991'}</p>
                {term.terms_metadata.cancellation_clause && (
                  <p className="text-slate-600"><strong className="text-slate-700">Cancellation Rule:</strong> {term.terms_metadata.cancellation_clause}</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

