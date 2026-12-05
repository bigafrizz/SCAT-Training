import React, { useState, useEffect } from 'react';
import { useAppNavigation } from '../Navigation';
import { hasSupabaseEnv, isLocalFirstMode, setLocalFirstMode } from '../supabase';
import {
  Database,
  HardDriveDownload,
  GitFork,
  GraduationCap,
  ListChecks,
  ShieldAlert,
  FolderArchive
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { screen, navigate } = useAppNavigation();
  const [localMode, setLocalMode] = useState<boolean>(isLocalFirstMode());

  useEffect(() => {
    const syncState = () => setLocalMode(isLocalFirstMode());
    window.addEventListener('sms-storage-mode-change', syncState);
    return () => window.removeEventListener('sms-storage-mode-change', syncState);
  }, []);

  const toggleStorageMode = () => {
    const next = !localMode;
    setLocalFirstMode(next);
    setLocalMode(next);
  };

  const navItems = [
    {
      id: 'scat-training' as const,
      activeScreens: ['scat-training'],
      title: '1. Academy & Case Labs',
      subtitle: 'Learn SCAT & practice cases',
      icon: GraduationCap,
      iconColor: 'text-amber-400'
    },
    {
      id: 'scat-wizard' as const,
      activeScreens: ['scat-wizard'],
      title: '2. SCAT Domino Builder',
      subtitle: 'Clean 5-step RCA worksheet',
      icon: ListChecks,
      iconColor: 'text-cyan-400'
    },
    {
      id: 'simulation' as const,
      activeScreens: ['simulation', 'dashboard', 'details', 'wizard'],
      title: '3. Hazard & Barrier Lab',
      subtitle: 'Interactive Bowtie sandbox',
      icon: ShieldAlert,
      iconColor: 'text-emerald-400'
    },
    {
      id: 'scat-dashboard' as const,
      activeScreens: ['scat-dashboard', 'schema'],
      title: '4. Records & Data Hub',
      subtitle: 'Saved RCAs & JSON backup',
      icon: FolderArchive,
      iconColor: 'text-indigo-400'
    }
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between h-screen shrink-0 text-slate-300 overflow-y-auto">
      <div>
        {/* Brand Logo & Header */}
        <div className="p-5 border-b border-slate-800 flex items-center space-x-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/30 shrink-0">
            <GitFork className="w-5 h-5" />
            <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-slate-900"></div>
          </div>
          <div>
            <h1 className="text-base font-extrabold text-white tracking-wide font-heading leading-tight">
              RootCause SCAT
            </h1>
            <span className="text-[10px] text-indigo-400 font-bold tracking-widest uppercase block">
              RCA & Barrier Academy
            </span>
          </div>
        </div>

        {/* UNIFIED 4-TAB LEARNING & ASSESSMENT NAVIGATION */}
        <div className="p-4">
          <span className="px-2 text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-2.5">
            Learning & Practice Modules
          </span>
          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.activeScreens.includes(screen);
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className={`w-full flex items-start space-x-3 p-3 rounded-xl text-left transition-all cursor-pointer border ${
                    isActive
                      ? 'bg-indigo-600/15 border-indigo-500/70 text-white shadow-md shadow-indigo-950/30'
                      : 'bg-slate-950/40 border-slate-800/60 hover:bg-slate-800/60 hover:border-slate-700 text-slate-300'
                  }`}
                >
                  <div className={`p-2 rounded-lg bg-slate-950 border border-slate-800 shrink-0 mt-0.5 ${item.iconColor}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className={`text-xs font-bold truncate ${isActive ? 'text-white' : 'text-slate-200'}`}>
                      {item.title}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quick Methodology Cheat-Sheet Card */}
        <div className="px-4 mt-1">
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 block">
              Core RCA Golden Rule
            </span>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              <strong>Domino 3 (Acts & Conditions)</strong> are only observable <em>symptoms</em>. Never stop an investigation until you uncover <strong>Domino 4 (System Factors)</strong> and <strong>Domino 5 (P/S/C Controls)</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* Database Connection Status Footer */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/40">
        <div className="p-3 bg-slate-900/80 border border-slate-800/60 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              Storage Mode
            </span>
            <div className="flex items-center space-x-1">
              <span className="relative flex h-2 w-2">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  !localMode ? 'bg-emerald-400' : 'bg-amber-400'
                }`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${
                  !localMode ? 'bg-emerald-500' : 'bg-amber-500'
                }`}></span>
              </span>
              <span className={`text-[10px] font-bold ${
                !localMode ? 'text-emerald-500' : 'text-amber-400'
              }`}>
                {!localMode ? 'REMOTE DB' : 'LOCAL-FIRST'}
              </span>
            </div>
          </div>

          <div className="text-[10px] text-slate-400 leading-normal flex items-start space-x-1.5">
            {!localMode ? (
              <>
                <Database className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                <span>Synced with Supabase (auto-fallback active).</span>
              </>
            ) : (
              <>
                <HardDriveDownload className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
                <span>Saved in browser storage (offline-ready).</span>
              </>
            )}
          </div>

          {hasSupabaseEnv && (
            <button
              type="button"
              onClick={toggleStorageMode}
              className="w-full mt-1 py-1.5 px-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-[10px] font-bold text-slate-300 transition-colors cursor-pointer"
            >
              {localMode ? 'Try Remote Supabase Sync' : 'Switch to Local-First Mode'}
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
