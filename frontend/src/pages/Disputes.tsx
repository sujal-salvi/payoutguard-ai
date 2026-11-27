import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiClient } from '../lib/api';
import { Dispute, Discrepancy } from '../types';
import { 
  Scale, 
  Search, 
  Download, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  FileText, 
  Edit3, 
  ArrowRight,
  ExternalLink,
  ChevronRight,
  Send
} from 'lucide-react';

const STATUS_BADGES: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  ready_for_submission: 'bg-blue-100 text-blue-800 border-blue-200',
  submitted: 'bg-amber-100 text-amber-800 border-amber-200',
  under_review: 'bg-purple-100 text-purple-800 border-purple-200',
  accepted: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-100 text-rose-800 border-rose-200',
  resolved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  closed: 'bg-slate-100 text-slate-600 border-slate-200',
};

import { LABELS, DISPUTE_STATUS_FRIENDLY, CATEGORY_FRIENDLY } from '../lib/dictionary';
import { useT } from '../i18n';

export const Disputes: React.FC = () => {
  const t = useT();
  const { currentRestaurant, selectedOutletId } = useWorkspace();
  const [searchParams] = useSearchParams();

  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [selectedDispute, setSelectedDispute] = useState<Dispute | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editBody, setEditBody] = useState<string>('');
  const [editTitle, setEditTitle] = useState<string>('');
  const [newStatus, setNewStatus] = useState<string>('');
  const [changeNotes, setChangeNotes] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const createFromDiscrepancyId = searchParams.get('create_from');

  const fetchDisputes = async () => {
    if (!currentRestaurant) return;
    setLoading(true);
    try {
      const outletParam = selectedOutletId !== 'all' ? `&outlet_id=${selectedOutletId}` : '';
      const list: Dispute[] = await apiClient(
        `/disputes?restaurant_id=${currentRestaurant.id}${outletParam}`
      );
      setDisputes(list);
      if (list.length > 0 && !selectedDispute) {
        setSelectedDispute(list[0]);
        setEditTitle(list[0].claim_title);
        setEditBody(list[0].claim_body);
        setNewStatus(list[0].status);
      }
    } catch (err) {
      console.error('Failed to load disputes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDisputes();
  }, [currentRestaurant, selectedOutletId]);

  // Handle create from discrepancy if URL parameter exists
  useEffect(() => {
    if (createFromDiscrepancyId && currentRestaurant) {
      const initDraft = async () => {
        try {
          const trailData = await apiClient(`/discrepancies/${createFromDiscrepancyId}/money-trail`);
          const d: Discrepancy = trailData.discrepancy;

          const created: Dispute = await apiClient('/disputes', {
            method: 'POST',
            body: JSON.stringify({
              restaurant_id: currentRestaurant.id,
              outlet_id: d.outlet_id,
              discrepancy_id: d.id,
              platform: d.platform,
              category: d.category,
              amount_under_dispute: d.difference_amount,
              claim_title: `Payment Difference Claim for Order ${d.platform_order_id}`,
              claim_body: (
                `To the ${d.platform === 'swiggy' ? 'Swiggy' : 'Zomato'} Partner Support & Finance Team,\n\n` +
                `We are requesting a payment correction regarding Order ${d.platform_order_id}.\n\n` +
                `1. Expected Payout (As per agreed contract rates): INR ${d.expected_payout}\n` +
                `2. Actual Payout Credited in Settlement: INR ${d.actual_payout}\n` +
                `3. Payment Difference to be refunded: INR ${d.difference_amount}\n\n` +
                `Attached are the order report row and the itemized settlement statement proving this deduction difference.\n\n` +
                `Please credit this adjustment of INR ${d.difference_amount} in our next weekly bank settlement.\n\n` +
                `Thank you,\n` +
                `${currentRestaurant.name}`
              ),
              suggested_resolution: `Credit adjustment of INR ${d.difference_amount} in the next weekly payout.`
            })
          });

          await fetchDisputes();
          setSelectedDispute(created);
          setEditTitle(created.claim_title);
          setEditBody(created.claim_body);
        } catch (err) {
          console.error('Failed to create draft from discrepancy:', err);
        }
      };

      initDraft();
    }
  }, [createFromDiscrepancyId, currentRestaurant]);

  const handleSelectDispute = (d: Dispute) => {
    setSelectedDispute(d);
    setEditTitle(d.claim_title);
    setEditBody(d.claim_body);
    setNewStatus(d.status);
    setIsEditing(false);
  };

  const handleSaveUpdate = async () => {
    if (!selectedDispute) return;
    setIsSaving(true);
    try {
      const updated: Dispute = await apiClient(`/disputes/${selectedDispute.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          claim_title: editTitle,
          claim_body: editBody,
          status: newStatus !== selectedDispute.status ? newStatus : undefined,
          change_notes: changeNotes || undefined
        })
      });

      setSelectedDispute(updated);
      setIsEditing(false);
      setChangeNotes('');
      await fetchDisputes();
    } catch (err: any) {
      alert(`Failed to save claim: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportText = async () => {
    if (!selectedDispute) return;
    window.open(`http://localhost:8000/api/disputes/${selectedDispute.id}/export`, '_blank');
  };

  const filteredDisputes = disputes.filter(d => {
    const matchesSearch = d.dispute_reference.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          d.claim_title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Scale className="w-6 h-6 text-brand-700" />
              {t('disputes_title', LABELS.disputes.simple)}
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {t('disputes_subtitle', 'Prepare, edit, and download claim letters with proof to send to Zomato & Swiggy merchant support to get your money back.')}
          </p>
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Disputes List */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col h-[750px]">
          {/* Search & Filter */}
          <div className="p-3 border-b border-slate-200 bg-slate-50 space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder={t('search_placeholder', 'Search Claim Reference or Order ID...')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-700"
              />
            </div>

            <div className="flex items-center space-x-2 text-xs">
              <span className="text-slate-500 text-[11px] font-medium">Claim Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-700 font-medium"
              >
                <option value="all">All Claims</option>
                <option value="draft">Saved Draft</option>
                <option value="ready_for_submission">Ready to Send</option>
                <option value="submitted">Sent to Platform</option>
                <option value="under_review">Platform Checking</option>
                <option value="resolved">Money Settled & Paid</option>
              </select>
            </div>
          </div>

          {/* List items */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredDisputes.map((d) => {
              const isSelected = selectedDispute?.id === d.id;
              const statusInfo = DISPUTE_STATUS_FRIENDLY[d.status] || {
                label: d.status.replace(/_/g, ' '),
                badge: 'bg-slate-100 text-slate-700 border-slate-200'
              };

              return (
                <div
                  key={d.id}
                  onClick={() => handleSelectDispute(d)}
                  className={`p-3.5 cursor-pointer transition flex flex-col space-y-1.5 ${
                    isSelected ? 'bg-brand-50/70 border-l-4 border-l-brand-800' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {d.dispute_reference}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded border font-semibold ${statusInfo.badge}`}>
                      {statusInfo.label}
                    </span>
                  </div>

                  <p className="text-xs font-medium text-slate-800 line-clamp-1">
                    {d.claim_title}
                  </p>

                  <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                    <span className="capitalize">{CATEGORY_FRIENDLY[d.category]?.label || d.category.replace(/_/g, ' ')}</span>
                    <span className="font-mono font-bold text-rose-600">
                      ₹{d.amount_under_dispute} to claim
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Detailed Claim Editor & Exporter */}
        <div className="lg:col-span-7 space-y-6">
          {selectedDispute ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-6 space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-3">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-base font-bold text-slate-900 font-mono">
                      {selectedDispute.dispute_reference}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded border font-semibold ${DISPUTE_STATUS_FRIENDLY[selectedDispute.status]?.badge || 'bg-slate-100 text-slate-700'}`}>
                      {DISPUTE_STATUS_FRIENDLY[selectedDispute.status]?.label || selectedDispute.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 block mt-0.5">
                    Claim Amount: <strong className="text-rose-600 font-mono">₹{selectedDispute.amount_under_dispute}</strong>
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleExportText}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 transition flex items-center space-x-1"
                    title="Export claim letter with supporting calculation proof"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Claim Letter</span>
                  </button>

                  {!isEditing ? (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-brand-900 hover:bg-brand-800 rounded-lg shadow-sm transition flex items-center space-x-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Claim Letter</span>
                    </button>
                  ) : (
                    <button
                      onClick={handleSaveUpdate}
                      disabled={isSaving}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition flex items-center space-x-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isSaving ? 'Saving...' : 'Save Letter'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Status Transition Control in Friendly Language */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-2">
                <span className="font-semibold text-slate-700 block">Update Claim Status:</span>
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    'draft', 
                    'ready_for_submission', 
                    'submitted', 
                    'under_review', 
                    'accepted', 
                    'rejected', 
                    'resolved', 
                    'closed'
                  ].map((st) => (
                    <button
                      key={st}
                      onClick={() => setNewStatus(st)}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium transition border ${
                        newStatus === st
                          ? 'bg-brand-900 text-white border-brand-900 shadow-2xs font-semibold'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {DISPUTE_STATUS_FRIENDLY[st]?.label || st.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>

                {newStatus !== selectedDispute.status && (
                  <div className="pt-2">
                    <input
                      type="text"
                      placeholder="Add a note or support ticket number (e.g. Zomato Ticket #91823)..."
                      value={changeNotes}
                      onChange={(e) => setChangeNotes(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    />
                  </div>
                )}
              </div>

              {/* Claim Title */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Claim Title:
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-700 font-medium"
                  />
                ) : (
                  <h3 className="text-sm font-semibold text-slate-900">
                    {selectedDispute.claim_title}
                  </h3>
                )}
              </div>

              {/* Claim Body */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Claim Letter Message (Send to Platform Support):
                </label>
                {isEditing ? (
                  <textarea
                    rows={8}
                    value={editBody}
                    onChange={(e) => setEditBody(e.target.value)}
                    className="w-full p-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-700 font-mono leading-relaxed"
                  />
                ) : (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono whitespace-pre-line text-slate-800 leading-relaxed">
                    {selectedDispute.claim_body}
                  </div>
                )}
              </div>

              {/* Supporting Evidence Reference */}
              {selectedDispute.supporting_evidence_summary && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                  <span className="font-semibold text-slate-700 block">Supporting Proof Summary:</span>
                  <p className="text-slate-600 font-mono text-[11px] whitespace-pre-line">
                    {selectedDispute.supporting_evidence_summary}
                  </p>
                </div>
              )}

              {/* Suggested Resolution */}
              {selectedDispute.suggested_resolution && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs space-y-1">
                  <span className="font-semibold text-emerald-900 block">Requested Correction from Platform:</span>
                  <p className="text-emerald-800 text-[11px]">
                    {selectedDispute.suggested_resolution}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="p-12 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
              Select a claim on the left or create one from an order with a payment difference.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
