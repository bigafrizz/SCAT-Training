import React, { useState, useEffect } from 'react';
import { db } from '../supabase';
import type {
  ScatInvestigation,
  LossCategory,
  SeverityPotential,
  ControlFailureLevel,
  ScatControlSelection,
  ProcessWithHazards
} from '../types';
import {
  SCAT_CONTACTS,
  SCAT_IMMEDIATE_CAUSES,
  SCAT_BASIC_CAUSES,
  SCAT_NAC_ITEMS,
  evaluateScatInvestigationQuality
} from '../scatData';
import { useAppNavigation } from '../Navigation';
import {
  ArrowLeft,
  ArrowRight,
  Save,
  CheckCircle2,
  AlertTriangle,
  Filter,
  ListChecks,
  Network,
  ShieldCheck,
  Info,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  PlusCircle,
  GraduationCap
} from 'lucide-react';

type WizardStep = 1 | 2 | 3 | 4 | 5;
type WorkspaceMode = 'wizard' | 'chart';

const STEP_COACHING: Record<WizardStep, { title: string; tip: string; badge: string }> = {
  1: {
    badge: 'Domino 1 — Loss & Energy Release',
    title: 'Coaching Tip: Stick to Observable Facts',
    tip: 'Describe what happened and what energy was released without guessing "why" yet. Evaluate Severity Potential based on worst-case credible outcome (even if this event was a Near Miss).'
  },
  2: {
    badge: 'Domino 2 — Contact / Energy Transfer',
    title: 'Coaching Tip: Identify the Physical Energy Transfer',
    tip: 'Every incident involves an unwanted transfer of energy (Kinetic, Electrical, Thermal, Chemical, Pressure, or Radiation). Selecting the Contact Type(s) here automatically unlocks the linked Immediate Causes in Domino 3.'
  },
  3: {
    badge: 'Domino 3 — Immediate / Direct Causes',
    title: 'Coaching Tip: Symptoms, Not Root Causes!',
    tip: 'Substandard Acts (behaviors) and Substandard Conditions (physical states) are only observable symptoms. Beware the "Blame Trap": if you select an unsafe act, always ask what physical condition (guarding, layout, gauges) accompanied it.'
  },
  4: {
    badge: 'Domino 4 — Basic / Underlying Root Causes',
    title: 'Coaching Tip: Trace Symptoms to System Factors',
    tip: 'Ask "Why did the Substandard Act or Condition make sense to the worker at the time?" Never stop at Personal Factors alone—always identify the Job / System Factors (engineering, maintenance, supervision, tools, or procedures).'
  },
  5: {
    badge: 'Domino 5 — Management System Controls (NAC)',
    title: 'Coaching Tip: Fix the System with P / S / C',
    tip: 'Classify whether the management control failed because no Program existed (P), the Standard was vague/outdated (S), or Compliance was not verified in the field (C).'
  }
};

