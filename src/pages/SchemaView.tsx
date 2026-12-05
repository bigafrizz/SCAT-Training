import React, { useState } from 'react';
import { Database, Copy, Check, Terminal, Download, Upload, RotateCcw, ShieldAlert } from 'lucide-react';
import { db } from '../supabase';
// Imported directly from the repo file so the in-app copy can never drift
// from supabase/schema.sql (previous hand-copied version omitted RLS).
import schemaSql from '../../supabase/schema.sql?raw';

export const SchemaView: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleExportJson = () => {
    const json = db.exportAllLocalData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scat-rca-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Exported full JSON backup of SCAT Investigations and Process Risk data.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        db.importAllLocalData(String(reader.result));
        setStatusMsg('Successfully restored backup into Local Storage.');
      } catch {
        alert('Invalid backup JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleResetSeeds = () => {
    if (!confirm('Reset all local SCAT investigations and processes back to default demo seeds?')) return;
    db.resetToDefaultSeeds();
    setStatusMsg('Reset local database to default SCAT & Process seeds.');
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(schemaSql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 p-8 flex flex-col items-center">
      <div className="w-full max-w-4xl space-y-8">
        <div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight font-heading">
            Local Storage Backup & Future Database Schema
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Export/import your SCAT investigations as portable JSON files while running in Local-First mode, or copy the PostgreSQL schema when ready to deploy a new backend.
          </p>
        </div>

        {statusMsg && (
          <div className="p-4 bg-emerald-950/40 border border-emerald-500/40 rounded-2xl text-emerald-300 text-xs font-bold">
            {statusMsg}
          </div>
        )}

        {/* Portable Local JSON Backup & Restore */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4 shadow-md">
          <h3 className="font-bold text-white text-base">Local-First Data Portability (Zero External DB Required)</h3>
          <p className="text-slate-400 text-xs leading-relaxed">
            All SCAT investigations, CAPAs, processes, and barriers are stored locally in your browser. You can export or restore a full snapshot at any time:
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="flex items-center space-x-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export JSON Backup</span>
            </button>

            <label className="flex items-center space-x-2 px-4 py-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold rounded-xl cursor-pointer">
              <Upload className="w-4 h-4 text-cyan-400" />
              <span>Import JSON Backup</span>
              <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
            </label>

            <button
              type="button"
              onClick={handleResetSeeds}
              className="flex items-center space-x-2 px-4 py-2.5 bg-slate-950 hover:bg-rose-950/40 border border-slate-800 text-slate-400 hover:text-rose-300 text-xs font-bold rounded-xl cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Demo Seed Data</span>
            </button>
          </div>
        </div>

        {/* Security warning for remote deployment */}
        <div className="p-5 bg-rose-950/30 border border-rose-500/40 rounded-2xl flex items-start space-x-3">
          <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="text-xs text-rose-200 leading-relaxed space-y-1">
            <p className="font-bold text-rose-300">Demo-only access policies — do not use with real incident data.</p>
            <p>
              This schema enables Row Level Security on every table, but its policies still grant the public (anon) role full
              read/write access. Because the anon key is embedded in the browser app, anyone who can load the site could read
              or delete every record. Replace these with authenticated, user- or organization-scoped policies before storing
              real data remotely. The script is safe to re-run; to wipe all tables, use <code className="font-mono">supabase/reset.sql</code> separately.
            </p>
          </div>
        </div>

        {/* SQL Script Viewer */}
        <div className="bg-slate-900 border border-slate-900 rounded-3xl shadow-xl overflow-hidden">
          <div className="bg-slate-900 border-b border-slate-800/80 px-6 py-4 flex items-center justify-between">
            <div className="flex items-center space-x-3 text-white">
              <Database className="w-5 h-5 text-indigo-400" />
              <span className="font-bold text-sm font-heading">supabase/schema.sql</span>
            </div>

            <button
              onClick={copyToClipboard}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 border rounded-xl text-xs font-bold transition-all cursor-pointer ${
                copied
                  ? 'bg-emerald-650/10 border-emerald-500/40 text-emerald-400'
                  : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied Script!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy SQL</span>
                </>
              )}
            </button>
          </div>

          <div className="p-6 bg-slate-950/80 font-mono text-[11px] text-slate-300 leading-relaxed overflow-x-auto max-h-[400px] whitespace-pre select-all border-b border-slate-900">
            {schemaSql}
          </div>

          <div className="bg-slate-900/40 px-6 py-4 flex items-center space-x-3 text-[11px] text-slate-500 font-semibold">
            <Terminal className="w-4 h-4 text-slate-650" />
            <span>Idempotent and non-destructive: creates missing tables and refreshes policies without dropping data.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
