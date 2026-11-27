import React, { useEffect, useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiClient } from '../lib/api';
import { Receipt, Search, Filter, ChevronRight, ArrowUpDown, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useT } from '../i18n';

import { LABELS, CLASSIFICATION_FRIENDLY } from '../lib/dictionary';

export const Transactions: React.FC = () => {
  const t = useT();
  const { currentRestaurant, selectedOutletId } = useWorkspace();
  const navigate = useNavigate();

  const [transactions, setTransactions] = useState<any[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!currentRestaurant) return;

    const fetchTransactions = async () => {
      setLoading(true);
      try {
        const outletParam = selectedOutletId !== 'all' ? `&outlet_id=${selectedOutletId}` : '';
        const statusParam = statusFilter !== 'all' ? `&status=${statusFilter}` : '';
        const searchParam = search ? `&search=${search}` : '';

        const res = await apiClient(
          `/transactions?restaurant_id=${currentRestaurant.id}&page=${page}&page_size=20${outletParam}${statusParam}${searchParam}`
        );
        setTransactions(res.items || []);
        setTotal(res.total || 0);
      } catch (err) {
        console.error('Failed to load transactions:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, [currentRestaurant, selectedOutletId, page, statusFilter, search]);

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Receipt className="w-6 h-6 text-brand-700" />
            {t('nav_transactions', LABELS.transactions.simple)}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t('trans_subtitle', 'See every customer order and check how much money the platform actually sent you for each one.')}
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder={t('search_placeholder', 'Search Order ID (e.g. ORD-DEMO-001)...')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-700"
          />
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <span className="text-slate-500 font-medium">Order Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-700 font-medium focus:outline-none cursor-pointer"
          >
            <option value="all">All Orders</option>
            <option value="delivered">Delivered to Customer</option>
            <option value="cancelled">Cancelled Orders</option>
            <option value="refunded">Refunded Orders</option>
          </select>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">{t('th_order_id', 'Order ID')}</th>
                <th className="py-3 px-4">{t('th_date', 'Order Date')}</th>
                <th className="py-3 px-4">Delivery Status</th>
                <th className="py-3 px-4 text-right">{t('th_gross', 'Total Food Bill')}</th>
                <th className="py-3 px-4 text-right">Discount Paid by You</th>
                <th className="py-3 px-4 text-right">{t('th_expected', 'You Should Receive')}</th>
                <th className="py-3 px-4 text-right">{t('th_actual', 'Money Received')}</th>
                <th className="py-3 px-4 text-right">{t('th_difference', 'Difference')}</th>
                <th className="py-3 px-4 text-center">{t('th_status', 'Payment Status')}</th>
                <th className="py-3 px-4 text-center">{t('nav_money_trail', 'Where Did Money Go?')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((t) => {
                const friendlyStatus = CLASSIFICATION_FRIENDLY[t.classification] || {
                  label: t.classification?.replace(/_/g, ' '),
                  badge: 'bg-slate-100 text-slate-700 border-slate-200'
                };

                return (
                  <tr key={t.id} className="hover:bg-slate-50/80 transition font-mono">
                    <td className="py-3.5 px-4 font-bold text-slate-800">
                      {t.platform_order_id}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 font-sans">
                      {new Date(t.order_date).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 capitalize font-sans">
                      <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                        t.order_status === 'cancelled' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {t.order_status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-900 font-bold">
                      ₹{t.gross_amount.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-500">
                      ₹{t.restaurant_discount.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-700">
                      ₹{t.expected_payout.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-700 font-bold">
                      ₹{t.actual_payout.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-rose-600">
                      ₹{t.difference_amount.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-center font-sans">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded border text-[10px] font-semibold ${friendlyStatus.badge}`}>
                        {friendlyStatus.label}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-sans">
                      <button
                        onClick={() => navigate(`/money-trail?order=${t.platform_order_id}`)}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-brand-50 hover:bg-brand-100 text-brand-800 rounded border border-brand-200 flex items-center justify-center gap-1 mx-auto transition"
                      >
                        <span>View Details</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
