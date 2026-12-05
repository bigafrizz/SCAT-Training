import React from 'react';
import type { ProcessWithHazards } from '../types';
import { MapPin, TextQuote, ArrowRight, Trash2 } from 'lucide-react';
import { useAppNavigation } from '../Navigation';
import { getCellRiskColor } from './RiskMatrix';
import { calculateHazardMitigatedScore } from '../supabase';
import { getRiskTierStyle } from '../riskTiers';

interface ProcessCardProps {
  process: ProcessWithHazards;
  onDelete: (id: string) => void;
}

export const ProcessCard: React.FC<ProcessCardProps> = ({ process, onDelete }) => {
  const { navigate } = useAppNavigation();

  // Calculate Inherent (Raw) Risk Score = Max of (C * L * V)
  const calculateInherentRisk = () => {
    if (!process.hazards || process.hazards.length === 0) return 0;
    return Math.max(...process.hazards.map(h => h.criticality * h.likelihood * h.vulnerability));
  };

  // Calculate True Residual Risk Score = Max of mitigated hazard scores (factoring in active barriers)
  const calculateResidualRisk = () => {
    if (!process.hazards || process.hazards.length === 0) return 0;
    const barriers = process.barriers || [];
    return Math.max(...process.hazards.map(h => calculateHazardMitigatedScore(h, barriers)));
  };

  const inherentScore = calculateInherentRisk();
  const residualScore = calculateResidualRisk();
  const status = getRiskTierStyle(residualScore);

  // Render a tiny 5x5 CSS grid for the mini risk map
  const renderMiniRiskMap = () => {
    const rows = [5, 4, 3, 2, 1];
    const cols = [1, 2, 3, 4, 5];

    // Helper to determine background of mini cells
    const getMiniCellBg = (c: number, l: number) => {
      const color = getCellRiskColor(c, l);
      if (color === 'green') return 'bg-emerald-950/20';
      if (color === 'yellow') return 'bg-yellow-950/20';
      if (color === 'orange') return 'bg-orange-950/20';
      return 'bg-rose-950/25';
    };

    // Check if there is any hazard at (c, l)
    const hasHazardAt = (c: number, l: number) => {
      return process.hazards.some(h => h.criticality === c && h.likelihood === l);
    };

    return (
      <div className="grid grid-cols-5 gap-0.5 w-24 h-24 border border-slate-800 p-1 bg-slate-950 rounded-lg shrink-0 relative shadow-inner">
        {rows.map((l) => (
          <React.Fragment key={`mini-row-${l}`}>
            {cols.map((c) => {
              const active = hasHazardAt(c, l);
              return (
                <div
                  key={`mini-cell-${c}-${l}`}
                  className={`relative w-full h-full rounded-[2px] ${getMiniCellBg(c, l)} flex items-center justify-center`}
                >
                  {active && (
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                    </span>
                  )}
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    );
  };

  return (
    <div className={`group bg-slate-900 border border-slate-800 hover:border-slate-700/80 rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 hover:shadow-xl hover:shadow-indigo-950/10 hover:-translate-y-0.5`}>
      <div>
        {/* Header: Status Badge and Delete Action */}
        <div className="flex items-center justify-between mb-4">
          <span className={`px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase rounded-full border ${status.text} ${status.bg} ${status.border} ring-2 ${status.ring}`}>
            {status.label}
          </span>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              if (confirm('Are you sure you want to delete this process?')) {
                onDelete(process.process_id);
              }
            }}
            className="text-slate-500 hover:text-rose-400 p-1.5 hover:bg-slate-800/80 rounded-lg transition-colors cursor-pointer"
            title="Delete process"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* Process Info */}
        <div className="mb-4">
          <h3 className="text-white font-semibold text-base line-clamp-1 group-hover:text-indigo-400 transition-colors">
            {process.process_name}
          </h3>
          <div className="flex items-center space-x-1.5 text-slate-400 text-xs mt-1.5">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-500" />
            <span className="line-clamp-1">{process.location}</span>
          </div>
          <p className="text-slate-400 text-xs mt-3 line-clamp-2 leading-relaxed flex items-start space-x-1">
            <TextQuote className="w-3.5 h-3.5 shrink-0 text-slate-600 mt-0.5" />
            <span>{process.operational_scope}</span>
          </p>
        </div>
      </div>

      {/* Footer: Mini Risk Map and Score */}
      <div className="pt-4 border-t border-slate-800/60 flex items-center justify-between mt-auto">
        <div className="flex flex-col">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Residual Risk {inherentScore !== residualScore && <span className="text-indigo-400 lowercase font-mono">(raw: {inherentScore})</span>}
          </span>
          <div className="flex items-baseline space-x-1 mt-0.5">
            <span className={`text-2xl font-black font-mono leading-none tracking-tight ${status.text}`}>
              {residualScore}
            </span>
            <span className="text-xs text-slate-500">/ 125</span>
          </div>
          <span className="text-[10px] text-slate-500 mt-1 font-semibold">
            {process.hazards ? `${process.hazards.length} hazards` : '0 hazards'} · {process.barriers ? `${process.barriers.length} controls` : '0 controls'}
          </span>
        </div>

        {/* The Graphic Mini Risk Map */}
        <div className="flex items-center space-x-3">
          {renderMiniRiskMap()}
          
          {/* Navigate Button */}
          <button
            onClick={() => navigate('details', process.process_id)}
            className="p-2 bg-slate-800 group-hover:bg-indigo-600 group-hover:text-white text-slate-300 rounded-xl transition-all duration-300 shadow-md flex items-center justify-center cursor-pointer"
            title="View Details"
          >
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
};
