import React from 'react';
import type { Hazard, EnergyCategory } from '../types';
import { getRiskTierStyle } from '../riskTiers';

interface RiskMatrixProps {
  hazards: Hazard[];
  interactive?: boolean;
  onSelectHazard?: (hazard: Hazard) => void;
  selectedHazardId?: string | null;
}

// Map energy categories to consistent colors/abbreviations
export const categoryDetails: Record<EnergyCategory, { name: string; color: string; bg: string; icon: string }> = {
  'Kinetic': { name: 'Kinetic', color: 'text-cyan-400', bg: 'bg-cyan-500/10 border-cyan-500/30', icon: '🏃' },
  'Chemical': { name: 'Chemical', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30', icon: '🧪' },
  'Electrical': { name: 'Electrical', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30', icon: '⚡' },
  'Thermal': { name: 'Thermal', color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/30', icon: '🔥' },
  'Radiation': { name: 'Radiation', color: 'text-fuchsia-400', bg: 'bg-fuchsia-500/10 border-fuchsia-500/30', icon: '☢️' },
  'Potential / Pressure': { name: 'Potential / Pressure', color: 'text-rose-400', bg: 'bg-rose-500/10 border-rose-500/30', icon: '🎈' },
};

export const getCellRiskColor = (c: number, l: number) => {
  const val = c * l;
  if (val <= 3 || (c === 2 && l === 2)) {
    return 'green';
  } else if ((val === 4 && c !== 2) || val === 5 || val === 6 || val === 8 || val === 9) {
    return 'yellow';
  } else if (val === 10 || val === 12) {
    return 'orange';
  } else {
    return 'red';
  }
};

// Returns risk category (Low, Medium, High, Extreme) based on L and C
export const getRiskLevel = (criticality: number, likelihood: number) => {
  const color = getCellRiskColor(criticality, likelihood);
  if (color === 'green') {
    return { label: 'Low', color: 'text-emerald-400 border-emerald-500/30', bg: 'bg-emerald-500/10' };
  } else if (color === 'yellow') {
    return { label: 'Medium', color: 'text-yellow-400 border-yellow-500/30', bg: 'bg-yellow-500/10' };
  } else if (color === 'orange') {
    return { label: 'High', color: 'text-orange-400 border-orange-500/30', bg: 'bg-orange-500/10' };
  } else {
    return { label: 'Extreme', color: 'text-rose-400 border-rose-500/30', bg: 'bg-rose-500/10' };
  }
};

export const RiskMatrix: React.FC<RiskMatrixProps> = ({ 
  hazards, 
  interactive = false, 
  onSelectHazard,
  selectedHazardId = null
}) => {
  // Likelihood rows from 5 (top) down to 1 (bottom)
  const rows = [5, 4, 3, 2, 1];
  // Criticality columns from 1 (left) to 5 (right)
  const cols = [1, 2, 3, 4, 5];

  // Helper to determine background color class of a 5x5 cell
  const getCellBg = (c: number, l: number) => {
    const color = getCellRiskColor(c, l);
    if (color === 'green') {
      return 'bg-emerald-950/20 hover:bg-emerald-900/30 transition-colors border-emerald-900/20';
    } else if (color === 'yellow') {
      return 'bg-yellow-950/20 hover:bg-yellow-900/30 transition-colors border-yellow-900/20';
    } else if (color === 'orange') {
      return 'bg-orange-950/20 hover:bg-orange-900/30 transition-colors border-orange-900/20';
    } else {
      return 'bg-rose-950/25 hover:bg-rose-900/35 transition-colors border-rose-900/20';
    }
  };

  // Group hazards by their coordinate to handle stacking/jittering
  const getHazardsAtCell = (c: number, l: number) => {
    return hazards.filter(h => h.criticality === c && h.likelihood === l);
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* Matrix Containment */}
      <div className="relative w-full max-w-lg select-none">
        
        {/* Y-axis Label (Likelihood) */}
        <div className="absolute -left-12 top-1/2 -translate-y-1/2 -rotate-90 origin-center text-xs font-bold tracking-widest text-slate-500 uppercase">
          Likelihood (L)
        </div>

        {/* The Grid Layout */}
        <div className="pl-8 pb-8 pr-2">
          <div className="grid grid-cols-5 gap-1.5 aspect-square border border-slate-800 p-2 bg-slate-950/60 rounded-2xl">
            {rows.map((l) => (
              <React.Fragment key={`row-${l}`}>
                {cols.map((c) => {
                  const cellHazards = getHazardsAtCell(c, l);
                  
                  return (
                    <div 
                      key={`cell-${c}-${l}`} 
                      className={`relative aspect-square border rounded-lg flex items-center justify-center ${getCellBg(c, l)}`}
                    >
                      {/* Cell Coordinate display (Subtle) */}
                      <span className="absolute bottom-1 right-1 text-[9px] font-mono text-slate-700 font-bold">
                        {c},{l}
                      </span>

                      {/* Display Hazards inside this cell */}
                      <div className="relative w-full h-full flex items-center justify-center">
                        {cellHazards.map((h, index) => {
                          const details = categoryDetails[h.energy_category];
                          const score = h.criticality * h.likelihood * h.vulnerability;
                          const isSelected = h.hazard_id === selectedHazardId;
                          
                          // Calculate jitter offset if there are multiple dots in the same cell
                          let offsetClass = {};
                          if (cellHazards.length > 1) {
                            const angle = (index * 2 * Math.PI) / cellHazards.length;
                            const radius = 10; // offset radius in pixels
                            const dx = Math.cos(angle) * radius;
                            const dy = Math.sin(angle) * radius;
                            offsetClass = {
                              transform: `translate(${dx}px, ${dy}px)`
                            };
                          }

                          // Vulnerability scale (1 to 5 affects visual scale)
                          const size = 18 + h.vulnerability * 2;

                          return (
                            <button
                              key={h.hazard_id}
                              style={{ 
                                width: `${size}px`, 
                                height: `${size}px`,
                                ...offsetClass 
                              }}
                              onClick={() => {
                                if (interactive && onSelectHazard) {
                                  onSelectHazard(h);
                                }
                              }}
                              disabled={!interactive}
                              className={`absolute rounded-full flex items-center justify-center font-bold text-[9px] shadow-lg transition-all duration-300 ${
                                isSelected 
                                  ? 'bg-white text-slate-900 border-2 border-indigo-500 scale-125 z-20 ring-4 ring-indigo-500/20' 
                                  : 'bg-slate-900 text-white border border-slate-600 hover:scale-115 hover:z-10 hover:border-white'
                              }`}
                              title={`${h.energy_category} Hazard (Score: ${score})`}
                            >
                              <span className="relative flex h-full w-full items-center justify-center">
                                {/* Dot indicator */}
                                <span className={`absolute inline-flex h-full w-full rounded-full opacity-60 animate-ping ${getRiskTierStyle(score).dot}`}></span>
                                <span className="relative z-10">{details.icon}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* X-axis Label (Criticality) */}
        <div className="w-full text-center text-xs font-bold tracking-widest text-slate-500 uppercase mt-2 pl-8">
          Criticality / Severity (C)
        </div>

        {/* Y-axis legend labels (1 to 5) */}
        <div className="absolute left-1 top-4 bottom-14 flex flex-col justify-between text-[10px] font-bold font-mono text-slate-500 w-6">
          <div>5</div>
          <div>4</div>
          <div>3</div>
          <div>2</div>
          <div>1</div>
        </div>

        {/* X-axis legend labels (1 to 5) */}
        <div className="w-full flex justify-between px-2 pl-12 text-[10px] font-bold font-mono text-slate-500 mt-1.5">
          <span>1</span>
          <span>2</span>
          <span>3</span>
          <span>4</span>
          <span>5</span>
        </div>

      </div>

      {/* Legend */}
      <div className="mt-4 flex items-center space-x-4 bg-slate-900/50 border border-slate-800/80 px-4 py-2 rounded-xl text-xs">
        <span className="text-slate-400 font-medium">Risk:</span>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 rounded-sm bg-emerald-950/50 border border-emerald-500/30"></div>
          <span className="text-emerald-400">Low</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 rounded-sm bg-amber-950/50 border border-amber-500/30"></div>
          <span className="text-amber-400">Medium</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 rounded-sm bg-rose-950/50 border border-rose-500/30"></div>
          <span className="text-rose-400">High</span>
        </div>
      </div>
    </div>
  );
};
