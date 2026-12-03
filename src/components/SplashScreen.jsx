import React, { useEffect, useState } from 'react';
import bartexovaIcon from '../assets/bartexova-icon.png';
import { api } from '../services/api';
import { AlertCircle, CheckCircle2, ServerCrash, RefreshCw } from 'lucide-react';

export default function SplashScreen({ onDone }) {
  const [phase, setPhase] = useState('enter'); // 'enter' | 'pulse' | 'exit' | 'error'
  const [logs, setLogs] = useState([]);
  const [errorDetails, setErrorDetails] = useState('');

  useEffect(() => {
    let t1, t2, t3;
    let isCancelled = false;

    const runChecks = async () => {
      // Start pulsing while checking
      setTimeout(() => { if (!isCancelled && phase !== 'error') setPhase('pulse'); }, 100);
      
      setLogs(l => [...l, { msg: 'Initializing Bartexova Environment...', status: 'loading' }]);
      await new Promise(r => setTimeout(r, 500));
      if (isCancelled) return;

      const apiBase = import.meta.env?.VITE_API_BASE || 'http://localhost:4000/api';
      setLogs(l => [...l.slice(0, -1), { msg: `Environment Initialized`, status: 'success' }, { msg: `Testing Connectivity to ${apiBase}...`, status: 'loading' }]);
      
      try {
        await api.healthCheck();
        if (isCancelled) return;
        setLogs(l => [...l.slice(0, -1), { msg: `Backend System Online 🚀`, status: 'success' }]);
        
        // Stop pulsing and begin exit sequence
        t2 = setTimeout(() => setPhase('exit'), 800);
        t3 = setTimeout(() => onDone(), 1400);
      } catch (err) {
        if (isCancelled) return;
        setPhase('error');
        setLogs(l => [...l.slice(0, -1), { msg: `Backend Connection Failed`, status: 'error' }]);
        setErrorDetails(err.message || 'Ensure your backend server is running via `npm run server` or `start_system.bat`');
      }
    };
    
    runChecks();
    return () => { 
      isCancelled = true;
      clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); 
    };
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#121c20]
        transition-opacity duration-500
        ${phase === 'exit' ? 'opacity-0 pointer-events-none' : 'opacity-100'}
      `}
      style={{ background: 'linear-gradient(160deg, #18262b 0%, #121c20 50%, #3a0000 100%)' }}
    >
      {/* Radial glow background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.08) 0%, transparent 70%)'
        }}
      />

      {/* Icon */}
      <div
        className={`relative transition-all duration-700
          ${phase === 'enter' ? 'opacity-0 scale-75' : 'opacity-100 scale-100'}
        `}
      >
        <img
          src={bartexovaIcon}
          alt="Bartexova"
          className="w-28 h-28 rounded-[28px] shadow-[0_8px_40px_rgba(0,0,0,0.45)]"
          style={{
            animation: phase === 'pulse' ? 'splashIconGlow 0.9s ease-in-out infinite alternate' : 'none'
          }}
        />
        {/* Ping ring */}
        {phase === 'pulse' && (
          <span className="absolute inset-0 rounded-[28px] border-2 border-white/30 animate-ping" />
        )}
      </div>

      {/* Wordmark */}
      <div
        className={`mt-6 text-center transition-all duration-700 delay-200
          ${phase === 'enter' ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0'}
        `}
      >
        <h1 className="font-headline font-extrabold text-3xl tracking-tight text-white">
          BARTER<span className="text-white/70">LY</span>
        </h1>
        <p className="text-white/60 text-xs font-label tracking-[0.2em] uppercase mt-1">
          Direct Skill Trading
        </p>
      </div>

      {/* Terminal-like Logs */}
      <div className={`mt-8 w-full max-w-sm px-6 transition-all duration-700 ${phase === 'enter' ? 'opacity-0' : 'opacity-100'}`}>
        <div className="bg-[#0c1316]/80 backdrop-blur-md rounded-xl p-4 border border-white/10 shadow-xl flex flex-col gap-2 font-mono text-[10px] sm:text-xs text-slate-300">
           {logs.map((log, i) => (
             <div key={i} className="flex items-center gap-2 transition-all animate-fade-in">
               {log.status === 'loading' && <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin" />}
               {log.status === 'success' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
               {log.status === 'error' && <ServerCrash className="w-3.5 h-3.5 text-rose-400" />}
               <span className={log.status === 'error' ? 'text-rose-300 font-bold' : ''}>{log.msg}</span>
             </div>
           ))}
        </div>
      </div>

      {/* Error state */}
      {phase === 'error' && (
        <div className="mt-6 flex flex-col items-center px-6 text-center transition-all animate-fade-in">
          <div className="bg-rose-950/50 border border-rose-500/30 text-rose-200 p-4 rounded-xl max-w-sm">
            <div className="flex items-center justify-center gap-2 mb-2">
               <AlertCircle className="w-5 h-5 text-rose-400" />
               <span className="font-bold text-sm">System Offline</span>
            </div>
            <p className="text-xs opacity-90">{errorDetails}</p>
          </div>
          <button onClick={() => window.location.reload()} className="mt-4 px-6 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-lg border border-white/20 transition-colors">
            Retry Connection
          </button>
        </div>
      )}

      {/* Loading dots (only if not error) */}
      {phase !== 'error' && (
        <div
          className={`mt-6 flex gap-1.5 transition-all duration-500 delay-500
            ${phase === 'enter' ? 'opacity-0' : 'opacity-100'}
          `}
        >
          {[0, 1, 2].map(i => (
            <span
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-white/50"
              style={{ animation: `dotBounce 1.2s ease-in-out ${i * 0.2}s infinite` }}
            />
          ))}
        </div>
      )}

      <style>{`
        @keyframes dotBounce {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40% { transform: scale(1.1); opacity: 1; }
        }
        @keyframes splashIconGlow {
          from { box-shadow: 0 8px 40px rgba(0,0,0,0.45); }
          to   { box-shadow: 0 8px 60px rgba(182,1,0,0.6), 0 0 30px rgba(255,255,255,0.12); }
        }
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
}
