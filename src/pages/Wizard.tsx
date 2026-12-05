import React, { useState, useEffect } from 'react';
import { db } from '../supabase';
import type { EnergyCategory } from '../types';
import { useAppNavigation } from '../Navigation';
import { categoryDetails, getRiskLevel } from '../components/RiskMatrix';
import { 
  ArrowLeft, 
  ArrowRight, 
  Check, 
  ShieldCheck
} from 'lucide-react';

type Step = 1 | 2 | 3;

export const Wizard: React.FC = () => {
  const { detailId, navigate } = useAppNavigation();
  const isEditMode = !!detailId;
  const [originalHazards, setOriginalHazards] = useState<any[]>([]);

  // Audit trail prompt state
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [editorName, setEditorName] = useState('');
  const [changeReason, setChangeReason] = useState('');
  const [auditErrors, setAuditErrors] = useState<Record<string, string>>({});

  const [notFoundError, setNotFoundError] = useState(false);

  const defaultScores: Record<EnergyCategory, { c: number; l: number; v: number }> = {
    'Kinetic': { c: 3, l: 3, v: 3 },
    'Chemical': { c: 3, l: 3, v: 3 },
    'Electrical': { c: 3, l: 3, v: 3 },
    'Thermal': { c: 3, l: 3, v: 3 },
    'Radiation': { c: 3, l: 3, v: 3 },
    'Potential / Pressure': { c: 3, l: 3, v: 3 },
  };

  // Load existing process if in Edit Mode, or reset when creating new
  useEffect(() => {
    if (!detailId) {
      setNotFoundError(false);
      setStep(1);
      setName('');
      setLocation('');
      setScope('');
      setSelectedCategories([]);
      setOriginalHazards([]);
      setScores(defaultScores);
      return;
    }

    const loadExistingProcess = async () => {
      try {
        const processes = await db.fetchProcesses();
        const found = processes.find(p => p.process_id === detailId);
        if (!found) {
          setNotFoundError(true);
          return;
        }
        setNotFoundError(false);
        setName(found.process_name);
        setLocation(found.location);
        setScope(found.operational_scope);
        
        if (found.hazards) {
          setOriginalHazards(found.hazards);
          const categories = found.hazards.map(h => h.energy_category);
          setSelectedCategories(categories);
          
          setScores(() => {
            const newScores = { ...defaultScores };
            found.hazards.forEach(h => {
              newScores[h.energy_category] = {
                c: h.criticality,
                l: h.likelihood,
                v: h.vulnerability
              };
            });
            return newScores;
          });
        }
      } catch (err) {
        console.error('Failed to load process for editing', err);
      }
    };

    loadExistingProcess();
  }, [detailId]);
  
  // Wizard state
  const [step, setStep] = useState<Step>(1);
  const [submitting, setSubmitting] = useState(false);
  
  // Step 1 State: Process Info
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [scope, setScope] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Step 2 State: Selected Hazards Checklist
  const [selectedCategories, setSelectedCategories] = useState<EnergyCategory[]>([]);

  // Step 3 State: Hazard Scores
  // Keyed by category, value is Criticality, Likelihood, Vulnerability
  const [scores, setScores] = useState<Record<EnergyCategory, { c: number; l: number; v: number }>>({
    'Kinetic': { c: 3, l: 3, v: 3 },
    'Chemical': { c: 3, l: 3, v: 3 },
    'Electrical': { c: 3, l: 3, v: 3 },
    'Thermal': { c: 3, l: 3, v: 3 },
    'Radiation': { c: 3, l: 3, v: 3 },
    'Potential / Pressure': { c: 3, l: 3, v: 3 },
  });

  const categoriesList: EnergyCategory[] = [
    'Kinetic',
    'Chemical',
    'Electrical',
    'Thermal',
    'Radiation',
    'Potential / Pressure'
  ];

  // Energy category descriptions for UI helper cards
  const categoryDescriptions: Record<EnergyCategory, string> = {
    'Kinetic': 'Movement, rotating machinery, moving vehicles, projectile risks, and gravity/fall hazards.',
    'Chemical': 'Toxic substances, corrosive liquids, fumes, chemical reaction rates, fire, or explosion hazards.',
    'Electrical': 'High voltage lines, static discharge, exposed wiring, and electrical isolation integrity.',
    'Thermal': 'Extreme high or low temperatures, steam, radiant heat, and thermal stress exposures.',
    'Radiation': 'Ionizing sources (X-ray, isotopes) or non-ionizing sources (laser, ultraviolet energy).',
    'Potential / Pressure': 'Stored mechanical energy (springs), compressed gases, hydraulic systems, or vacuum risks.',
  };

  // Validation helpers
  const validateStep1 = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = 'Process name is required.';
    if (!location.trim()) newErrors.location = 'Location is required.';
    if (!scope.trim()) newErrors.scope = 'Operational scope is required.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 1) {
      if (validateStep1()) setStep(2);
    } else if (step === 2) {
      if (selectedCategories.length === 0) {
        alert('Please choose at least one Energy Category to proceed.');
        return;
      }
      setStep(3);
    }
  };

  const handleBack = () => {
    if (step === 2) setStep(1);
    else if (step === 3) setStep(2);
  };

  const toggleCategory = (cat: EnergyCategory) => {
    setSelectedCategories(prev => 
      prev.includes(cat) 
        ? prev.filter(c => c !== cat) 
        : [...prev, cat]
    );
  };

  const updateScore = (cat: EnergyCategory, dimension: 'c' | 'l' | 'v', val: number) => {
    setScores(prev => ({
      ...prev,
      [cat]: {
        ...prev[cat],
        [dimension]: val
      }
    }));
  };

  const handleSaveEdit = async () => {
    const errs: Record<string, string> = {};
    if (!editorName.trim()) errs.name = 'Your name is required for compliance auditing.';
    if (!changeReason.trim()) errs.reason = 'Justification reason is required.';
    
    if (Object.keys(errs).length > 0) {
      setAuditErrors(errs);
      return;
    }
    setAuditErrors({});
    
    if (!detailId || notFoundError) {
      alert('Cannot update a process that does not exist.');
      return;
    }
    setSubmitting(true);
    try {
      // 1. Update process details
      await db.updateProcess(detailId, {
        process_name: name,
        location,
        operational_scope: scope
      });
      
      // 2. Sync hazards
      // Insert or Update selected categories
      for (const cat of selectedCategories) {
        const existing = originalHazards.find(oh => oh.energy_category === cat);
        if (existing) {
          if (
            existing.criticality !== scores[cat].c ||
            existing.likelihood !== scores[cat].l ||
            existing.vulnerability !== scores[cat].v
          ) {
            await db.updateHazard(existing.hazard_id, {
              criticality: scores[cat].c,
              likelihood: scores[cat].l,
              vulnerability: scores[cat].v
            });
          }
        } else {
          await db.createHazard({
            process_id: detailId,
            energy_category: cat,
            criticality: scores[cat].c,
            likelihood: scores[cat].l,
            vulnerability: scores[cat].v,
            hazard_name: cat
          });
        }
      }
      
      // Delete removed categories
      for (const oh of originalHazards) {
        if (!selectedCategories.includes(oh.energy_category)) {
          await db.deleteHazard(oh.hazard_id);
        }
      }
      
      // 3. Create compliance audit log
      await db.createAuditLog({
        process_id: detailId,
        user_name: editorName,
        action: 'Update',
        change_reason: changeReason
      });
      
      setShowAuditModal(false);
      navigate('details', detailId);
    } catch (err) {
      console.error('Failed to save assessment edit', err);
      alert('Error updating process assessment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    if (selectedCategories.length === 0) {
      setStep(2);
      alert('Please choose at least one Energy Category.');
      return;
    }

    if (isEditMode) {
      setShowAuditModal(true);
      return;
    }

    setSubmitting(true);
    try {
      const processInput = { process_name: name, location, operational_scope: scope };
      const hazardsInput = selectedCategories.map(cat => ({
        energy_category: cat,
        criticality: scores[cat].c,
        likelihood: scores[cat].l,
        vulnerability: scores[cat].v,
      }));

      const createdProcess = await db.createProcess(processInput, hazardsInput);
      
      // Write initial creation log
      await db.createAuditLog({
        process_id: createdProcess.process_id,
        user_name: 'Author',
        action: 'Create',
        change_reason: 'Initial risk assessment creation'
      });
      
      // Navigate back to dashboard on success
      navigate('dashboard');
    } catch (err) {
      console.error('Failed to submit process', err);
      alert('Error creating process map. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 p-8 flex flex-col items-center">
      <div className="w-full max-w-3xl">
        
        {/* Navigation Back */}
        <button
          onClick={() => navigate('dashboard')}
          className="flex items-center space-x-2 text-slate-400 hover:text-white transition-colors mb-6 text-sm font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Cancel & Return</span>
        </button>

        {/* Header */}
        <div className="mb-8">
          <h2 className="text-3xl font-extrabold text-white tracking-tight font-heading">
            {isEditMode ? 'Edit Process Assessment' : 'New Process Assessment Wizard'}
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            {isEditMode 
              ? 'Update operational scope, locations, and adjust risk scoring parameters.' 
              : 'Perform a guided, multi-step risk scoring for a new operational process.'}
          </p>
        </div>

        {/* Progress Bar */}
        <div className="bg-slate-900 border border-slate-900 p-6 rounded-2xl mb-8 flex items-center justify-between shadow-md">
          {/* Step 1 */}
          <div className="flex items-center space-x-3 flex-1">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-300 ${
              step === 1 
                ? 'bg-indigo-600 text-white ring-4 ring-indigo-500/20 shadow-md shadow-indigo-600/30' 
                : step > 1 
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' 
                  : 'bg-slate-800 text-slate-500'
            }`}>
              {step > 1 ? <Check className="w-4 h-4" /> : '1'}
            </div>
            <div className="hidden sm:block">
              <span className={`text-xs font-bold uppercase tracking-wider block ${step === 1 ? 'text-white font-extrabold' : 'text-slate-500'}`}>
                Step 1
              </span>
              <span className={`text-[10px] font-semibold tracking-wide ${step === 1 ? 'text-indigo-400' : 'text-slate-600'}`}>
                Process Information
              </span>
            </div>
          </div>

          {/* Line 1 -> 2 */}
          <div className={`h-[2px] flex-1 mx-4 transition-all duration-500 ${step > 1 ? 'bg-emerald-500/40' : 'bg-slate-800'}`}></div>

          {/* Step 2 */}
          <div className="flex items-center space-x-3 flex-1">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-300 ${
              step === 2 
                ? 'bg-indigo-600 text-white ring-4 ring-indigo-500/20 shadow-md shadow-indigo-600/30' 
                : step > 2 
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' 
                  : 'bg-slate-800 text-slate-500 border border-slate-700/40'
            }`}>
              {step > 2 ? <Check className="w-4 h-4" /> : '2'}
            </div>
            <div className="hidden sm:block">
              <span className={`text-xs font-bold uppercase tracking-wider block ${step === 2 ? 'text-white font-extrabold' : 'text-slate-500'}`}>
                Step 2
              </span>
              <span className={`text-[10px] font-semibold tracking-wide ${step === 2 ? 'text-indigo-400' : 'text-slate-600'}`}>
                Energy Selection
              </span>
            </div>
          </div>

          {/* Line 2 -> 3 */}
          <div className={`h-[2px] flex-1 mx-4 transition-all duration-500 ${step > 2 ? 'bg-emerald-500/40' : 'bg-slate-800'}`}></div>

          {/* Step 3 */}
          <div className="flex items-center space-x-3 flex-1 justify-end">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-300 ${
              step === 3 
                ? 'bg-indigo-600 text-white ring-4 ring-indigo-500/20 shadow-md shadow-indigo-600/30' 
                : 'bg-slate-800 text-slate-500 border border-slate-700/40'
            }`}>
              '3'
            </div>
            <div className="hidden sm:block text-right">
              <span className={`text-xs font-bold uppercase tracking-wider block ${step === 3 ? 'text-white font-extrabold' : 'text-slate-500'}`}>
                Step 3
              </span>
              <span className={`text-[10px] font-semibold tracking-wide ${step === 3 ? 'text-indigo-400' : 'text-slate-600'}`}>
                Risk Matrix Scoring
              </span>
            </div>
          </div>
        </div>

        {/* Wizard Form Area */}
        <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-900/60 rounded-3xl p-6 sm:p-8 shadow-xl">
          
          {/* STEP 1: PROCESS INFO */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold text-white mb-1">Process Details</h3>
                <p className="text-slate-400 text-xs">Define the basic operational variables of the process environment.</p>
              </div>

              {/* Process Name */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Process / Operation Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Liquefied Natural Gas Tank Inspection"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors(prev => ({ ...prev, name: '' }));
                  }}
                  className={`w-full bg-slate-950 border ${errors.name ? 'border-rose-500' : 'border-slate-800 focus:border-indigo-500'} focus:ring-1 focus:ring-indigo-500/40 text-slate-200 text-sm px-4 py-3 rounded-xl transition-all outline-none placeholder:text-slate-600`}
                />
                {errors.name && <p className="text-rose-400 text-xs font-semibold">{errors.name}</p>}
              </div>

              {/* Location */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Operational Location
                </label>
                <input
                  type="text"
                  placeholder="e.g. Liquefaction Station 4, Facility Yard"
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    if (errors.location) setErrors(prev => ({ ...prev, location: '' }));
                  }}
                  className={`w-full bg-slate-950 border ${errors.location ? 'border-rose-500' : 'border-slate-800 focus:border-indigo-500'} focus:ring-1 focus:ring-indigo-500/40 text-slate-200 text-sm px-4 py-3 rounded-xl transition-all outline-none placeholder:text-slate-600`}
                />
                {errors.location && <p className="text-rose-400 text-xs font-semibold">{errors.location}</p>}
              </div>

              {/* Scope */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Operational Scope & Objectives
                </label>
                <textarea
                  rows={4}
                  placeholder="Describe the tasks, tools, procedures, and personnel involved in this process..."
                  value={scope}
                  onChange={(e) => {
                    setScope(e.target.value);
                    if (errors.scope) setErrors(prev => ({ ...prev, scope: '' }));
                  }}
                  className={`w-full bg-slate-950 border ${errors.scope ? 'border-rose-500' : 'border-slate-800 focus:border-indigo-500'} focus:ring-1 focus:ring-indigo-500/40 text-slate-200 text-sm px-4 py-3 rounded-xl transition-all outline-none placeholder:text-slate-600 resize-none leading-relaxed`}
                />
                {errors.scope && <p className="text-rose-400 text-xs font-semibold">{errors.scope}</p>}
              </div>
            </div>
          )}

          {/* STEP 2: ENERGY CATEGORIES CHECKLIST */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold text-white mb-1">Energy Category Selection</h3>
                <p className="text-slate-400 text-xs">Identify which energy types are actively present in the process scope.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {categoriesList.map((cat) => {
                  const details = categoryDetails[cat];
                  const selected = selectedCategories.includes(cat);

                  return (
                    <div
                      key={cat}
                      onClick={() => toggleCategory(cat)}
                      className={`group border rounded-2xl p-4 cursor-pointer transition-all duration-200 select-none flex items-start space-x-3.5 relative ${
                        selected 
                          ? 'bg-indigo-600/10 border-indigo-500/80 shadow-md shadow-indigo-500/5 ring-1 ring-indigo-500/30' 
                          : 'bg-slate-950 border-slate-800 hover:border-slate-700/80 hover:bg-slate-900/40'
                      }`}
                    >
                      {/* Checkbox circle indicator */}
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border mt-0.5 transition-all duration-200 ${
                        selected 
                          ? 'bg-indigo-600 border-indigo-500 text-white' 
                          : 'border-slate-700 group-hover:border-slate-500 bg-slate-900'
                      }`}>
                        {selected && <Check className="w-3.5 h-3.5 stroke-[3px]" />}
                      </div>

                      {/* Info & Description */}
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="text-lg">{details.icon}</span>
                          <span className={`font-bold text-sm ${selected ? 'text-white' : 'text-slate-300'}`}>
                            {cat}
                          </span>
                        </div>
                        <p className="text-slate-400 text-[11px] leading-relaxed">
                          {categoryDescriptions[cat]}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: RANGE SLIDER SCORING FOR SELECTED HAZARDS */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold text-white mb-1">Interactive Hazard Risk Matrix Scoring</h3>
                <p className="text-slate-400 text-xs">Score the Criticality, Likelihood, and Vulnerability for each active hazard category.</p>
              </div>

              {/* List of sliders for each selected category */}
              <div className="space-y-8 divide-y divide-slate-800/60">
                {selectedCategories.map((cat, idx) => {
                  const details = categoryDetails[cat];
                  const { c, l, v } = scores[cat];
                  const hazardScore = c * l * v;
                  const riskLevel = getRiskLevel(c, l);

                  return (
                    <div key={cat} className={`space-y-5 ${idx > 0 ? 'pt-6' : ''}`}>
                      
                      {/* Header with Category and Current Score Preview */}
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className="flex items-center space-x-2.5">
                          <span className="text-xl">{details.icon}</span>
                          <span className="font-extrabold text-white text-base">{cat} Category</span>
                          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${riskLevel.color} ${riskLevel.bg}`}>
                            {riskLevel.label}
                          </span>
                        </div>

                        {/* Calculated score display */}
                        <div className="flex items-center space-x-2 bg-slate-950 border border-slate-800/80 px-3.5 py-1.5 rounded-xl self-start sm:self-auto shadow-inner">
                          <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
                            Hazard Risk Score:
                          </span>
                          <span className="text-sm font-black font-mono text-white">
                            {c} × {l} × {v} = 
                          </span>
                          <span className={`text-base font-black font-mono ${
                            hazardScore >= 65 ? 'text-rose-400' : hazardScore >= 25 ? 'text-amber-400' : 'text-emerald-400'
                          }`}>
                            {hazardScore}
                          </span>
                        </div>
                      </div>

                      {/* The Sliders */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-950/40 p-5 rounded-2xl border border-slate-900">
                        
                        {/* Criticality Slider */}
                        <div className="space-y-2">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">Criticality (C)</span>
                            <span className="font-black text-indigo-400 text-sm font-mono bg-indigo-950/30 px-2 py-0.5 rounded border border-indigo-900/30">{c}</span>
                          </div>
                          <input
                            type="range"
                            min="1"
                            max="5"
                            step="1"
                            value={c}
                            onChange={(e) => updateScore(cat, 'c', parseInt(e.target.value))}
                            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                          />
                          <div className="flex justify-between text-[9px] font-bold text-slate-600 font-mono">
                            <span>1: Negligible</span>
                            <span>5: Catastrophic</span>
                          </div>
                        </div>

                        {/* Likelihood Slider */}
                        <div className="space-y-2">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">Likelihood (L)</span>
                            <span className="font-black text-indigo-400 text-sm font-mono bg-indigo-950/30 px-2 py-0.5 rounded border border-indigo-900/30">{l}</span>
                          </div>
                          <input
                            type="range"
                            min="1"
                            max="5"
                            step="1"
                            value={l}
                            onChange={(e) => updateScore(cat, 'l', parseInt(e.target.value))}
                            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                          />
                          <div className="flex justify-between text-[9px] font-bold text-slate-600 font-mono">
                            <span>1: Rare</span>
                            <span>5: Certain</span>
                          </div>
                        </div>

                        {/* Vulnerability Slider */}
                        <div className="space-y-2">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">Vulnerability (V)</span>
                            <span className="font-black text-indigo-400 text-sm font-mono bg-indigo-950/30 px-2 py-0.5 rounded border border-indigo-900/30">{v}</span>
                          </div>
                          <input
                            type="range"
                            min="1"
                            max="5"
                            step="1"
                            value={v}
                            onChange={(e) => updateScore(cat, 'v', parseInt(e.target.value))}
                            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                          />
                          <div className="flex justify-between text-[9px] font-bold text-slate-600 font-mono">
                            <span>1: Shielded</span>
                            <span>5: Exposed</span>
                          </div>
                        </div>

                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* FOOTER ACTIONS */}
          <div className="flex items-center justify-between pt-8 border-t border-slate-800/80 mt-8">
            {/* Back Button */}
            {step > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                className="flex items-center space-x-2 px-5 py-2.5 bg-slate-850 hover:bg-slate-800 text-slate-300 hover:text-white font-bold text-sm rounded-xl transition-all duration-200 border border-slate-800 hover:border-slate-700 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            ) : (
              <div></div> // Placeholder to align next button right
            )}

            {/* Next or Submit Button */}
            {step < 3 ? (
              <button
                key="next-step-btn"
                type="button"
                onClick={handleNext}
                className="flex items-center space-x-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all duration-200 shadow-md shadow-indigo-600/10 cursor-pointer"
              >
                <span>Next Step</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                key="submit-step-btn"
                type="submit"
                disabled={submitting}
                className="flex items-center space-x-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 disabled:bg-emerald-800/40 text-white font-bold text-sm rounded-xl transition-all duration-200 shadow-lg shadow-emerald-600/20 disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>{isEditMode ? 'Saving Changes...' : 'Saving Process Map...'}</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>{isEditMode ? 'Complete & Log Changes' : 'Complete Risk Assessment'}</span>
                  </>
                )}
              </button>
            )}
          </div>

        </form>
      </div>

      {showAuditModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-indigo-400" />
                <span>Compliance Audit Trail</span>
              </h3>
              <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">
                To comply with safety management audit regulations, please record your name and the justification for editing this risk assessment.
              </p>
            </div>

            <div className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Your Name / Email
                </label>
                <input
                  type="text"
                  value={editorName}
                  onChange={(e) => setEditorName(e.target.value)}
                  placeholder="e.g. John Doe (Lead Inspector)"
                  className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 rounded-xl px-4 py-2.5 text-xs outline-none focus:ring-1 focus:ring-indigo-500/30 transition-all"
                />
                {auditErrors.name && (
                  <span className="text-rose-500 text-[10px] mt-1 block">{auditErrors.name}</span>
                )}
              </div>

              {/* Reason */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Reason for Change
                </label>
                <textarea
                  value={changeReason}
                  onChange={(e) => setChangeReason(e.target.value)}
                  placeholder="e.g. Updated likelihood scoring to reflect recent double containment installation."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 rounded-xl px-4 py-2.5 text-xs outline-none focus:ring-1 focus:ring-indigo-500/30 transition-all resize-none leading-relaxed"
                />
                {auditErrors.reason && (
                  <span className="text-rose-500 text-[10px] mt-1 block">{auditErrors.reason}</span>
                )}
              </div>
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAuditModal(false)}
                className="flex-1 px-4 py-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={submitting}
                className="flex-1 px-4 py-2.5 bg-indigo-650 hover:bg-indigo-600 disabled:bg-indigo-650/40 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer shadow-lg shadow-indigo-950/20"
              >
                {submitting ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Save Compliance Log</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
