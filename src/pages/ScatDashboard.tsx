import React, { useState, useEffect, useRef } from 'react';
import { db } from '../supabase';
import type { ScatInvestigation } from '../types';
import {
  SCAT_CONTACTS,
  SCAT_IMMEDIATE_CAUSES,
  SCAT_BASIC_CAUSES,
  evaluateScatInvestigationQuality
} from '../scatData';
import { useAppNavigation } from '../Navigation';
import {
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  ArrowRight,
  MapPin,
  Calendar,
  UserCheck,
  Download,
  Upload,
  RotateCcw,
  Database,
  FolderArchive,
  GraduationCap
} from 'lucide-react';

export const ScatDashboard: React.FC = () => {
  const { navigate } = useAppNavigation();
  const [investigations, setInvestigations] = useState<ScatInvestigation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Draft' | 'In Review' | 'Completed / Verified'>('all');
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadInvestigations = async () => {
    setLoading(true);
    try {
      const data = await db.fetchScatInvestigations();
      setInvestigations(data);
    } catch (err) {
      console.error('Failed to load SCAT investigations', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvestigations();
  }, []);

  const showToast = (msg: string) => {
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg(null), 3500);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this SCAT investigation record?')) return;
    await db.deleteScatInvestigation(id);
    setInvestigations(prev => prev.filter(i => i.investigation_id !== id));
    showToast('Investigation deleted.');
  };

  const handlePublishAsCaseLab = (inv: ScatInvestigation) => {
    const converted = db.convertInvestigationToScenario(inv);
    const saved = db.saveCustomScenario(converted);
    navigate('scat-training', `edit:${saved.scenario_id}`);
  };

  const handleExportJson = () => {
    const json = db.exportAllLocalData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `root-cause-scat-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported all SCAT investigations and Barrier scenarios to JSON.');
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const text = String(ev.target?.result || '');
        db.importAllLocalData(text);
        await loadInvestigations();
        showToast('Successfully imported JSON backup data.');
      } catch (err) {
        alert('Invalid JSON backup file. Please check the file format.');
        console.error(err);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDemoSeeds = async () => {
    if (!confirm('Reset all local SCAT investigations and Barrier scenarios to the default demo seeds?')) return;
    db.resetToDefaultSeeds();
    await loadInvestigations();
    showToast('Restored default training & demo records.');
  };

  // Filtered list
  const filtered = investigations.filter(inv => {
    const q = search.toLowerCase();
    const matchesSearch =
      inv.title.toLowerCase().includes(q) ||
      inv.location.toLowerCase().includes(q) ||
      inv.investigator.toLowerCase().includes(q) ||
      inv.event_description.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
    return true;
  });

  const getSeverityBadge = (sev: ScatInvestigation['severity_potential']) => {
    switch (sev) {
      case 'Major / Catastrophic':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
      case 'Serious':
        return 'bg-orange-500/10 text-orange-400 border-orange-500/30';
      case 'Moderate':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      default:
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 p-6 lg:p-8">
      {/* Top Banner Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6 pb-5 border-b border-slate-900 gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <span className="px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
              Module 4 — Saved Records & Data Hub
            </span>
          </div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight font-heading flex items-center space-x-2.5">
            <FolderArchive className="w-6 h-6 text-indigo-400" />
            <span>Saved SCAT Investigations & Data Backup</span>
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            Review saved 5-Domino investigations, export/import portable JSON backups, or reset the demo dataset.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 font-bold text-xs rounded-xl transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export JSON</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJsonFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 font-bold text-xs rounded-xl transition-all cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-cyan-400" />
            <span>Import JSON</span>
          </button>

          <button
            type="button"
            onClick={handleResetDemoSeeds}
            className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white font-bold text-xs rounded-xl transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Data</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('scat-wizard')}
            className="flex items-center space-x-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New SCAT Worksheet</span>
          </button>
        </div>
      </div>

      {bannerMsg && (
        <div className="mb-5 p-3 bg-emerald-950/50 border border-emerald-500/40 rounded-xl flex items-center space-x-2 text-emerald-300 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{bannerMsg}</span>
        </div>
      )}

      {/* Search & Status Filter Bar */}
      <div className="bg-slate-900/40 border border-slate-900 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search saved investigations by title, location, or investigator..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 text-slate-200 text-sm pl-10 pr-4 py-2.5 rounded-xl outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800/80">
          {(['all', 'Draft', 'In Review', 'Completed / Verified'] as const).map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {st === 'all' ? `All (${investigations.length})` : st}
            </button>
          ))}
        </div>
      </div>

      {/* Investigations List */}
      <div className="space-y-4">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading saved SCAT investigations...</div>
        ) : filtered.map(inv => {
          const diag = evaluateScatInvestigationQuality(inv);
          const actsCount = inv.immediate_cause_codes.filter(c =>
            SCAT_IMMEDIATE_CAUSES.find(ic => ic.code === c)?.category === 'Substandard Act'
          ).length;
          const condsCount = inv.immediate_cause_codes.filter(c =>
            SCAT_IMMEDIATE_CAUSES.find(ic => ic.code === c)?.category === 'Substandard Condition'
          ).length;
          const pfCount = inv.basic_cause_codes.filter(c =>
            SCAT_BASIC_CAUSES.find(bc => bc.code === c)?.category === 'Personal Factor'
          ).length;
          const jfCount = inv.basic_cause_codes.filter(c =>
            SCAT_BASIC_CAUSES.find(bc => bc.code === c)?.category === 'Job / System Factor'
          ).length;

          return (
            <div
              key={inv.investigation_id}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 transition-all shadow-md"
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-slate-800/80">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full border ${getSeverityBadge(inv.severity_potential)}`}>
                      {inv.severity_potential}
                    </span>
                    <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full bg-slate-950 text-slate-300 border border-slate-800">
                      {inv.loss_category}
                    </span>
                    <span className={`px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full border ${
                      inv.status === 'Completed / Verified'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : inv.status === 'In Review'
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}>
                      {inv.status}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white">{inv.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                    {inv.event_description}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
                    <span className="flex items-center space-x-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{inv.location}</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Incident: {inv.incident_date}</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{inv.investigator}</span>
                    </span>
                  </div>
                </div>

                {/* Rigor Score & Actions */}
                <div className="flex items-center gap-3 shrink-0 self-end lg:self-start">
                  <div className="bg-slate-950 border border-slate-800 px-3.5 py-2 rounded-xl text-right">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
                      SCAT Rigor
                    </span>
                    <span className={`text-lg font-black font-mono ${
                      diag.rigorScore >= 85 ? 'text-emerald-400' : diag.rigorScore >= 55 ? 'text-amber-400' : 'text-rose-400'
                    }`}>
                      {diag.rigorScore}%
                    </span>
                  </div>

                  <button
                    onClick={() => handlePublishAsCaseLab(inv)}
                    className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold rounded-xl transition-all cursor-pointer"
                    title="Convert this real investigation into an interactive Academy Case Lab"
                  >
                    <GraduationCap className="w-4 h-4 text-amber-400" />
                    <span>Publish as Case Lab</span>
                  </button>

                  <button
                    onClick={() => navigate('scat-wizard', inv.investigation_id)}
                    className="flex items-center space-x-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-md"
                  >
                    <span>Open in Domino Builder</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDelete(inv.investigation_id)}
                    className="p-2.5 bg-slate-950 hover:bg-rose-950/40 text-slate-500 hover:text-rose-400 border border-slate-800 rounded-xl transition-colors cursor-pointer"
                    title="Delete Investigation"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Compact 5-Domino Chain Summary Pills */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-3.5 text-xs">
                <div className="bg-slate-950/80 border border-slate-800/80 p-2.5 rounded-xl">
                  <span className="text-[10px] font-bold text-orange-400 uppercase block mb-1">
                    2. Contact ({inv.contact_codes.length})
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {inv.contact_codes.map(c => {
                      const item = SCAT_CONTACTS.find(sc => sc.code === c);
                      return (
                        <span key={c} className="text-[10px] font-mono bg-orange-500/10 text-orange-300 border border-orange-500/20 px-1.5 py-0.5 rounded" title={item?.title}>
                          {c}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-slate-950/80 border border-slate-800/80 p-2.5 rounded-xl">
                  <span className="text-[10px] font-bold text-amber-400 uppercase block mb-1">
                    3. Immediate ({actsCount} Act · {condsCount} Cond)
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {inv.immediate_cause_codes.map(c => (
                      <span key={c} className="text-[10px] font-mono bg-amber-500/10 text-amber-300 border border-amber-500/20 px-1.5 py-0.5 rounded">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-950/80 border border-slate-800/80 p-2.5 rounded-xl">
                  <span className="text-[10px] font-bold text-cyan-400 uppercase block mb-1">
                    4. Basic Causes ({pfCount} PF · {jfCount} JF)
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {inv.basic_cause_codes.map(c => (
                      <span key={c} className="text-[10px] font-mono bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 px-1.5 py-0.5 rounded">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-950/80 border border-slate-800/80 p-2.5 rounded-xl">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase block mb-1">
                    5. System NAC ({inv.control_needs.length} CAPAs)
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {inv.control_needs.map(cn => (
                      <span key={cn.nacCode} className="text-[10px] font-mono bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-1.5 py-0.5 rounded">
                        {cn.nacCode}[{cn.failures.join('/')}]
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {diag.warnings.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-slate-800/60 flex items-center space-x-2 text-amber-400 text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span className="font-semibold">{diag.warnings[0].title}:</span>
                  <span className="text-slate-400 truncate">{diag.warnings[0].detail}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Advanced SQL Schema Reference Footer */}
      <div className="mt-10 p-5 border border-slate-900 bg-slate-900/40 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <Database className="w-5 h-5 text-slate-500 shrink-0" />
          <div>
            <h4 className="text-xs font-bold text-slate-300">Optional PostgreSQL / Supabase Schema</h4>
            <p className="text-[11px] text-slate-500">
              Running in Local-First mode by default. If you ever connect an external Supabase database, view the idempotent SQL DDL script here.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('schema')}
          className="px-3.5 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 text-xs font-bold rounded-xl cursor-pointer shrink-0"
        >
          View SQL Schema
        </button>
      </div>
    </div>
  );
};
