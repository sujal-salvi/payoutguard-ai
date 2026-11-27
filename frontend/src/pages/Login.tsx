import React, { useState } from 'react';
import { useWorkspace, DemoPersona } from '../context/WorkspaceContext';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Sparkles, ArrowRight, Lock, Mail, Users, UserPlus } from 'lucide-react';
import { apiClient } from '../lib/api';
import { useT, LangToggle } from '../i18n';

export const Login: React.FC = () => {
  const { shiftUser, personas } = useWorkspace();
  const { t } = useT();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handlePersonaLogin = async (persona: DemoPersona) => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      await shiftUser({
        email: persona.email,
        fullName: persona.name.split(' (')[0],
        freshWorkspace: !persona.isDemo,
        restaurantName: persona.restaurantName
      });
      navigate('/');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to enter restaurant workspace');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCustomLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsLoading(true);
    setErrorMsg('');
    try {
      const rawName = email.split('@')[0];
      const formattedName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
      await shiftUser({
        email,
        fullName: formattedName || 'Restaurant Owner',
        freshWorkspace: true
      });
      navigate('/');
    } catch (err: any) {
      setErrorMsg(err.message || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-lg flex justify-end mb-3">
        <LangToggle />
      </div>
      <div className="max-w-lg w-full bg-white rounded-2xl shadow-2xl p-8 space-y-6 border border-slate-800">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-brand-900 rounded-xl mx-auto flex items-center justify-center text-white shadow-md">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            PayoutGuard AI
          </h1>
          <p className="text-xs font-medium text-brand-700">
            {t('login_title', 'Welcome to PayoutGuard AI')}
          </p>
          <p className="text-[11px] text-slate-400">
            {t('login_subtitle', 'Instant Demo Shift — Test with pre-loaded demo or start from scratch without signing in')}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
            {errorMsg}
          </div>
        )}

        {/* 1-Click Persona Shift Cards */}
        <div className="space-y-2.5">
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-brand-600" />
            <span>1-Click Demo & Scratch Entry (No Sign In Needed)</span>
          </label>

          {personas.map((persona) => (
            <button
              key={persona.id}
              onClick={() => handlePersonaLogin(persona)}
              disabled={isLoading}
              className={`w-full p-3.5 rounded-xl border text-left transition flex items-start justify-between group cursor-pointer ${
                persona.isDemo 
                  ? 'bg-amber-50/70 border-amber-200 hover:bg-amber-100/70' 
                  : 'bg-emerald-50/70 border-emerald-200 hover:bg-emerald-100/70'
              }`}
            >
              <div className="flex items-start space-x-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                  persona.isDemo 
                    ? 'bg-amber-200 text-amber-900' 
                    : 'bg-emerald-200 text-emerald-900'
                }`}>
                  {persona.avatarInitial}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-900">{persona.name}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                      persona.isDemo 
                        ? 'bg-amber-200/60 text-amber-900' 
                        : 'bg-emerald-200/60 text-emerald-900'
                    }`}>
                      {persona.badge}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
                    {persona.restaurantName}
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                    {persona.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-1 text-slate-400 group-hover:text-slate-700 pt-1 flex-shrink-0">
                <span className="text-xs font-semibold">Open</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          ))}
        </div>

        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-slate-200"></div>
          <span className="flex-shrink mx-3 text-slate-400 text-[11px] uppercase font-mono">or enter with custom email</span>
          <div className="flex-grow border-t border-slate-200"></div>
        </div>

        {/* Custom Auth Form (No password required for demo) */}
        <form onSubmit={handleCustomLogin} className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700 block">Your Name or Email (Instant Scratch Workspace)</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. rahul@myrestaurant.com or chef_rahul"
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-700"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || !email}
            className="w-full py-2.5 bg-brand-900 hover:bg-brand-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-sm transition flex items-center justify-center space-x-2 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Start Fresh Workspace from Scratch</span>
          </button>
        </form>
      </div>
    </div>
  );
};
