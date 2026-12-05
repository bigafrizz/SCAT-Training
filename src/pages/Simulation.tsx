import React, { useState, useEffect, useRef } from 'react';
import { useAppNavigation } from '../Navigation';
import { db } from '../supabase';
import type { ProcessWithHazards, BarrierType, EnergyCategory } from '../types';
import { categoryDetails } from '../components/RiskMatrix';
import { getRiskTier, getRiskTierStyle } from '../riskTiers';
import { 
  Activity, 
  HelpCircle, 
  RotateCcw, 
  Trash2, 
  Layers, 
  Sliders,
  Plus,
  GitFork,
  BookOpen,
  X
} from 'lucide-react';

interface PlacedBarrier {
  id: string;
  type: BarrierType;
  x: number;
  y: number;
  name: string;
  hazard_id?: string;
}

export const Simulation: React.FC = () => {
  const { detailId, navigate } = useAppNavigation();
  const [processes, setProcesses] = useState<ProcessWithHazards[]>([]);
  const [selectedProcess, setSelectedProcess] = useState<ProcessWithHazards | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Simulation parameters
  const [systemPressure, setSystemPressure] = useState<number>(1.5); // 1.0 to 2.5
  const [timeMonths, setTimeMonths] = useState<number>(0); // 0 to 12 months
  
  // Active placed barriers on canvas
  const [placedBarriers, setPlacedBarriers] = useState<PlacedBarrier[]>([]);
  const [newBarrierName, setNewBarrierName] = useState<string>('');
  const [showGuide, setShowGuide] = useState<boolean>(false);

  // Quick inline new scenario modal state
  const [showNewScenarioModal, setShowNewScenarioModal] = useState<boolean>(false);
  const [quickName, setQuickName] = useState<string>('');
  const [quickLocation, setQuickLocation] = useState<string>('');
  const [quickCategories, setQuickCategories] = useState<EnergyCategory[]>(['Kinetic', 'Electrical']);
  
  // Drag-and-drop state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Dimension details
  const canvasWidth = 800;
  const canvasHeight = 500;
  const eventNodeX = 700;
  const eventNodeY = 250;

  // Y coordinates of Threat Nodes on left (x=100)
  const getThreatCoords = () => {
    if (!selectedProcess) return [];
    const hazards = selectedProcess.hazards || [];
    const count = hazards.length;
    if (count === 0) return [];
    if (count === 1) return [{ y: canvasHeight / 2, hazard: hazards[0] }];
    
    // Spaced out vertically
    const padding = 60;
    const heightSpan = canvasHeight - 2 * padding;
    return hazards.map((h, i) => ({
      y: padding + (i * heightSpan) / (count - 1),
      hazard: h
    }));
  };

  const threatNodes = getThreatCoords();

  // Find the hazard whose threat LINE passes closest to point (x, y).
  // Each threat path runs from its node at (100, nodeY) to the Top Event at
  // (eventNodeX, eventNodeY), so the path's height depends on x. Comparing
  // against the node's starting Y (the old behavior) mis-assigned barriers
  // dropped near the right side, where all paths converge.
  const findClosestHazard = (x: number, y: number) => {
    if (!selectedProcess || !selectedProcess.hazards || selectedProcess.hazards.length === 0) return null;
    const threatCoords = getThreatCoords();
    if (threatCoords.length === 0) return null;

    const startX = 100;
    const clampedX = Math.max(startX, Math.min(eventNodeX, x));
    const pathYAt = (nodeY: number) =>
      nodeY + (eventNodeY - nodeY) * (clampedX - startX) / (eventNodeX - startX);

    let closest = threatCoords[0];
    let minDist = Math.abs(pathYAt(closest.y) - y);

    threatCoords.forEach(tc => {
      const dist = Math.abs(pathYAt(tc.y) - y);
      if (dist < minDist) {
        minDist = dist;
        closest = tc;
      }
    });
    return closest.hazard;
  };

  // Load barriers when selected process changes
  useEffect(() => {
    let cancelled = false;
    const loadProcessBarriers = async () => {
      if (!selectedProcess || !selectedProcess.hazards) {
        setPlacedBarriers([]);
        return;
      }
      
      try {
        const allBarriers: PlacedBarrier[] = [];
        const threatCoords = getThreatCoords();
        
        // We will fetch barriers for each hazard of the process
        for (const hazard of selectedProcess.hazards) {
          const fetched = await db.fetchBarriers(hazard.hazard_id);
          if (cancelled) return;
          
          // Map these fetched barriers to PlacedBarriers
          const count = fetched.length;
          const nodeCoord = threatCoords.find(tc => tc.hazard.hazard_id === hazard.hazard_id);
          
          if (nodeCoord) {
            const startY = nodeCoord.y;
            const endY = eventNodeY;
            const startX = 100;
            const endX = eventNodeX;
            
            fetched.forEach((fb, i) => {
              // Space them out between x=200 and x=600
              const x = count === 1 
                ? 350 
                : 200 + i * (400 / (count - 1));
              
              // Compute y coordinate along the threat path
              const y = startY + (endY - startY) * (x - startX) / (endX - startX);
              
              allBarriers.push({
                id: fb.barrier_id,
                type: fb.control_type,
                x,
                y,
                name: fb.barrier_name,
                hazard_id: hazard.hazard_id
              });
            });
          }
        }
        
        if (!cancelled) {
          setPlacedBarriers(allBarriers);
        }
      } catch (err) {
        console.error('Failed to load process barriers', err);
      }
    };
    
    loadProcessBarriers();
    return () => {
      cancelled = true;
    };
  }, [selectedProcess]);

  // Load all processes so the user can switch in-screen
  useEffect(() => {
    const loadAllData = async () => {
      setLoading(true);
      try {
        const data = await db.fetchProcesses();
        setProcesses(data);
        
        // Match process by detailId if available, else select the first one
        if (detailId) {
          const found = data.find(p => p.process_id === detailId);
          if (found) setSelectedProcess(found);
          else if (data.length > 0) setSelectedProcess(data[0]);
        } else if (data.length > 0) {
          setSelectedProcess(data[0]);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadAllData();
  }, [detailId]);


  if (loading) {
    return (
      <div className="flex-1 bg-slate-950 flex flex-col items-center justify-center py-20 space-y-3">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <span className="text-slate-400 text-sm">Initializing simulation canvas...</span>
      </div>
    );
  }

  if (!selectedProcess) {
    return (
      <div className="flex-1 bg-slate-950 p-8 flex flex-col items-center justify-center text-center">
        <Activity className="w-12 h-12 text-rose-500 mb-4" />
        <h3 className="text-white font-bold text-lg">No Operational Processes Mapped</h3>
        <p className="text-slate-500 text-sm mt-1 max-w-sm">Please create a process and hazards in the wizard first.</p>
        <button 
          onClick={() => navigate('wizard')}
          className="mt-6 px-4 py-2.5 bg-indigo-650 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold"
        >
          Open Assessment Wizard
        </button>
      </div>
    );
  }



  // Barrier properties
  const barrierProps: Record<BarrierType, { strength: number; color: string; fill: string; stroke: string; desc: string; icon: string }> = {
    'Elimination': { 
      strength: 1.0, 
      color: 'emerald', 
      fill: 'fill-emerald-500/10',
      stroke: 'stroke-emerald-400',
      desc: 'Sever threat thread at source', 
      icon: '🟢' 
    },
    'Substitution': { 
      strength: 0.8, 
      color: 'cyan', 
      fill: 'fill-cyan-500/10',
      stroke: 'stroke-cyan-400',
      desc: 'Heavy blocker deflecting threat', 
      icon: '🔵' 
    },
    'Engineering': { 
      strength: 0.6, 
      color: 'amber', 
      fill: 'fill-amber-500/10',
      stroke: 'stroke-amber-400',
      desc: 'Solid titanium protective shield', 
      icon: '🟡' 
    },
    'Administrative': { 
      strength: 0.25, 
      color: 'orange', 
      fill: 'fill-orange-500/10',
      stroke: 'stroke-orange-400',
      desc: 'Thin procedure sheet (degrades over time)', 
      icon: '🟠' 
    },
    'PPE': { 
      strength: 0.15, 
      color: 'rose', 
      fill: 'fill-rose-500/10',
      stroke: 'stroke-rose-450',
      desc: 'Paper-thin worker gear (degrades over time)', 
      icon: '🔴' 
    },
  };

  // Get current decayed strength of a barrier
  const getBarrierStrength = (type: BarrierType) => {
    const base = barrierProps[type].strength;
    if (type === 'Administrative' || type === 'PPE') {
      // Linear decay over 12 months down to 0
      const decay = Math.max(0, 1 - timeMonths / 12);
      return base * decay;
    }
    return base;
  };

  // Drag handlers
  const handleMouseDown = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    setDraggingId(id);
    
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    
    // Scale client coords to match 800x500 SVG viewbox coordinates
    const clickX = ((e.clientX - rect.left) / rect.width) * canvasWidth;
    const clickY = ((e.clientY - rect.top) / rect.height) * canvasHeight;
    
    const b = placedBarriers.find(bar => bar.id === id);
    if (b) {
      setDragOffset({
        x: clickX - b.x,
        y: clickY - b.y
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggingId) return;
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    
    // Scale coords to match 800x500 SVG viewbox
    const mouseX = ((e.clientX - rect.left) / rect.width) * canvasWidth;
    const mouseY = ((e.clientY - rect.top) / rect.height) * canvasHeight;
    
    setPlacedBarriers(prev => prev.map(b => 
      b.id === draggingId 
        ? {
            ...b,
            x: Math.max(150, Math.min(650, mouseX - dragOffset.x)),
            y: Math.max(40, Math.min(460, mouseY - dragOffset.y))
          }
        : b
    ));
  };

  const handleMouseUp = async () => {
    if (draggingId) {
      const dragged = placedBarriers.find(b => b.id === draggingId);
      if (dragged) {
        const closestHaz = findClosestHazard(dragged.x, dragged.y);
        if (closestHaz && closestHaz.hazard_id !== dragged.hazard_id) {
          try {
            await db.updateBarrierHazard(dragged.id, closestHaz.hazard_id);
            setPlacedBarriers(prev => prev.map(b => 
              b.id === draggingId ? { ...b, hazard_id: closestHaz.hazard_id } : b
            ));
          } catch (err) {
            console.error('Failed to update barrier hazard association', err);
          }
        }
      }
      setDraggingId(null);
    }
  };

  const handleDragStart = (e: React.DragEvent, type: BarrierType) => {
    e.dataTransfer.setData('text/plain', type);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const type = e.dataTransfer.getData('text/plain') as BarrierType;
    if (!type || !barrierProps[type]) return;

    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();

    // Convert screen coordinates to viewbox units
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    const svgX = (clientX / rect.width) * canvasWidth;
    const svgY = (clientY / rect.height) * canvasHeight;

    const dropX = Math.max(150, Math.min(650, svgX));
    const dropY = Math.max(40, Math.min(460, svgY));
    const hazard = findClosestHazard(dropX, dropY);
    if (!hazard) return;

    try {
      const name = newBarrierName.trim() || `${type} Control Guard`;
      const dbBar = await db.createBarrier({
        hazard_id: hazard.hazard_id,
        barrier_name: name,
        control_type: type
      });

      const newBar: PlacedBarrier = {
        id: dbBar.barrier_id,
        type,
        x: dropX,
        y: dropY,
        name,
        hazard_id: hazard.hazard_id
      };

      setPlacedBarriers(prev => [...prev, newBar]);
      setNewBarrierName('');
    } catch (err) {
      console.error('Failed to create barrier on drop', err);
    }
  };

  // Calculate intersection between a threat path (segment A -> B) and a placed barrier (vertical line segment)
  const checkIntersection = (
    threatY: number, 
    barrier: PlacedBarrier
  ) => {
    const startX = 100;
    const endX = eventNodeX;
    const startY = threatY;
    const endY = eventNodeY;

    // The threat path equation: y = startY + (endY - startY) * (x - startX) / (endX - startX)
    // The barrier is at x = barrier.x
    // It spans y from barrier.y - 40 to barrier.y + 40
    if (barrier.x < startX || barrier.x > endX) return { intersects: false, crossY: 0 };

    const crossY = startY + (endY - startY) * (barrier.x - startX) / (endX - startX);
    const barrierHeight = 80;
    const minBarrierY = barrier.y - barrierHeight / 2;
    const maxBarrierY = barrier.y + barrierHeight / 2;

    const intersects = crossY >= minBarrierY && crossY <= maxBarrierY;
    return { intersects, crossY };
  };

  // Quick Action to add a barrier: place it directly ON a hazard's threat
  // line (rather than at a random Y that might not intersect any path).
  const addBarrier = async (type: BarrierType) => {
    const nodes = getThreatCoords();
    if (nodes.length === 0) return;
    const target = nodes[Math.floor(Math.random() * nodes.length)];
    const startX = 100;
    const targetX = canvasWidth / 2 + (Math.random() - 0.5) * 100; // cluster around center
    const targetY = target.y + (eventNodeY - target.y) * (targetX - startX) / (eventNodeX - startX);
    const hazard = target.hazard;

    try {
      const name = newBarrierName.trim() || `${type} Control Guard`;
      const dbBar = await db.createBarrier({
        hazard_id: hazard.hazard_id,
        barrier_name: name,
        control_type: type
      });

      const newBar: PlacedBarrier = {
        id: dbBar.barrier_id,
        type,
        x: targetX,
        y: targetY,
        name,
        hazard_id: hazard.hazard_id
      };
      setPlacedBarriers(prev => [...prev, newBar]);
      setNewBarrierName('');
    } catch (err) {
      console.error('Failed to create barrier on add', err);
    }
  };

  const removeBarrier = async (id: string) => {
    try {
      await db.deleteBarrier(id);
      setPlacedBarriers(prev => prev.filter(b => b.id !== id));
    } catch (err) {
      console.error('Failed to delete barrier', err);
    }
  };

  const handleResetBoard = async () => {
    if (!selectedProcess || !selectedProcess.hazards || placedBarriers.length === 0) return;
    if (!confirm('Clear all placed barriers for this scenario?')) return;
    try {
      for (const hazard of selectedProcess.hazards) {
        const fetched = await db.fetchBarriers(hazard.hazard_id);
        for (const fb of fetched) {
          await db.deleteBarrier(fb.barrier_id);
        }
      }
      setPlacedBarriers([]);
    } catch (err) {
      console.error('Failed to reset board', err);
    }
  };

  const handleCreateQuickScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickName.trim() || quickCategories.length === 0) return;
    try {
      const created = await db.createProcess(
        {
          process_name: quickName.trim(),
          location: quickLocation.trim() || 'Training Sandbox Bay',
          operational_scope: 'Interactive Hazard & Barrier Sandbox scenario.'
        },
        quickCategories.map(cat => ({
          energy_category: cat,
          criticality: 4,
          likelihood: 4,
          vulnerability: 3
        }))
      );
      setProcesses(prev => [created, ...prev]);
      setSelectedProcess(created);
      setShowNewScenarioModal(false);
      setQuickName('');
      setQuickLocation('');
    } catch (err) {
      console.error('Failed to create quick scenario', err);
    }
  };

  const handleLaunchScatForScenario = async () => {
    if (!selectedProcess) return;
    const energyToContact: Record<EnergyCategory, string> = {
      'Kinetic': 'EC-02',
      'Potential / Pressure': 'EC-06',
      'Thermal': 'EC-07',
      'Electrical': 'EC-08',
      'Chemical': 'EC-09',
      'Radiation': 'EC-10'
    };
    const contacts = Array.from(
      new Set((selectedProcess.hazards || []).map(h => energyToContact[h.energy_category]).filter(Boolean))
    );
    const saved = await db.saveScatInvestigation({
      title: `Barrier Breach RCA: ${selectedProcess.process_name}`,
      incident_date: new Date().toISOString().split('T')[0],
      location: selectedProcess.location,
      investigator: 'Lead Investigator',
      loss_category: 'High-Potential Near Miss',
      severity_potential: 'Serious',
      event_description: `Barrier breach analysis launched from Hazard & Barrier Lab for "${selectedProcess.process_name}". Active energy sources: ${(selectedProcess.hazards || []).map(h => h.energy_category).join(', ')}.`,
      process_id: selectedProcess.process_id,
      contact_codes: contacts,
      immediate_cause_codes: [],
      immediate_notes: {},
      basic_cause_codes: [],
      basic_notes: {},
      control_needs: [],
      status: 'Draft'
    });
    navigate('scat-wizard', saved.investigation_id);
  };

  // Calculate path properties for each threat node
  const pathResults = threatNodes.map(({ y, hazard }) => {
    const baseMass = (hazard.criticality * hazard.likelihood * hazard.vulnerability) / 25; // 0.04 to 5.0
    const rawEnergy = baseMass * systemPressure;
    
    // Find all barriers intersecting this path (scoped to this hazard or unmapped)
    const intersectingBarriers = placedBarriers
      .filter(b => !b.hazard_id || b.hazard_id === hazard.hazard_id)
      .map(b => {
        const { intersects, crossY } = checkIntersection(y, b);
        return { barrier: b, intersects, crossY };
      })
      .filter(res => res.intersects)
      .sort((a, b) => a.barrier.x - b.barrier.x); // sort left to right

    // Calculate compounding mitigation
    let blockingFactor = 0;
    let cutoffX = eventNodeX;
    let cutoffY = eventNodeY;
    let isFullyEliminated = false;
    let firstCutIndex = -1;

    // Check barriers left-to-right to see where path cuts or degrades
    intersectingBarriers.forEach((res, idx) => {
      if (isFullyEliminated) return; // already cut before this barrier

      const strength = getBarrierStrength(res.barrier.type);
      
      // If Elimination intersects, it cuts the thread entirely (blocking = 1)
      if (res.barrier.type === 'Elimination') {
        blockingFactor = 1.0;
        isFullyEliminated = true;
        cutoffX = res.barrier.x;
        cutoffY = res.crossY;
        firstCutIndex = idx;
      } else {
        // Accumulate compound blocking: blocking = 1 - (1 - b1) * (1 - b2)...
        const newBlocking = 1 - (1 - blockingFactor) * (1 - strength);
        blockingFactor = newBlocking;

        // If blocking holds the threat energy (remaining energy <= 1.0)
        // then the path ceases to flow beyond this barrier
        const remaining = rawEnergy * (1 - newBlocking);
        if (remaining <= 1.0 && firstCutIndex === -1) {
          cutoffX = res.barrier.x;
          cutoffY = res.crossY;
          firstCutIndex = idx;
        }
      }
    });

    const finalEnergy = rawEnergy * (1 - blockingFactor);
    const breached = finalEnergy > 1.0 && !isFullyEliminated;

    return {
      hazard,
      y,
      baseMass,
      rawEnergy,
      finalEnergy,
      intersecting: intersectingBarriers,
      blockingFactor,
      cutoffX,
      cutoffY,
      breached,
      isFullyEliminated,
      firstCutIndex
    };
  });

  // Calculate cumulative breach status for Top Event
  const breachedPaths = pathResults.filter(p => p.breached);
  const topEventBreached = breachedPaths.length > 0;
  
  // Calculate average residual energy reaching Top Event
  const averageEnergy = pathResults.length > 0 
    ? pathResults.reduce((sum, p) => sum + p.finalEnergy, 0) / pathResults.length
    : 0;

  return (
    <div className="flex-1 overflow-hidden flex flex-col bg-slate-950">
      
      {/* Top Header Region */}
      <div className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between shrink-0 gap-4">
        
        {/* Title & Subtitle */}
        <div className="space-y-1">
          <div className="flex items-center space-x-2.5">
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              Module 3 — Interactive Barrier Sandbox
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-white font-heading">
            Hazard & Barrier Causal Thread Lab
          </h2>
          <p className="text-xs text-slate-400">
            Drag Hierarchy of Controls onto energy paths to see how Preventive vs. Administrative barriers behave under pressure and time decay.
          </p>
        </div>

        {/* Scenario Selector & Quick Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center space-x-2 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl">
            <Layers className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="text-[10px] font-bold uppercase text-slate-500">Scenario:</span>
            <select
              value={selectedProcess.process_id}
              onChange={(e) => {
                const found = processes.find(p => p.process_id === e.target.value);
                if (found) setSelectedProcess(found);
              }}
              className="bg-transparent text-slate-200 text-xs outline-none font-bold cursor-pointer"
            >
              {processes.map(p => (
                <option key={p.process_id} value={p.process_id} className="bg-slate-950 text-slate-200">
                  {p.process_name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowNewScenarioModal(true)}
            className="flex items-center space-x-1.5 px-3 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold rounded-xl cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-400" />
            <span>New Scenario</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGuide(!showGuide)}
            className="flex items-center space-x-1.5 px-3 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
            <span>{showGuide ? 'Hide Barrier Guide' : 'Barrier Guide'}</span>
          </button>

          <button
            type="button"
            onClick={handleLaunchScatForScenario}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer"
            title="Investigate a barrier breach for this scenario in the SCAT Domino Builder"
          >
            <GitFork className="w-3.5 h-3.5" />
            <span>Investigate Breach in SCAT</span>
          </button>
        </div>
      </div>

      {/* Collapsible Barrier Teaching Guide */}
      {showGuide && (
        <div className="bg-slate-900/95 border-b border-slate-800 px-6 py-3.5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs shrink-0">
          <div className="p-3 rounded-xl bg-slate-950 border border-emerald-500/30">
            <span className="font-mono font-bold text-[10px] uppercase text-emerald-400 block">
              1. Hard Barriers (Elimination / Substitution / Engineering)
            </span>
            <p className="text-slate-300 text-[11px] mt-1 leading-snug">
              Physical interlocks, double-block-and-bleed valves, and containment guards block 60%–100% of hazard energy and do not suffer behavioral decay over time.
            </p>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-amber-500/30">
            <span className="font-mono font-bold text-[10px] uppercase text-amber-400 block">
              2. Soft Barriers (Administrative / PPE) & Swiss-Cheese Holes
            </span>
            <p className="text-slate-300 text-[11px] mt-1 leading-snug">
              Procedures and PPE rely on human compliance every shift. Drag the <strong>Time-Decay Exposure</strong> slider at the bottom to watch Swiss-cheese holes open up over 12 months.
            </p>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-indigo-500/30">
            <span className="font-mono font-bold text-[10px] uppercase text-indigo-400 block">
              3. Connecting Bowtie Barriers to SCAT Root Causes
            </span>
            <p className="text-slate-300 text-[11px] mt-1 leading-snug">
              When a barrier fails and the Top Event is breached, click <strong>Investigate Breach in SCAT</strong> above to trace <em>why</em> the barrier failed across the 5 SCAT Dominoes.
            </p>
          </div>
        </div>
      )}

      {/* Main Board Layout (Toolbox + Canvas) */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* Left Side: Toolbox Sidebar */}
        <div className="w-full md:w-64 bg-slate-900 border-r border-slate-850 flex flex-col justify-between shrink-0 overflow-y-auto">
          <div className="p-5 space-y-6">
            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest block">
                Barrier Guard Toolbox
              </h3>
              <p className="text-[10px] text-slate-500 leading-normal mt-1">
                Select and drop protective guards. Drag them on the board to intercept threat paths.
              </p>
            </div>

            {/* Quick Name Input */}
            <div className="space-y-1.5">
              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                Custom Barrier Label (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Safety Interlock Valve"
                value={newBarrierName}
                onChange={(e) => setNewBarrierName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-850 focus:border-indigo-500 text-slate-200 text-[11px] px-3 py-2 rounded-xl outline-none transition-all placeholder:text-slate-700"
              />
            </div>

            {/* List of Addable Templates */}
            <div className="space-y-2">
              {Object.keys(barrierProps).map((typeStr) => {
                const type = typeStr as BarrierType;
                const props = barrierProps[type];
                const strengthPercent = Math.round(getBarrierStrength(type) * 100);

                return (
                  <button
                    key={type}
                    draggable={true}
                    onDragStart={(e) => handleDragStart(e, type)}
                    onClick={() => addBarrier(type)}
                    className="w-full flex items-center justify-between p-2.5 bg-slate-950 border border-slate-850 hover:border-slate-750 hover:bg-slate-900/60 rounded-xl text-left transition-all duration-150 cursor-grab active:cursor-grabbing group"
                  >
                    <div className="flex items-center space-x-2.5">
                      <span className="text-base shrink-0">{props.icon}</span>
                      <div>
                        <span className="font-bold text-white text-[11px] block group-hover:text-indigo-400 transition-colors">
                          {type}
                        </span>
                        <span className="text-[9px] text-slate-500 block leading-tight">
                          {type === 'Administrative' || type === 'PPE' 
                            ? 'Decayable protection' 
                            : 'Permanent blocker'}
                        </span>
                      </div>
                    </div>
                    
                    <span className="text-[11px] font-black font-mono text-indigo-400 shrink-0">
                      +{strengthPercent}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Placed List */}
          <div className="p-4 border-t border-slate-850 bg-slate-950/20">
            <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
              Placed Guards ({placedBarriers.length})
            </h4>

            {placedBarriers.length === 0 ? (
              <p className="text-[9px] text-slate-600 italic">No barriers on board. Left threads uninhibited.</p>
            ) : (
              <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                {placedBarriers.map(b => (
                  <div key={b.id} className="flex items-center justify-between bg-slate-950 p-2 border border-slate-900 rounded-lg text-xs">
                    <span className="truncate font-semibold text-[10px] text-slate-350 max-w-[120px]">{b.name}</span>
                    <button
                      onClick={() => removeBarrier(b.id)}
                      className="text-slate-600 hover:text-rose-450 p-1 cursor-pointer transition-colors"
                      title="Remove barrier"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Right Side: Canvas Workspace */}
        <div className="flex-1 flex flex-col justify-between overflow-hidden bg-slate-950/40 relative">
          
          {/* Top Panel Controls */}
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-30 pointer-events-none">
            <div className="bg-slate-900/90 border border-slate-800/80 px-4 py-2 rounded-2xl flex items-center space-x-2 text-xs shadow-md pointer-events-auto">
              <span className="text-slate-400 font-semibold">Active Hazards:</span>
              <span className="text-white font-bold font-mono">{threatNodes.length}</span>
              <span className="text-slate-700">|</span>
              <span className="text-slate-400 font-semibold">Causal Blocks:</span>
              <span className="text-white font-bold font-mono">
                {pathResults.filter(p => p.blockingFactor > 0 && !p.breached).length} / {threatNodes.length}
              </span>
            </div>

            <button
              onClick={handleResetBoard}
              className="bg-slate-900/90 border border-slate-800/80 px-3.5 py-2 hover:bg-slate-800 rounded-xl text-slate-300 hover:text-white font-bold text-xs flex items-center space-x-1.5 shadow-md pointer-events-auto cursor-pointer"
              title="Clear all barriers"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Board</span>
            </button>
          </div>

          {/* SVG Canvas Area */}
          <div className="flex-1 flex items-center justify-center p-6 relative overflow-hidden select-none">
            
            {/* The SVG element */}
            <svg
              ref={svgRef}
              viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
              className="w-full max-w-4xl aspect-[8/5] border border-slate-850 bg-slate-950 shadow-inner rounded-3xl relative z-10"
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
            >
              {/* SVG Grid Lines */}
              <defs>
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#121824" strokeWidth="1" />
                </pattern>
                
                {/* Neon Glow Filters */}
                <filter id="glow-red" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="glow-green" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="glow-indigo" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>

                {/* Arrow markers */}
                <marker
                  id="arrow"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
                </marker>
                
                <marker
                  id="arrow-green"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
                </marker>

                <marker
                  id="arrow-amber"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
                </marker>
              </defs>

              <rect width="100%" height="100%" fill="url(#grid)" />

              {/* RENDER ACTIVE THREAT LINES */}
              {pathResults.map((p, idx) => {

                
                // Color configuration based on unified risk tier
                const score = p.hazard.criticality * p.hazard.likelihood * p.hazard.vulnerability;
                const tier = getRiskTier(score);
                const tierStyle = getRiskTierStyle(score);
                const colorClass = tierStyle.stroke;
                const markerId =
                  tier === 'low' || tier === 'eliminated'
                    ? 'arrow-green'
                    : tier === 'medium'
                      ? 'arrow-amber'
                      : 'arrow';

                const thickness = Math.max(1, Math.min(10, p.rawEnergy * 1.5));
                const opacity = Math.max(0.15, Math.min(0.9, 0.2 + (p.rawEnergy / 7)));

                // Path coordinates
                const startX = 100;
                const startY = p.y;
                const endX = eventNodeX;
                const endY = eventNodeY;

                return (
                  <g key={`path-${p.hazard.hazard_id}-${idx}`}>
                    
                    {/* 1. Pre-Barrier Path segment (from Threat to first cutoff point) */}
                    <line
                      x1={startX}
                      y1={startY}
                      x2={p.cutoffX}
                      y2={p.cutoffY}
                      className={`${colorClass} transition-all duration-300`}
                      style={{
                        strokeWidth: `${thickness}px`,
                        strokeOpacity: opacity
                      }}
                    />

                    {/* Flows particle marker animating along active segment */}
                    {!p.isFullyEliminated && p.cutoffX > startX + 30 && (
                      <circle r={thickness * 0.8 + 2} fill="#ffffff" filter="url(#glow-indigo)">
                        <animateMotion
                          path={`M ${startX},${startY} L ${p.cutoffX},${p.cutoffY}`}
                          dur={`${4 - systemPressure}s`}
                          repeatCount="indefinite"
                        />
                      </circle>
                    )}

                    {/* 2. Post-Barrier Segment (shows degraded/breached ghost lines) */}
                    {p.cutoffX < endX && (
                      <line
                        x1={p.cutoffX}
                        y1={p.cutoffY}
                        x2={endX}
                        y2={endY}
                        className={`${p.breached ? colorClass : 'stroke-slate-800'} transition-all duration-300`}
                        style={{
                          strokeWidth: `${p.breached ? Math.max(1, thickness * (p.finalEnergy / p.rawEnergy)) : 1}px`,
                          strokeOpacity: p.breached ? Math.max(0.15, opacity * (p.finalEnergy / p.rawEnergy)) : 0.08,
                          strokeDasharray: p.breached ? 'none' : '4,4'
                        }}
                        markerEnd={p.breached ? `url(#${markerId})` : 'none'}
                      />
                    )}

                    {/* Breached threat particles breaking past the barrier */}
                    {p.breached && p.cutoffX < endX - 30 && (
                      <circle r={2 + thickness * 0.4} fill="#f43f5e" filter="url(#glow-red)">
                        <animateMotion
                          path={`M ${p.cutoffX},${p.cutoffY} L ${endX},${endY}`}
                          dur="1.2s"
                          repeatCount="indefinite"
                        />
                      </circle>
                    )}
                  </g>
                );
              })}

              {/* RENDER PLACED BARRIER GUARDS */}
              {placedBarriers.map((b) => {
                const props = barrierProps[b.type];
                const barHeight = 80;
                const strokeColor = props.stroke;
                const isDragging = b.id === draggingId;
                const strengthPercent = Math.round(getBarrierStrength(b.type) * 100);

                // Render Administrative & PPE dotted style
                const isDotted = b.type === 'Administrative' || b.type === 'PPE';

                // Render Visual Holes (Red circles) sprouting with timeMonths
                // Sprouted holes coordinates along the vertical bar
                const holes = [];
                if (isDotted && timeMonths > 0) {
                  const count = Math.min(12, timeMonths); // up to 12 holes
                  const spacing = barHeight / (count + 1);
                  for (let i = 1; i <= count; i++) {
                    holes.push({
                      yOffset: -barHeight / 2 + i * spacing,
                      radius: Math.min(7, 2.5 + timeMonths * 0.3) // holes grow in size
                    });
                  }
                }

                return (
                  <g
                    key={b.id}
                    onMouseDown={(e) => handleMouseDown(e, b.id)}
                    className="cursor-move group"
                  >
                    {/* Dragging shadow outline */}
                    {isDragging && (
                      <line
                        x1={b.x}
                        y1={b.y - barHeight/2 - 4}
                        x2={b.x}
                        y2={b.y + barHeight/2 + 4}
                        className="stroke-slate-500/30"
                        strokeWidth="10"
                        strokeLinecap="round"
                      />
                    )}

                    {/* The Barrier Guard Line */}
                    <line
                      x1={b.x}
                      y1={b.y - barHeight / 2}
                      x2={b.x}
                      y2={b.y + barHeight / 2}
                      className={`${strokeColor} transition-all duration-300`}
                      style={{
                        strokeWidth: b.type === 'Engineering' ? '6px' : b.type === 'Substitution' ? '5px' : '3px',
                        strokeDasharray: isDotted ? '4,3' : 'none',
                        strokeLinecap: 'round',
                        filter: b.type === 'Elimination' 
                          ? 'url(#glow-green)' 
                          : b.type === 'Engineering'
                            ? 'url(#glow-indigo)'
                            : 'none',
                        strokeOpacity: isDotted ? Math.max(0.2, 0.4 + strengthPercent / 200) : 1
                      }}
                    />

                    {/* Render visual "titanium mesh" overlay for Engineering control */}
                    {b.type === 'Engineering' && (
                      <line
                        x1={b.x}
                        y1={b.y - barHeight / 2}
                        x2={b.x}
                        y2={b.y + barHeight / 2}
                        className="stroke-slate-900"
                        style={{
                          strokeWidth: '2px',
                          strokeDasharray: '2,2',
                          strokeLinecap: 'round'
                        }}
                      />
                    )}

                    {/* Render sprouted transparent decay holes */}
                    {holes.map((h, hidx) => (
                      <circle
                        key={`hole-${b.id}-${hidx}`}
                        cx={b.x}
                        cy={b.y + h.yOffset}
                        r={h.radius}
                        className="fill-slate-950 stroke-rose-500/40"
                        strokeWidth="1"
                      />
                    ))}

                    {/* Barrier Label Tag & Icon */}
                    <g transform={`translate(${b.x}, ${b.y - barHeight/2 - 12})`}>
                      {/* Current Strength Badge */}
                      <text
                        textAnchor="middle"
                        y="-24"
                        className={`font-mono font-black select-none ${
                          strengthPercent === 0 ? 'fill-rose-500' : 'fill-indigo-400'
                        }`}
                        style={{ fontSize: '8px' }}
                      >
                        {strengthPercent}%
                      </text>

                      {/* HTML Wrapping Box inside SVG */}
                      <foreignObject
                        x="-55"
                        y="-20"
                        width="110"
                        height="42"
                        className="pointer-events-none select-none"
                      >
                        <div className="w-full h-full flex flex-col justify-center items-center bg-slate-900/90 border border-slate-800/80 rounded-md px-1.5 py-0.5 overflow-hidden">
                          <div 
                            className="text-[7.5px] font-bold text-slate-300 text-center leading-[9px] break-words line-clamp-3 w-full"
                            style={{ fontFamily: 'sans-serif' }}
                          >
                            {b.name.substring(0, 200)}
                          </div>
                        </div>
                      </foreignObject>
                    </g>
                  </g>
                );
              })}

              {/* RENDER STATIC THREAT NODES (LEFT, X=100) */}
              {threatNodes.map(({ y, hazard }, idx) => {
                const details = categoryDetails[hazard.energy_category];
                const score = hazard.criticality * hazard.likelihood * hazard.vulnerability;
                
                return (
                  <g key={`threat-${hazard.hazard_id}-${idx}`} transform={`translate(100, ${y})`}>
                    {/* Ring glow */}
                    <circle
                      r="26"
                      className="fill-slate-950 stroke-slate-800"
                      strokeWidth="1.5"
                    />
                    
                    {/* Inner glowing dot based on hazard risk */}
                    <circle
                      r="20"
                      className={`fill-slate-900 border ${getRiskTierStyle(score).stroke}`}
                      strokeWidth="1.5"
                    />

                    {/* Icon */}
                    <text
                      textAnchor="middle"
                      y="5"
                      style={{ fontSize: '18px' }}
                      className="select-none"
                    >
                      {details.icon}
                    </text>

                    {/* Label */}
                    <text
                      textAnchor="end"
                      x="-34"
                      y="-2"
                      className="fill-white font-bold select-none"
                      style={{ fontSize: '10px' }}
                    >
                      {hazard.energy_category}
                    </text>
                    
                    {/* Score detail */}
                    <text
                      textAnchor="end"
                      x="-34"
                      y="10"
                      className="fill-slate-500 font-mono font-semibold select-none"
                      style={{ fontSize: '8px' }}
                    >
                      Score: {score}
                    </text>
                  </g>
                );
              })}

              {/* RENDER TOP EVENT NODE (RIGHT, X=700, Y=250) */}
              <g transform={`translate(${eventNodeX}, ${eventNodeY})`}>
                
                {/* Large outer pulsing ring if breached */}
                <circle
                  r="45"
                  className={`fill-none transition-all duration-300 ${
                    topEventBreached 
                      ? 'stroke-rose-600 animate-pulse stroke-[3px]' 
                      : 'stroke-indigo-900/40 stroke-[2px]'
                  }`}
                  style={{
                    filter: topEventBreached ? 'url(#glow-red)' : 'none'
                  }}
                />

                {/* Main Node Circle */}
                <circle
                  r="35"
                  className={`transition-colors duration-300 ${
                    topEventBreached 
                      ? 'fill-rose-950/80 stroke-rose-500' 
                      : 'fill-slate-900 stroke-indigo-500'
                  }`}
                  strokeWidth="2"
                />

                {/* Center Icon */}
                <text
                  textAnchor="middle"
                  y="6"
                  style={{ fontSize: '22px' }}
                  className={`select-none ${topEventBreached ? 'animate-bounce' : ''}`}
                >
                  {topEventBreached ? '🚨' : '🎯'}
                </text>

                {/* Node Title */}
                <text
                  textAnchor="middle"
                  y="58"
                  className="fill-white font-black uppercase tracking-widest select-none"
                  style={{ fontSize: '9px' }}
                >
                  Top Event
                </text>
                
                {/* Breaches label */}
                <text
                  textAnchor="middle"
                  y="70"
                  className={`font-semibold select-none ${
                    topEventBreached ? 'fill-rose-400 font-bold' : 'fill-slate-500'
                  }`}
                  style={{ fontSize: '8px' }}
                >
                  {topEventBreached 
                    ? `BREACHED (${breachedPaths.length} Lines)` 
                    : 'System Protected'}
                </text>
              </g>

            </svg>
          </div>

          {/* Bottom Panel Controls (System Pressure & Time Decays) */}
          <div className="bg-slate-900 border-t border-slate-850 p-6 space-y-4 shrink-0 z-20 shadow-xl">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              
              {/* Slider 1: System Pressure (Multiplier) */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center space-x-1.5">
                    <Sliders className="w-4 h-4 text-indigo-400" />
                    <span className="font-extrabold text-slate-200 uppercase tracking-wider text-[10px]">
                      Operational System Pressure
                    </span>
                  </div>
                  <span className="font-black text-indigo-400 text-xs font-mono bg-indigo-950/40 px-2 py-0.5 rounded border border-indigo-900/30">
                    {systemPressure.toFixed(1)}x Multiplier
                  </span>
                </div>
                
                <input
                  type="range"
                  min="1.0"
                  max="2.5"
                  step="0.1"
                  value={systemPressure}
                  onChange={(e) => setSystemPressure(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
                
                <div className="flex justify-between text-[9px] font-bold text-slate-500 font-mono">
                  <span>1.0x Normal</span>
                  <span>1.7x Elevated Load</span>
                  <span>2.5x Extreme Pressure</span>
                </div>
              </div>

              {/* Slider 2: Time Elapsed (months 0-12) */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center space-x-1.5">
                    <Activity className="w-4 h-4 text-amber-400" />
                    <span className="font-extrabold text-slate-200 uppercase tracking-wider text-[10px]">
                      Time-Decay Exposure
                    </span>
                  </div>
                  <span className="font-black text-amber-400 text-xs font-mono bg-amber-950/40 px-2 py-0.5 rounded border border-amber-900/30">
                    {timeMonths} Months Elapsed
                  </span>
                </div>

                <input
                  type="range"
                  min="0"
                  max="12"
                  step="1"
                  value={timeMonths}
                  onChange={(e) => setTimeMonths(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />

                <div className="flex justify-between text-[9px] font-bold text-slate-500 font-mono">
                  <span>Month 0: Peak Guard Integrity</span>
                  <span>6 Months: Medium Decay</span>
                  <span>12 Months: Severe Degradation</span>
                </div>
              </div>

            </div>

            {/* Bottom Status diagnostic message bar */}
            <div className="pt-3 border-t border-slate-850 flex items-center justify-between text-[10px] text-slate-500 font-semibold leading-relaxed">
              <div className="flex items-center space-x-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-slate-650 mt-0.5 shrink-0" />
                <span>
                  {topEventBreached 
                    ? "SYSTEM ALERT: Incident barrier shield failure. Energetic threads have broken through degraded administrative layers or excessive operating pressure." 
                    : "System secured. Placed controls successfully isolate the active hazards from triggering the Top Event."
                  }
                </span>
              </div>
              
              <div className="hidden sm:flex items-center space-x-3 shrink-0 ml-4">
                <span>Avg Residual Energy: <strong className="font-mono text-slate-300">{averageEnergy.toFixed(2)}</strong></span>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* Quick Inline New Scenario Modal */}
      {showNewScenarioModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleCreateQuickScenario}
            className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Create Sandbox Scenario</h3>
              <button
                type="button"
                onClick={() => setShowNewScenarioModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Quickly spin up a new operational scenario and choose its active energy sources to test barriers on the canvas.
            </p>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Scenario / Operation Name *
              </label>
              <input
                type="text"
                required
                value={quickName}
                onChange={e => setQuickName(e.target.value)}
                placeholder="e.g. Overhead Crane Rigging Lift"
                className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs px-3.5 py-2.5 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Location
              </label>
              <input
                type="text"
                value={quickLocation}
                onChange={e => setQuickLocation(e.target.value)}
                placeholder="e.g. Fabrication Bay 3"
                className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs px-3.5 py-2.5 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Active Energy Categories (Select 1 or more)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['Kinetic', 'Electrical', 'Thermal', 'Chemical', 'Potential / Pressure', 'Radiation'] as EnergyCategory[]).map(cat => {
                  const active = quickCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setQuickCategories(prev =>
                          prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
                        )
                      }
                      className={`p-2 rounded-xl border text-left text-xs font-bold flex items-center space-x-2 cursor-pointer ${
                        active
                          ? 'bg-indigo-600/20 border-indigo-500 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      <span>{categoryDetails[cat].icon}</span>
                      <span className="truncate">{cat}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewScenarioModal(false)}
                className="px-4 py-2 bg-slate-950 border border-slate-800 text-slate-400 text-xs font-bold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Launch on Canvas
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
