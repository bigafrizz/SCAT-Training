import React, { useState, useEffect, useRef } from 'react';
import {
  SCAT_CONTACTS,
  SCAT_IMMEDIATE_CAUSES,
  SCAT_BASIC_CAUSES,
  SCAT_NAC_ITEMS
} from '../scatData';
import type {
  ControlFailureLevel,
  LossCategory,
  SeverityPotential,
  ScatTrainingScenario
} from '../types';
import { db } from '../supabase';
import { useAppNavigation } from '../Navigation';
import {
  GraduationCap,
  CheckCircle2,
  XCircle,
  AlertCircle,
  FileSearch,
  Award,
  RotateCcw,
  ArrowUpRight,
  Eye,
  Lightbulb,
  BookOpen,
  Filter,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Lock,
  Unlock,
  Plus,
  Edit3,
  Trash2,
  Download,
  Upload,
  X,
  Save,
  Sparkles
} from 'lucide-react';

type StudioStep = 1 | 2 | 3;

export const ScatTraining: React.FC = () => {
  const { detailId, navigate } = useAppNavigation();
  const [scenarios, setScenarios] = useState<ScatTrainingScenario[]>(() => db.fetchTrainingScenarios());
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(() => {
    const initial = db.fetchTrainingScenarios();
    return initial[0]?.scenario_id || 'train-01';
  });
  const [showHints, setShowHints] = useState<boolean>(false);
  const [evaluated, setEvaluated] = useState<boolean>(false);
  const [showPrimer, setShowPrimer] = useState<boolean>(true);
  const [smartFilter, setSmartFilter] = useState<boolean>(true);

  // Instructor / Classroom Projector Mode toggle
  const [instructorMode, setInstructorMode] = useState<boolean>(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const packInputRef = useRef<HTMLInputElement | null>(null);

  // Trainee selections
  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);
  const [selectedImmediate, setSelectedImmediate] = useState<string[]>([]);
  const [selectedBasic, setSelectedBasic] = useState<string[]>([]);
  const [selectedNacs, setSelectedNacs] = useState<Record<string, ControlFailureLevel[]>>({});

  // ============================================================================
  // CUSTOM SCENARIO STUDIO MODAL STATE
  // ============================================================================
  const [studioOpen, setStudioOpen] = useState<boolean>(false);
  const [studioStep, setStudioStep] = useState<StudioStep>(1);
  const [editingScenarioId, setEditingScenarioId] = useState<string | undefined>(undefined);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDifficulty, setDraftDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [draftIndustry, setDraftIndustry] = useState('Site / Facility Operations');
  const [draftLocation, setDraftLocation] = useState('');
  const [draftAuthor, setDraftAuthor] = useState('');
  const [draftLossCategory, setDraftLossCategory] = useState<LossCategory>('High-Potential Near Miss');
  const [draftSeverity, setDraftSeverity] = useState<SeverityPotential>('Serious');
  const [draftNarrative, setDraftNarrative] = useState('');
  const [draftClues, setDraftClues] = useState<ScatTrainingScenario['evidenceClues']>([
    { category: 'Scene Observation', text: '', hintDomino: 'Immediate Cause' }
  ]);
  const [draftContacts, setDraftContacts] = useState<string[]>([]);
  const [draftImmediate, setDraftImmediate] = useState<string[]>([]);
  const [draftBasic, setDraftBasic] = useState<string[]>([]);
  const [draftNacs, setDraftNacs] = useState<Record<string, ControlFailureLevel[]>>({});
  const [draftDebrief, setDraftDebrief] = useState('');

  const showToast = (msg: string) => {
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg(null), 3500);
  };

  const refreshScenarios = (selectId?: string) => {
    const list = db.fetchTrainingScenarios();
    setScenarios(list);
    if (selectId && list.some(s => s.scenario_id === selectId)) {
      setSelectedScenarioId(selectId);
    } else if (!list.some(s => s.scenario_id === selectedScenarioId) && list.length > 0) {
      setSelectedScenarioId(list[0].scenario_id);
    }
  };

  const openStudioWithScenario = (sc: ScatTrainingScenario) => {
    setEditingScenarioId(sc.scenario_id);
    setDraftTitle(sc.title);
    setDraftDifficulty(sc.difficulty);
    setDraftIndustry(sc.industry);
    setDraftLocation(sc.location);
    setDraftAuthor(sc.author || 'EHS / PSM Team');
    setDraftLossCategory(sc.loss_category);
    setDraftSeverity(sc.severity_potential);
    setDraftNarrative(sc.narrative);
    setDraftClues(
      sc.evidenceClues.length > 0
        ? sc.evidenceClues.map(c => ({ ...c }))
        : [{ category: 'Scene Observation', text: '', hintDomino: 'Immediate Cause' }]
    );
    setDraftContacts([...sc.expectedContactCodes]);
    setDraftImmediate([...sc.expectedImmediateCodes]);
    setDraftBasic([...sc.expectedBasicCodes]);
    const nacMap: Record<string, ControlFailureLevel[]> = {};
    sc.expectedNacCodes.forEach(n => {
      nacMap[n.nacCode] = [...n.expectedPSC];
    });
    setDraftNacs(nacMap);
    setDraftDebrief(sc.debriefExplanation);
    setStudioStep(1);
    setStudioOpen(true);
    setInstructorMode(true);
  };

  const openBlankStudio = () => {
    setEditingScenarioId(undefined);
    setDraftTitle('');
    setDraftDifficulty('Intermediate');
    setDraftIndustry('Site / Process Operations');
    setDraftLocation('');
    setDraftAuthor('EHS / PSM Engineer');
    setDraftLossCategory('High-Potential Near Miss');
    setDraftSeverity('Serious');
    setDraftNarrative('');
    setDraftClues([
      { category: 'Scene Observation', text: '', hintDomino: 'Immediate Cause' },
      { category: 'Witness Interview', text: '', hintDomino: 'Basic Cause' },
      { category: 'Maintenance / Document Log', text: '', hintDomino: 'Basic Cause' },
      { category: 'Management Audit', text: '', hintDomino: 'Lack of Control' }
    ]);
    setDraftContacts([]);
    setDraftImmediate([]);
    setDraftBasic([]);
    setDraftNacs({});
    setDraftDebrief('');
    setStudioStep(1);
    setStudioOpen(true);
  };

  // Handle incoming #scat-training/{id} or #scat-training/edit:{id} deep-link
  useEffect(() => {
    const list = db.fetchTrainingScenarios();
    setScenarios(list);
    if (!detailId) return;

    if (detailId.startsWith('edit:')) {
      const targetId = detailId.replace('edit:', '');
      const found = list.find(s => s.scenario_id === targetId);
      if (found) {
        setSelectedScenarioId(found.scenario_id);
        openStudioWithScenario(found);
      }
      navigate('scat-training', targetId);
    } else {
      const found = list.find(s => s.scenario_id === detailId);
      if (found) {
        setSelectedScenarioId(found.scenario_id);
      }
    }
  }, [detailId]);

  const scenario: ScatTrainingScenario =
    scenarios.find(s => s.scenario_id === selectedScenarioId) || scenarios[0];

  const handleSelectScenario = (id: string) => {
    setSelectedScenarioId(id);
    setSelectedContacts([]);
    setSelectedImmediate([]);
    setSelectedBasic([]);
    setSelectedNacs({});
    setEvaluated(false);
    setShowHints(false);
  };

  const toggleItem = (setList: React.Dispatch<React.SetStateAction<string[]>>, code: string) => {
    setList(prev => (prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]));
  };

  const toggleNac = (nacCode: string) => {
    setSelectedNacs(prev => {
      const next = { ...prev };
      if (next[nacCode]) {
        delete next[nacCode];
      } else {
        next[nacCode] = ['C'];
      }
      return next;
    });
  };

  const toggleNacPSC = (nacCode: string, level: ControlFailureLevel) => {
    setSelectedNacs(prev => {
      const current = prev[nacCode] || [];
      const has = current.includes(level);
      return {
        ...prev,
        [nacCode]: has ? current.filter(l => l !== level) : [...current, level]
      };
    });
  };

  // Studio answer-key helpers
  const toggleDraftNac = (nacCode: string) => {
    setDraftNacs(prev => {
      const next = { ...prev };
      if (next[nacCode]) {
        delete next[nacCode];
      } else {
        next[nacCode] = ['S'];
      }
      return next;
    });
  };

  const toggleDraftNacPSC = (nacCode: string, level: ControlFailureLevel) => {
    setDraftNacs(prev => {
      const current = prev[nacCode] || [];
      const has = current.includes(level);
      const updated = has ? current.filter(l => l !== level) : [...current, level];
      return {
        ...prev,
        [nacCode]: updated.length > 0 ? updated : ['S']
      };
    });
  };

  const handleSaveCustomScenario = () => {
    if (!draftTitle.trim() || !draftNarrative.trim()) {
      alert('Please enter a Scenario Title and Incident Narrative in Step 1.');
      setStudioStep(1);
      return;
    }
    const validClues = draftClues.filter(c => c.text.trim().length > 0);
    if (validClues.length === 0) {
      alert('Please add at least one Field Evidence Clue in Step 2.');
      setStudioStep(2);
      return;
    }
    if (draftContacts.length === 0 || draftImmediate.length === 0 || draftBasic.length === 0) {
      alert('Please select at least 1 expected item for Contact (EC), Immediate Cause (SA/SC), and Basic Cause (PF/JF) in Step 3.');
      setStudioStep(3);
      return;
    }

    const saved = db.saveCustomScenario({
      scenario_id: editingScenarioId,
      title: draftTitle.trim(),
      difficulty: draftDifficulty,
      industry: draftIndustry.trim() || 'Site Operations',
      location: draftLocation.trim() || 'Facility Unit',
      loss_category: draftLossCategory,
      severity_potential: draftSeverity,
      summary: draftNarrative.trim().slice(0, 180),
      narrative: draftNarrative.trim(),
      evidenceClues: validClues,
      expectedContactCodes: draftContacts,
      expectedImmediateCodes: draftImmediate,
      expectedBasicCodes: draftBasic,
      expectedNacCodes: Object.entries(draftNacs).map(([nacCode, expectedPSC]) => ({
        nacCode,
        expectedPSC
      })),
      debriefExplanation:
        draftDebrief.trim() ||
        'Review how the physical conditions and job/system factors combined to cause the contact event, and verify P/S/C controls.',
      author: draftAuthor.trim() || 'EHS / PSM Team',
      isCustom: true
    });

    setStudioOpen(false);
    refreshScenarios(saved.scenario_id);
    handleSelectScenario(saved.scenario_id);
    showToast(`Saved custom Case Lab "${saved.title}".`);
  };

  const handleDeleteCurrentScenario = () => {
    if (!scenario.isCustom) return;
    if (!confirm(`Delete custom Case Lab "${scenario.title}"?`)) return;
    db.deleteCustomScenario(scenario.scenario_id);
    refreshScenarios();
    showToast('Deleted custom Case Lab.');
  };

  const handleExportCurrentCasePack = () => {
    const json = db.exportScenarioPack(scenario);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = scenario.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 35);
    a.href = url;
    a.download = `${slug || 'case-lab'}.scat-case.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported "${scenario.title}" Case Pack (.json).`);
  };

  const handleImportCasePackFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = String(ev.target?.result || '');
        const imported = db.importScenarioPack(text);
        if (imported.length > 0) {
          refreshScenarios(imported[0].scenario_id);
          handleSelectScenario(imported[0].scenario_id);
          showToast(`Imported ${imported.length} custom Case Lab(s).`);
        }
      } catch (err) {
        alert('Could not import Case Pack JSON. Please verify the file format.');
        console.error(err);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Cross-referenced recommendations based on trainee selections
  const recommendedImmediateCodes = new Set(
    SCAT_CONTACTS.filter(c => selectedContacts.includes(c.code)).flatMap(c => c.linkedImmediateCodes)
  );

  const recommendedBasicCodes = new Set(
    SCAT_IMMEDIATE_CAUSES.filter(ic => selectedImmediate.includes(ic.code)).flatMap(ic => ic.linkedBasicCodes)
  );

  const recommendedNacCodes = new Set(
    SCAT_BASIC_CAUSES.filter(bc => selectedBasic.includes(bc.code)).flatMap(bc => bc.linkedNacCodes)
  );

  // Studio answer-key cross-references
  const studioRecImmediate = new Set(
    SCAT_CONTACTS.filter(c => draftContacts.includes(c.code)).flatMap(c => c.linkedImmediateCodes)
  );
  const studioRecBasic = new Set(
    SCAT_IMMEDIATE_CAUSES.filter(ic => draftImmediate.includes(ic.code)).flatMap(ic => ic.linkedBasicCodes)
  );
  const studioRecNac = new Set(
    SCAT_BASIC_CAUSES.filter(bc => draftBasic.includes(bc.code)).flatMap(bc => bc.linkedNacCodes)
  );

  // Compute Grading Breakdown (including P/S/C failure level accuracy)
  const computeScore = () => {
    const scoreSet = (chosen: string[], expected: string[]) => {
      const hits = chosen.filter(c => expected.includes(c)).length;
      const falsePositives = chosen.filter(c => !expected.includes(c)).length;
      const raw = expected.length > 0 ? (hits / expected.length) * 100 : 100;
      const penalty = falsePositives * 10;
      return Math.max(0, Math.min(100, Math.round(raw - penalty)));
    };

    const contactScore = scoreSet(selectedContacts, scenario.expectedContactCodes);
    const immediateScore = scoreSet(selectedImmediate, scenario.expectedImmediateCodes);
    const basicScore = scoreSet(selectedBasic, scenario.expectedBasicCodes);

    const expectedNacList = scenario.expectedNacCodes.map(n => n.nacCode);
    const chosenNacList = Object.keys(selectedNacs);
    const nacSelectionScore = scoreSet(chosenNacList, expectedNacList);

    let pscMatches = 0;
    let pscTotal = 0;
    scenario.expectedNacCodes.forEach(exp => {
      const userPsc = selectedNacs[exp.nacCode];
      if (userPsc) {
        pscTotal += exp.expectedPSC.length;
        exp.expectedPSC.forEach(lvl => {
          if (userPsc.includes(lvl)) pscMatches++;
        });
      }
    });
    const pscAccuracy = pscTotal > 0 ? Math.round((pscMatches / pscTotal) * 100) : 0;
    const nacScore = chosenNacList.length > 0 ? Math.round(nacSelectionScore * 0.7 + pscAccuracy * 0.3) : 0;

    const total = Math.round(
      contactScore * 0.15 + immediateScore * 0.25 + basicScore * 0.35 + nacScore * 0.25
    );

    return { contactScore, immediateScore, basicScore, nacScore, total };
  };

  const grade = computeScore();

  const handleLoadSolution = () => {
    setSelectedContacts([...scenario.expectedContactCodes]);
    setSelectedImmediate([...scenario.expectedImmediateCodes]);
    setSelectedBasic([...scenario.expectedBasicCodes]);
    const nacMap: Record<string, ControlFailureLevel[]> = {};
    scenario.expectedNacCodes.forEach(n => {
      nacMap[n.nacCode] = [...n.expectedPSC];
    });
    setSelectedNacs(nacMap);
    setEvaluated(true);
  };

  const handleCloneToLiveInvestigator = async () => {
    const nacEntries = Object.entries(selectedNacs);
    const controlNeeds =
      nacEntries.length > 0
        ? nacEntries.map(([nacCode, failures]) => ({
            nacCode,
            failures,
            correctiveAction: 'Derived from SCAT training case study analysis.',
            owner: 'Area Superintendent',
            dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
          }))
        : scenario.expectedNacCodes.map(n => ({
            nacCode: n.nacCode,
            failures: [...n.expectedPSC],
            correctiveAction: 'Derived from SCAT training case study reference solution.',
            owner: 'Area Superintendent',
            dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
          }));

    const created = await db.saveScatInvestigation({
      title: `[Training Case] ${scenario.title}`,
      incident_date: new Date().toISOString().split('T')[0],
      location: scenario.location,
      investigator: 'Trainee Investigator',
      loss_category: scenario.loss_category,
      severity_potential: scenario.severity_potential,
      event_description: scenario.narrative,
      contact_codes: selectedContacts.length > 0 ? selectedContacts : scenario.expectedContactCodes,
      immediate_cause_codes: selectedImmediate.length > 0 ? selectedImmediate : scenario.expectedImmediateCodes,
      immediate_notes: {},
      basic_cause_codes: selectedBasic.length > 0 ? selectedBasic : scenario.expectedBasicCodes,
      basic_notes: {},
      control_needs: controlNeeds,
      status: 'In Review'
    });
    navigate('scat-wizard', created.investigation_id);
  };

  const filteredImmediate = SCAT_IMMEDIATE_CAUSES.filter(ic => {
    if (!smartFilter || selectedContacts.length === 0) return true;
    return (
      recommendedImmediateCodes.has(ic.code) ||
      selectedImmediate.includes(ic.code) ||
      (evaluated && scenario.expectedImmediateCodes.includes(ic.code))
    );
  });

  const filteredBasic = SCAT_BASIC_CAUSES.filter(bc => {
    if (!smartFilter || selectedImmediate.length === 0) return true;
    return (
      recommendedBasicCodes.has(bc.code) ||
      selectedBasic.includes(bc.code) ||
      (evaluated && scenario.expectedBasicCodes.includes(bc.code))
    );
  });

  const filteredNacs = SCAT_NAC_ITEMS.filter(nac => {
    if (!smartFilter || selectedBasic.length === 0) return true;
    return (
      recommendedNacCodes.has(nac.code) ||
      Boolean(selectedNacs[nac.code]) ||
      (evaluated && scenario.expectedNacCodes.some(e => e.nacCode === nac.code))
    );
  });

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between pb-5 mb-5 border-b border-slate-900 gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <span className="px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30">
              Module 1 — Interactive Training & Case Labs
            </span>
          </div>
          <h2 className="text-2xl font-extrabold text-white font-heading flex items-center space-x-2.5">
            <GraduationCap className="w-7 h-7 text-amber-400" />
            <span>SCAT & Barrier Analysis Academy</span>
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            Practice on built-in or site-specific Case Labs, or switch on <strong>Instructor Mode</strong> to build and share custom site scenarios.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Instructor / Classroom Lock Toggle */}
          <button
            type="button"
            onClick={() => setInstructorMode(!instructorMode)}
            className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              instructorMode
                ? 'bg-amber-500/15 border-amber-500/50 text-amber-300 shadow-md'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
            }`}
            title="Toggle Instructor / Author controls for classroom projector use or scenario creation"
          >
            {instructorMode ? <Unlock className="w-3.5 h-3.5 text-amber-400" /> : <Lock className="w-3.5 h-3.5" />}
            <span>{instructorMode ? 'Instructor & Author Mode: ON' : 'Trainee Mode (Solutions Locked)'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPrimer(!showPrimer)}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold rounded-xl cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
            <span>{showPrimer ? 'Hide Guide' : 'Show Guide'}</span>
            {showPrimer ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => navigate('scat-wizard')}
            className="flex items-center space-x-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer"
          >
            <span>Open Domino Builder</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {bannerMsg && (
        <div className="mb-5 p-3 bg-emerald-950/50 border border-emerald-500/40 rounded-xl flex items-center space-x-2 text-emerald-300 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{bannerMsg}</span>
        </div>
      )}

      {/* Instructor / Scenario Authoring Toolbar (visible when Instructor Mode is ON) */}
      {instructorMode && (
        <div className="mb-6 bg-amber-950/20 border border-amber-500/35 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center space-x-2.5">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <span className="text-xs font-bold text-white block">
                EHS & PSM Scenario Studio Controls Unlocked
              </span>
              <span className="text-[11px] text-slate-300">
                Create custom site scenarios from scratch, edit existing labs, reveal solutions on a projector, or share portable <code className="text-amber-300">.scat-case.json</code> files.
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openBlankStudio}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold rounded-xl shadow cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Custom Case Lab</span>
            </button>

            <button
              type="button"
              onClick={() => openStudioWithScenario(scenario)}
              className="flex items-center space-x-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold rounded-xl cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-indigo-400" />
              <span>{scenario.isCustom ? 'Edit This Case' : 'Clone & Customize'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCurrentCasePack}
              className="flex items-center space-x-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold rounded-xl cursor-pointer"
              title="Download this Case Lab as a shareable .json file"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export Case Pack</span>
            </button>

            <input
              ref={packInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportCasePackFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => packInputRef.current?.click()}
              className="flex items-center space-x-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold rounded-xl cursor-pointer"
              title="Import a shared .scat-case.json file"
            >
              <Upload className="w-3.5 h-3.5 text-cyan-400" />
              <span>Import Case Pack</span>
            </button>

            {scenario.isCustom && (
              <button
                type="button"
                onClick={handleDeleteCurrentScenario}
                className="p-2 bg-slate-900 hover:bg-rose-950/50 border border-slate-700 text-slate-400 hover:text-rose-400 rounded-xl cursor-pointer"
                title="Delete Custom Case Lab"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Collapsible Interactive Methodology Primer */}
      {showPrimer && (
        <div className="mb-6 bg-slate-900/80 border border-slate-800 rounded-3xl p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-mono font-black uppercase text-indigo-400">
                Quick-Start Concept Guide
              </span>
              <h3 className="text-sm font-bold text-white">
                How SCAT Root Cause Analysis works (Investigate Left-to-Right, Prevent Right-to-Left)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => navigate('simulation')}
              className="text-xs font-bold text-emerald-400 hover:underline flex items-center space-x-1 cursor-pointer self-start md:self-auto"
            >
              <span>Explore Energy & Barriers in Tab 3</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            {[
              {
                step: 'Domino 1: Loss',
                title: 'The Consequence',
                desc: 'Injury, equipment damage, environmental release, or high-potential near-miss.',
                color: 'border-rose-500/30 bg-rose-950/20 text-rose-300'
              },
              {
                step: 'Domino 2: Contact',
                title: 'Energy Transfer (EC)',
                desc: 'The moment a barrier fails and kinetic, electrical, thermal, or chemical energy hits a target.',
                color: 'border-orange-500/30 bg-orange-950/20 text-orange-300'
              },
              {
                step: 'Domino 3: Immediate',
                title: 'Symptoms (SA / SC)',
                desc: 'Observable unsafe acts & physical conditions. Stopping here falls into the "Worker Blame Trap".',
                color: 'border-amber-500/30 bg-amber-950/20 text-amber-300'
              },
              {
                step: 'Domino 4: Basic Causes',
                title: 'Root Factors (PF / JF)',
                desc: 'Why the symptom occurred: Personal factors & Job/System factors (design, maintenance, SOPs).',
                color: 'border-cyan-500/30 bg-cyan-950/20 text-cyan-300'
              },
              {
                step: 'Domino 5: System NAC',
                title: 'Management (P / S / C)',
                desc: 'Fix the management system: Program missing (P), Standard inadequate (S), or Compliance gap (C).',
                color: 'border-indigo-500/30 bg-indigo-950/20 text-indigo-300'
              }
            ].map((dom) => (
              <div key={dom.step} className={`p-3 rounded-2xl border ${dom.color} flex flex-col justify-between`}>
                <div>
                  <span className="text-[9px] font-mono font-black uppercase opacity-80 block">{dom.step}</span>
                  <div className="font-bold text-xs text-white mt-0.5">{dom.title}</div>
                </div>
                <p className="text-[10px] text-slate-300/90 mt-1.5 leading-snug">{dom.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scenario Selector Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap gap-2">
          {scenarios.map(sc => (
            <button
              key={sc.scenario_id}
              onClick={() => handleSelectScenario(sc.scenario_id)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                sc.scenario_id === selectedScenarioId
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {sc.isCustom && (
                <span className="px-1.5 py-0.2 text-[9px] font-mono uppercase rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  Site Custom
                </span>
              )}
              <span>{sc.title.includes(':') ? sc.title.split(':')[0] : sc.title.slice(0, 26)}</span>
              <span className="text-[10px] opacity-80">({sc.difficulty})</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setSmartFilter(!smartFilter)}
          className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer self-start sm:self-auto ${
            smartFilter
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
          }`}
        >
          <Filter className="w-3.5 h-3.5" />
          <span>{smartFilter ? 'Smart Domino Filter: ON (Progressive)' : 'Smart Domino Filter: OFF (Showing All)'}</span>
        </button>
      </div>

      {/* Case Study Dossier & Evidence Clues */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-mono font-bold uppercase text-indigo-400">
                  {scenario.industry} · {scenario.location}
                </span>
                {scenario.author && (
                  <span className="text-[10px] font-mono text-slate-500">· Author: {scenario.author}</span>
                )}
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5">{scenario.title}</h3>
            </div>
            <span className="px-2.5 py-1 text-[10px] font-bold uppercase rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/30">
              {scenario.severity_potential} — {scenario.loss_category}
            </span>
          </div>

          <div className="bg-slate-950 border border-slate-800/80 p-4 rounded-2xl">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
              Incident Sequence Narrative (Domino 1 Context)
            </span>
            <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">{scenario.narrative}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowHints(!showHints)}
              className="flex items-center space-x-1.5 text-xs font-bold text-amber-400 hover:underline cursor-pointer"
            >
              <Lightbulb className="w-4 h-4" />
              <span>{showHints ? 'Hide Domino Clue Hints' : 'Show Domino Clue Hints'}</span>
            </button>

            <div className="flex items-center space-x-2">
              {(instructorMode || evaluated) && (
                <button
                  type="button"
                  onClick={handleLoadSolution}
                  className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Reveal Reference Solution</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleSelectScenario(scenario.scenario_id)}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Lab</span>
              </button>
            </div>
          </div>
        </div>

        {/* Field Evidence Locker */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-3">
          <div className="flex items-center space-x-2">
            <FileSearch className="w-4 h-4 text-amber-400" />
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              Collected Investigation Evidence ({scenario.evidenceClues.length})
            </h4>
          </div>
          <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
            {scenario.evidenceClues.map((clue, idx) => (
              <div key={idx} className="p-3.5 bg-slate-950 border border-slate-800/80 rounded-2xl space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-indigo-400">{clue.category}</span>
                  {showHints && (
                    <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      Maps to: {clue.hintDomino}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{clue.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live 5-Domino Chain Ribbon for the Case Lab */}
      <div className="mb-6 bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          {[
            { label: 'Step A — Domino 2: Contact (EC)', items: selectedContacts, color: 'text-orange-400' },
            { label: 'Step B — Domino 3: Immediate (SA/SC)', items: selectedImmediate, color: 'text-amber-400' },
            { label: 'Step C — Domino 4: Basic Causes (PF/JF)', items: selectedBasic, color: 'text-cyan-400' },
            {
              label: 'Step D — Domino 5: System NAC (P/S/C)',
              items: Object.entries(selectedNacs).map(([k, v]) => `${k}[${v.join('')}]`),
              color: 'text-indigo-400'
            }
          ].map(col => (
            <div key={col.label} className="bg-slate-950 border border-slate-800/80 rounded-xl p-2.5">
              <span className={`text-[10px] font-mono font-bold uppercase block ${col.color}`}>
                {col.label}
              </span>
              <div className="flex flex-wrap gap-1 mt-1.5 min-h-[20px]">
                {col.items.length === 0 ? (
                  <span className="text-[10px] text-slate-600 italic">Select below...</span>
                ) : (
                  col.items.map(code => (
                    <span
                      key={code}
                      className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200"
                    >
                      {code}
                    </span>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Evaluation Scorecard & Debrief (when evaluated) */}
      {evaluated && (
        <div className="mb-6 bg-slate-900 border-2 border-indigo-500/60 rounded-3xl p-6 space-y-5 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-indigo-500/15 text-indigo-400 rounded-2xl border border-indigo-500/30">
                <Award className="w-7 h-7" />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase font-black text-indigo-400">
                  SCAT Training Assessment Result
                </span>
                <h3 className="text-xl font-extrabold text-white">
                  Overall SCAT Diagnostic Score: {grade.total}%
                </h3>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono">
                Contact: <strong className="text-orange-400">{grade.contactScore}%</strong>
              </div>
              <div className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono">
                Immediate: <strong className="text-amber-400">{grade.immediateScore}%</strong>
              </div>
              <div className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono">
                Basic Causes: <strong className="text-cyan-400">{grade.basicScore}%</strong>
              </div>
              <div className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono">
                System NAC + P/S/C: <strong className="text-indigo-400">{grade.nacScore}%</strong>
              </div>

              <button
                type="button"
                onClick={handleCloneToLiveInvestigator}
                className="flex items-center space-x-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                <span>Open in Domino Builder</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block mb-1">
              Lead Investigator Coaching Debrief
            </span>
            <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">{scenario.debriefExplanation}</p>
          </div>
        </div>
      )}

      {/* Interactive 4-Column Trainee Worksheet with Smart Progressive Filtering */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
        {/* Column 1: Contact Types */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <div className="pb-3 mb-3 border-b border-slate-800">
            <span className="text-[10px] font-mono font-black uppercase text-orange-400">Step A — Domino 2</span>
            <h4 className="text-sm font-bold text-white">1. Select Contact Types</h4>
            <p className="text-[10px] text-slate-500 mt-0.5">Unlocks linked Immediate Causes</p>
          </div>
          <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
            {SCAT_CONTACTS.map(ec => {
              const chosen = selectedContacts.includes(ec.code);
              const expected = scenario.expectedContactCodes.includes(ec.code);
              return (
                <button
                  key={ec.code}
                  type="button"
                  onClick={() => toggleItem(setSelectedContacts, ec.code)}
                  className={`w-full p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                    chosen
                      ? 'bg-orange-950/30 border-orange-500 text-white'
                      : 'bg-slate-950 border-slate-800/80 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-orange-400">{ec.code}</span>
                    {evaluated && expected && chosen && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                    {evaluated && expected && !chosen && <AlertCircle className="w-4 h-4 text-amber-400" />}
                    {evaluated && !expected && chosen && <XCircle className="w-4 h-4 text-rose-400" />}
                  </div>
                  <div className="font-semibold text-slate-200 mt-1">{ec.title}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Column 2: Immediate Causes */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <div className="pb-3 mb-3 border-b border-slate-800">
            <span className="text-[10px] font-mono font-black uppercase text-amber-400">Step B — Domino 3</span>
            <h4 className="text-sm font-bold text-white">2. Immediate Causes</h4>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {smartFilter && selectedContacts.length > 0
                ? `Showing ${filteredImmediate.length} linked from Step A`
                : 'Select Step A first to filter'}
            </p>
          </div>
          <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
            {filteredImmediate.map(ic => {
              const chosen = selectedImmediate.includes(ic.code);
              const expected = scenario.expectedImmediateCodes.includes(ic.code);
              return (
                <button
                  key={ic.code}
                  type="button"
                  onClick={() => toggleItem(setSelectedImmediate, ic.code)}
                  className={`w-full p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                    chosen
                      ? 'bg-amber-950/30 border-amber-500 text-white'
                      : 'bg-slate-950 border-slate-800/80 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-amber-400">
                      {ic.code} ({ic.category === 'Substandard Act' ? 'Act' : 'Condition'})
                    </span>
                    {evaluated && expected && chosen && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                    {evaluated && expected && !chosen && <AlertCircle className="w-4 h-4 text-amber-400" />}
                    {evaluated && !expected && chosen && <XCircle className="w-4 h-4 text-rose-400" />}
                  </div>
                  <div className="font-semibold text-slate-200 mt-1">{ic.title}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Column 3: Basic Causes */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <div className="pb-3 mb-3 border-b border-slate-800">
            <span className="text-[10px] font-mono font-black uppercase text-cyan-400">Step C — Domino 4</span>
            <h4 className="text-sm font-bold text-white">3. Basic / Root Causes</h4>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {smartFilter && selectedImmediate.length > 0
                ? `Showing ${filteredBasic.length} linked from Step B`
                : 'Select Step B first to filter'}
            </p>
          </div>
          <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
            {filteredBasic.map(bc => {
              const chosen = selectedBasic.includes(bc.code);
              const expected = scenario.expectedBasicCodes.includes(bc.code);
              return (
                <button
                  key={bc.code}
                  type="button"
                  onClick={() => toggleItem(setSelectedBasic, bc.code)}
                  className={`w-full p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                    chosen
                      ? 'bg-cyan-950/30 border-cyan-500 text-white'
                      : 'bg-slate-950 border-slate-800/80 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-cyan-400">
                      {bc.code} ({bc.category === 'Personal Factor' ? 'Personal' : 'Job/System'})
                    </span>
                    {evaluated && expected && chosen && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                    {evaluated && expected && !chosen && <AlertCircle className="w-4 h-4 text-amber-400" />}
                    {evaluated && !expected && chosen && <XCircle className="w-4 h-4 text-rose-400" />}
                  </div>
                  <div className="font-semibold text-slate-200 mt-1">{bc.title}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Column 4: Management System Needs (NAC) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <div className="pb-3 mb-3 border-b border-slate-800">
            <span className="text-[10px] font-mono font-black uppercase text-indigo-400">Step D — Domino 5</span>
            <h4 className="text-sm font-bold text-white">4. System Controls (P/S/C)</h4>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {smartFilter && selectedBasic.length > 0
                ? `Showing ${filteredNacs.length} linked from Step C`
                : 'Select Step C first to filter'}
            </p>
          </div>
          <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
            {filteredNacs.map(nac => {
              const pscList = selectedNacs[nac.code];
              const chosen = Boolean(pscList);
              const expectedObj = scenario.expectedNacCodes.find(n => n.nacCode === nac.code);
              const expected = Boolean(expectedObj);
              return (
                <div
                  key={nac.code}
                  className={`p-2.5 rounded-xl border text-xs transition-all ${
                    chosen
                      ? 'bg-indigo-950/30 border-indigo-500 text-white'
                      : 'bg-slate-950 border-slate-800/80 text-slate-400'
                  }`}
                >
                  <div
                    onClick={() => toggleNac(nac.code)}
                    className="flex items-center justify-between cursor-pointer"
                  >
                    <span className="font-mono font-bold text-indigo-400">{nac.code}</span>
                    {evaluated && expected && chosen && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                    {evaluated && expected && !chosen && <AlertCircle className="w-4 h-4 text-amber-400" />}
                    {evaluated && !expected && chosen && <XCircle className="w-4 h-4 text-rose-400" />}
                  </div>
                  <div
                    onClick={() => toggleNac(nac.code)}
                    className="font-semibold text-slate-200 mt-1 cursor-pointer"
                  >
                    {nac.title}
                  </div>

                  {chosen && (
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800">
                      <div className="flex items-center space-x-1.5">
                        {(['P', 'S', 'C'] as ControlFailureLevel[]).map(lvl => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => toggleNacPSC(nac.code, lvl)}
                            className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border cursor-pointer ${
                              pscList.includes(lvl)
                                ? 'bg-indigo-600 text-white border-indigo-400'
                                : 'bg-slate-900 text-slate-400 border-slate-700'
                            }`}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                      {evaluated && expectedObj && (
                        <span className="text-[9px] font-mono text-emerald-400">
                          Ans: {expectedObj.expectedPSC.join('/')}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Submit Bar */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setEvaluated(true)}
          className="flex items-center space-x-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded-xl shadow-lg shadow-indigo-600/30 cursor-pointer"
        >
          <Award className="w-5 h-5" />
          <span>Grade My SCAT Case Analysis</span>
        </button>
      </div>

      {/* =====================================================================
          3-STEP CUSTOM SCENARIO STUDIO MODAL
         ===================================================================== */}
      {studioOpen && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60 shrink-0">
              <div>
                <span className="text-[10px] font-mono font-black uppercase text-amber-400">
                  EHS & PSM Custom Scenario Studio
                </span>
                <h3 className="text-lg font-extrabold text-white">
                  {editingScenarioId && editingScenarioId.startsWith('custom-')
                    ? `Edit Site Case Lab: ${draftTitle || 'Untitled'}`
                    : 'Create Site-Specific SCAT Case Lab'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setStudioOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-xl bg-slate-900 border border-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3-Step Studio Navigation Bar */}
            <div className="px-6 py-3 bg-slate-900 border-b border-slate-800 grid grid-cols-3 gap-3 shrink-0">
              {[
                { s: 1 as StudioStep, title: '1. Site Context & Narrative', sub: 'Incident facts & severity' },
                { s: 2 as StudioStep, title: '2. Field Evidence Clues', sub: `${draftClues.length} clue card(s)` },
                {
                  s: 3 as StudioStep,
                  title: '3. Expected 5-Domino Answer Key',
                  sub: `${draftContacts.length} EC · ${draftImmediate.length} SA/SC · ${draftBasic.length} PF/JF · ${Object.keys(draftNacs).length} NAC`
                }
              ].map(tab => (
                <button
                  key={tab.s}
                  type="button"
                  onClick={() => setStudioStep(tab.s)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    studioStep === tab.s
                      ? 'bg-indigo-600/20 border-indigo-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="text-xs font-bold">{tab.title}</div>
                  <div className="text-[10px] opacity-80 font-mono mt-0.5">{tab.sub}</div>
                </button>
              ))}
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-5">
              {/* STUDIO STEP 1: CONTEXT & NARRATIVE */}
              {studioStep === 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Case Lab Title *
                    </label>
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={e => setDraftTitle(e.target.value)}
                      placeholder="e.g. Case 4: Ammonia Compressor Relief Valve Lift During Hot Gas Defrost"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-200 text-sm px-4 py-2.5 rounded-xl outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Site / Unit Location
                    </label>
                    <input
                      type="text"
                      value={draftLocation}
                      onChange={e => setDraftLocation(e.target.value)}
                      placeholder="e.g. Engine Room #2 — Condenser Deck"
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs px-3.5 py-2.5 rounded-xl outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Business Unit / Industry
                    </label>
                    <input
                      type="text"
                      value={draftIndustry}
                      onChange={e => setDraftIndustry(e.target.value)}
                      placeholder="e.g. Cold Storage PSM / Chemical Processing"
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs px-3.5 py-2.5 rounded-xl outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Author / Facilitator Name
                    </label>
                    <input
                      type="text"
                      value={draftAuthor}
                      onChange={e => setDraftAuthor(e.target.value)}
                      placeholder="e.g. J. Doe (Sr. PSM Engineer)"
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs px-3.5 py-2.5 rounded-xl outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Difficulty Level
                    </label>
                    <select
                      value={draftDifficulty}
                      onChange={e => setDraftDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs px-3.5 py-2.5 rounded-xl outline-none"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Loss Category
                    </label>
                    <select
                      value={draftLossCategory}
                      onChange={e => setDraftLossCategory(e.target.value as LossCategory)}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs px-3.5 py-2.5 rounded-xl outline-none"
                    >
                      <option value="Personal Injury / Illness">Personal Injury / Illness</option>
                      <option value="Property / Equipment Damage">Property / Equipment Damage</option>
                      <option value="Process / Production Loss">Process / Production Loss</option>
                      <option value="Environmental Release">Environmental Release</option>
                      <option value="High-Potential Near Miss">High-Potential Near Miss</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Worst-Case Severity Potential
                    </label>
                    <select
                      value={draftSeverity}
                      onChange={e => setDraftSeverity(e.target.value as SeverityPotential)}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs px-3.5 py-2.5 rounded-xl outline-none"
                    >
                      <option value="Minor">Minor</option>
                      <option value="Moderate">Moderate</option>
                      <option value="Serious">Serious</option>
                      <option value="Major / Catastrophic">Major / Catastrophic</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Incident Sequence Narrative (Shown to Trainees) *
                    </label>
                    <textarea
                      rows={5}
                      value={draftNarrative}
                      onChange={e => setDraftNarrative(e.target.value)}
                      placeholder="Describe the sequence of events, equipment involved, and energy transfer..."
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-200 text-xs p-3.5 rounded-xl outline-none resize-none leading-relaxed"
                    />
                  </div>
                </div>
              )}

              {/* STUDIO STEP 2: FIELD EVIDENCE CLUES */}
              {studioStep === 2 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-white">Investigation Evidence Clue Cards</h4>
                      <p className="text-xs text-slate-400">
                        Add the physical observations, witness quotes, maintenance records, and audit findings trainees will use to solve the case.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftClues(prev => [
                          ...prev,
                          { category: 'Scene Observation', text: '', hintDomino: 'Immediate Cause' }
                        ])
                      }
                      className="flex items-center space-x-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Clue Card</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {draftClues.map((clue, idx) => (
                      <div key={idx} className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-mono font-bold text-slate-500">Clue #{idx + 1}</span>
                            <select
                              value={clue.category}
                              onChange={e => {
                                const val = e.target.value as ScatTrainingScenario['evidenceClues'][number]['category'];
                                setDraftClues(prev => prev.map((c, i) => (i === idx ? { ...c, category: val } : c)));
                              }}
                              className="bg-slate-900 border border-slate-800 text-indigo-300 text-xs font-bold px-2.5 py-1.5 rounded-lg outline-none"
                            >
                              <option value="Scene Observation">Scene Observation</option>
                              <option value="Witness Interview">Witness Interview</option>
                              <option value="Maintenance / Document Log">Maintenance / Document Log</option>
                              <option value="Management Audit">Management Audit</option>
                            </select>

                            <select
                              value={clue.hintDomino}
                              onChange={e => {
                                const val = e.target.value as ScatTrainingScenario['evidenceClues'][number]['hintDomino'];
                                setDraftClues(prev => prev.map((c, i) => (i === idx ? { ...c, hintDomino: val } : c)));
                              }}
                              className="bg-slate-900 border border-slate-800 text-amber-300 text-xs font-bold px-2.5 py-1.5 rounded-lg outline-none"
                            >
                              <option value="Contact">Hint: Domino 2 (Contact)</option>
                              <option value="Immediate Cause">Hint: Domino 3 (Immediate Cause)</option>
                              <option value="Basic Cause">Hint: Domino 4 (Basic Cause)</option>
                              <option value="Lack of Control">Hint: Domino 5 (Lack of Control)</option>
                            </select>
                          </div>

                          {draftClues.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setDraftClues(prev => prev.filter((_, i) => i !== idx))}
                              className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        <textarea
                          rows={2}
                          value={clue.text}
                          onChange={e => {
                            const val = e.target.value;
                            setDraftClues(prev => prev.map((c, i) => (i === idx ? { ...c, text: val } : c)));
                          }}
                          placeholder="Enter specific evidence clue (e.g., 'Pressure relief valve isolation block valve was found car-sealed partially closed...')"
                          className="w-full bg-slate-900 border border-slate-800 text-slate-200 text-xs p-3 rounded-xl outline-none resize-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STUDIO STEP 3: EXPECTED 5-DOMINO ANSWER KEY & DEBRIEF */}
              {studioStep === 3 && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-3">
                    {/* Answer Col 1: Contact */}
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3">
                      <span className="text-[10px] font-mono font-bold uppercase text-orange-400 block mb-2">
                        Domino 2: Expected Contacts ({draftContacts.length})
                      </span>
                      <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
                        {SCAT_CONTACTS.map(ec => {
                          const active = draftContacts.includes(ec.code);
                          return (
                            <button
                              key={ec.code}
                              type="button"
                              onClick={() => toggleItem(setDraftContacts, ec.code)}
                              className={`w-full p-2 rounded-lg border text-left text-[11px] cursor-pointer ${
                                active
                                  ? 'bg-orange-950/35 border-orange-500 text-white'
                                  : 'bg-slate-900 border-slate-800 text-slate-400'
                              }`}
                            >
                              <strong className="font-mono text-orange-400">{ec.code}:</strong> {ec.title}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Answer Col 2: Immediate */}
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3">
                      <span className="text-[10px] font-mono font-bold uppercase text-amber-400 block mb-2">
                        Domino 3: Expected Immediate ({draftImmediate.length})
                      </span>
                      <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
                        {SCAT_IMMEDIATE_CAUSES.map(ic => {
                          const active = draftImmediate.includes(ic.code);
                          const rec = studioRecImmediate.has(ic.code);
                          return (
                            <button
                              key={ic.code}
                              type="button"
                              onClick={() => toggleItem(setDraftImmediate, ic.code)}
                              className={`w-full p-2 rounded-lg border text-left text-[11px] cursor-pointer ${
                                active
                                  ? 'bg-amber-950/35 border-amber-500 text-white'
                                  : rec
                                    ? 'bg-slate-900 border-amber-500/35 text-slate-200'
                                    : 'bg-slate-900 border-slate-800 text-slate-400'
                              }`}
                            >
                              <strong className="font-mono text-amber-400">{ic.code}:</strong> {ic.title}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Answer Col 3: Basic */}
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3">
                      <span className="text-[10px] font-mono font-bold uppercase text-cyan-400 block mb-2">
                        Domino 4: Expected Basic ({draftBasic.length})
                      </span>
                      <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
                        {SCAT_BASIC_CAUSES.map(bc => {
                          const active = draftBasic.includes(bc.code);
                          const rec = studioRecBasic.has(bc.code);
                          return (
                            <button
                              key={bc.code}
                              type="button"
                              onClick={() => toggleItem(setDraftBasic, bc.code)}
                              className={`w-full p-2 rounded-lg border text-left text-[11px] cursor-pointer ${
                                active
                                  ? 'bg-cyan-950/35 border-cyan-500 text-white'
                                  : rec
                                    ? 'bg-slate-900 border-cyan-500/35 text-slate-200'
                                    : 'bg-slate-900 border-slate-800 text-slate-400'
                              }`}
                            >
                              <strong className="font-mono text-cyan-400">{bc.code}:</strong> {bc.title}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Answer Col 4: NAC & P/S/C */}
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3">
                      <span className="text-[10px] font-mono font-bold uppercase text-indigo-400 block mb-2">
                        Domino 5: Expected NAC ({Object.keys(draftNacs).length})
                      </span>
                      <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
                        {SCAT_NAC_ITEMS.map(nac => {
                          const psc = draftNacs[nac.code];
                          const active = Boolean(psc);
                          const rec = studioRecNac.has(nac.code);
                          return (
                            <div
                              key={nac.code}
                              className={`p-2 rounded-lg border text-[11px] ${
                                active
                                  ? 'bg-indigo-950/35 border-indigo-500 text-white'
                                  : rec
                                    ? 'bg-slate-900 border-indigo-500/35 text-slate-200'
                                    : 'bg-slate-900 border-slate-800 text-slate-400'
                              }`}
                            >
                              <div
                                onClick={() => toggleDraftNac(nac.code)}
                                className="cursor-pointer font-semibold"
                              >
                                <strong className="font-mono text-indigo-400">{nac.code}:</strong> {nac.title}
                              </div>
                              {active && (
                                <div className="flex items-center space-x-1 mt-1.5 pt-1.5 border-t border-slate-800">
                                  {(['P', 'S', 'C'] as ControlFailureLevel[]).map(lvl => (
                                    <button
                                      key={lvl}
                                      type="button"
                                      onClick={() => toggleDraftNacPSC(nac.code, lvl)}
                                      className={`px-1.5 py-0.5 rounded font-mono text-[9px] font-bold border cursor-pointer ${
                                        psc.includes(lvl)
                                          ? 'bg-indigo-600 text-white border-indigo-400'
                                          : 'bg-slate-950 text-slate-400 border-slate-700'
                                      }`}
                                    >
                                      {lvl}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Lead Investigator Coaching Debrief (Shown After Evaluation)
                    </label>
                    <textarea
                      rows={3}
                      value={draftDebrief}
                      onChange={e => setDraftDebrief(e.target.value)}
                      placeholder="Explain why stopping at Domino 3 (human error) would fail, and how the Domino 4 & 5 systemic controls prevent recurrence..."
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-200 text-xs p-3.5 rounded-xl outline-none resize-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setStudioOpen(false)}
                className="px-4 py-2 bg-slate-900 border border-slate-800 text-slate-400 hover:text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Cancel
              </button>

              <div className="flex items-center space-x-2.5">
                {studioStep > 1 && (
                  <button
                    type="button"
                    onClick={() => setStudioStep((studioStep - 1) as StudioStep)}
                    className="px-4 py-2 bg-slate-900 border border-slate-800 text-slate-200 text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Back
                  </button>
                )}
                {studioStep < 3 ? (
                  <button
                    type="button"
                    onClick={() => setStudioStep((studioStep + 1) as StudioStep)}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Next Step ➔
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveCustomScenario}
                    className="flex items-center space-x-1.5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Custom Case Lab</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
