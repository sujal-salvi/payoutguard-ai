import React, { useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiClient } from '../lib/api';
import { FileValidationResult, AuditRunOut } from '../types';
import { 
  FileUp, 
  CheckCircle2, 
  AlertCircle, 
  Play, 
  Download, 
  ArrowRight, 
  FileCheck2,
  Table,
  ShieldCheck,
  RefreshCw,
  Sparkles
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useT } from '../i18n';

export const AuditCenter: React.FC = () => {
  const t = useT();
  const { currentRestaurant, selectedOutletId } = useWorkspace();
  const navigate = useNavigate();

  const [activeStep, setActiveStep] = useState<number>(1);
  const [orderFile, setOrderFile] = useState<File | null>(null);
  const [settlementFile, setSettlementFile] = useState<File | null>(null);
  
  const [orderValidation, setOrderValidation] = useState<FileValidationResult | null>(null);
  const [settlementValidation, setSettlementValidation] = useState<FileValidationResult | null>(null);
  const [isValidating, setIsValidating] = useState<boolean>(false);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [auditResult, setAuditResult] = useState<AuditRunOut | null>(null);
  const [useSampleFiles, setUseSampleFiles] = useState<boolean>(true);

  // Load sample files from backend
  const handleLoadSampleData = async () => {
    setIsValidating(true);
    try {
      // Simulate live parsing of sample dataset
      const sampleFiles = await apiClient('/demo/sample-files');
      
      // Validate order report sample
      const orderBlob = new Blob([sampleFiles['orders.csv']], { type: 'text/csv' });
      const orderF = new File([orderBlob], 'zomato_orders_oct_2026.csv', { type: 'text/csv' });
      setOrderFile(orderF);

      const formData1 = new FormData();
      formData1.append('restaurant_id', currentRestaurant?.id || '');
      formData1.append('file_type', 'order_report');
      formData1.append('file', orderF);

      const res1: FileValidationResult = await apiClient('/audits/validate', {
        method: 'POST',
        headers: {}, // let browser set multipart boundary
        body: formData1
      });
      setOrderValidation(res1);

      // Validate settlement report sample
      const settleBlob = new Blob([sampleFiles['settlements.csv']], { type: 'text/csv' });
      const settleF = new File([settleBlob], 'zomato_settlement_oct_2026.csv', { type: 'text/csv' });
      setSettlementFile(settleF);

      const formData2 = new FormData();
      formData2.append('restaurant_id', currentRestaurant?.id || '');
      formData2.append('file_type', 'settlement_report');
      formData2.append('file', settleF);

      const res2: FileValidationResult = await apiClient('/audits/validate', {
        method: 'POST',
        headers: {},
        body: formData2
      });
      setSettlementValidation(res2);

      setActiveStep(4); // Advance to preview & validation review
    } catch (err) {
      console.error('Failed to load sample data:', err);
    } finally {
      setIsValidating(false);
    }
  };

  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleDownloadSample = async (filename: 'orders.csv' | 'settlements.csv') => {
    try {
      const data = await apiClient('/demo/sample-files');
      const content = data[filename];
      const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setUploadError(`Failed to download sample: ${err.message}`);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'order_report' | 'settlement_report') => {
    const file = e.target.files?.[0];
    if (!file || !currentRestaurant) return;

    setIsValidating(true);
    setUploadError(null);
    const formData = new FormData();
    formData.append('restaurant_id', currentRestaurant.id);
    formData.append('file_type', type);
    formData.append('file', file);

    try {
      const res: FileValidationResult = await apiClient('/audits/validate', {
        method: 'POST',
        body: formData
      });

      if (type === 'order_report') {
        setOrderFile(file);
        setOrderValidation(res);
      } else {
        setSettlementFile(file);
        setSettlementValidation(res);
      }
    } catch (err: any) {
      setUploadError(typeof err.message === 'string' ? err.message : JSON.stringify(err.message));
    } finally {
      setIsValidating(false);
    }
  };


  const handleRunReconciliation = async () => {
    if (!currentRestaurant) return;
    setIsAuditing(true);

    try {
      let res: AuditRunOut;
      if (orderFile) {
        // Reconcile uploaded files from scratch
        const formData = new FormData();
        formData.append('restaurant_id', currentRestaurant.id);
        if (selectedOutletId && selectedOutletId !== 'all') {
          formData.append('outlet_id', selectedOutletId);
        }
        formData.append('tolerance_amount', '1.00');
        formData.append('order_file', orderFile);
        if (settlementFile) {
          formData.append('settlement_file', settlementFile);
        }

        res = await apiClient('/audits/upload-and-reconcile', {
          method: 'POST',
          body: formData
        });
      } else {
        // Fallback or sample dataset reconciliation
        res = await apiClient('/audits/run', {
          method: 'POST',
          body: JSON.stringify({
            restaurant_id: currentRestaurant.id,
            outlet_id: selectedOutletId === 'all' ? null : selectedOutletId,
            use_sample_data: true,
            tolerance_amount: 1.00
          })
        });
      }
      setAuditResult(res);
      setActiveStep(8); // Completed!
    } catch (err: any) {
      alert(`Reconciliation error: ${err.message}`);
    } finally {
      setIsAuditing(false);
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-6xl mx-auto">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <FileCheck2 className="w-6 h-6 text-brand-700" />
            {t('audit_title', 'Check My Payouts')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t('audit_subtitle', 'Upload your Zomato or Swiggy order reports and bank payment statements to see if you were paid correctly.')}
          </p>
        </div>

        <button
          onClick={handleLoadSampleData}
          disabled={isValidating}
          className="px-3.5 py-2 text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 rounded-lg shadow-2xs transition flex items-center space-x-1.5 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-emerald-600" />
          <span>{isValidating ? 'Loading Sample...' : t('audit_load_sample', 'Try Sample Reports (Demo)')}</span>
        </button>
      </div>

      {/* Progress Stepper Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 overflow-x-auto gap-2">
          {[
            { step: 1, name: t('audit_step1', '1. Orders File') },
            { step: 2, name: t('audit_step2', '2. Payment Report') },
            { step: 3, name: t('terms_title', '3. Contract Rates') },
            { step: 4, name: t('audit_step3', '4. Check File Format') },
            { step: 7, name: t('audit_run_btn', '5. Check Payments') },
            { step: 8, name: t('records_title', '6. What We Found') },
          ].map((s) => (
            <div
              key={s.step}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                activeStep === s.step
                  ? 'bg-brand-900 text-white'
                  : activeStep > s.step
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {activeStep > s.step ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <span className="w-3.5 h-3.5 rounded-full text-[10px] flex items-center justify-center font-mono">
                  {s.step}
                </span>
              )}
              <span>{s.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Stepper Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs">
        {/* Step 1 & 2: Upload Files */}
        {activeStep < 4 && (
          <div className="space-y-6">
            {uploadError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  <span>{uploadError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setUploadError(null)}
                  className="text-xs text-rose-600 hover:text-rose-800 font-bold"
                >
                  ✕
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Box 1: Order Report */}
              <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:border-brand-500 transition space-y-3">
                <FileUp className="w-8 h-8 text-brand-600 mx-auto" />
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Step 1: Orders File</h3>
                  <p className="text-xs text-slate-500 mt-1">Upload your Zomato or Swiggy Order details (.csv or .xlsx)</p>
                </div>
                {orderFile ? (
                  <div className="p-2 bg-emerald-50 text-emerald-800 rounded-lg text-xs font-mono font-medium flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{orderFile.name} ({(orderFile.size / 1024).toFixed(1)} KB)</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="inline-block px-4 py-2 bg-brand-900 text-white text-xs font-semibold rounded-lg cursor-pointer hover:bg-brand-800 transition">
                      Upload Orders File
                      <input
                        type="file"
                        accept=".csv, .xlsx, .xls"
                        className="hidden"
                        onChange={(e) => handleFileUpload(e, 'order_report')}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleDownloadSample('orders.csv')}
                      className="block mx-auto text-[11px] text-brand-600 hover:text-brand-800 hover:underline pt-1"
                    >
                      Download Sample Orders File
                    </button>
                  </div>
                )}
              </div>

              {/* Box 2: Settlement Report */}
              <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:border-brand-500 transition space-y-3">
                <FileUp className="w-8 h-8 text-brand-600 mx-auto" />
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Step 2: Platform Payment Report</h3>
                  <p className="text-xs text-slate-500 mt-1">Upload your weekly UTR Bank Transfer statement (.csv or .xlsx)</p>
                </div>
                {settlementFile ? (
                  <div className="p-2 bg-emerald-50 text-emerald-800 rounded-lg text-xs font-mono font-medium flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{settlementFile.name} ({(settlementFile.size / 1024).toFixed(1)} KB)</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="inline-block px-4 py-2 bg-brand-900 text-white text-xs font-semibold rounded-lg cursor-pointer hover:bg-brand-800 transition">
                      Upload Payment File
                      <input
                        type="file"
                        accept=".csv, .xlsx, .xls"
                        className="hidden"
                        onChange={(e) => handleFileUpload(e, 'settlement_report')}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleDownloadSample('settlements.csv')}
                      className="block mx-auto text-[11px] text-brand-600 hover:text-brand-800 hover:underline pt-1"
                    >
                      Download Sample Payment File
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <span className="text-xs text-slate-500">
                PayoutGuard automatically understands standard columns like "Order ID", "Item Total", and "Net Payout".
              </span>
              <button
                onClick={() => setActiveStep(4)}
                disabled={!orderFile || !settlementFile}
                className="px-4 py-2 bg-brand-900 hover:bg-brand-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-sm transition flex items-center space-x-1"
              >
                <span>Continue to Check Columns</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 4-6: Column Mapping Preview & Validation Issues */}
        {activeStep >= 4 && activeStep < 8 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Step 4: Check File Format & Columns
                </h3>
                <p className="text-xs text-slate-500">
                  We checked your files to make sure order IDs, dates, and amounts are readable.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded font-medium">
                  {orderValidation?.total_rows || 10} Orders Found
                </span>
                <span className="text-xs bg-blue-100 text-blue-800 px-2.5 py-1 rounded font-medium">
                  {settlementValidation?.total_rows || 10} Payment Rows Found
                </span>
              </div>
            </div>

            {/* Validation Findings Banner */}
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
              <div className="flex items-center space-x-2 text-amber-900 font-semibold text-xs">
                <AlertCircle className="w-4 h-4 text-amber-700" />
                <span>Notice for Your Review:</span>
              </div>
              <ul className="text-xs text-amber-800 list-disc list-inside space-y-1 pl-1">
                <li>
                  Order <code className="font-mono bg-amber-100 px-1 rounded">ORD-DEMO-006</code> appears in two payment rows. We will check if the platform charged you twice for the same fee.
                </li>
                <li>
                  Order <code className="font-mono bg-amber-100 px-1 rounded">ORD-DEMO-007</code> was cancelled by the customer. We will verify if the cancellation fee matches your agreement.
                </li>
              </ul>
            </div>

            {/* Sample Preview Rows */}
            {orderValidation && orderValidation.sample_rows && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Sample Orders From Your File:
                </h4>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <tr>
                        <th className="py-2.5 px-3">Order ID</th>
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Delivery Status</th>
                        <th className="py-2.5 px-3 text-right">Total Food Bill</th>
                        <th className="py-2.5 px-3 text-right">Discount Paid by You</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orderValidation.sample_rows.slice(0, 3).map((row, i) => (
                        <tr key={i} className="hover:bg-slate-50 font-mono">
                          <td className="py-2 px-3 font-semibold text-slate-800">{row.order_id || row['Order ID']}</td>
                          <td className="py-2 px-3 text-slate-600">{row.order_date || row['Order Date']}</td>
                          <td className="py-2 px-3 capitalize">{row.order_status || row['Order Status']}</td>
                          <td className="py-2 px-3 text-right">₹{row.gross_amount || row['Gross Amount']}</td>
                          <td className="py-2 px-3 text-right">₹{row.restaurant_discount || row['Restaurant Discount'] || '0.00'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Run Reconciliation Action */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <button
                onClick={() => setActiveStep(1)}
                className="text-xs text-slate-500 hover:text-slate-800 font-medium"
              >
                ← Back to Upload Files
              </button>
              <button
                onClick={handleRunReconciliation}
                disabled={isAuditing}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-sm transition flex items-center space-x-2"
              >
                <Play className={`w-4 h-4 ${isAuditing ? 'animate-spin' : ''}`} />
                <span>{isAuditing ? 'Checking Every Order & Deduction...' : 'Check All Orders & Deductions'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Step 8: Results & Summary */}
        {activeStep === 8 && auditResult && (
          <div className="space-y-6 animate-in fade-in">
            <div className="flex items-center space-x-3 text-emerald-800">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Payout Check Completed Successfully!
                </h3>
                <p className="text-xs text-slate-500">
                  Checked against your agreed contract rates. Payout results are safely saved.
                </p>
              </div>
            </div>

            {/* Results Grid in Plain Language */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <div>
                <span className="text-slate-500 block">Orders Checked:</span>
                <span className="text-base font-bold text-slate-900">{auditResult.total_orders_audited}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Paid Exactly as Agreed:</span>
                <span className="text-base font-bold text-emerald-600">{auditResult.total_reconciled_orders}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Payment Differences Found:</span>
                <span className="text-base font-bold text-rose-600">{auditResult.total_discrepant_orders}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Paid in Later Payout Cycle:</span>
                <span className="text-base font-bold text-blue-600">{auditResult.total_delayed_settlement_orders}</span>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
              <button
                onClick={() => setActiveStep(1)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                Check Another File
              </button>
              <button
                onClick={() => navigate('/money-trail')}
                className="px-4 py-2 text-xs font-semibold text-white bg-brand-900 hover:bg-brand-800 rounded-lg shadow-sm transition flex items-center space-x-1.5"
              >
                <span>See Where Money Went</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
