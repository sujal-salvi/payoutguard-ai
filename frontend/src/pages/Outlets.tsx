import React, { useState, useEffect, useMemo } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiClient } from '../lib/api';
import { Outlet } from '../types';
import { useT } from '../i18n';
import { 
  Store, 
  Plus, 
  Search, 
  Filter, 
  MapPin, 
  Phone, 
  User, 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  Layers,
  Sparkles,
  RefreshCw,
  Building2,
  FileText
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface OutletFormData {
  name: string;
  outlet_code: string;
  city: string;
  state: string;
  address: string;
  pincode: string;
  contact_person: string;
  contact_phone: string;
  notes: string;
  platforms: string[];
}

const INITIAL_FORM: OutletFormData = {
  name: '',
  outlet_code: '',
  city: '',
  state: '',
  address: '',
  pincode: '',
  contact_person: '',
  contact_phone: '',
  notes: '',
  platforms: ['zomato', 'swiggy']
};

export const OutletsPage: React.FC = () => {
  const { currentRestaurant, setSelectedOutletId } = useWorkspace();
  const { t } = useT();
  const navigate = useNavigate();

  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingOutlet, setEditingOutlet] = useState<Outlet | null>(null);
  const [formData, setFormData] = useState<OutletFormData>(INITIAL_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);

  const fetchOutlets = async () => {
    if (!currentRestaurant) return;
    setLoading(true);
    try {
      const data: Outlet[] = await apiClient(`/outlets?restaurant_id=${currentRestaurant.id}&active_only=false`);
      setOutlets(data);
    } catch (err: any) {
      console.error('Failed to fetch outlets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOutlets();
  }, [currentRestaurant]);

  // Filtered outlets
  const filteredOutlets = useMemo(() => {
    return outlets.filter(o => {
      if (statusFilter === 'active' && !o.is_active) return false;
      if (statusFilter === 'inactive' && o.is_active) return false;

      if (platformFilter !== 'all') {
        const platList = o.platforms || ['zomato', 'swiggy'];
        if (!platList.includes(platformFilter)) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = o.name.toLowerCase().includes(q);
        const matchesCity = (o.city || '').toLowerCase().includes(q);
        const matchesCode = (o.outlet_code || o.code || '').toLowerCase().includes(q);
        const matchesAddress = (o.address || '').toLowerCase().includes(q);
        if (!matchesName && !matchesCity && !matchesCode && !matchesAddress) return false;
      }

      return true;
    });
  }, [outlets, searchQuery, platformFilter, statusFilter]);

  const handleOpenAddModal = () => {
    setEditingOutlet(null);
    setFormData(INITIAL_FORM);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (outlet: Outlet) => {
    setEditingOutlet(outlet);
    setFormData({
      name: outlet.name || '',
      outlet_code: outlet.outlet_code || outlet.code || '',
      city: outlet.city || '',
      state: outlet.state || '',
      address: outlet.address || '',
      pincode: outlet.pincode || '',
      contact_person: outlet.contact_person || '',
      contact_phone: outlet.contact_phone || '',
      notes: outlet.notes || '',
      platforms: outlet.platforms || ['zomato', 'swiggy']
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentRestaurant) return;

    if (!formData.name.trim()) {
      setFormError('Please enter a branch or outlet name.');
      return;
    }
    if (!formData.city.trim()) {
      setFormError('Please specify the city.');
      return;
    }
    if (!formData.address.trim()) {
      setFormError('Please enter the street address.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      if (editingOutlet) {
        // Update outlet
        await apiClient(`/outlets/${editingOutlet.id}`, {
          method: 'PUT',
          body: JSON.stringify(formData)
        });
        setStatusMessage({ type: 'success', text: `Outlet "${formData.name}" details updated successfully.` });
      } else {
        // Create outlet
        await apiClient(`/outlets?restaurant_id=${currentRestaurant.id}`, {
          method: 'POST',
          body: JSON.stringify(formData)
        });
        setStatusMessage({ type: 'success', text: `Branch "${formData.name}" added successfully.` });
      }
      setIsModalOpen(false);
      await fetchOutlets();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save outlet. Please check details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (outlet: Outlet) => {
    try {
      const newStatus = !outlet.is_active;
      await apiClient(`/outlets/${outlet.id}/status?is_active=${newStatus}`, {
        method: 'PATCH'
      });
      setStatusMessage({
        type: 'info',
        text: `Branch "${outlet.name}" marked as ${newStatus ? 'Active' : 'Inactive'}.`
      });
      await fetchOutlets();
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to change branch status.' });
    }
  };

  const handleDelete = async (outlet: Outlet) => {
    const confirmPrompt = window.confirm(
      `Are you sure you want to remove or deactivate "${outlet.name}"?\n\nIf it has existing orders or audit history, it will be safely deactivated to preserve your financial records.`
    );
    if (!confirmPrompt) return;

    try {
      const res = await apiClient(`/outlets/${outlet.id}`, {
        method: 'DELETE'
      });
      setStatusMessage({
        type: 'info',
        text: res.message || `Branch "${outlet.name}" processed.`
      });
      await fetchOutlets();
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to delete outlet.' });
    }
  };

  const handleViewOrders = (outletId: string) => {
    setSelectedOutletId(outletId);
    navigate('/transactions');
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200/90 p-5 md:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center border border-brand-200 shadow-2xs">
              <Store className="w-5 h-5 text-brand-700" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                {t('outlets_title', 'My Outlets')}
              </h1>
              <p className="text-xs md:text-sm text-slate-500 mt-0.5">
                {t('outlets_subtitle', 'Manage your restaurant branches and check their individual payouts.')}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3 self-start md:self-center">
          <button
            onClick={handleOpenAddModal}
            className="px-4 py-2 bg-gradient-to-r from-brand-900 to-brand-800 hover:from-brand-800 hover:to-brand-700 text-white text-xs font-semibold rounded-xl shadow-xs hover:shadow-md transition flex items-center space-x-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-emerald-400" />
            <span>{t('outlets_add_btn', 'Add Outlet')}</span>
          </button>
        </div>
      </div>

      {/* Status Alert Banner */}
      {statusMessage && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center justify-between ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : statusMessage.type === 'error'
              ? 'bg-rose-50 text-rose-900 border-rose-200'
              : 'bg-blue-50 text-blue-900 border-blue-200'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button
            onClick={() => setStatusMessage(null)}
            className="text-slate-400 hover:text-slate-700 font-bold ml-3"
          >
            ✕
          </button>
        </div>
      )}

      {/* Filter and Search Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Search */}
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search branch name, code, or city..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-brand-500"
            />
          </div>

          {/* Platform Filter */}
          <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            {(['all', 'zomato', 'swiggy'] as const).map(p => (
              <button
                key={p}
                onClick={() => setPlatformFilter(p)}
                className={`px-3 py-1 rounded-lg text-xs font-medium capitalize transition ${
                  platformFilter === p
                    ? 'bg-white text-brand-900 font-bold shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p === 'all' ? 'All Platforms' : p}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            {(['all', 'active', 'inactive'] as const).map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1 rounded-lg text-xs font-medium capitalize transition ${
                  statusFilter === s
                    ? 'bg-white text-brand-900 font-bold shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s === 'all' ? 'All Status' : s}
              </button>
            ))}
          </div>
        </div>

        <div className="text-slate-500 text-xs font-medium">
          Showing <strong className="text-slate-900">{filteredOutlets.length}</strong> of {outlets.length} outlets
        </div>
      </div>

      {/* Outlets Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-56 bg-white rounded-2xl border border-slate-200 p-5 animate-pulse space-y-4">
              <div className="h-5 bg-slate-200 rounded w-1/2" />
              <div className="h-4 bg-slate-100 rounded w-3/4" />
              <div className="h-16 bg-slate-50 rounded w-full" />
            </div>
          ))}
        </div>
      ) : filteredOutlets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <Store className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No outlets match your filter</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try clearing your search query or platform filter to see your restaurant branches.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setPlatformFilter('all');
              setStatusFilter('all');
            }}
            className="px-3.5 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredOutlets.map(outlet => {
            const platforms = outlet.platforms || ['zomato', 'swiggy'];
            return (
              <div
                key={outlet.id}
                className={`bg-white rounded-2xl border transition-all duration-200 p-5 shadow-2xs hover:shadow-md flex flex-col justify-between ${
                  outlet.is_active ? 'border-slate-200/90' : 'border-slate-200 bg-slate-50/50 opacity-80'
                }`}
              >
                <div>
                  {/* Top Bar: Name, Code, and Status Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 tracking-tight">
                        {outlet.name}
                      </h2>
                      <span className="inline-block mt-0.5 text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                        {outlet.outlet_code || outlet.code || 'NO-CODE'}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        outlet.is_active
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                          outlet.is_active ? 'bg-emerald-500' : 'bg-slate-400'
                        }`}
                      />
                      {outlet.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  {/* Location and Platforms */}
                  <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-start space-x-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                      <span className="line-clamp-2">
                        {outlet.address}, {outlet.city} {outlet.pincode ? `- ${outlet.pincode}` : ''}
                      </span>
                    </div>

                    {outlet.contact_person && (
                      <div className="flex items-center space-x-1.5 text-slate-500">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{outlet.contact_person} {outlet.contact_phone ? `(${outlet.contact_phone})` : ''}</span>
                      </div>
                    )}
                  </div>

                  {/* Platform Badges */}
                  <div className="mt-3 flex items-center space-x-1.5">
                    {platforms.map(plat => (
                      <span
                        key={plat}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase border ${
                          plat === 'zomato'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-orange-50 text-orange-700 border-orange-200'
                        }`}
                      >
                        {plat}
                      </span>
                    ))}
                  </div>

                  {/* Financial Counters Preview */}
                  <div className="mt-4 grid grid-cols-3 gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-center">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Orders</span>
                      <span className="text-xs font-bold text-slate-800">
                        {outlet.orders_count || 0}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Differences</span>
                      <span className="text-xs font-bold text-rose-600">
                        {outlet.discrepancies_count || 0}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Diff Amount</span>
                      <span className="text-xs font-bold text-amber-600">
                        ₹{Number(outlet.total_difference_amount || 0).toFixed(0)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <button
                    onClick={() => handleViewOrders(outlet.id)}
                    className="font-semibold text-brand-700 hover:text-brand-900 flex items-center space-x-1 cursor-pointer"
                  >
                    <span>{t('outlets_view_orders', 'View Orders')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleOpenEditModal(outlet)}
                      title="Edit branch details"
                      className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleToggleStatus(outlet)}
                      title={outlet.is_active ? 'Deactivate branch' : 'Reactivate branch'}
                      className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition cursor-pointer"
                    >
                      {outlet.is_active ? <XCircle className="w-3.5 h-3.5 text-amber-600" /> : <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                    </button>
                    <button
                      onClick={() => handleDelete(outlet)}
                      title="Delete / Deactivate"
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Outlet Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-5 md:p-6 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingOutlet ? 'Edit Branch Details' : 'Add New Restaurant Outlet'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter branch location and connected food delivery platforms.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 md:p-6 space-y-4 text-xs">
              {formError && (
                <div className="p-3 bg-rose-50 text-rose-800 border border-rose-200 rounded-xl text-xs flex items-start space-x-2">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Outlet Name (Required) */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1">
                  Outlet / Branch Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Indiranagar Flagship, Whitefield Cloud Kitchen"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-brand-500 text-xs"
                />
              </div>

              {/* Outlet Code & City */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">
                    Outlet Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. BLR-IND-01"
                    value={formData.outlet_code}
                    onChange={e => setFormData({ ...formData, outlet_code: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-brand-500 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">
                    City <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Bengaluru, Mumbai"
                    value={formData.city}
                    onChange={e => setFormData({ ...formData, city: e.target.value })}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-brand-500 text-xs"
                  />
                </div>
              </div>

              {/* Address (Required) */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1">
                  Street Address <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  placeholder="Full physical address or kitchen location"
                  value={formData.address}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-brand-500 text-xs"
                />
              </div>

              {/* State & Pincode */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">State</label>
                  <input
                    type="text"
                    placeholder="e.g. Karnataka, Maharashtra"
                    value={formData.state}
                    onChange={e => setFormData({ ...formData, state: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Pincode</label>
                  <input
                    type="text"
                    placeholder="e.g. 560038"
                    value={formData.pincode}
                    onChange={e => setFormData({ ...formData, pincode: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden text-xs font-mono"
                  />
                </div>
              </div>

              {/* Contact Person & Phone */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Branch Manager</label>
                  <input
                    type="text"
                    placeholder="Manager contact name"
                    value={formData.contact_person}
                    onChange={e => setFormData({ ...formData, contact_person: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    placeholder="+91 98765 43210"
                    value={formData.contact_phone}
                    onChange={e => setFormData({ ...formData, contact_phone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden text-xs font-mono"
                  />
                </div>
              </div>

              {/* Connected Platforms */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1.5">
                  Connected Platforms
                </label>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.platforms.includes('zomato')}
                      onChange={e => {
                        const next = e.target.checked
                          ? [...formData.platforms, 'zomato']
                          : formData.platforms.filter(p => p !== 'zomato');
                        setFormData({ ...formData, platforms: next });
                      }}
                      className="rounded text-brand-600 focus:ring-brand-500"
                    />
                    <span className="font-semibold text-red-600">Zomato</span>
                  </label>
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.platforms.includes('swiggy')}
                      onChange={e => {
                        const next = e.target.checked
                          ? [...formData.platforms, 'swiggy']
                          : formData.platforms.filter(p => p !== 'swiggy');
                        setFormData({ ...formData, platforms: next });
                      }}
                      className="rounded text-brand-600 focus:ring-brand-500"
                    />
                    <span className="font-semibold text-orange-600">Swiggy</span>
                  </label>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1">Branch Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Primary dine-in + delivery hub"
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden text-xs"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end space-x-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-brand-900 hover:bg-brand-800 text-white font-semibold rounded-xl transition shadow-xs disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : editingOutlet ? 'Save Changes' : 'Create Outlet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
