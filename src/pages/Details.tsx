import React, { useState, useEffect } from 'react';
import { useAppNavigation } from '../Navigation';
import { db } from '../supabase';
import type { ProcessWithHazards, Hazard, Barrier, BarrierType, AuditLog } from '../types';
import { RiskMatrix, categoryDetails } from '../components/RiskMatrix';
import { getRiskTierStyle } from '../riskTiers';
import { 
  ArrowLeft, 
  MapPin, 
  TextQuote, 
  Calendar,
  Plus,
  Trash2,
  ShieldAlert,
  Zap,
  Activity,
  Edit3,
  History
} from 'lucide-react';

export const Details: React.FC = () => {
  const { detailId, navigate } = useAppNavigation();
  const [process, setProcess] = useState<ProcessWithHazards | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedHazard, setSelectedHazard] = useState<Hazard | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  
  // Playground state for selected hazard
  const [barriers, setBarriers] = useState<Barrier[]>([]);
  const [newBarrierName, setNewBarrierName] = useState('');
  const [newBarrierType, setNewBarrierType] = useState<BarrierType>('Engineering');

  // Define default properties for each control type
  const barrierTypeProperties: Record<BarrierType, { strength: number; color: string; bg: string; desc: string; icon: string }> = {
    'Elimination': { 
      strength: 1.0, 
      color: 'text-emerald-400 border-emerald-500/40', 
      bg: 'bg-emerald-500/10',
      desc: 'Sever the hazard at the source. Risk is completely eliminated.', 
      icon: '🟢' 
    },
    'Substitution': { 
      strength: 0.8, 
      color: 'text-cyan-400 border-cyan-500/40', 
      bg: 'bg-cyan-500/10',
      desc: 'Replace the hazard with a safer alternative. High reduction.', 
      icon: '🔵' 
    },
    'Engineering': { 
      strength: 0.6, 
      color: 'text-amber-400 border-amber-500/40', 
      bg: 'bg-amber-500/10',
      desc: 'Isolate people from the hazard. Physical blockers.', 
      icon: '🟡' 
    },
    'Administrative': { 
      strength: 0.25, 
      color: 'text-orange-400 border-orange-500/40', 
      bg: 'bg-orange-500/10',
      desc: 'Change the way people work (procedures, JSA). Low reduction.', 
      icon: '🟠' 
    },
    'PPE': { 
      strength: 0.15, 
      color: 'text-rose-450 border-rose-500/30', 
      bg: 'bg-rose-500/10',
      desc: 'Protect worker with gear. Paper-thin last resort.', 
      icon: '🔴' 
    },
  };

  // Load process details
  useEffect(() => {
    const loadProcess = async () => {
      if (!detailId) {
        setProcess(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const processes = await db.fetchProcesses();
        const found = processes.find(p => p.process_id === detailId);
        if (found) {
          setProcess(found);
          // Auto-select first hazard if available
          if (found.hazards && found.hazards.length > 0) {
            setSelectedHazard(found.hazards[0]);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadProcess();
  }, [detailId]);

  // Load audit logs
  useEffect(() => {
    const loadAuditTrail = async () => {
      if (!detailId) return;
      try {
        const logs = await db.fetchAuditLogs(detailId);
        setAuditLogs(logs);
      } catch (err) {
        console.error('Failed to load audit logs', err);
      }
    };
    loadAuditTrail();
  }, [detailId]);

  // Load barriers when selected hazard changes
  useEffect(() => {
    const loadBarriers = async () => {
      if (!selectedHazard) {
        setBarriers([]);
        return;
      }
      try {
        const fetched = await db.fetchBarriers(selectedHazard.hazard_id);
        setBarriers(fetched);
      } catch (err) {
        console.error('Failed to load barriers', err);
      }
    };
    loadBarriers();
  }, [selectedHazard]);

  if (loading) {
    return (
      <div className="flex-1 bg-slate-950 flex flex-col items-center justify-center py-20 space-y-3">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <span className="text-slate-400 text-sm">Loading process details...</span>
      </div>
    );
  }

  if (!process) {
    return (
      <div className="flex-1 bg-slate-950 p-8 flex flex-col items-center justify-center text-center">
        <ShieldAlert className="w-12 h-12 text-rose-500 mb-4" />
        <h3 className="text-white font-bold text-lg">Process Not Found</h3>
        <p className="text-slate-500 text-sm mt-1 max-w-sm">The process map you are trying to view does not exist or has been deleted.</p>
        <button 
          onClick={() => navigate('dashboard')}
          className="mt-6 px-4 py-2 bg-slate-900 border border-slate-800 text-slate-300 rounded-xl text-xs font-bold"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  // Calculate scores
  const getHazardRawScore = (h: Hazard) => h.criticality * h.likelihood * h.vulnerability;
  
  const calculateMitigatedScore = () => {
    if (!selectedHazard) return 0;
    const raw = getHazardRawScore(selectedHazard);
    
    // Apply compounding reduction for each barrier
    // Mitigated = Raw * (1 - s1) * (1 - s2) ...
    let mitigated = raw;
    barriers.forEach(b => {
      const strength = barrierTypeProperties[b.control_type]?.strength || 0;
      mitigated = mitigated * (1 - strength);
    });
    
    return Math.round(mitigated);
  };

  const rawScore = selectedHazard ? getHazardRawScore(selectedHazard) : 0;
  const mitigatedScore = calculateMitigatedScore();
  const mitigatedRisk = getRiskTierStyle(mitigatedScore);

  const handleAddBarrier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHazard || !newBarrierName.trim()) return;

    try {
      const newBar = await db.createBarrier({
        hazard_id: selectedHazard.hazard_id,
        barrier_name: newBarrierName.trim(),
        control_type: newBarrierType
      });
      setBarriers(prev => [newBar, ...prev]);
      setNewBarrierName('');
    } catch (err) {
      console.error('Failed to add barrier', err);
    }
  };

  const handleRemoveBarrier = async (barrierId: string) => {
    try {
      await db.deleteBarrier(barrierId);
      setBarriers(prev => prev.filter(b => b.barrier_id !== barrierId));
    } catch (err) {
      console.error('Failed to remove barrier', err);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 p-8">
      {/* Header Back & Info */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 pb-6 border-b border-slate-900 gap-4">
        <div className="space-y-2">
          <button
            onClick={() => navigate('dashboard')}
            className="flex items-center space-x-2 text-slate-400 hover:text-white transition-colors text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Dashboard</span>
          </button>
          
          <h2 className="text-3xl font-extrabold text-white tracking-tight font-heading">
            {process.process_name}
          </h2>
          
          <div className="flex flex-wrap items-center gap-4 text-slate-400 text-xs">
            <div className="flex items-center space-x-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-500" />
              <span>{process.location}</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span>Created {new Date(process.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        {/* Actions Button Container */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => navigate('wizard', process.process_id)}
            className="flex items-center space-x-2 px-4.5 py-3 bg-slate-900 border border-slate-800 hover:border-slate-700 hover:bg-slate-850 text-slate-300 hover:text-white font-bold text-sm rounded-xl hover:-translate-y-0.5 transition-all duration-200 cursor-pointer shrink-0"
          >
            <Edit3 className="w-4 h-4" />
            <span>Edit Assessment</span>
          </button>
          
          <button
            onClick={() => navigate('simulation', process.process_id)}
            className="flex items-center space-x-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/40 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer shrink-0"
          >
            <Activity className="w-5 h-5 animate-pulse" />
            <span>Launch Simulation Board</span>
          </button>
        </div>
      </div>

      {/* Grid Layout: Details, Matrix, Playground */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Scope & Hazard Lists (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Scope Card */}
          <div className="bg-slate-900 border border-slate-900 p-6 rounded-3xl space-y-3">
            <h3 className="text-sm font-bold uppercase text-slate-400 tracking-wider flex items-center space-x-2">
              <TextQuote className="w-4 h-4 text-indigo-400" />
              <span>Operational Scope</span>
            </h3>
            <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-line font-medium">
              {process.operational_scope}
            </p>
          </div>

          {/* Active Hazards List */}
          <div className="bg-slate-900 border border-slate-900 p-6 rounded-3xl space-y-4">
            <h3 className="text-sm font-bold uppercase text-slate-400 tracking-wider">
              Active Hazard Inventory ({process.hazards.length})
            </h3>
            
            <div className="space-y-2.5">
              {process.hazards.map((h) => {
                const details = categoryDetails[h.energy_category];
                const raw = getHazardRawScore(h);
                const isSelected = selectedHazard?.hazard_id === h.hazard_id;
                
                return (
                  <button
                    key={h.hazard_id}
                    onClick={() => setSelectedHazard(h)}
                    className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all duration-200 cursor-pointer ${
                      isSelected 
                        ? 'bg-indigo-600/10 border-indigo-500/80 shadow-md ring-1 ring-indigo-500/20' 
                        : 'bg-slate-950 border-slate-800/80 hover:border-slate-700/60 hover:bg-slate-900/40'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <span className="text-xl">{details.icon}</span>
                      <div>
                        <span className="font-bold text-white text-sm block">
                          {h.energy_category} Energy
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          C: {h.criticality} | L: {h.likelihood} | V: {h.vulnerability}
                        </span>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <span className={`text-sm font-black font-mono block ${getRiskTierStyle(raw).text}`}>
                        {raw}
                      </span>
                      <span className="text-[9px] text-slate-500 font-semibold uppercase tracking-wider block">
                        Raw Score
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Side: Risk Matrix & Barrier Playground (7 cols) */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* Risk Map Display */}
          <div className="bg-slate-900 border border-slate-900 p-6 rounded-3xl flex flex-col md:flex-row items-center gap-6 shadow-md">
            <div className="flex-1 space-y-3">
              <div>
                <h3 className="text-lg font-bold text-white">Process Risk Map</h3>
                <p className="text-slate-400 text-xs mt-0.5">
                  Visual mapping of hazards based on Likelihood and Criticality. Click dot to isolate.
                </p>
              </div>
              
              {selectedHazard && (
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/60 space-y-2 mt-4">
                  <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400">
                    <span>Selected:</span>
                    <span className="text-white font-bold">{selectedHazard.energy_category}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Map Coordinate: <span className="font-mono text-indigo-400 font-bold">{selectedHazard.criticality},{selectedHazard.likelihood}</span>. Scoring factors include Criticality ({selectedHazard.criticality}), Likelihood ({selectedHazard.likelihood}), and Vulnerability ({selectedHazard.vulnerability}).
                  </p>
                </div>
              )}
            </div>

            <div className="shrink-0">
              <RiskMatrix 
                hazards={process.hazards} 
                interactive={true} 
                onSelectHazard={(h) => setSelectedHazard(h)}
                selectedHazardId={selectedHazard?.hazard_id}
              />
            </div>
          </div>

          {/* BARRIER PLAYGROUND */}
          {selectedHazard ? (
            <div className="bg-slate-900 border border-slate-900 p-6 rounded-3xl space-y-6">
              
              {/* Playground Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-800/60 gap-4">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                    <Zap className="w-5 h-5 text-amber-400 animate-pulse" />
                    <span>Layered Defense Simulation</span>
                  </h3>
                  <p className="text-slate-400 text-xs mt-0.5">
                    Model mitigation controls to sever causal risk lines.
                  </p>
                </div>

                {/* Score Decay Comparison */}
                <div className="flex items-center space-x-3 bg-slate-950 border border-slate-800 p-3 rounded-2xl">
                  {/* Raw Score */}
                  <div className="text-center px-1">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Raw</span>
                    <span className="text-sm font-bold text-slate-400 font-mono">{rawScore}</span>
                  </div>
                  
                  {/* Arrow Indicator */}
                  <span className="text-slate-600 text-xs">➔</span>

                  {/* Mitigated Score */}
                  <div className="text-center px-1">
                    <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest block">Mitigated</span>
                    <span className={`text-lg font-black font-mono block ${mitigatedRisk.text}`}>
                      {mitigatedScore}
                    </span>
                  </div>
                  
                  {/* Mitigated Risk Level Badge */}
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-lg border shrink-0 ${mitigatedRisk.text} ${mitigatedRisk.border} ${mitigatedRisk.bg}`}>
                    {mitigatedRisk.label}
                  </span>
                </div>
              </div>

              {/* Add Barrier Form */}
              <form onSubmit={handleAddBarrier} className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800/40">
                <div className="sm:col-span-6">
                  <input
                    type="text"
                    placeholder="Add control barrier description..."
                    value={newBarrierName}
                    onChange={(e) => setNewBarrierName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 text-slate-200 text-xs px-3.5 py-2.5 rounded-xl transition-all outline-none"
                  />
                </div>
                
                <div className="sm:col-span-4">
                  <select
                    value={newBarrierType}
                    onChange={(e) => setNewBarrierType(e.target.value as BarrierType)}
                    className="w-full bg-slate-900 border border-slate-800 text-slate-200 text-xs px-3 py-2.5 rounded-xl transition-all outline-none"
                  >
                    <option value="Elimination">🟢 Elimination (100% block)</option>
                    <option value="Substitution">🔵 Substitution (80% block)</option>
                    <option value="Engineering">🟡 Engineering (60% block)</option>
                    <option value="Administrative">🟠 Administrative (25% block)</option>
                    <option value="PPE">🔴 PPE (15% block)</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="w-full h-full flex items-center justify-center bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs p-2.5 rounded-xl transition-all shadow-md cursor-pointer"
                  >
                    <Plus className="w-4 h-4 mr-1 shrink-0" />
                    <span>Add</span>
                  </button>
                </div>
              </form>

              {/* Visualized Swiss Cheese Model (Stack of Barriers) */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Causal Barriers & Blockers Stack ({barriers.length})
                </h4>

                {barriers.length === 0 ? (
                  <div className="border border-slate-900 border-dashed rounded-2xl py-8 px-4 text-center">
                    <p className="text-slate-500 text-xs max-w-xs mx-auto">
                      No mitigation controls simulated. The hazard energy path is completely uninhibited. Add administrative or physical barriers above to test risk reduction.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {barriers.map((b) => {
                      const props = barrierTypeProperties[b.control_type];
                      return (
                        <div 
                          key={b.barrier_id} 
                          className="flex items-center justify-between p-3.5 bg-slate-950 border border-slate-800 rounded-xl"
                        >
                          <div className="flex items-start space-x-3">
                            <span className="text-lg mt-0.5">{props.icon}</span>
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className="text-xs font-bold text-white">{b.barrier_name}</span>
                                <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${props.color} ${props.bg}`}>
                                  {b.control_type}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-500 block mt-0.5">
                                {props.desc}
                              </span>
                            </div>
                          </div>

                           <div className="flex items-center space-x-3 shrink-0 ml-4">
                            <div className="text-right">
                              <span className="text-xs font-bold text-indigo-400 font-mono">
                                -{(props.strength * 100)}%
                              </span>
                              <span className="text-[9px] text-slate-500 block uppercase tracking-wider">
                                Mitigation
                              </span>
                            </div>
                            <button
                              onClick={() => handleRemoveBarrier(b.barrier_id)}
                              className="text-slate-500 hover:text-rose-400 p-1.5 hover:bg-slate-900 rounded-lg transition-colors cursor-pointer"
                              title="Remove control"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Theoretical Thread Modeling Visual */}
              {barriers.length > 0 && (
                <div className="bg-slate-950/80 p-5 rounded-2xl border border-slate-900/60 space-y-4">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    Causal Path Analysis (Threat Arrow Passing Through Barriers)
                  </span>

                  {/* Horizontal pathway visualizer */}
                  <div className="relative flex items-center justify-between pt-4 pb-2 px-6">
                    {/* Background line */}
                    <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-0.5 bg-slate-800 z-0"></div>
                    
                    {/* Glowing Threat Vector Arrow */}
                    <div 
                      style={{ 
                        right: `${Math.min(100, (barriers.some(b => b.control_type === 'Elimination') ? 100 : Math.min(100, barriers.length * 20)))}%`
                      }} 
                      className={`absolute left-6 top-1/2 -translate-y-1/2 h-0.5 bg-gradient-to-r from-indigo-500 to-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.5)] transition-all duration-700 z-10`}
                    ></div>

                    {/* Threat Source Pin */}
                    <div className="relative z-20 flex flex-col items-center bg-slate-950 border border-slate-800 p-2 rounded-xl text-center shadow-md">
                      <span className="text-sm">⚡</span>
                      <span className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">Threat</span>
                    </div>

                    {/* Barriers Stack */}
                    <div className="flex items-center space-x-3.5 z-20">
                      {barriers.map((b, i) => (
                        <div 
                          key={b.barrier_id} 
                          className="flex flex-col items-center justify-center w-9 h-14 bg-slate-900 border border-slate-800 rounded-md relative shadow-md"
                          title={b.barrier_name}
                        >
                          <span className="text-xs">{barrierTypeProperties[b.control_type].icon}</span>
                          <span className="text-[7px] font-mono text-slate-400 mt-1 font-bold">B{i+1}</span>
                          
                          {/* Swiss Cheese Holes (fewer barriers = bigger hole) */}
                          <div className={`absolute w-1.5 h-1.5 rounded-full bg-slate-950 border border-slate-800 ${
                            b.control_type === 'PPE' ? 'top-2' : b.control_type === 'Administrative' ? 'bottom-2' : 'hidden'
                          }`}></div>
                        </div>
                      ))}
                    </div>

                    {/* Impact / Top Event Ring */}
                    <div className={`relative z-20 flex flex-col items-center bg-slate-950 border p-2 rounded-xl text-center shadow-md ${
                      mitigatedScore === 0 
                        ? 'border-emerald-500/20 text-emerald-450' 
                        : mitigatedScore >= 65 
                          ? 'border-rose-500/30 text-rose-500 animate-pulse' 
                          : 'border-slate-800 text-slate-400'
                    }`}>
                      <span className="text-sm">🎯</span>
                      <span className="text-[9px] font-bold uppercase mt-0.5">
                        {mitigatedScore === 0 ? 'Safe' : 'Impact'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

            </div>
          ) : (
            <div className="border border-slate-900 border-dashed rounded-3xl py-12 px-4 text-center">
              <p className="text-slate-500 text-sm">
                Select a hazard from the inventory to model mitigation controls.
              </p>
            </div>
          )}

        </div>

      </div>

      {/* Compliance Audit Trail Section */}
      <div className="mt-8 bg-slate-900 border border-slate-900 rounded-3xl p-6 shadow-md">
        <h3 className="text-base font-bold text-white uppercase tracking-wider mb-6 flex items-center space-x-2.5">
          <History className="w-5 h-5 text-indigo-400" />
          <span>Compliance Audit Trail & Change Log</span>
        </h3>

        {auditLogs.length === 0 ? (
          <div className="border border-slate-850 border-dashed rounded-2xl py-8 text-center">
            <p className="text-slate-500 text-xs">
              No audit logs recorded for this process assessment.
            </p>
          </div>
        ) : (
          <div className="relative pl-6 border-l border-slate-800 space-y-6 ml-2">
            {auditLogs.map((log) => (
              <div key={log.log_id} className="relative font-semibold">
                {/* Timeline node icon */}
                <span className="absolute -left-9 top-1 bg-slate-950 border border-slate-800 w-6.5 h-6.5 rounded-full flex items-center justify-center text-xs">
                  {log.action === 'Create' ? '🌱' : '✏️'}
                </span>
                
                {/* Log Header */}
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className={`px-2 py-0.5 text-[9px] font-black uppercase rounded-md font-mono ${
                    log.action === 'Create' 
                      ? 'bg-emerald-950/30 text-emerald-400 border border-emerald-900/20' 
                      : 'bg-indigo-950/30 text-indigo-400 border border-indigo-900/20'
                  }`}>
                    {log.action}
                  </span>
                  <span className="text-slate-200 font-bold text-xs">
                    {log.user_name}
                  </span>
                  <span className="text-slate-500 text-[10px] font-medium font-mono ml-auto">
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </div>
                
                {/* Log Body */}
                <p className="text-slate-400 text-xs mt-1.5 leading-relaxed bg-slate-950/40 border border-slate-950/60 p-3 rounded-xl max-w-2xl font-medium">
                  {log.change_reason}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
