import React, { useState, useRef, useEffect } from 'react';
import { useWorkspace, DemoPersona } from '../../context/WorkspaceContext';
import { LangToggle, useT } from '../../i18n';
import { 
  Building2, 
  Store, 
  RotateCcw, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle,
  User,
  Users,
  UserPlus,
  ArrowRight,
  ArrowLeftRight,
  ChevronDown,
  X,
  FileSpreadsheet,
  Check
} from 'lucide-react';

interface HeaderProps {
  openCopilot: () => void;
}

export const Header: React.FC<HeaderProps> = ({ openCopilot }) => {
  const t = useT();
  const { 
    currentRestaurant, 
    outlets, 
    selectedOutletId, 
    setSelectedOutletId, 
    isDemoWorkspace, 
    resetDemoData, 
    isLoading,
    user,
    shiftUser,
    personas
  } = useWorkspace();

  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // User Shift Dropdown / Modal state
  const [showUserShift, setShowUserShift] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customRestName, setCustomRestName] = useState('');
  const [isShifting, setIsShifting] = useState(false);
  const [shiftSuccessMsg, setShiftSuccessMsg] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowUserShift(false);
      }
    };
    if (showUserShift) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showUserShift]);

  const handleReset = async () => {
    setIsResetting(true);
    await resetDemoData();
    setIsResetting(false);
    setShowResetConfirm(false);
  };

  const handleSelectPersona = async (persona: DemoPersona) => {
    setIsShifting(true);
    try {
      await shiftUser({
        email: persona.email,
        fullName: persona.name.split(' (')[0],
        freshWorkspace: !persona.isDemo,
        restaurantName: persona.restaurantName
      });
      setShiftSuccessMsg(`Shifted to ${persona.name}`);
      setTimeout(() => {
        setShiftSuccessMsg(null);
        setShowUserShift(false);
      }, 1000);
    } catch (err: any) {
      alert(`Shift failed: ${err.message}`);
    } finally {
      setIsShifting(false);
    }
  };

  const handleCreateCustomUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;

    setIsShifting(true);
    try {
      const cleanName = customName.trim();
      const sanitizedEmail = `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '')}@payoutguard.demo`;
      const restName = customRestName.trim() || `${cleanName}'s Kitchen`;

      await shiftUser({
        email: sanitizedEmail,
        fullName: cleanName,
        freshWorkspace: true,
        restaurantName: restName
      });

      setCustomName('');
      setCustomRestName('');
      setShiftSuccessMsg(`Created & Shifted to ${cleanName} (Clean Scratch Workspace)`);
      setTimeout(() => {
        setShiftSuccessMsg(null);
        setShowUserShift(false);
      }, 1200);
    } catch (err: any) {
      alert(`Failed to create custom user: ${err.message}`);
    } finally {
      setIsShifting(false);
    }
  };

  const isCurrentPersona = (email: string) => {
    return user?.email?.toLowerCase() === email.toLowerCase();
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between z-20 relative">
      {/* Workspace & Outlet Selector */}
      <div className="flex items-center space-x-3.5">
        <div className="flex items-center space-x-2 text-slate-800">
          <Building2 className="w-5 h-5 text-brand-600" />
          <span className="font-bold text-sm tracking-tight">
            {currentRestaurant?.name ? currentRestaurant.name.replace(/\s*\(Demo Workspace\)/i, '') : 'Biryani & Bowls Co.'}
          </span>
        </div>

        <div className="h-4 w-px bg-slate-200" />

        {/* Outlet Selector (Multi-Outlet Support) */}
        <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-xs text-slate-700">
          <Store className="w-3.5 h-3.5 text-slate-500" />
          <span className="font-medium text-slate-500">{t('outlet_label', 'Outlet')}:</span>
          <select
            value={selectedOutletId}
            onChange={(e) => setSelectedOutletId(e.target.value)}
            className="bg-transparent font-semibold focus:outline-hidden cursor-pointer text-slate-800"
          >
            <option value="all">{t('all_outlets', 'All Outlets (Consolidated)')}</option>
            {outlets.map((outlet) => (
              <option key={outlet.id} value={outlet.id}>
                {outlet.name}
              </option>
            ))}
          </select>
        </div>

        {/* Friendly Workspace Mode Tag */}
        {isDemoWorkspace ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            {t('demo_mode', 'Demo Mode (10 Orders)')}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {t('scratch_mode', 'Scratch Workspace (0 Orders)')}
          </span>
        )}
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-3">
        {/* Global Language Toggle (EN | हिन्दी | मराठी) */}
        <LangToggle />

        {/* Reset Demo Button (shown only when in pre-seeded demo workspace) */}
        {isDemoWorkspace && (
          <button
            onClick={() => setShowResetConfirm(true)}
            disabled={isLoading || isResetting}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition border border-slate-200 disabled:opacity-50 cursor-pointer"
            title="Reset sample orders back to initial demo state"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
            <span>{isResetting ? t('resetting', 'Resetting...') : t('reset_demo', 'Reset Demo')}</span>
          </button>
        )}

        {/* Ask PayoutGuard Trigger */}
        <button
          onClick={openCopilot}
          className="flex items-center space-x-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-brand-900 hover:bg-brand-800 rounded-xl shadow-2xs hover:shadow-xs transition cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>{t('ask_payoutguard', 'Ask PayoutGuard')}</span>
        </button>

        {/* User Shift Trigger / Switch Account Button */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowUserShift(!showUserShift)}
            className="flex items-center space-x-2 pl-2.5 pr-2 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition cursor-pointer shadow-2xs group"
            title="Shift user persona without sign-in to test from scratch"
          >
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border ${
              isDemoWorkspace ? 'bg-amber-100 text-amber-900 border-amber-200' : 'bg-emerald-100 text-emerald-900 border-emerald-200'
            }`}>
              {user?.full_name ? user.full_name.charAt(0) : 'S'}
            </div>
            
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-bold text-slate-800 leading-tight flex items-center gap-1">
                {user?.full_name ? user.full_name.replace(/\s*\(Auditor\)/i, '') : 'Sujal'}
              </span>
              <span className="text-[10px] text-slate-500 font-medium">
                {isDemoWorkspace ? 'Demo Data' : 'Scratch Workspace'}
              </span>
            </div>

            <div className="flex items-center gap-1 ml-1 text-slate-400 group-hover:text-slate-700 bg-white border border-slate-200 rounded-md px-1.5 py-0.5">
              <ArrowLeftRight className="w-3 h-3 text-brand-600" />
              <span className="text-[10px] font-semibold text-brand-900 hidden md:inline">Shift User</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </div>
          </button>

          {/* User Shift Dropdown Panel */}
          {showUserShift && (
            <div className="absolute right-0 mt-2 w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 space-y-4 animate-in fade-in slide-in-from-top-2 z-50">
              {/* Header */}
              <div className="flex items-start justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-lg bg-brand-50 border border-brand-200 text-brand-700 flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Shift User Persona</h3>
                    <p className="text-[11px] text-slate-500 leading-tight">
                      No sign-in or password needed. Test fresh file uploads from scratch.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowUserShift(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-md transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Toast message if shifted */}
              {shiftSuccessMsg && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center space-x-2 animate-in fade-in">
                  <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span className="font-semibold">{shiftSuccessMsg}</span>
                </div>
              )}

              {/* Preset Personas List */}
              <div className="space-y-2">
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Quick Demo Personas
                </label>

                {personas.map((persona) => {
                  const active = isCurrentPersona(persona.email);
                  return (
                    <button
                      key={persona.id}
                      onClick={() => handleSelectPersona(persona)}
                      disabled={isShifting}
                      className={`w-full text-left p-3 rounded-xl border transition flex items-start justify-between cursor-pointer ${
                        active 
                          ? 'bg-brand-50/50 border-brand-300 ring-1 ring-brand-300' 
                          : 'bg-white hover:bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-start space-x-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                          persona.isDemo 
                            ? 'bg-amber-100 text-amber-900 border border-amber-300' 
                            : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                        }`}>
                          {persona.avatarInitial}
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="text-xs font-bold text-slate-900">{persona.name}</span>
                            <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                              persona.isDemo 
                                ? 'bg-amber-50 text-amber-800 border border-amber-200' 
                                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            }`}>
                              {persona.badge}
                            </span>
                          </div>
                          <div className="text-[11px] font-medium text-slate-600 mt-0.5">
                            {persona.restaurantName}
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5 leading-tight">
                            {persona.description}
                          </p>
                        </div>
                      </div>

                      {active ? (
                        <span className="flex items-center space-x-1 text-[10px] font-bold text-brand-700 bg-brand-100/60 px-2 py-0.5 rounded-full flex-shrink-0">
                          <Check className="w-3 h-3" />
                          <span>Active</span>
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-slate-400 group-hover:text-slate-700 flex-shrink-0 pt-1">
                          Switch
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Create Custom Fresh User & Clean Workspace */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <UserPlus className="w-3.5 h-3.5 text-brand-600" />
                  <span>Start New User From Scratch</span>
                </label>
                
                <form onSubmit={handleCreateCustomUser} className="space-y-2">
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Enter owner/manager name (e.g. Rahul)"
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                  <input
                    type="text"
                    value={customRestName}
                    onChange={(e) => setCustomRestName(e.target.value)}
                    placeholder="Restaurant name (e.g. Rahul's Chai Cafe)"
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                  <button
                    type="submit"
                    disabled={isShifting || !customName.trim()}
                    className="w-full py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-sm transition flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>{isShifting ? 'Provisioning...' : 'Create & Shift to Scratch Workspace'}</span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reset Confirmation Dialog */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="flex items-start space-x-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">Reset Sample Data?</h3>
                <p className="text-sm text-slate-600 mt-1 leading-normal">
                  This will reload the 10 sample orders (showing extra commission deductions, late payments, missing settlements, and claim letters) so you can test checking payments from a fresh state.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end space-x-3">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleReset}
                disabled={isResetting}
                className="px-4 py-2 text-xs font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-sm transition flex items-center space-x-1.5"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
                <span>{isResetting ? 'Resetting...' : 'Yes, Reset Sample Data'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