export const ScatWorkspace: React.FC = () => {
  const { detailId, navigate } = useAppNavigation();
  const [mode, setMode] = useState<WorkspaceMode>('wizard');
  const [step, setStep] = useState<WizardStep>(1);
  const [saving, setSaving] = useState(false);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const [processes, setProcesses] = useState<ProcessWithHazards[]>([]);

  // Progressive disclosure: default TRUE so only linked SCAT recommendations show unless toggled
  const [filterByCrossRef, setFilterByCrossRef] = useState<boolean>(true);
  const [expandedBasicDetails, setExpandedBasicDetails] = useState<Record<string, boolean>>({});

  // Interactive Reference Chart focused item code
  const [focusedCode, setFocusedCode] = useState<string | null>(null);

  // Investigation Form State
  const [invId, setInvId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [incidentDate, setIncidentDate] = useState(new Date().toISOString().split('T')[0]);
  const [location, setLocation] = useState('');
  const [investigator, setInvestigator] = useState('');
  const [lossCategory, setLossCategory] = useState<LossCategory>('Personal Injury / Illness');
  const [severityPotential, setSeverityPotential] = useState<SeverityPotential>('Serious');
  const [eventDescription, setEventDescription] = useState('');
  const [processId, setProcessId] = useState<string>('');
  const [status, setStatus] = useState<ScatInvestigation['status']>('Draft');

  const [contactCodes, setContactCodes] = useState<string[]>([]);
  const [immediateCauseCodes, setImmediateCauseCodes] = useState<string[]>([]);
  const [immediateNotes, setImmediateNotes] = useState<Record<string, string>>({});
  const [basicCauseCodes, setBasicCauseCodes] = useState<string[]>([]);
  const [basicNotes, setBasicNotes] = useState<Record<string, string>>({});
  const [controlNeeds, setControlNeeds] = useState<ScatControlSelection[]>([]);

  const resetBlankInvestigation = () => {
    setInvId(undefined);
    setStep(1);
    setTitle('');
    setIncidentDate(new Date().toISOString().split('T')[0]);
    setLocation('');
    setInvestigator('');
    setLossCategory('Personal Injury / Illness');
    setSeverityPotential('Serious');
    setEventDescription('');
    setProcessId('');
    setStatus('Draft');
    setContactCodes([]);
    setImmediateCauseCodes([]);
    setImmediateNotes({});
    setBasicCauseCodes([]);
    setBasicNotes({});
    setControlNeeds([]);
  };

  useEffect(() => {
    let cancelled = false;
    const loadContext = async () => {
      const procs = await db.fetchProcesses();
      if (cancelled) return;
      setProcesses(procs);

      if (detailId) {
        const existing = await db.getScatInvestigation(detailId);
        if (cancelled) return;
        if (existing) {
          setInvId(existing.investigation_id);
          setTitle(existing.title);
          setIncidentDate(existing.incident_date);
          setLocation(existing.location);
          setInvestigator(existing.investigator);
          setLossCategory(existing.loss_category);
          setSeverityPotential(existing.severity_potential);
          setEventDescription(existing.event_description);
          setProcessId(existing.process_id || '');
          setStatus(existing.status);
          setContactCodes(existing.contact_codes);
          setImmediateCauseCodes(existing.immediate_cause_codes);
          setImmediateNotes(existing.immediate_notes || {});
          setBasicCauseCodes(existing.basic_cause_codes);
          setBasicNotes(existing.basic_notes || {});
          setControlNeeds(existing.control_needs || []);
        } else {
          resetBlankInvestigation();
        }
      } else {
        resetBlankInvestigation();
      }
    };
    loadContext();
    return () => {
      cancelled = true;
    };
  }, [detailId]);

  // Compute recommended cross-references based on current selections
  const recommendedImmediateCodes = new Set(
    SCAT_CONTACTS.filter(c => contactCodes.includes(c.code)).flatMap(c => c.linkedImmediateCodes)
  );

  const recommendedBasicCodes = new Set(
    SCAT_IMMEDIATE_CAUSES.filter(ic => immediateCauseCodes.includes(ic.code)).flatMap(ic => ic.linkedBasicCodes)
  );

  const recommendedNacCodes = new Set(
    SCAT_BASIC_CAUSES.filter(bc => basicCauseCodes.includes(bc.code)).flatMap(bc => bc.linkedNacCodes)
  );

  // Helper to show which upstream code(s) linked to an item
  const getUpstreamContactsForImmediate = (icCode: string): string[] =>
    SCAT_CONTACTS.filter(c => contactCodes.includes(c.code) && c.linkedImmediateCodes.includes(icCode)).map(c => c.code);

  const getUpstreamImmediateForBasic = (bcCode: string): string[] =>
    SCAT_IMMEDIATE_CAUSES.filter(ic => immediateCauseCodes.includes(ic.code) && ic.linkedBasicCodes.includes(bcCode)).map(ic => ic.code);

  const getUpstreamBasicForNac = (nacCode: string): string[] =>
    SCAT_BASIC_CAUSES.filter(bc => basicCauseCodes.includes(bc.code) && bc.linkedNacCodes.includes(nacCode)).map(bc => bc.code);

  // Build current investigation object for real-time quality diagnostic evaluation
  const currentInvestigationSnapshot: ScatInvestigation = {
    investigation_id: invId || 'temp',
    title,
    incident_date: incidentDate,
    location,
    investigator,
    loss_category: lossCategory,
    severity_potential: severityPotential,
    event_description: eventDescription,
    process_id: processId || undefined,
    contact_codes: contactCodes,
    immediate_cause_codes: immediateCauseCodes,
    immediate_notes: immediateNotes,
    basic_cause_codes: basicCauseCodes,
    basic_notes: basicNotes,
    control_needs: controlNeeds,
    status,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  const diagnostic = evaluateScatInvestigationQuality(currentInvestigationSnapshot);

  // Toggle helpers
  const toggleContact = (code: string) => {
    setContactCodes(prev => (prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]));
  };

  const toggleImmediate = (code: string) => {
    setImmediateCauseCodes(prev => (prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]));
  };

  const toggleBasic = (code: string) => {
    setBasicCauseCodes(prev => (prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]));
  };

  const toggleNacSelection = (nacCode: string) => {
    setControlNeeds(prev => {
      const exists = prev.find(c => c.nacCode === nacCode);
      if (exists) {
        return prev.filter(c => c.nacCode !== nacCode);
      }
      return [
        ...prev,
        {
          nacCode,
          failures: ['S'],
          correctiveAction: '',
          owner: investigator || 'Safety Lead',
          dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        }
      ];
    });
  };

  const togglePSC = (nacCode: string, level: ControlFailureLevel) => {
    setControlNeeds(prev =>
      prev.map(cn => {
        if (cn.nacCode !== nacCode) return cn;
        const has = cn.failures.includes(level);
        return {
          ...cn,
          failures: has ? cn.failures.filter(f => f !== level) : [...cn.failures, level]
        };
      })
    );
  };

  const updateControlField = (
    nacCode: string,
    field: 'correctiveAction' | 'owner' | 'dueDate',
    value: string
  ) => {
    setControlNeeds(prev =>
      prev.map(cn => (cn.nacCode === nacCode ? { ...cn, [field]: value } : cn))
    );
  };

  const handleSave = async (redirectAfter = false) => {
    if (!title.trim()) {
      alert('Please enter an Incident / Investigation Title in Domino 1.');
      setStep(1);
      return;
    }

    setSaving(true);
    try {
      const saved = await db.saveScatInvestigation({
        investigation_id: invId,
        title: title.trim(),
        incident_date: incidentDate,
        location: location.trim() || 'Unspecified Area',
        investigator: investigator.trim() || 'Lead Investigator',
        loss_category: lossCategory,
        severity_potential: severityPotential,
        event_description: eventDescription.trim(),
        process_id: processId || undefined,
        contact_codes: contactCodes,
        immediate_cause_codes: immediateCauseCodes,
        immediate_notes: immediateNotes,
        basic_cause_codes: basicCauseCodes,
        basic_notes: basicNotes,
        control_needs: controlNeeds,
        status
      });
      setInvId(saved.investigation_id);
      if (!redirectAfter && detailId !== saved.investigation_id) {
        navigate('scat-wizard', saved.investigation_id);
      }
      setSaveBanner('SCAT Investigation saved.');
      setTimeout(() => setSaveBanner(null), 3000);
      if (redirectAfter) {
        navigate('scat-dashboard');
      }
    } catch (err) {
      console.error('Failed to save SCAT investigation', err);
    } finally {
      setSaving(false);
    }
  };

  const handlePublishToCaseLab = async () => {
    if (!title.trim()) {
      alert('Please enter an Incident / Investigation Title in Domino 1 first.');
      setStep(1);
      return;
    }
    const saved = await db.saveScatInvestigation({
      investigation_id: invId,
      title: title.trim(),
      incident_date: incidentDate,
      location: location.trim() || 'Unspecified Area',
      investigator: investigator.trim() || 'Lead Investigator',
      loss_category: lossCategory,
      severity_potential: severityPotential,
      event_description: eventDescription.trim(),
      process_id: processId || undefined,
      contact_codes: contactCodes,
      immediate_cause_codes: immediateCauseCodes,
      immediate_notes: immediateNotes,
      basic_cause_codes: basicCauseCodes,
      basic_notes: basicNotes,
      control_needs: controlNeeds,
      status
    });
    const draftScenario = db.convertInvestigationToScenario(saved);
    const createdScenario = db.saveCustomScenario(draftScenario);
    navigate('scat-training', `edit:${createdScenario.scenario_id}`);
  };

  // Helper for Interactive Reference Chart: check if a code is linked to focusedCode
  const isRelatedInChart = (code: string): boolean => {
    if (!focusedCode) return false;
    if (focusedCode === code) return true;

    const contact = SCAT_CONTACTS.find(c => c.code === focusedCode);
    if (contact) {
      if (contact.linkedImmediateCodes.includes(code)) return true;
      const linkedBasics = SCAT_IMMEDIATE_CAUSES
        .filter(ic => contact.linkedImmediateCodes.includes(ic.code))
        .flatMap(ic => ic.linkedBasicCodes);
      if (linkedBasics.includes(code)) return true;
    }

    const imm = SCAT_IMMEDIATE_CAUSES.find(ic => ic.code === focusedCode);
    if (imm) {
      const parentContacts = SCAT_CONTACTS.filter(c => c.linkedImmediateCodes.includes(imm.code)).map(c => c.code);
      if (parentContacts.includes(code)) return true;
      if (imm.linkedBasicCodes.includes(code)) return true;
    }

    const basic = SCAT_BASIC_CAUSES.find(bc => bc.code === focusedCode);
    if (basic) {
      const parentImm = SCAT_IMMEDIATE_CAUSES.filter(ic => ic.linkedBasicCodes.includes(basic.code)).map(ic => ic.code);
      if (parentImm.includes(code)) return true;
      if (basic.linkedNacCodes.includes(code)) return true;
    }

    const nac = SCAT_NAC_ITEMS.find(n => n.code === focusedCode);
    if (nac) {
      const parentBasics = SCAT_BASIC_CAUSES.filter(bc => bc.linkedNacCodes.includes(nac.code)).map(bc => bc.code);
      if (parentBasics.includes(code)) return true;
    }

    return false;
  };

  const coach = STEP_COACHING[step];

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 p-6 lg:p-8">
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between pb-5 mb-5 border-b border-slate-900 gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <h2 className="text-2xl font-extrabold text-white font-heading">
              {invId ? `SCAT Domino Builder: ${title}` : 'SCAT Domino Builder'}
            </h2>
            {invId && (
              <button
                type="button"
                onClick={() => navigate('scat-wizard')}
                className="flex items-center space-x-1 px-2.5 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-indigo-400 text-xs font-bold rounded-lg cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>New Blank Worksheet</span>
              </button>
            )}
          </div>
          <p className="text-slate-400 text-xs mt-1">
            Build a 5-Domino causal chain with progressive SCAT filtering, or explore the full 4-column reference chart.
          </p>
        </div>

        {/* Mode Switcher & Save Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setMode('wizard')}
              className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                mode === 'wizard'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>Focused Domino Builder</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('chart')}
              className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                mode === 'chart'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              <span>Full Reference Matrix</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleSave(false)}
            disabled={saving}
            className="flex items-center space-x-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Investigation'}</span>
          </button>
        </div>
      </div>

      {saveBanner && (
        <div className="mb-5 p-3 bg-emerald-950/50 border border-emerald-500/40 rounded-xl flex items-center space-x-2 text-emerald-300 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{saveBanner}</span>
        </div>
      )}

      {/* =====================================================================
          INTERACTIVE 5-DOMINO CHAIN RIBBON (ALWAYS VISIBLE AT TOP)
         ===================================================================== */}
      <div className="mb-6 bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 shadow-lg">
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          {[
            {
              s: 1 as WizardStep,
              domino: 'Domino 1',
              title: 'Loss / Event',
              complete: Boolean(title.trim() && eventDescription.trim().length >= 15),
              pills: title.trim() ? [severityPotential] : [],
              accent: 'border-rose-500/50 bg-rose-950/20 text-rose-300'
            },
            {
              s: 2 as WizardStep,
              domino: 'Domino 2',
              title: 'Contact (EC)',
              complete: contactCodes.length > 0,
              pills: contactCodes,
              accent: 'border-orange-500/50 bg-orange-950/20 text-orange-300'
            },
            {
              s: 3 as WizardStep,
              domino: 'Domino 3',
              title: 'Immediate (SA/SC)',
              complete: immediateCauseCodes.length > 0,
              pills: immediateCauseCodes,
              accent: 'border-amber-500/50 bg-amber-950/20 text-amber-300'
            },
            {
              s: 4 as WizardStep,
              domino: 'Domino 4',
              title: 'Basic Causes (PF/JF)',
              complete: basicCauseCodes.length > 0,
              pills: basicCauseCodes,
              accent: 'border-cyan-500/50 bg-cyan-950/20 text-cyan-300'
            },
            {
              s: 5 as WizardStep,
              domino: 'Domino 5',
              title: 'System NAC (P/S/C)',
              complete: controlNeeds.length > 0,
              pills: controlNeeds.map(c => `${c.nacCode}[${c.failures.join('')}]`),
              accent: 'border-indigo-500/50 bg-indigo-950/20 text-indigo-300'
            }
          ].map((dom) => {
            const isCurrent = mode === 'wizard' && step === dom.s;
            return (
              <button
                key={dom.s}
                type="button"
                onClick={() => {
                  setMode('wizard');
                  setStep(dom.s);
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  isCurrent
                    ? `${dom.accent} ring-2 ring-indigo-500/40 shadow-md`
                    : dom.complete
                      ? 'bg-slate-950 border-emerald-500/30 text-slate-200 hover:border-slate-700'
                      : 'bg-slate-950/60 border-slate-800/80 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[10px] font-mono font-black uppercase tracking-wider opacity-80">
                    {dom.domino}
                  </span>
                  {dom.complete ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-slate-700" />
                  )}
                </div>
                <div className="font-bold text-xs text-white mt-1 truncate">{dom.title}</div>
                <div className="flex flex-wrap gap-1 mt-2 min-h-[18px]">
                  {dom.pills.length === 0 ? (
                    <span className="text-[10px] text-slate-600 italic">None selected</span>
                  ) : (
                    dom.pills.slice(0, 4).map(p => (
                      <span
                        key={p}
                        className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200"
                      >
                        {p}
                      </span>
                    ))
                  )}
                  {dom.pills.length > 4 && (
                    <span className="text-[9px] font-mono text-slate-400">+{dom.pills.length - 4}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          MODE 1: INTERACTIVE SCAT CROSS-REFERENCE CHART (4-COLUMN MATRIX)
         ===================================================================== */}
      {mode === 'chart' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-2 text-xs text-slate-300">
              <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>
                <strong>Interactive SCAT Reference Matrix:</strong> Click any item’s{' '}
                <code className="text-indigo-400 bg-slate-950 px-1.5 py-0.5 rounded">Trace Links</code> button to highlight its upstream and downstream SCAT cross-references across all 4 columns.
              </span>
            </div>
            {focusedCode && (
              <button
                onClick={() => setFocusedCode(null)}
                className="px-3 py-1 bg-slate-950 border border-slate-700 text-slate-300 text-xs font-bold rounded-lg hover:text-white cursor-pointer shrink-0"
              >
                Clear Highlight ({focusedCode})
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            {/* Column 1: Contacts */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col">
              <div className="pb-3 mb-3 border-b border-slate-800">
                <span className="text-[10px] font-mono font-black uppercase text-orange-400">Domino 2</span>
                <h3 className="text-sm font-bold text-white">Contact / Energy Types</h3>
                <p className="text-[10px] text-slate-500">Selected: {contactCodes.length}</p>
              </div>
              <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
                {SCAT_CONTACTS.map(ec => {
                  const selected = contactCodes.includes(ec.code);
                  const highlighted = isRelatedInChart(ec.code);
                  return (
                    <div
                      key={ec.code}
                      className={`p-2.5 rounded-xl border text-xs transition-all ${
                        selected
                          ? 'bg-orange-950/30 border-orange-500/60 text-white'
                          : highlighted
                            ? 'bg-indigo-950/40 border-indigo-400 ring-1 ring-indigo-400/40 text-slate-100'
                            : 'bg-slate-950 border-slate-800/80 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <label className="flex items-center space-x-2 cursor-pointer font-bold">
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleContact(ec.code)}
                            className="accent-orange-500 rounded cursor-pointer"
                          />
                          <span className="font-mono text-[10px] text-orange-400">{ec.code}</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setFocusedCode(focusedCode === ec.code ? null : ec.code)}
                          className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 hover:bg-indigo-600 hover:text-white text-slate-400 border border-slate-800 cursor-pointer"
                        >
                          Trace Links
                        </button>
                      </div>
                      <div className="font-semibold text-[11px] text-slate-200 leading-snug">{ec.title}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Column 2: Immediate Causes */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col">
              <div className="pb-3 mb-3 border-b border-slate-800">
                <span className="text-[10px] font-mono font-black uppercase text-amber-400">Domino 3</span>
                <h3 className="text-sm font-bold text-white">Immediate Causes (SA / SC)</h3>
                <p className="text-[10px] text-slate-500">Selected: {immediateCauseCodes.length}</p>
              </div>
              <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
                {SCAT_IMMEDIATE_CAUSES.map(ic => {
                  const selected = immediateCauseCodes.includes(ic.code);
                  const highlighted = isRelatedInChart(ic.code);
                  const recommended = recommendedImmediateCodes.has(ic.code);
                  return (
                    <div
                      key={ic.code}
                      className={`p-2.5 rounded-xl border text-xs transition-all ${
                        selected
                          ? 'bg-amber-950/30 border-amber-500/60 text-white'
                          : highlighted
                            ? 'bg-indigo-950/40 border-indigo-400 ring-1 ring-indigo-400/40 text-slate-100'
                            : recommended
                              ? 'bg-slate-950 border-amber-500/30 text-slate-300'
                              : 'bg-slate-950 border-slate-800/80 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <label className="flex items-center space-x-2 cursor-pointer font-bold">
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleImmediate(ic.code)}
                            className="accent-amber-500 rounded cursor-pointer"
                          />
                          <span className="font-mono text-[10px] text-amber-400">{ic.code}</span>
                          <span className="text-[9px] uppercase px-1.5 py-0.2 bg-slate-900 rounded text-slate-400">
                            {ic.category === 'Substandard Act' ? 'Act' : 'Cond'}
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setFocusedCode(focusedCode === ic.code ? null : ic.code)}
                          className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 hover:bg-indigo-600 hover:text-white text-slate-400 border border-slate-800 cursor-pointer"
                        >
                          Trace Links
                        </button>
                      </div>
                      <div className="font-semibold text-[11px] text-slate-200 leading-snug">{ic.title}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Column 3: Basic Causes */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col">
              <div className="pb-3 mb-3 border-b border-slate-800">
                <span className="text-[10px] font-mono font-black uppercase text-cyan-400">Domino 4</span>
                <h3 className="text-sm font-bold text-white">Basic / Root Causes (PF / JF)</h3>
                <p className="text-[10px] text-slate-500">Selected: {basicCauseCodes.length}</p>
              </div>
              <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
                {SCAT_BASIC_CAUSES.map(bc => {
                  const selected = basicCauseCodes.includes(bc.code);
                  const highlighted = isRelatedInChart(bc.code);
                  const recommended = recommendedBasicCodes.has(bc.code);
                  return (
                    <div
                      key={bc.code}
                      className={`p-2.5 rounded-xl border text-xs transition-all ${
                        selected
                          ? 'bg-cyan-950/30 border-cyan-500/60 text-white'
                          : highlighted
                            ? 'bg-indigo-950/40 border-indigo-400 ring-1 ring-indigo-400/40 text-slate-100'
                            : recommended
                              ? 'bg-slate-950 border-cyan-500/30 text-slate-300'
                              : 'bg-slate-950 border-slate-800/80 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <label className="flex items-center space-x-2 cursor-pointer font-bold">
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleBasic(bc.code)}
                            className="accent-cyan-500 rounded cursor-pointer"
                          />
                          <span className="font-mono text-[10px] text-cyan-400">{bc.code}</span>
                          <span className="text-[9px] uppercase px-1.5 py-0.2 bg-slate-900 rounded text-slate-400">
                            {bc.category === 'Personal Factor' ? 'Personal' : 'Job/System'}
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setFocusedCode(focusedCode === bc.code ? null : bc.code)}
                          className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 hover:bg-indigo-600 hover:text-white text-slate-400 border border-slate-800 cursor-pointer"
                        >
                          Trace Links
                        </button>
                      </div>
                      <div className="font-semibold text-[11px] text-slate-200 leading-snug">{bc.title}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Column 4: Lack of Control (NAC) */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col">
              <div className="pb-3 mb-3 border-b border-slate-800">
                <span className="text-[10px] font-mono font-black uppercase text-indigo-400">Domino 5</span>
                <h3 className="text-sm font-bold text-white">Management System (NAC)</h3>
                <p className="text-[10px] text-slate-500">Selected: {controlNeeds.length}</p>
              </div>
              <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
                {SCAT_NAC_ITEMS.map(nac => {
                  const selected = controlNeeds.some(c => c.nacCode === nac.code);
                  const highlighted = isRelatedInChart(nac.code);
                  const recommended = recommendedNacCodes.has(nac.code);
                  return (
                    <div
                      key={nac.code}
                      className={`p-2.5 rounded-xl border text-xs transition-all ${
                        selected
                          ? 'bg-indigo-950/35 border-indigo-500/60 text-white'
                          : highlighted
                            ? 'bg-indigo-950/40 border-indigo-400 ring-1 ring-indigo-400/40 text-slate-100'
                            : recommended
                              ? 'bg-slate-950 border-indigo-500/30 text-slate-300'
                              : 'bg-slate-950 border-slate-800/80 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <label className="flex items-center space-x-2 cursor-pointer font-bold">
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleNacSelection(nac.code)}
                            className="accent-indigo-500 rounded cursor-pointer"
                          />
                          <span className="font-mono text-[10px] text-indigo-400">{nac.code}</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setFocusedCode(focusedCode === nac.code ? null : nac.code)}
                          className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 hover:bg-indigo-600 hover:text-white text-slate-400 border border-slate-800 cursor-pointer"
                        >
                          Trace Links
                        </button>
                      </div>
                      <div className="font-semibold text-[11px] text-slate-200 leading-snug">{nac.title}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 2: FOCUSED 5-STEP SCAT DOMINO BUILDER
         ===================================================================== */}
      {mode === 'wizard' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left 8 Cols: Active Step Content */}
          <div className="lg:col-span-8 space-y-5">
            {/* Inline Coaching Callout Banner */}
            <div className="bg-indigo-950/25 border border-indigo-500/30 rounded-2xl p-4 flex items-start space-x-3">
              <div className="p-2 bg-indigo-500/15 text-indigo-400 rounded-xl border border-indigo-500/30 shrink-0 mt-0.5">
                <Lightbulb className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-mono font-black uppercase text-indigo-400">{coach.badge}</span>
                  <span className="text-slate-600">·</span>
                  <span className="text-xs font-bold text-white">{coach.title}</span>
                </div>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">{coach.tip}</p>
              </div>
            </div>

            {/* STEP 1: LOSS / EVENT DESCRIPTION */}
            {step === 1 && (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5">
                <div>
                  <h3 className="text-lg font-bold text-white">1. Define the Incident & Loss Potential</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Record the factual event details before tracing backward through the SCAT dominoes.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Incident / Investigation Title *
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Boiler Blowdown Steam Scald During Valve Descaling"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-200 text-sm px-4 py-2.5 rounded-xl outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Incident Date
                    </label>
                    <input
                      type="date"
                      value={incidentDate}
                      onChange={(e) => setIncidentDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-200 text-sm px-4 py-2.5 rounded-xl outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Facility / Unit Location
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Utility Block C — Boiler #2"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-200 text-sm px-4 py-2.5 rounded-xl outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Lead Investigator
                    </label>
                    <input
                      type="text"
                      value={investigator}
                      onChange={(e) => setInvestigator(e.target.value)}
                      placeholder="e.g. M. Frisbie (Lead RCA Specialist)"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-200 text-sm px-4 py-2.5 rounded-xl outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Investigation Status
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as ScatInvestigation['status'])}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-sm px-4 py-2.5 rounded-xl outline-none"
                    >
                      <option value="Draft">Draft</option>
                      <option value="In Review">In Review</option>
                      <option value="Completed / Verified">Completed / Verified</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Primary Loss Category
                    </label>
                    <select
                      value={lossCategory}
                      onChange={(e) => setLossCategory(e.target.value as LossCategory)}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-sm px-4 py-2.5 rounded-xl outline-none"
                    >
                      <option value="Personal Injury / Illness">Personal Injury / Illness</option>
                      <option value="Property / Equipment Damage">Property / Equipment Damage</option>
                      <option value="Process / Production Loss">Process / Production Loss</option>
                      <option value="Environmental Release">Environmental Release</option>
                      <option value="High-Potential Near Miss">High-Potential Near Miss</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Worst-Case Severity Potential
                    </label>
                    <select
                      value={severityPotential}
                      onChange={(e) => setSeverityPotential(e.target.value as SeverityPotential)}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-sm px-4 py-2.5 rounded-xl outline-none"
                    >
                      <option value="Minor">Minor</option>
                      <option value="Moderate">Moderate</option>
                      <option value="Serious">Serious</option>
                      <option value="Major / Catastrophic">Major / Catastrophic</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Linked Barrier Sandbox Scenario (Optional)
                    </label>
                    <select
                      value={processId}
                      onChange={(e) => setProcessId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-sm px-4 py-2.5 rounded-xl outline-none"
                    >
                      <option value="">-- Not linked to a specific Barrier Sandbox scenario --</option>
                      {processes.map(p => (
                        <option key={p.process_id} value={p.process_id}>
                          {p.process_name} ({p.location})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Factual Event Narrative (What happened, sequence of events, energy release)
                    </label>
                    <textarea
                      rows={4}
                      value={eventDescription}
                      onChange={(e) => setEventDescription(e.target.value)}
                      placeholder="Describe the exact sequence of events leading up to the energy transfer / contact..."
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-200 text-sm p-4 rounded-xl outline-none resize-none leading-relaxed"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: CONTACT / ENERGY TRANSFER */}
            {step === 2 && (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5">
                <div>
                  <h3 className="text-lg font-bold text-white">2. Select Contact / Energy Transfer Types (EC)</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Click the energy transfer mechanism(s) involved. Your selection automatically filters Domino 3 to the most relevant Immediate Causes.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {SCAT_CONTACTS.map(ec => {
                    const selected = contactCodes.includes(ec.code);
                    return (
                      <button
                        key={ec.code}
                        type="button"
                        onClick={() => toggleContact(ec.code)}
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                          selected
                            ? 'bg-orange-950/25 border-orange-500/80 ring-1 ring-orange-500/30 shadow-md'
                            : 'bg-slate-950 border-slate-800/80 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="px-2 py-0.5 text-[10px] font-mono font-black rounded bg-orange-500/15 text-orange-400 border border-orange-500/30">
                            {ec.code}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-900 text-slate-300 border border-slate-800">
                            {ec.energyCategory} Energy
                          </span>
                        </div>
                        <div className="text-sm font-bold text-white">{ec.title}</div>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">{ec.description}</p>
                        <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-500">
                          <span>Unlocks {ec.linkedImmediateCodes.length} Immediate Causes in Step 3</span>
                          {selected && <span className="text-orange-400 font-bold">✓ Active</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 3: IMMEDIATE / DIRECT CAUSES */}
            {step === 3 && (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-white">3. Immediate Causes: Acts (SA) & Conditions (SC)</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {filterByCrossRef && recommendedImmediateCodes.size > 0
                        ? `Showing the ${recommendedImmediateCodes.size} Immediate Causes linked from your Step 2 Contact selection.`
                        : 'Showing all 18 SCAT Immediate Causes.'}
                    </p>
                  </div>

                  {recommendedImmediateCodes.size > 0 && (
                    <button
                      type="button"
                      onClick={() => setFilterByCrossRef(!filterByCrossRef)}
                      className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl border text-xs font-bold shrink-0 cursor-pointer ${
                        filterByCrossRef
                          ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      <Filter className="w-3.5 h-3.5" />
                      <span>
                        {filterByCrossRef
                          ? `Show All 18 Items (${18 - recommendedImmediateCodes.size} hidden)`
                          : `Show Only ${recommendedImmediateCodes.size} Linked Items`}
                      </span>
                    </button>
                  )}
                </div>

                {contactCodes.length === 0 && (
                  <div className="p-3.5 rounded-2xl bg-amber-950/20 border border-amber-500/30 text-xs text-amber-200 flex items-center justify-between">
                    <span>No Contact Type selected in Domino 2 yet — showing all Immediate Causes.</span>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 rounded-lg font-bold text-amber-300 cursor-pointer shrink-0 ml-2"
                    >
                      Go to Domino 2
                    </button>
                  </div>
                )}

                {(['Substandard Act', 'Substandard Condition'] as const).map(cat => {
                  const list = SCAT_IMMEDIATE_CAUSES.filter(ic => {
                    if (ic.category !== cat) return false;
                    if (filterByCrossRef && recommendedImmediateCodes.size > 0) {
                      return recommendedImmediateCodes.has(ic.code) || immediateCauseCodes.includes(ic.code);
                    }
                    return true;
                  });

                  return (
                    <div key={cat} className="space-y-3">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-300 border-b border-slate-800 pb-2">
                        {cat}s ({list.length})
                      </h4>
                      <div className="space-y-2.5">
                        {list.map(ic => {
                          const selected = immediateCauseCodes.includes(ic.code);
                          const upstream = getUpstreamContactsForImmediate(ic.code);
                          return (
                            <div
                              key={ic.code}
                              className={`p-4 rounded-2xl border transition-all ${
                                selected
                                  ? 'bg-amber-950/20 border-amber-500/70'
                                  : upstream.length > 0
                                    ? 'bg-slate-950 border-amber-500/30'
                                    : 'bg-slate-950 border-slate-800/80'
                              }`}
                            >
                              <label className="flex items-start space-x-3 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={selected}
                                  onChange={() => toggleImmediate(ic.code)}
                                  className="mt-1 accent-amber-500 cursor-pointer"
                                />
                                <div className="flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-xs font-black text-amber-400">{ic.code}</span>
                                    <span className="text-sm font-bold text-white">{ic.title}</span>
                                    {upstream.length > 0 && (
                                      <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                        Linked from {upstream.join(', ')}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-slate-400 mt-1">{ic.description}</p>
                                </div>
                              </label>

                              {selected && (
                                <div className="mt-3 pl-6">
                                  <input
                                    type="text"
                                    value={immediateNotes[ic.code] || ''}
                                    onChange={(e) =>
                                      setImmediateNotes(prev => ({ ...prev, [ic.code]: e.target.value }))
                                    }
                                    placeholder={`Optional field evidence note for ${ic.code}...`}
                                    className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 text-slate-200 text-xs px-3.5 py-2 rounded-xl outline-none"
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* STEP 4: BASIC / UNDERLYING CAUSES */}
            {step === 4 && (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-white">4. Basic Causes: Personal (PF) & Job/System Factors (JF)</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {filterByCrossRef && recommendedBasicCodes.size > 0
                        ? `Showing the ${recommendedBasicCodes.size} Basic Causes linked from your Step 3 Immediate Causes.`
                        : 'Showing all 15 SCAT Basic Causes.'}
                    </p>
                  </div>

                  {recommendedBasicCodes.size > 0 && (
                    <button
                      type="button"
                      onClick={() => setFilterByCrossRef(!filterByCrossRef)}
                      className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl border text-xs font-bold shrink-0 cursor-pointer ${
                        filterByCrossRef
                          ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      <Filter className="w-3.5 h-3.5" />
                      <span>
                        {filterByCrossRef
                          ? `Show All 15 Items (${15 - recommendedBasicCodes.size} hidden)`
                          : `Show Only ${recommendedBasicCodes.size} Linked Items`}
                      </span>
                    </button>
                  )}
                </div>

                {(['Job / System Factor', 'Personal Factor'] as const).map(cat => {
                  const list = SCAT_BASIC_CAUSES.filter(bc => {
                    if (bc.category !== cat) return false;
                    if (filterByCrossRef && recommendedBasicCodes.size > 0) {
                      return recommendedBasicCodes.has(bc.code) || basicCauseCodes.includes(bc.code);
                    }
                    return true;
                  });

                  return (
                    <div key={cat} className="space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
                          {cat}s ({list.length})
                        </h4>
                        {cat === 'Job / System Factor' && (
                          <span className="text-[10px] font-bold text-cyan-400">
                            ★ Primary Systemic Root Causes
                          </span>
                        )}
                      </div>
                      <div className="space-y-2.5">
                        {list.map(bc => {
                          const selected = basicCauseCodes.includes(bc.code);
                          const upstream = getUpstreamImmediateForBasic(bc.code);
                          const showExamples = Boolean(expandedBasicDetails[bc.code]) || selected;
                          return (
                            <div
                              key={bc.code}
                              className={`p-4 rounded-2xl border transition-all ${
                                selected
                                  ? 'bg-cyan-950/20 border-cyan-500/70'
                                  : upstream.length > 0
                                    ? 'bg-slate-950 border-cyan-500/30'
                                    : 'bg-slate-950 border-slate-800/80'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <label className="flex items-start space-x-3 cursor-pointer flex-1">
                                  <input
                                    type="checkbox"
                                    checked={selected}
                                    onChange={() => toggleBasic(bc.code)}
                                    className="mt-1 accent-cyan-500 cursor-pointer"
                                  />
                                  <div className="flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-mono text-xs font-black text-cyan-400">{bc.code}</span>
                                      <span className="text-sm font-bold text-white">{bc.title}</span>
                                      {upstream.length > 0 && (
                                        <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                                          Linked from {upstream.join(', ')}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-400 mt-1">{bc.description}</p>
                                  </div>
                                </label>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedBasicDetails(prev => ({ ...prev, [bc.code]: !prev[bc.code] }))
                                  }
                                  className="text-[10px] font-semibold text-slate-400 hover:text-white flex items-center space-x-1 px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 shrink-0 cursor-pointer"
                                >
                                  <span>Examples</span>
                                  {showExamples ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                </button>
                              </div>

                              {showExamples && (
                                <ul className="mt-2.5 pl-6 space-y-1 text-[11px] text-slate-400 list-disc list-inside border-t border-slate-800/60 pt-2">
                                  {bc.subItems.map((sub, idx) => (
                                    <li key={idx}>{sub}</li>
                                  ))}
                                </ul>
                              )}

                              {selected && (
                                <div className="mt-3 pl-6">
                                  <input
                                    type="text"
                                    value={basicNotes[bc.code] || ''}
                                    onChange={(e) =>
                                      setBasicNotes(prev => ({ ...prev, [bc.code]: e.target.value }))
                                    }
                                    placeholder={`Optional root cause verification note for ${bc.code}...`}
                                    className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-200 text-xs px-3.5 py-2 rounded-xl outline-none"
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* STEP 5: LACK OF CONTROL / MANAGEMENT SYSTEM NEEDS (NAC & P/S/C) */}
            {step === 5 && (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      5. Management System Controls (NAC) & P/S/C Actions
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {filterByCrossRef && recommendedNacCodes.size > 0
                        ? `Showing the ${recommendedNacCodes.size} Management System Controls linked from your Step 4 Basic Causes.`
                        : 'Showing all 12 SCAT Management System Elements.'}
                    </p>
                  </div>

                  {recommendedNacCodes.size > 0 && (
                    <button
                      type="button"
                      onClick={() => setFilterByCrossRef(!filterByCrossRef)}
                      className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl border text-xs font-bold shrink-0 cursor-pointer ${
                        filterByCrossRef
                          ? 'bg-indigo-500/15 border-indigo-500/50 text-indigo-300'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      <Filter className="w-3.5 h-3.5" />
                      <span>
                        {filterByCrossRef
                          ? `Show All 12 Items (${12 - recommendedNacCodes.size} hidden)`
                          : `Show Only ${recommendedNacCodes.size} Linked Items`}
                      </span>
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {SCAT_NAC_ITEMS.filter(nac => {
                    if (filterByCrossRef && recommendedNacCodes.size > 0) {
                      return recommendedNacCodes.has(nac.code) || controlNeeds.some(c => c.nacCode === nac.code);
                    }
                    return true;
                  }).map(nac => {
                    const selection = controlNeeds.find(c => c.nacCode === nac.code);
                    const selected = Boolean(selection);
                    const upstream = getUpstreamBasicForNac(nac.code);

                    return (
                      <div
                        key={nac.code}
                        className={`p-4 rounded-2xl border transition-all ${
                          selected
                            ? 'bg-indigo-950/25 border-indigo-500/70'
                            : upstream.length > 0
                              ? 'bg-slate-950 border-indigo-500/35'
                              : 'bg-slate-950 border-slate-800/80'
                        }`}
                      >
                        <label className="flex items-start space-x-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleNacSelection(nac.code)}
                            className="mt-1 accent-indigo-500 cursor-pointer"
                          />
                          <div className="flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-black text-indigo-400">{nac.code}</span>
                              <span className="text-sm font-bold text-white">{nac.title}</span>
                              {upstream.length > 0 && (
                                <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                                  Linked from {upstream.join(', ')}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-400 mt-1">{nac.description}</p>
                          </div>
                        </label>

                        {selected && selection && (
                          <div className="mt-4 pl-6 space-y-4 border-t border-slate-800/80 pt-4">
                            {/* P / S / C Checkboxes */}
                            <div>
                              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                                Classify Control Failure Depth (P / S / C):
                              </span>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                                {[
                                  { code: 'P' as ControlFailureLevel, label: 'P — Inadequate Program', desc: nac.pDesc },
                                  { code: 'S' as ControlFailureLevel, label: 'S — Inadequate Standards', desc: nac.sDesc },
                                  { code: 'C' as ControlFailureLevel, label: 'C — Inadequate Compliance', desc: nac.cDesc }
                                ].map(psc => {
                                  const active = selection.failures.includes(psc.code);
                                  return (
                                    <button
                                      key={psc.code}
                                      type="button"
                                      onClick={() => togglePSC(nac.code, psc.code)}
                                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                        active
                                          ? 'bg-indigo-600/20 border-indigo-400 text-white'
                                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                      }`}
                                    >
                                      <div className="font-bold text-xs text-indigo-300">{psc.label}</div>
                                      <div className="text-[10px] text-slate-400 mt-1 leading-snug">{psc.desc}</div>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* CAPA Details */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="sm:col-span-2">
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                                  Systemic Corrective / Preventive Action (CAPA)
                                </label>
                                <textarea
                                  rows={2}
                                  value={selection.correctiveAction}
                                  onChange={(e) => updateControlField(nac.code, 'correctiveAction', e.target.value)}
                                  placeholder="Specify how the Program (P), Standard (S), or Compliance audit (C) will be strengthened..."
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 text-slate-200 text-xs p-3 rounded-xl outline-none resize-none"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                                  Action Owner / Department
                                </label>
                                <input
                                  type="text"
                                  value={selection.owner}
                                  onChange={(e) => updateControlField(nac.code, 'owner', e.target.value)}
                                  className="w-full bg-slate-900 border border-slate-800 text-slate-200 text-xs px-3 py-2 rounded-xl outline-none"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                                  Target Completion Date
                                </label>
                                <input
                                  type="date"
                                  value={selection.dueDate}
                                  onChange={(e) => updateControlField(nac.code, 'dueDate', e.target.value)}
                                  className="w-full bg-slate-900 border border-slate-800 text-slate-200 text-xs px-3 py-2 rounded-xl outline-none"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stepper Footer Navigation */}
            <div className="flex items-center justify-between pt-2">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((step - 1) as WizardStep)}
                  className="flex items-center space-x-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous Domino</span>
                </button>
              ) : (
                <div />
              )}

              {step < 5 ? (
                <button
                  type="button"
                  onClick={() => setStep((step + 1) as WizardStep)}
                  className="flex items-center space-x-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer"
                >
                  <span>Next Domino Step</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handlePublishToCaseLab}
                    className="flex items-center space-x-1.5 px-4 py-3 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold rounded-xl cursor-pointer"
                    title="Convert this investigation into an interactive Academy Case Lab"
                  >
                    <GraduationCap className="w-4 h-4 text-amber-400" />
                    <span>Publish as Academy Case Lab</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSave(true)}
                    disabled={saving}
                    className="flex items-center space-x-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Complete & View in Records Hub</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right 4 Cols: Live SCAT Diagnostic Quality & Coach */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5 sticky top-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 block">
                    Live RCA Quality Coach
                  </span>
                  <h4 className="text-base font-bold text-white">Systemic Rigor Score</h4>
                </div>
                <div className="text-right">
                  <span className={`text-2xl font-black font-mono ${
                    diagnostic.rigorScore >= 85
                      ? 'text-emerald-400'
                      : diagnostic.rigorScore >= 55
                        ? 'text-amber-400'
                        : 'text-rose-400'
                  }`}>
                    {diagnostic.rigorScore}%
                  </span>
                  <span className="text-[9px] text-slate-500 block font-bold uppercase">
                    {diagnostic.gradeLabel}
                  </span>
                </div>
              </div>

              {/* Warnings / Blame-Trap Detector */}
              {diagnostic.warnings.length > 0 && (
                <div className="space-y-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Coaching Prompts & Blame-Trap Checks
                  </span>
                  {diagnostic.warnings.map((w, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border text-xs ${
                        w.severity === 'critical'
                          ? 'bg-rose-950/30 border-rose-500/40 text-rose-200'
                          : w.severity === 'warning'
                            ? 'bg-amber-950/30 border-amber-500/40 text-amber-200'
                            : 'bg-indigo-950/30 border-indigo-500/40 text-indigo-200'
                      }`}
                    >
                      <div className="font-bold flex items-center space-x-1.5 mb-1">
                        {w.severity === 'info' ? (
                          <Info className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{w.title}</span>
                      </div>
                      <p className="text-[11px] opacity-90 leading-relaxed">{w.detail}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Verified Strengths */}
              {diagnostic.strengths.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
                    Verified Investigation Strengths
                  </span>
                  {diagnostic.strengths.map((s, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-emerald-950/20 border border-emerald-500/30 rounded-xl text-[11px] text-emerald-300 flex items-start space-x-2"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
