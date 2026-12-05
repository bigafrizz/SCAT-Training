import React, { useState, useEffect } from 'react';
import { db, calculateHazardMitigatedScore } from '../supabase';
import type { ProcessWithHazards } from '../types';
import { ProcessCard } from '../components/ProcessCard';
import { useAppNavigation } from '../Navigation';
import { getRiskTier, RISK_TIER_BOUNDS } from '../riskTiers';
import { 
  Search, 
  SlidersHorizontal, 
  Plus, 
  Activity, 
  AlertOctagon, 
  AlertTriangle, 
  CheckCircle,
  HelpCircle,
  FileSpreadsheet
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { navigate } = useAppNavigation();
  const [processes, setProcesses] = useState<ProcessWithHazards[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  // Load processes
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await db.fetchProcesses();
      setProcesses(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDelete = async (id: string) => {
    const success = await db.deleteProcess(id);
    if (success) {
      setProcesses(prev => prev.filter(p => p.process_id !== id));
    }
  };

  // Calculate stats
  const totalProcesses = processes.length;
  
  const getResidualScore = (p: ProcessWithHazards) => {
    if (!p.hazards || p.hazards.length === 0) return 0;
    const barriers = p.barriers || [];
    return Math.max(...p.hazards.map(h => calculateHazardMitigatedScore(h, barriers)));
  };

  const highRiskCount = processes.filter(p => {
    const tier = getRiskTier(getResidualScore(p));
    return tier === 'high' || tier === 'extreme';
  }).length;
  const mediumRiskCount = processes.filter(p => getRiskTier(getResidualScore(p)) === 'medium').length;
  const lowRiskCount = processes.filter(p => {
    const tier = getRiskTier(getResidualScore(p));
    return tier === 'low' || tier === 'eliminated';
  }).length;

  // Filter processes
  const filteredProcesses = processes.filter(p => {
    const matchesSearch = 
      p.process_name.toLowerCase().includes(search.toLowerCase()) || 
      p.location.toLowerCase().includes(search.toLowerCase()) ||
      p.operational_scope.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    const tier = getRiskTier(getResidualScore(p));
    if (riskFilter === 'high') return tier === 'high' || tier === 'extreme';
    if (riskFilter === 'medium') return tier === 'medium';
    if (riskFilter === 'low') return tier === 'low' || tier === 'eliminated';
    return true; // 'all'
  });

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 p-8">
      {/* Top Banner Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 pb-6 border-b border-slate-900">
        <div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight font-heading">
            Operational Risk Dashboard
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Real-time visual map of energy category hazards, vulnerabilities, and critical controls.
          </p>
        </div>

        {/* Primary Call to Action */}
        <button
          onClick={() => navigate('wizard')}
          className="mt-4 md:mt-0 flex items-center space-x-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/40 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          <span>New Process Assessment Wizard</span>
        </button>
      </div>

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        
        {/* Total Mapped */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Total Mapped
            </span>
            <span className="text-2xl font-black font-mono text-white leading-none">
              {loading ? '...' : totalProcesses}
            </span>
          </div>
        </div>

        {/* High Risk */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-rose-500/10 text-rose-400 rounded-xl border border-rose-500/20">
            <AlertOctagon className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              High / Extreme ({RISK_TIER_BOUNDS.medium + 1}+)
            </span>
            <span className="text-2xl font-black font-mono text-rose-400 leading-none">
              {loading ? '...' : highRiskCount}
            </span>
          </div>
        </div>

        {/* Medium Risk */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Medium Risk ({RISK_TIER_BOUNDS.low + 1}-{RISK_TIER_BOUNDS.medium})
            </span>
            <span className="text-2xl font-black font-mono text-amber-400 leading-none">
              {loading ? '...' : mediumRiskCount}
            </span>
          </div>
        </div>

        {/* Low Risk */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Low / Safe (0-{RISK_TIER_BOUNDS.low})
            </span>
            <span className="text-2xl font-black font-mono text-emerald-400 leading-none">
              {loading ? '...' : lowRiskCount}
            </span>
          </div>
        </div>

      </div>

      {/* Filter and Search Bar Container */}
      <div className="bg-slate-900/40 border border-slate-900 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search processes by name, location or scope..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/40 text-slate-200 text-sm pl-10 pr-4 py-2.5 rounded-xl transition-all duration-200 placeholder:text-slate-600 outline-none"
          />
        </div>

        {/* Risk Level Filter Options */}
        <div className="flex items-center space-x-2">
          <SlidersHorizontal className="w-4 h-4 text-slate-500 shrink-0" />
          <span className="text-xs text-slate-400 font-medium">Risk Filter:</span>
          
          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800/80 space-x-1">
            <button
              onClick={() => setRiskFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer ${
                riskFilter === 'all' 
                  ? 'bg-indigo-600 text-white shadow-sm' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setRiskFilter('high')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer ${
                riskFilter === 'high' 
                  ? 'bg-rose-600 text-white shadow-sm' 
                  : 'text-slate-400 hover:text-rose-400'
              }`}
            >
              High
            </button>
            <button
              onClick={() => setRiskFilter('medium')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer ${
                riskFilter === 'medium' 
                  ? 'bg-amber-600 text-white shadow-sm' 
                  : 'text-slate-400 hover:text-amber-400'
              }`}
            >
              Medium
            </button>
            <button
              onClick={() => setRiskFilter('low')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer ${
                riskFilter === 'low' 
                  ? 'bg-emerald-600 text-white shadow-sm' 
                  : 'text-slate-400 hover:text-emerald-400'
              }`}
            >
              Low
            </button>
          </div>
        </div>

      </div>

      {/* Grid of Cards */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-slate-400 text-sm">Loading process maps...</span>
        </div>
      ) : filteredProcesses.length === 0 ? (
        <div className="flex flex-col items-center justify-center border border-slate-900 border-dashed rounded-3xl py-20 px-4 text-center">
          <HelpCircle className="w-12 h-12 text-slate-700 mb-4" />
          <h3 className="text-white font-bold text-lg">No Processes Mapped</h3>
          <p className="text-slate-500 text-sm max-w-sm mt-1">
            {search || riskFilter !== 'all' 
              ? "No processes matched your current search query or risk filter criteria." 
              : "Welcome to ThreatWeave! Start by launching the wizard to perform your first operational safety assessment."
            }
          </p>
          {(search || riskFilter !== 'all') && (
            <button 
              onClick={() => { setSearch(''); setRiskFilter('all'); }}
              className="mt-4 text-indigo-400 text-xs font-bold hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredProcesses.map((p) => (
            <ProcessCard 
              key={p.process_id} 
              process={p} 
              onDelete={handleDelete} 
            />
          ))}
        </div>
      )}

      {/* Database Setup Banner */}
      <div className="mt-12 p-6 border border-slate-900 bg-slate-950/60 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="p-3 bg-indigo-500/5 text-indigo-400 rounded-2xl border border-slate-900">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-white font-bold text-sm">Supabase Database Integration</h4>
            <p className="text-slate-500 text-xs mt-0.5 max-w-lg">
              This application is pre-wired to synchronize all process and hazard records directly to a Supabase PostgreSQL backend. Check the schema definition, set your env keys, and load!
            </p>
          </div>
        </div>
        <button
          onClick={() => navigate('schema')}
          className="px-4 py-2 border border-slate-800 hover:border-slate-700 hover:bg-slate-900 text-slate-300 font-semibold text-xs rounded-xl transition-all cursor-pointer shrink-0"
        >
          View SQL Schema
        </button>
      </div>

    </div>
  );
};
