import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldCheck, 
  ArrowRight, 
  Sparkles, 
  Play, 
  CheckCircle2, 
  Scale, 
  TrendingUp, 
  Receipt,
  Building2,
  Lock
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface Ripple {
  id: number;
  x: number;
  y: number;
}

export const PayoutGuardLightLanding: React.FC = () => {
  const [mouseGradientStyle, setMouseGradientStyle] = useState({
    left: '0px',
    top: '0px',
    opacity: 0,
  });
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const floatingElementsRef = useRef<HTMLElement[]>([]);

  useEffect(() => {
    const animateWords = () => {
      const wordElements = document.querySelectorAll<HTMLElement>('.pg-word-animate');
      wordElements.forEach((word) => {
        const delay = parseInt(word.getAttribute('data-delay') || '0', 10) || 0;
        setTimeout(() => {
          if (word) word.style.animation = 'pg-word-appear 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards';
        }, delay);
      });
    };
    const timeoutId = setTimeout(animateWords, 300);
    return () => clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMouseGradientStyle({
        left: `${e.clientX}px`,
        top: `${e.clientY}px`,
        opacity: 1,
      });
    };
    const handleMouseLeave = () => {
      setMouseGradientStyle(prev => ({ ...prev, opacity: 0 }));
    };
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const newRipple: Ripple = { id: Date.now(), x: e.clientX, y: e.clientY };
      setRipples(prev => [...prev, newRipple]);
      setTimeout(() => setRipples(prev => prev.filter(r => r.id !== newRipple.id)), 1000);
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  const pageStyles = `
    #pg-mouse-light {
      position: fixed;
      pointer-events: none;
      border-radius: 9999px;
      background-image: radial-gradient(circle, rgba(59, 130, 246, 0.12), rgba(16, 185, 129, 0.08), transparent 70%);
      transform: translate(-50%, -50%);
      will-change: left, top, opacity;
      transition: left 60ms linear, top 60ms linear, opacity 250ms ease-out;
      z-index: 5;
    }
    @keyframes pg-word-appear {
      0% { opacity: 0; transform: translateY(24px) scale(0.96); filter: blur(6px); }
      100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
    }
    @keyframes pg-grid-draw {
      0% { stroke-dashoffset: 1000; opacity: 0; }
      100% { stroke-dashoffset: 0; opacity: 0.25; }
    }
    @keyframes pg-pulse-soft {
      0%, 100% { transform: scale(1); opacity: 0.3; }
      50% { transform: scale(1.15); opacity: 0.6; }
    }
    .pg-word-animate {
      display: inline-block;
      opacity: 0;
      margin: 0 0.08em;
      transition: color 0.25s ease, transform 0.25s ease;
    }
    .pg-word-animate:hover {
      color: #0284c7;
      transform: translateY(-2px);
    }
    .pg-grid-line {
      stroke: #94a3b8;
      stroke-width: 0.6;
      stroke-dasharray: 6 6;
      stroke-dashoffset: 1000;
      animation: pg-grid-draw 2s ease-out forwards;
    }
    .pg-detail-dot {
      fill: #3b82f6;
      animation: pg-pulse-soft 3s ease-in-out infinite;
    }
    .pg-corner-element {
      position: absolute;
      width: 48px;
      height: 48px;
      border: 1px solid rgba(148, 163, 184, 0.3);
      opacity: 0;
      animation: pg-word-appear 1s ease-out forwards;
    }
    .pg-ripple-effect {
      position: fixed;
      width: 6px;
      height: 6px;
      background: rgba(59, 130, 246, 0.4);
      border-radius: 50%;
      transform: translate(-50%, -50%);
      pointer-events: none;
      animation: pg-pulse-soft 1s ease-out forwards;
      z-index: 9999;
    }
  `;

  return (
    <>
      <style>{pageStyles}</style>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/50 text-slate-800 font-sans overflow-hidden relative selection:bg-brand-100 selection:text-brand-900">
        
        {/* Crisp Light Architectural Grid SVG */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <pattern id="gridLightResponsive" width="70" height="70" patternUnits="userSpaceOnUse">
              <path d="M 70 0 L 0 0 0 70" fill="none" stroke="rgba(148, 163, 184, 0.15)" strokeWidth="0.6"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#gridLightResponsive)" />
          <line x1="0" y1="18%" x2="100%" y2="18%" className="pg-grid-line" style={{ animationDelay: '0.4s' }} />
          <line x1="0" y1="82%" x2="100%" y2="82%" className="pg-grid-line" style={{ animationDelay: '0.8s' }} />
          <line x1="18%" y1="0" x2="18%" y2="100%" className="pg-grid-line" style={{ animationDelay: '1.2s' }} />
          <line x1="82%" y1="0" x2="82%" y2="100%" className="pg-grid-line" style={{ animationDelay: '1.6s' }} />
          <circle cx="18%" cy="18%" r="3" className="pg-detail-dot" style={{ animationDelay: '2.0s' }} />
          <circle cx="82%" cy="18%" r="3" className="pg-detail-dot" style={{ animationDelay: '2.2s' }} />
          <circle cx="18%" cy="82%" r="3" className="pg-detail-dot" style={{ animationDelay: '2.4s' }} />
          <circle cx="82%" cy="82%" r="3" className="pg-detail-dot" style={{ animationDelay: '2.6s' }} />
        </svg>

        {/* Crisp Corner Framing Accents */}
        <div className="pg-corner-element top-4 left-4 sm:top-6 sm:left-6 rounded-tl-xl border-b-0 border-r-0" style={{ animationDelay: '2.8s' }}>
          <div className="absolute top-1 left-1 w-2 h-2 bg-blue-500/40 rounded-full" />
        </div>
        <div className="pg-corner-element top-4 right-4 sm:top-6 sm:right-6 rounded-tr-xl border-b-0 border-l-0" style={{ animationDelay: '3.0s' }}>
          <div className="absolute top-1 right-1 w-2 h-2 bg-emerald-500/40 rounded-full" />
        </div>
        <div className="pg-corner-element bottom-4 left-4 sm:bottom-6 sm:left-6 rounded-bl-xl border-t-0 border-r-0" style={{ animationDelay: '3.2s' }}>
          <div className="absolute bottom-1 left-1 w-2 h-2 bg-blue-500/40 rounded-full" />
        </div>
        <div className="pg-corner-element bottom-4 right-4 sm:bottom-6 sm:right-6 rounded-br-xl border-t-0 border-l-0" style={{ animationDelay: '3.4s' }}>
          <div className="absolute bottom-1 right-1 w-2 h-2 bg-emerald-500/40 rounded-full" />
        </div>

        {/* Ambient Top Glow Spheres */}
        <div className="absolute top-12 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-gradient-to-r from-blue-400/10 via-emerald-400/10 to-brand-400/10 rounded-full blur-3xl pointer-events-none" />

        {/* Interactive Mouse Gradient Light */}
        <div 
          id="pg-mouse-light"
          className="w-72 h-72 blur-2xl sm:w-96 sm:h-96 sm:blur-3xl"
          style={{
            left: mouseGradientStyle.left,
            top: mouseGradientStyle.top,
            opacity: mouseGradientStyle.opacity,
          }}
        />

        {/* Click Ripples */}
        {ripples.map(r => (
          <div
            key={r.id}
            className="pg-ripple-effect"
            style={{ left: `${r.x}px`, top: `${r.y}px` }}
          />
        ))}

        {/* Main Content Layout */}
        <div className="relative z-10 min-h-screen flex flex-col justify-between items-center px-6 py-8 sm:px-12 sm:py-12 max-w-6xl mx-auto">
          
          {/* Top Bar Navigation */}
          <header className="w-full flex items-center justify-between pb-6 border-b border-slate-200/80">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-brand-900 text-white flex items-center justify-center shadow-xs">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              </div>
              <span className="font-extrabold text-xl tracking-tight text-slate-900">
                PayoutGuard<span className="text-brand-600">.</span>
              </span>
            </div>

            <div className="flex items-center space-x-3 text-xs font-semibold">
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Zomato & Swiggy Verified
              </span>
              <Link
                to="/login"
                className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 rounded-xl border border-slate-200 shadow-2xs hover:shadow-xs transition"
              >
                Sign In
              </Link>
            </div>
          </header>

          {/* Central Hero Slogan & Headline */}
          <main className="my-auto py-12 text-center max-w-4xl mx-auto space-y-6">
            
            {/* Tagline Badge */}
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-900 text-xs font-semibold shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>India's #1 Automated Food Delivery Payout Audit</span>
            </div>

            {/* Main Title: PayoutGuard. */}
            <h1 className="text-4xl sm:text-6xl md:text-7xl font-black text-slate-900 tracking-tight leading-none">
              <span className="pg-word-animate" data-delay="100">PayoutGuard</span>
              <span className="pg-word-animate text-brand-600" data-delay="300">.</span>
            </h1>

            {/* Custom Slogan: "We Calculate, what you should get and what they give you" */}
            <div className="text-xl sm:text-2xl md:text-3xl font-light text-slate-700 max-w-3xl mx-auto leading-relaxed pt-2">
              <span className="pg-word-animate font-bold text-slate-900" data-delay="500">We</span>
              <span className="pg-word-animate font-bold text-slate-900" data-delay="650">Calculate,</span>
              <span className="pg-word-animate text-slate-600" data-delay="800">what</span>
              <span className="pg-word-animate text-slate-600" data-delay="950">you</span>
              <span className="pg-word-animate font-semibold text-emerald-700" data-delay="1100">should</span>
              <span className="pg-word-animate font-semibold text-emerald-700" data-delay="1250">get</span>
              <span className="pg-word-animate text-slate-400" data-delay="1400">and</span>
              <span className="pg-word-animate text-slate-600" data-delay="1550">what</span>
              <span className="pg-word-animate font-semibold text-rose-600" data-delay="1700">they</span>
              <span className="pg-word-animate font-semibold text-rose-600" data-delay="1850">give</span>
              <span className="pg-word-animate font-semibold text-rose-600" data-delay="2000">you.</span>
            </div>

            {/* Sub-description in plain restaurant-friendly English */}
            <p className="text-sm sm:text-base text-slate-500 max-w-2xl mx-auto leading-relaxed pt-1">
              Stop losing revenue to 30% commission overcharges, hidden customer promo deductions, and missing settlement cycles. PayoutGuard audits every single order and drafts dispute claim letters automatically.
            </p>

            {/* Primary Action Buttons */}
            <div className="pt-6 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/audit"
                className="px-6 py-3.5 bg-gradient-to-r from-brand-900 to-brand-800 hover:from-brand-800 hover:to-brand-700 text-white text-sm font-bold rounded-2xl shadow-md hover:shadow-lg transition flex items-center space-x-2"
              >
                <span>Check My Payouts Free</span>
                <ArrowRight className="w-4 h-4 text-emerald-400" />
              </Link>

              <Link
                to="/"
                className="px-6 py-3.5 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold rounded-2xl border border-slate-200 shadow-2xs hover:shadow-xs transition flex items-center space-x-2"
              >
                <Play className="w-4 h-4 text-brand-600 fill-current" />
                <span>Explore Live Workspace</span>
              </Link>
            </div>

            {/* Trust & Metric Highlights */}
            <div className="pt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto text-left text-xs">
              <div className="p-3.5 bg-white/90 backdrop-blur-xs rounded-xl border border-slate-200/90 shadow-2xs flex items-start space-x-3">
                <Receipt className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-slate-900">10-Step Money Trail</h4>
                  <p className="text-slate-500 mt-0.5">Mathematical proof for commission, GST, and gateway deductions.</p>
                </div>
              </div>

              <div className="p-3.5 bg-white/90 backdrop-blur-xs rounded-xl border border-slate-200/90 shadow-2xs flex items-start space-x-3">
                <Scale className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-slate-900">1-Click Dispute Letters</h4>
                  <p className="text-slate-500 mt-0.5">Pre-formatted claims ready to submit to merchant support.</p>
                </div>
              </div>

              <div className="p-3.5 bg-white/90 backdrop-blur-xs rounded-xl border border-slate-200/90 shadow-2xs flex items-start space-x-3">
                <Building2 className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-slate-900">Multi-Outlet Ready</h4>
                  <p className="text-slate-500 mt-0.5">Track individual branches and consolidated chain revenue.</p>
                </div>
              </div>
            </div>
          </main>

          {/* Bottom Footer */}
          <footer className="w-full pt-6 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <span>© 2026 PayoutGuard AI — Protecting Restaurant Profits Across India.</span>
            <div className="flex items-center space-x-4">
              <span className="flex items-center space-x-1">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>Bank-Grade Data Privacy</span>
              </span>
              <span>•</span>
              <span>Zero Accounting Knowledge Required</span>
            </div>
          </footer>
        </div>
      </div>
    </>
  );
};

export default PayoutGuardLightLanding;
