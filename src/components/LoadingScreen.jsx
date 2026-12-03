import React from 'react';
import bartexovaIcon from '../assets/bartexova-icon.png';
import { RefreshCw, ShieldCheck } from 'lucide-react';

export default function LoadingScreen({ message = 'Loading Bartexova application...' }) {
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#fafafa] dark:bg-[#212121] text-[#212121] dark:text-[#fafafa] transition-colors duration-300">
      <div className="flex flex-col items-center max-w-sm px-6 text-center space-y-6">
        {/* Animated Brand Icon */}
        <div className="relative">
          <img
            src={bartexovaIcon}
            alt="Bartexova"
            className="w-20 h-20 rounded-2xl shadow-lg border-2 border-[#b60100] animate-pulse"
          />
          <div className="absolute -bottom-2 -right-2 bg-[#b60100] text-white p-1.5 rounded-full shadow-md">
            <RefreshCw className="w-4 h-4 animate-spin" />
          </div>
        </div>

        {/* Title */}
        <div>
          <h2 className="font-headline font-extrabold text-2xl tracking-tight text-[#212121] dark:text-[#fafafa]">
            BARTER<span className="text-[#b60100]">LY</span>
          </h2>
          <p className="text-xs font-label text-[#757575] dark:text-[#bdbdbd] uppercase tracking-widest mt-1">
            Direct Skill Trading
          </p>
        </div>

        {/* Dynamic Loading Status Message Card */}
        <div className="bg-[#f5f5f5] dark:bg-[#424242] p-4 rounded-xl border border-[#e0e0e0] dark:border-[#616161] shadow-sm w-full space-y-2">
          <div className="flex items-center justify-center gap-2 text-xs font-bold text-[#b60100] dark:text-rose-400">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            <span>Connecting to Backend Matrix</span>
          </div>
          <p className="text-xs text-[#616161] dark:text-[#e0e0e0] font-body">
            {message}
          </p>
        </div>

        {/* Security badge */}
        <div className="flex items-center gap-1.5 text-[11px] text-[#9e9e9e] dark:text-[#757575] font-medium pt-2">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Encrypted Profile Session</span>
        </div>
      </div>
    </div>
  );
}
