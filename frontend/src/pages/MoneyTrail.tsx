import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiClient } from '../lib/api';
import { Discrepancy, MoneyTrailStep, DiscrepancyEvidence } from '../types';
import { 
  GitCommitHorizontal, 
  CheckCircle2, 
  AlertTriangle, 
  HelpCircle, 
  Clock, 
  Scale, 
  FileText, 
  Receipt, 
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Search,
  Filter,
  Bot,
  Sparkles,
  ArrowRight
} from 'lucide-react';

import { LABELS, CLASSIFICATION_FRIENDLY, CATEGORY_FRIENDLY, PRIORITY_FRIENDLY } from '../lib/dictionary';
import { useT } from '../i18n';

export const MoneyTrail: React.FC = () => {
  const t = useT();
  const { currentRestaurant, selectedOutletId } = useWorkspace();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [discrepancies, setDiscrepancies] = useState<Discrepancy[]>([]);
  const [selectedDiscrepancy, setSelectedDiscrepancy] = useState<Discrepancy | null>(null);
  const [evidenceItems, setEvidenceItems] = useState<DiscrepancyEvidence[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');

  const targetOrderFromUrl = searchParams.get('order');

  useEffect(() => {
    if (!currentRestaurant) return;

    const fetchDiscrepancies = async () => {
      setLoading(true);
      try {
        const outletParam = selectedOutletId !== 'all' ? `&outlet_id=${selectedOutletId}` : '';
        const list: Discrepancy[] = await apiClient(
          `/discrepancies?restaurant_id=${currentRestaurant.id}${outletParam}`
        );
        setDiscrepancies(list);

        if (list.length > 0) {
          // Check if specific order requested in URL
          let selected = list[0];
          if (targetOrderFromUrl) {
            const match = list.find(d => d.platform_order_id === targetOrderFromUrl);
            if (match) selected = match;
          }
          setSelectedDiscrepancy(selected);
          await loadEvidence(selected.id);
        }
      } catch (err) {
        console.error('Failed to load discrepancies:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDiscrepancies();
  }, [currentRestaurant, selectedOutletId, targetOrderFromUrl]);

  const loadEvidence = async (discrepancyId: string) => {
    try {
      const data = await apiClient(`/discrepancies/${discrepancyId}/money-trail`);
      setEvidenceItems(data.evidence_items || []);
    } catch (err) {
      console.error('Failed to load evidence items:', err);
    }
  };

  const handleSelectDiscrepancy = async (d: Discrepancy) => {
    setSelectedDiscrepancy(d);
    await loadEvidence(d.id);
  };

  const handleCreateDispute = () => {
    if (!selectedDiscrepancy) return;
    navigate(`/disputes?create_from=${selectedDiscrepancy.id}`);
  };

  const filteredDiscrepancies = discrepancies.filter(d => 
    d.platform_order_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    CATEGORY_FRIENDLY[d.category]?.label.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <GitCommitHorizontal className="w-6 h-6 text-brand-700" />
              {t('nav_money_trail', LABELS.moneyTrail.simple)}
            </h1>
            <span className="text-[10px] bg-brand-900 text-white font-mono px-2 py-0.5 rounded font-semibold uppercase">
              Step-by-Step Breakdown
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {t('trail_subtitle', 'See step-by-step how every rupee was calculated, what the platform deducted, and why there is a payment difference.')}
          </p>
        </div>

        {selectedDiscrepancy && (selectedDiscrepancy.classification === 'verified_mismatch' || selectedDiscrepancy.classification === 'potential_discrepancy') && (
          <button
            onClick={handleCreateDispute}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm transition flex items-center space-x-1.5 cursor-pointer"
          >
            <Scale className="w-4 h-4" />
            <span>{t('btn_claim_letter', 'Prepare Claim Letter')}</span>
          </button>
        )}
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Transaction List Selector */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col h-[750px]">
          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder={t('search_placeholder', 'Search Order ID or reason...')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-700"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredDiscrepancies.map((d) => {
              const isSelected = selectedDiscrepancy?.id === d.id;
              const friendlyStatus = CLASSIFICATION_FRIENDLY[d.classification] || {
                label: d.classification.replace(/_/g, ' '),
                badge: 'text-slate-700 bg-slate-50 border-slate-200'
              };
              const friendlyCat = CATEGORY_FRIENDLY[d.category] || {
                label: d.category.replace(/_/g, ' ')
              };

              return (
                <div
                  key={d.id}
                  onClick={() => handleSelectDiscrepancy(d)}
                  className={`p-3.5 cursor-pointer transition flex flex-col space-y-1.5 ${
                    isSelected ? 'bg-brand-50/70 border-l-4 border-l-brand-800' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {d.platform_order_id}
                    </span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${friendlyStatus.badge}`}>
                      {friendlyStatus.label}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="capitalize text-slate-700 font-medium">{friendlyCat.label}</span>
                    <span className="font-mono font-bold text-slate-900">
                      ₹{d.gross_amount}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-1">
                    <span className="text-slate-500">
                      Difference: <span className="font-mono font-bold text-rose-600">₹{d.difference_amount}</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Priority: {d.priority_score}/100
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Columns: The 10-Step Money Trail Breakdown */}
        <div className="lg:col-span-8 space-y-6">
          {selectedDiscrepancy ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-6 space-y-6">
              {/* Order Header Summary */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-slate-200 gap-3">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-lg font-bold text-slate-900 font-mono">
                      {selectedDiscrepancy.platform_order_id}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 rounded text-slate-700 capitalize">
                      {selectedDiscrepancy.platform} Order
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Priority: <strong className="text-slate-800">{PRIORITY_FRIENDLY[selectedDiscrepancy.priority_level]?.label || selectedDiscrepancy.priority_level}</strong> (Score {selectedDiscrepancy.priority_score}/100)
                  </p>
                </div>

                <div className="flex items-center space-x-4 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[10px] font-medium">You Should Receive:</span>
                    <span className="font-mono font-bold text-slate-900">₹{selectedDiscrepancy.expected_payout}</span>
                  </div>
                  <div className="h-6 w-px bg-slate-300" />
                  <div>
                    <span className="text-slate-500 block text-[10px] font-medium">Money Received:</span>
                    <span className="font-mono font-bold text-slate-900">₹{selectedDiscrepancy.actual_payout}</span>
                  </div>
                  <div className="h-6 w-px bg-slate-300" />
                  <div>
                    <span className="text-slate-500 block text-[10px] font-medium">Payment Difference:</span>
                    <span className="font-mono font-bold text-rose-600">₹{selectedDiscrepancy.difference_amount}</span>
                  </div>
                </div>

                {/* Quick Action Buttons */}
                <div className="flex items-center gap-2 flex-wrap">
                  {Number(selectedDiscrepancy.difference_amount) > 0 && (
                    <button
                      onClick={() => navigate('/disputes')}
                      className="px-3 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-2xs transition flex items-center space-x-1 cursor-pointer"
                    >
                      <Scale className="w-3.5 h-3.5" />
                      <span>Prepare Claim</span>
                    </button>
                  )}
                  <button
                    onClick={() => window.dispatchEvent(new CustomEvent('open-copilot', { detail: { query: `Why is there a payment difference for order ${selectedDiscrepancy.platform_order_id}?` } }))}
                    className="px-3 py-1.5 text-xs font-semibold bg-brand-900 hover:bg-brand-800 text-white rounded-xl shadow-2xs transition flex items-center space-x-1.5 cursor-pointer"
                    title="Ask PayoutGuard AI about this order"
                  >
                    <Bot className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Ask AI</span>
                  </button>
                </div>
              </div>

              {/* The 10-Step Timeline */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Step-by-Step Payment Breakdown:
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Checked against your active platform rates
                  </span>
                </div>

                <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {selectedDiscrepancy.money_trail_steps.map((step, idx) => {
                    const isMismatch = step.status === 'mismatch';
                    const isMissing = step.status === 'missing';
                    const bulletColor = isMismatch ? 'bg-rose-500 ring-4 ring-rose-100' :
                                        isMissing ? 'bg-amber-500 ring-4 ring-amber-100' :
                                        'bg-emerald-600 ring-4 ring-emerald-100';

                    return (
                      <div key={idx} className="relative group">
                        {/* Dot */}
                        <div className={`absolute -left-6 top-1 w-2.5 h-2.5 rounded-full ${bulletColor}`} />

                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs space-y-1.5 hover:border-slate-300 transition">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-800">
                              Step {step.step_number}: {step.step_name}
                            </span>
                            {step.amount !== null && step.amount !== undefined && (
                              <span className="font-mono font-bold text-slate-900">
                                ₹{step.amount}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                            <span>{step.formula_or_rule}</span>
                            <span className="text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200 text-[10px]">
                              Proof: {step.evidence_reference}
                            </span>
                          </div>

                          <p className="text-slate-600 text-xs pt-1 border-t border-slate-200/60 leading-normal">
                            {step.explanation}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Supporting Proof Records */}
              {evidenceItems.length > 0 && (
                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-brand-700" />
                    Supporting Proof From Platform Reports ({evidenceItems.length})
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {evidenceItems.map((ev) => (
                      <div key={ev.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-800">{ev.title}</span>
                          <span className="text-[10px] text-slate-500 font-mono uppercase bg-white px-1.5 py-0.5 rounded border">{ev.evidence_type.replace(/_/g, ' ')}</span>
                        </div>
                        <p className="text-slate-600 text-[11px]">{ev.description}</p>
                        <span className="text-[10px] text-brand-700 font-mono block pt-1">
                          Source Document: {ev.source_reference}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-12 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
              Select an order on the left to see where your money went.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
