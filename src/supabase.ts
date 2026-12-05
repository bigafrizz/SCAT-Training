// Supabase client and local-first storage database provider
import { createClient } from '@supabase/supabase-js';
import type {
  Process,
  Hazard,
  ProcessWithHazards,
  Barrier,
  BarrierType,
  AuditLog,
  ScatInvestigation,
  ScatTrainingScenario,
  ControlFailureLevel
} from './types';
import {
  DEFAULT_SCAT_INVESTIGATIONS,
  SCAT_TRAINING_SCENARIOS,
  SCAT_IMMEDIATE_CAUSES,
  SCAT_BASIC_CAUSES,
  SCAT_NAC_ITEMS
} from './scatData';

// Environment variables from Vite
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Determine if Supabase credentials exist in .env
export const hasSupabaseEnv =
  supabaseUrl.trim() !== '' &&
  supabaseAnonKey.trim() !== '' &&
  !supabaseUrl.includes('your-supabase-url') &&
  !supabaseAnonKey.includes('your-supabase-anon-key');

// Local-First / Circuit Breaker state:
// Defaults to local-first mode ('true') so a locked/paused external DB never blocks or causes split-brain state.
const LOCAL_MODE_STORAGE_KEY = 'sms_force_local_mode';
let remoteCircuitTripped = false;

export const isLocalFirstMode = (): boolean => {
  if (!hasSupabaseEnv || remoteCircuitTripped) return true;
  const stored = localStorage.getItem(LOCAL_MODE_STORAGE_KEY);
  // Default to true (local-first) while external DB is locked, unless user explicitly enables remote sync
  if (stored === null) return true;
  return stored === 'true';
};

export const setLocalFirstMode = (useLocalOnly: boolean): void => {
  localStorage.setItem(LOCAL_MODE_STORAGE_KEY, useLocalOnly ? 'true' : 'false');
  if (!useLocalOnly) {
    remoteCircuitTripped = false;
  }
  window.dispatchEvent(new Event('sms-storage-mode-change'));
};

export const isSupabaseConfigured = hasSupabaseEnv && !isLocalFirstMode();

// Initialize actual Supabase client (only if credentials exist)
export const supabase = hasSupabaseEnv
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

const shouldUseRemote = () => hasSupabaseEnv && !isLocalFirstMode() && supabase !== null;

const tripCircuitBreaker = (context: string, err: unknown) => {
  console.warn(`[Storage Circuit Breaker] Remote Supabase unavailable during ${context}; falling back to Local-First storage for this session.`, err);
  remoteCircuitTripped = true;
  window.dispatchEvent(new Event('sms-storage-mode-change'));
};

// Unified Barrier Strength Constants (fixes mismatch between Details.tsx and Simulation.tsx)
export const UNIFIED_BARRIER_STRENGTHS: Record<BarrierType, number> = {
  'Elimination': 1.0,
  'Substitution': 0.8,
  'Engineering': 0.6,
  'Administrative': 0.25,
  'PPE': 0.15
};

// Helper to calculate a hazard's mitigated (residual) score given its barriers
export const calculateHazardMitigatedScore = (hazard: Hazard, barriers: Barrier[] = []): number => {
  const raw = hazard.criticality * hazard.likelihood * hazard.vulnerability;
  const matching = barriers.filter(b => b.hazard_id === hazard.hazard_id);
  let remaining = raw;
  matching.forEach(b => {
    const strength = UNIFIED_BARRIER_STRENGTHS[b.control_type] ?? 0;
    remaining = remaining * (1 - strength);
  });
  return Math.round(remaining);
};

// Initial mock data to seed local storage if it is empty
const defaultSeedProcesses: Process[] = [
  {
    process_id: 'p1',
    process_name: 'High-Pressure Steam Pipe Cleaning',
    location: 'Utility Block C',
    operational_scope: 'Annual descaling and verification of pressure release valves on primary boilers.',
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    process_id: 'p2',
    process_name: 'Bulk Sulfuric Acid Transfer',
    location: 'Chemical Dosing Area 2',
    operational_scope: 'Refilling bulk storage tanks from delivery tankers and verifying double containment seals.',
    created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    process_id: 'p3',
    process_name: 'Primary Jaw Crusher Overhaul',
    location: 'Ore Processing Plant',
    operational_scope: 'Replacing worn jaw plates, checking flywheel bearings, and testing emergency isolation switchgear.',
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    process_id: 'p4',
    process_name: 'Industrial Isotope Survey',
    location: 'Level 4 Radiology Lab',
    operational_scope: 'Routine verification of containment shield effectiveness and calibration of area Geiger monitors.',
    created_at: new Date().toISOString(),
  }
];

const defaultSeedHazards: Hazard[] = [
  // Steam Pipe Hazards
  {
    hazard_id: 'h1',
    process_id: 'p1',
    energy_category: 'Potential / Pressure',
    criticality: 5,
    likelihood: 5,
    vulnerability: 4,
    hazard_name: 'Potential / Pressure',
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    hazard_id: 'h2',
    process_id: 'p1',
    energy_category: 'Thermal',
    criticality: 5,
    likelihood: 4,
    vulnerability: 3,
    hazard_name: 'Thermal',
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    hazard_id: 'h3',
    process_id: 'p1',
    energy_category: 'Kinetic',
    criticality: 3,
    likelihood: 3,
    vulnerability: 2,
    hazard_name: 'Kinetic',
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
  },
  // Acid Transfer Hazards
  {
    hazard_id: 'h4',
    process_id: 'p2',
    energy_category: 'Chemical',
    criticality: 5,
    likelihood: 3,
    vulnerability: 3,
    hazard_name: 'Chemical',
    created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    hazard_id: 'h5',
    process_id: 'p2',
    energy_category: 'Kinetic',
    criticality: 2,
    likelihood: 2,
    vulnerability: 2,
    hazard_name: 'Kinetic',
    created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
  // Crusher Hazards
  {
    hazard_id: 'h6',
    process_id: 'p3',
    energy_category: 'Kinetic',
    criticality: 5,
    likelihood: 3,
    vulnerability: 4,
    hazard_name: 'Kinetic',
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    hazard_id: 'h7',
    process_id: 'p3',
    energy_category: 'Electrical',
    criticality: 4,
    likelihood: 2,
    vulnerability: 2,
    hazard_name: 'Electrical',
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  // Isotope Hazards
  {
    hazard_id: 'h8',
    process_id: 'p4',
    energy_category: 'Radiation',
    criticality: 4,
    likelihood: 2,
    vulnerability: 3,
    hazard_name: 'Radiation',
    created_at: new Date().toISOString(),
  }
];

const defaultSeedBarriers: Barrier[] = [
  {
    barrier_id: 'b1',
    hazard_id: 'h1',
    barrier_name: 'Double-Block-and-Bleed Isolation Spool',
    control_type: 'Engineering',
    created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    barrier_id: 'b2',
    hazard_id: 'h2',
    barrier_name: 'High-Temp Steam Suit & Face Shield',
    control_type: 'PPE',
    created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    barrier_id: 'b3',
    hazard_id: 'h4',
    barrier_name: 'PTFE-Lined Hose & Flange Spray Guard',
    control_type: 'Engineering',
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  }
];

const safeParseJson = <T>(raw: string | null, fallback: T): T => {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

// Helper to interact with Local Storage as a synchronous DB
export const localDb = {
  getProcesses: (): Process[] => {
    const data = localStorage.getItem('sms_processes');
    if (!data) {
      localStorage.setItem('sms_processes', JSON.stringify(defaultSeedProcesses));
      return defaultSeedProcesses;
    }
    return safeParseJson(data, defaultSeedProcesses);
  },
  saveProcesses: (processes: Process[]) => {
    localStorage.setItem('sms_processes', JSON.stringify(processes));
  },
  getHazards: (): Hazard[] => {
    const data = localStorage.getItem('sms_hazards');
    if (!data) {
      localStorage.setItem('sms_hazards', JSON.stringify(defaultSeedHazards));
      return defaultSeedHazards;
    }
    return safeParseJson(data, defaultSeedHazards);
  },
  saveHazards: (hazards: Hazard[]) => {
    localStorage.setItem('sms_hazards', JSON.stringify(hazards));
  },
  getBarriers: (): Barrier[] => {
    const data = localStorage.getItem('sms_barriers');
    if (!data) {
      localStorage.setItem('sms_barriers', JSON.stringify(defaultSeedBarriers));
      return defaultSeedBarriers;
    }
    return safeParseJson(data, defaultSeedBarriers);
  },
  saveBarriers: (barriers: Barrier[]) => {
    localStorage.setItem('sms_barriers', JSON.stringify(barriers));
  },
  getAuditLogs: (): AuditLog[] => {
    const data = localStorage.getItem('sms_audit_logs');
    if (!data) {
      localStorage.setItem('sms_audit_logs', JSON.stringify([]));
      return [];
    }
    return safeParseJson(data, []);
  },
  saveAuditLogs: (logs: AuditLog[]) => {
    localStorage.setItem('sms_audit_logs', JSON.stringify(logs));
  },
  getScatInvestigations: (): ScatInvestigation[] => {
    const data = localStorage.getItem('sms_scat_investigations');
    if (!data) {
      localStorage.setItem('sms_scat_investigations', JSON.stringify(DEFAULT_SCAT_INVESTIGATIONS));
      return DEFAULT_SCAT_INVESTIGATIONS;
    }
    return safeParseJson(data, DEFAULT_SCAT_INVESTIGATIONS);
  },
  saveScatInvestigations: (list: ScatInvestigation[]) => {
    localStorage.setItem('sms_scat_investigations', JSON.stringify(list));
  },
  getCustomScenarios: (): ScatTrainingScenario[] => {
    const data = localStorage.getItem('sms_custom_scenarios');
    if (!data) return [];
    return safeParseJson(data, []);
  },
  saveCustomScenarios: (list: ScatTrainingScenario[]) => {
    localStorage.setItem('sms_custom_scenarios', JSON.stringify(list));
  }
};

// Abstract database provider that switches cleanly between LocalStorage and Supabase
export const db = {
  get isFallback() {
    return isLocalFirstMode();
  },

  fetchProcesses: async (): Promise<ProcessWithHazards[]> => {
    if (shouldUseRemote() && supabase) {
      try {
        const { data: processes, error: pError } = await supabase
          .from('sms_processes')
          .select('*')
          .order('created_at', { ascending: false });

        if (pError) throw pError;

        const { data: hazards, error: hError } = await supabase
          .from('sms_hazards')
          .select('*');

        if (hError) throw hError;

        const { data: barriers } = await supabase
          .from('sms_barriers')
          .select('*');

        const allBarriers = (barriers || []) as Barrier[];

        return (processes || []).map((p) => {
          const procHazards = (hazards || []).filter((h) => h.process_id === p.process_id) as Hazard[];
          const hazardIds = new Set(procHazards.map(h => h.hazard_id));
          return {
            ...p,
            hazards: procHazards,
            barriers: allBarriers.filter(b => hazardIds.has(b.hazard_id))
          };
        });
      } catch (err) {
        tripCircuitBreaker('fetchProcesses', err);
      }
    }

    // Local Storage Mode
    const processes = localDb.getProcesses();
    const hazards = localDb.getHazards();
    const barriers = localDb.getBarriers();

    const sortedProcesses = [...processes].sort((a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    return sortedProcesses.map((p) => {
      const procHazards = hazards.filter((h) => h.process_id === p.process_id);
      const hazardIds = new Set(procHazards.map(h => h.hazard_id));
      return {
        ...p,
        hazards: procHazards,
        barriers: barriers.filter(b => hazardIds.has(b.hazard_id))
      };
    });
  },

  createProcess: async (
    processInput: Omit<Process, 'process_id' | 'created_at'>,
    hazardsInput: Omit<Hazard, 'hazard_id' | 'process_id' | 'created_at'>[]
  ): Promise<ProcessWithHazards> => {
    const processId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15);
    const now = new Date().toISOString();

    if (shouldUseRemote() && supabase) {
      try {
        const { data: pData, error: pError } = await supabase
          .from('sms_processes')
          .insert([{
            process_name: processInput.process_name,
            location: processInput.location,
            operational_scope: processInput.operational_scope
          }])
          .select()
          .single();

        if (pError) throw pError;

        const createdProcess = pData as Process;

        const hazardsToInsert = hazardsInput.map((h) => ({
          process_id: createdProcess.process_id,
          energy_category: h.energy_category,
          criticality: h.criticality,
          likelihood: h.likelihood,
          vulnerability: h.vulnerability,
          hazard_name: h.energy_category
        }));

        const { data: hData, error: hError } = await supabase
          .from('sms_hazards')
          .insert(hazardsToInsert)
          .select();

        if (hError) throw hError;

        return {
          ...createdProcess,
          hazards: hData as Hazard[],
          barriers: []
        };
      } catch (err) {
        tripCircuitBreaker('createProcess', err);
      }
    }

    // Local Storage Mode
    const newProcess: Process = {
      process_id: processId,
      ...processInput,
      created_at: now
    };

    const newHazards: Hazard[] = hazardsInput.map((h, index) => ({
      hazard_id: `${processId}-h-${index}-${Math.random().toString(36).substring(2, 5)}`,
      process_id: processId,
      energy_category: h.energy_category,
      criticality: h.criticality,
      likelihood: h.likelihood,
      vulnerability: h.vulnerability,
      hazard_name: h.energy_category,
      created_at: now
    }));

    const currentProcesses = localDb.getProcesses();
    const currentHazards = localDb.getHazards();

    localDb.saveProcesses([newProcess, ...currentProcesses]);
    localDb.saveHazards([...currentHazards, ...newHazards]);

    return {
      ...newProcess,
      hazards: newHazards,
      barriers: []
    };
  },

  deleteProcess: async (id: string): Promise<boolean> => {
    if (shouldUseRemote() && supabase) {
      try {
        const { error } = await supabase
          .from('sms_processes')
          .delete()
          .eq('process_id', id);

        if (error) throw error;
        return true;
      } catch (err) {
        tripCircuitBreaker('deleteProcess', err);
      }
    }

    // Local Storage Mode (cleans up associated hazards and barriers, but preserves compliance audit logs)
    const currentProcesses = localDb.getProcesses();
    const currentHazards = localDb.getHazards();
    const currentBarriers = localDb.getBarriers();
    const currentAuditLogs = localDb.getAuditLogs();

    const deletedProc = currentProcesses.find((p) => p.process_id === id);
    const processHazards = currentHazards.filter((h) => h.process_id === id);
    const hazardIds = processHazards.map(h => h.hazard_id);

    localDb.saveProcesses(currentProcesses.filter((p) => p.process_id !== id));
    localDb.saveHazards(currentHazards.filter((h) => h.process_id !== id));
    localDb.saveBarriers(currentBarriers.filter((b) => !hazardIds.includes(b.hazard_id)));

    const deleteLog: AuditLog = {
      log_id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15),
      process_id: id,
      user_name: 'System Audit',
      action: 'Delete',
      change_reason: `Deleted process assessment "${deletedProc?.process_name || id}"`,
      created_at: new Date().toISOString()
    };
    localDb.saveAuditLogs([deleteLog, ...currentAuditLogs]);

    return true;
  },

  fetchBarriers: async (hazardId: string): Promise<Barrier[]> => {
    if (shouldUseRemote() && supabase) {
      try {
        const { data, error } = await supabase
          .from('sms_barriers')
          .select('*')
          .eq('hazard_id', hazardId);
        if (error) throw error;
        return data as Barrier[];
      } catch (err) {
        tripCircuitBreaker('fetchBarriers', err);
      }
    }
    return localDb.getBarriers().filter(b => b.hazard_id === hazardId);
  },

  createBarrier: async (
    barrierInput: Omit<Barrier, 'barrier_id' | 'created_at'>
  ): Promise<Barrier> => {
    const barrierId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15);
    const now = new Date().toISOString();

    if (shouldUseRemote() && supabase) {
      try {
        const { data, error } = await supabase
          .from('sms_barriers')
          .insert([{
            hazard_id: barrierInput.hazard_id,
            barrier_name: barrierInput.barrier_name,
            control_type: barrierInput.control_type
          }])
          .select()
          .single();
        if (error) throw error;
        return data as Barrier;
      } catch (err) {
        tripCircuitBreaker('createBarrier', err);
      }
    }

    // Local Storage Mode
    const newBarrier: Barrier = {
      barrier_id: barrierId,
      ...barrierInput,
      created_at: now
    };
    const currentBarriers = localDb.getBarriers();
    localDb.saveBarriers([newBarrier, ...currentBarriers]);
    return newBarrier;
  },

  deleteBarrier: async (barrierId: string): Promise<boolean> => {
    if (shouldUseRemote() && supabase) {
      try {
        const { error } = await supabase
          .from('sms_barriers')
          .delete()
          .eq('barrier_id', barrierId);
        if (error) throw error;
        return true;
      } catch (err) {
        tripCircuitBreaker('deleteBarrier', err);
      }
    }

    // Local Storage Mode
    const currentBarriers = localDb.getBarriers();
    localDb.saveBarriers(currentBarriers.filter(b => b.barrier_id !== barrierId));
    return true;
  },

  updateBarrierHazard: async (barrierId: string, hazardId: string): Promise<boolean> => {
    if (shouldUseRemote() && supabase) {
      try {
        const { error } = await supabase
          .from('sms_barriers')
          .update({ hazard_id: hazardId })
          .eq('barrier_id', barrierId);
        if (error) throw error;
        return true;
      } catch (err) {
        tripCircuitBreaker('updateBarrierHazard', err);
      }
    }

    // Local Storage Mode
    const currentBarriers = localDb.getBarriers();
    localDb.saveBarriers(currentBarriers.map(b =>
      b.barrier_id === barrierId ? { ...b, hazard_id: hazardId } : b
    ));
    return true;
  },

  updateProcess: async (
    processId: string,
    processInput: Omit<Process, 'process_id' | 'created_at'>
  ): Promise<boolean> => {
    if (shouldUseRemote() && supabase) {
      try {
        const { error } = await supabase
          .from('sms_processes')
          .update({
            process_name: processInput.process_name,
            location: processInput.location,
            operational_scope: processInput.operational_scope
          })
          .eq('process_id', processId);
        if (error) throw error;
        return true;
      } catch (err) {
        tripCircuitBreaker('updateProcess', err);
      }
    }

    // Local Storage Mode
    const currentProcesses = localDb.getProcesses();
    localDb.saveProcesses(currentProcesses.map(p =>
      p.process_id === processId
        ? { ...p, ...processInput }
        : p
    ));
    return true;
  },

  createHazard: async (
    hazardInput: Omit<Hazard, 'hazard_id' | 'created_at'>
  ): Promise<Hazard> => {
    const hazardId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15);
    const now = new Date().toISOString();

    if (shouldUseRemote() && supabase) {
      try {
        const { data, error } = await supabase
          .from('sms_hazards')
          .insert([{
            process_id: hazardInput.process_id,
            energy_category: hazardInput.energy_category,
            criticality: hazardInput.criticality,
            likelihood: hazardInput.likelihood,
            vulnerability: hazardInput.vulnerability,
            hazard_name: hazardInput.hazard_name || hazardInput.energy_category
          }])
          .select()
          .single();
        if (error) throw error;
        return data as Hazard;
      } catch (err) {
        tripCircuitBreaker('createHazard', err);
      }
    }

    // Local Storage Mode
    const newHazard: Hazard = {
      hazard_id: hazardId,
      ...hazardInput,
      created_at: now
    };
    const currentHazards = localDb.getHazards();
    localDb.saveHazards([...currentHazards, newHazard]);
    return newHazard;
  },

  updateHazard: async (
    hazardId: string,
    hazardInput: Partial<Omit<Hazard, 'hazard_id' | 'process_id' | 'created_at'>>
  ): Promise<boolean> => {
    if (shouldUseRemote() && supabase) {
      try {
        const { error } = await supabase
          .from('sms_hazards')
          .update(hazardInput)
          .eq('hazard_id', hazardId);
        if (error) throw error;
        return true;
      } catch (err) {
        tripCircuitBreaker('updateHazard', err);
      }
    }

    // Local Storage Mode
    const currentHazards = localDb.getHazards();
    localDb.saveHazards(currentHazards.map(h =>
      h.hazard_id === hazardId ? { ...h, ...hazardInput } : h
    ));
    return true;
  },

  deleteHazard: async (hazardId: string): Promise<boolean> => {
    if (shouldUseRemote() && supabase) {
      try {
        const { error } = await supabase
          .from('sms_hazards')
          .delete()
          .eq('hazard_id', hazardId);
        if (error) throw error;
        return true;
      } catch (err) {
        tripCircuitBreaker('deleteHazard', err);
      }
    }

    // Local Storage Mode (also cleans up barriers belonging to this deleted hazard)
    const currentHazards = localDb.getHazards();
    const currentBarriers = localDb.getBarriers();
    localDb.saveHazards(currentHazards.filter(h => h.hazard_id !== hazardId));
    localDb.saveBarriers(currentBarriers.filter(b => b.hazard_id !== hazardId));
    return true;
  },

  fetchAuditLogs: async (processId: string): Promise<AuditLog[]> => {
    if (shouldUseRemote() && supabase) {
      try {
        const { data, error } = await supabase
          .from('sms_audit_logs')
          .select('*')
          .eq('process_id', processId)
          .order('created_at', { ascending: false });
        if (error) throw error;
        return data as AuditLog[];
      } catch (err) {
        tripCircuitBreaker('fetchAuditLogs', err);
      }
    }
    return localDb.getAuditLogs()
      .filter(l => l.process_id === processId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  createAuditLog: async (
    logInput: Omit<AuditLog, 'log_id' | 'created_at'>
  ): Promise<AuditLog> => {
    const logId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15);
    const now = new Date().toISOString();

    if (shouldUseRemote() && supabase) {
      try {
        const { data, error } = await supabase
          .from('sms_audit_logs')
          .insert([{
            process_id: logInput.process_id,
            user_name: logInput.user_name,
            action: logInput.action,
            change_reason: logInput.change_reason,
            details: logInput.details
          }])
          .select()
          .single();
        if (error) throw error;
        return data as AuditLog;
      } catch (err) {
        tripCircuitBreaker('createAuditLog', err);
      }
    }

    // Local Storage Mode
    const newLog: AuditLog = {
      log_id: logId,
      ...logInput,
      created_at: now
    };
    const currentLogs = localDb.getAuditLogs();
    localDb.saveAuditLogs([newLog, ...currentLogs]);
    return newLog;
  },

  // ==========================================================================
  // SCAT INVESTIGATION CRUD OPERATIONS
  // ==========================================================================
  fetchScatInvestigations: async (): Promise<ScatInvestigation[]> => {
    const list = localDb.getScatInvestigations();
    return [...list].sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  },

  getScatInvestigation: async (id: string): Promise<ScatInvestigation | null> => {
    const list = localDb.getScatInvestigations();
    return list.find(i => i.investigation_id === id) || null;
  },

  saveScatInvestigation: async (
    inv: Omit<ScatInvestigation, 'investigation_id' | 'created_at' | 'updated_at'> & {
      investigation_id?: string;
      created_at?: string;
    }
  ): Promise<ScatInvestigation> => {
    const now = new Date().toISOString();
    const list = localDb.getScatInvestigations();

    if (inv.investigation_id) {
      const existingIdx = list.findIndex(item => item.investigation_id === inv.investigation_id);
      if (existingIdx >= 0) {
        const updated: ScatInvestigation = {
          ...list[existingIdx],
          ...inv,
          investigation_id: inv.investigation_id,
          created_at: list[existingIdx].created_at,
          updated_at: now
        };
        const nextList = [...list];
        nextList[existingIdx] = updated;
        localDb.saveScatInvestigations(nextList);
        return updated;
      }
    }

    const newId = inv.investigation_id || (crypto.randomUUID ? crypto.randomUUID() : `scat-${Math.random().toString(36).substring(2, 10)}`);
    const created: ScatInvestigation = {
      ...inv,
      investigation_id: newId,
      created_at: inv.created_at || now,
      updated_at: now
    };
    localDb.saveScatInvestigations([created, ...list]);
    return created;
  },

  deleteScatInvestigation: async (id: string): Promise<boolean> => {
    const list = localDb.getScatInvestigations();
    localDb.saveScatInvestigations(list.filter(i => i.investigation_id !== id));
    return true;
  },

  // ==========================================================================
  // CUSTOM TRAINING SCENARIO STUDIO & CASE PACK OPERATIONS
  // ==========================================================================
  fetchTrainingScenarios: (): ScatTrainingScenario[] => {
    const custom = localDb.getCustomScenarios().map(s => ({ ...s, isCustom: true }));
    return [...custom, ...SCAT_TRAINING_SCENARIOS];
  },

  saveCustomScenario: (
    scenarioInput: Omit<ScatTrainingScenario, 'scenario_id'> & { scenario_id?: string }
  ): ScatTrainingScenario => {
    const list = localDb.getCustomScenarios();
    const now = new Date().toISOString();
    const id =
      scenarioInput.scenario_id && scenarioInput.scenario_id.startsWith('custom-')
        ? scenarioInput.scenario_id
        : `custom-${crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).substring(2, 9)}`;

    const saved: ScatTrainingScenario = {
      ...scenarioInput,
      scenario_id: id,
      isCustom: true,
      created_at: scenarioInput.created_at || now
    };

    const existingIdx = list.findIndex(s => s.scenario_id === id);
    if (existingIdx >= 0) {
      const next = [...list];
      next[existingIdx] = saved;
      localDb.saveCustomScenarios(next);
    } else {
      localDb.saveCustomScenarios([saved, ...list]);
    }
    return saved;
  },

  deleteCustomScenario: (scenarioId: string): boolean => {
    const list = localDb.getCustomScenarios();
    localDb.saveCustomScenarios(list.filter(s => s.scenario_id !== scenarioId));
    return true;
  },

  convertInvestigationToScenario: (inv: ScatInvestigation): ScatTrainingScenario => {
    const clues: ScatTrainingScenario['evidenceClues'] = [];

    // 1. Extract clues from Immediate Cause field notes (or titles if notes are empty)
    inv.immediate_cause_codes.forEach(code => {
      const note = inv.immediate_notes?.[code]?.trim();
      const item = SCAT_IMMEDIATE_CAUSES.find(ic => ic.code === code);
      if (note) {
        clues.push({
          category: 'Scene Observation',
          text: note,
          hintDomino: 'Immediate Cause'
        });
      } else if (item) {
        clues.push({
          category: 'Scene Observation',
          text: `Field inspection noted: ${item.title} (${item.description})`,
          hintDomino: 'Immediate Cause'
        });
      }
    });

    // 2. Extract clues from Basic Cause notes
    inv.basic_cause_codes.forEach((code, idx) => {
      const note = inv.basic_notes?.[code]?.trim();
      const item = SCAT_BASIC_CAUSES.find(bc => bc.code === code);
      const category = idx % 2 === 0 ? 'Witness Interview' : 'Maintenance / Document Log';
      if (note) {
        clues.push({
          category,
          text: note,
          hintDomino: 'Basic Cause'
        });
      } else if (item) {
        clues.push({
          category,
          text: `Root cause review identified: ${item.title} — ${item.description}`,
          hintDomino: 'Basic Cause'
        });
      }
    });

    // 3. Extract clues from Management System Control Needs (NAC)
    inv.control_needs.forEach(cn => {
      const nacItem = SCAT_NAC_ITEMS.find(n => n.code === cn.nacCode);
      const capa = cn.correctiveAction?.trim();
      clues.push({
        category: 'Management Audit',
        text: capa
          ? `System audit gap in ${nacItem?.title || cn.nacCode} [${cn.failures.join('/')}]: ${capa}`
          : `Management system review flagged ${nacItem?.title || cn.nacCode} (${cn.failures.join('/')}).`,
        hintDomino: 'Lack of Control'
      });
    });

    if (clues.length === 0) {
      clues.push({
        category: 'Scene Observation',
        text: 'Add site-specific scene observations, witness statements, or maintenance logs here.',
        hintDomino: 'Immediate Cause'
      });
    }

    const capaSummary = inv.control_needs
      .map(cn => `${cn.nacCode} [${cn.failures.join('/')}]: ${cn.correctiveAction || 'Strengthen management system standard/compliance.'}`)
      .join(' | ');

    return {
      scenario_id: `custom-${Math.random().toString(36).substring(2, 9)}`,
      title: `Site Case: ${inv.title}`,
      difficulty: inv.basic_cause_codes.length >= 4 ? 'Advanced' : 'Intermediate',
      industry: 'Site / Facility Operations',
      location: inv.location || 'Site Unit',
      loss_category: inv.loss_category,
      severity_potential: inv.severity_potential,
      summary: inv.event_description.slice(0, 160),
      narrative: inv.event_description || 'Describe the factual sequence of events and energy release.',
      evidenceClues: clues,
      expectedContactCodes: [...inv.contact_codes],
      expectedImmediateCodes: [...inv.immediate_cause_codes],
      expectedBasicCodes: [...inv.basic_cause_codes],
      expectedNacCodes: inv.control_needs.map(cn => ({
        nacCode: cn.nacCode,
        expectedPSC: cn.failures.length > 0 ? [...cn.failures] : (['S'] as ControlFailureLevel[])
      })),
      debriefExplanation:
        capaSummary.length > 0
          ? `Converted from site SCAT investigation (${inv.investigator}). Key systemic takeaways & CAPAs: ${capaSummary}`
          : 'Explain why stopping at worker error (Domino 3) would fail to prevent recurrence, and how the Domino 4 & 5 system controls address the true root causes.',
      isCustom: true,
      author: inv.investigator || 'EHS / PSM Team',
      created_at: new Date().toISOString()
    };
  },

  exportScenarioPack: (scenario: ScatTrainingScenario): string => {
    return JSON.stringify(
      {
        pack_type: 'rootcause_scat_case_pack',
        exported_at: new Date().toISOString(),
        scenarios: [scenario]
      },
      null,
      2
    );
  },

  importScenarioPack: (jsonPayload: string): ScatTrainingScenario[] => {
    const parsed = JSON.parse(jsonPayload);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid Case Pack JSON.');
    }
    const rawList: unknown[] = Array.isArray(parsed.scenarios)
      ? parsed.scenarios
      : Array.isArray(parsed.custom_scenarios)
        ? parsed.custom_scenarios
        : parsed.scenario_id && parsed.title
          ? [parsed]
          : [];

    if (rawList.length === 0) {
      throw new Error('No valid SCAT training scenarios found in file.');
    }

    const imported: ScatTrainingScenario[] = [];
    rawList.forEach(item => {
      if (!item || typeof item !== 'object') return;
      const sc = item as Record<string, unknown>;
      const saved = db.saveCustomScenario({
        scenario_id: typeof sc.scenario_id === 'string' && sc.scenario_id.startsWith('custom-') ? sc.scenario_id : undefined,
        title: String(sc.title || 'Imported Site Case Lab'),
        difficulty:
          sc.difficulty === 'Beginner' || sc.difficulty === 'Intermediate' || sc.difficulty === 'Advanced'
            ? sc.difficulty
            : 'Intermediate',
        industry: String(sc.industry || 'Site Operations'),
        location: String(sc.location || 'Facility Area'),
        loss_category: (sc.loss_category as ScatTrainingScenario['loss_category']) || 'High-Potential Near Miss',
        severity_potential: (sc.severity_potential as ScatTrainingScenario['severity_potential']) || 'Serious',
        summary: String(sc.summary || sc.narrative || '').slice(0, 180),
        narrative: String(sc.narrative || ''),
        evidenceClues: Array.isArray(sc.evidenceClues)
          ? sc.evidenceClues
              .filter((c: unknown): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
              .map(c => ({
                category:
                  (c.category as ScatTrainingScenario['evidenceClues'][number]['category']) || 'Scene Observation',
                text: String(c.text || ''),
                hintDomino:
                  (c.hintDomino as ScatTrainingScenario['evidenceClues'][number]['hintDomino']) || 'Immediate Cause'
              }))
          : [],
        expectedContactCodes: Array.isArray(sc.expectedContactCodes) ? sc.expectedContactCodes.map(String) : [],
        expectedImmediateCodes: Array.isArray(sc.expectedImmediateCodes) ? sc.expectedImmediateCodes.map(String) : [],
        expectedBasicCodes: Array.isArray(sc.expectedBasicCodes) ? sc.expectedBasicCodes.map(String) : [],
        expectedNacCodes: Array.isArray(sc.expectedNacCodes)
          ? sc.expectedNacCodes
              .filter((n: unknown): n is Record<string, unknown> => Boolean(n && typeof n === 'object'))
              .map(n => ({
                nacCode: String(n.nacCode || 'NAC-01'),
                expectedPSC: Array.isArray(n.expectedPSC)
                  ? (n.expectedPSC as ControlFailureLevel[])
                  : (['S'] as ControlFailureLevel[])
              }))
          : [],
        debriefExplanation: String(sc.debriefExplanation || ''),
        author: sc.author ? String(sc.author) : 'Imported Case Pack',
        isCustom: true
      });
      imported.push(saved);
    });

    return imported;
  },

  exportAllLocalData: (): string => {
    return JSON.stringify(
      {
        exported_at: new Date().toISOString(),
        scat_investigations: localDb.getScatInvestigations(),
        custom_scenarios: localDb.getCustomScenarios(),
        processes: localDb.getProcesses(),
        hazards: localDb.getHazards(),
        barriers: localDb.getBarriers(),
        audit_logs: localDb.getAuditLogs()
      },
      null,
      2
    );
  },

  importAllLocalData: (jsonPayload: string): boolean => {
    const parsed = JSON.parse(jsonPayload);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid JSON backup payload.');
    }
    if (Array.isArray(parsed.scat_investigations)) {
      const sanitizedScat = parsed.scat_investigations
        .filter((item: unknown): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((inv: Record<string, unknown>) => ({
          investigation_id: String(inv.investigation_id || `scat-${Math.random().toString(36).substring(2, 9)}`),
          title: String(inv.title || 'Untitled SCAT Investigation'),
          incident_date: String(inv.incident_date || new Date().toISOString().split('T')[0]),
          location: String(inv.location || 'Unspecified'),
          investigator: String(inv.investigator || 'Investigator'),
          loss_category: (inv.loss_category as ScatInvestigation['loss_category']) || 'Personal Injury / Illness',
          severity_potential: (inv.severity_potential as ScatInvestigation['severity_potential']) || 'Serious',
          event_description: String(inv.event_description || ''),
          process_id: inv.process_id ? String(inv.process_id) : undefined,
          contact_codes: Array.isArray(inv.contact_codes) ? inv.contact_codes.map(String) : [],
          immediate_cause_codes: Array.isArray(inv.immediate_cause_codes) ? inv.immediate_cause_codes.map(String) : [],
          immediate_notes: inv.immediate_notes && typeof inv.immediate_notes === 'object' ? (inv.immediate_notes as Record<string, string>) : {},
          basic_cause_codes: Array.isArray(inv.basic_cause_codes) ? inv.basic_cause_codes.map(String) : [],
          basic_notes: inv.basic_notes && typeof inv.basic_notes === 'object' ? (inv.basic_notes as Record<string, string>) : {},
          control_needs: Array.isArray(inv.control_needs)
            ? inv.control_needs
                .filter((cn: unknown): cn is Record<string, unknown> => Boolean(cn && typeof cn === 'object'))
                .map((cn: Record<string, unknown>) => ({
                  nacCode: String(cn.nacCode || 'NAC-01'),
                  failures: Array.isArray(cn.failures) ? (cn.failures as ScatInvestigation['control_needs'][number]['failures']) : ['S'],
                  correctiveAction: String(cn.correctiveAction || ''),
                  owner: String(cn.owner || ''),
                  dueDate: String(cn.dueDate || '')
                }))
            : [],
          status: (inv.status as ScatInvestigation['status']) || 'Draft',
          created_at: String(inv.created_at || new Date().toISOString()),
          updated_at: String(inv.updated_at || new Date().toISOString())
        }));
      const existing = localDb.getScatInvestigations();
      const mergedMap = new Map<string, ScatInvestigation>();
      existing.forEach(item => mergedMap.set(item.investigation_id, item));
      sanitizedScat.forEach((item: ScatInvestigation) => mergedMap.set(item.investigation_id, item));
      localDb.saveScatInvestigations(Array.from(mergedMap.values()));
    }
    if (Array.isArray(parsed.processes)) {
      localDb.saveProcesses(parsed.processes.filter((p: unknown) => Boolean(p && typeof p === 'object')));
    }
    if (Array.isArray(parsed.hazards)) {
      localDb.saveHazards(parsed.hazards.filter((h: unknown) => Boolean(h && typeof h === 'object')));
    }
    if (Array.isArray(parsed.barriers)) {
      localDb.saveBarriers(parsed.barriers.filter((b: unknown) => Boolean(b && typeof b === 'object')));
    }
    if (Array.isArray(parsed.audit_logs)) {
      localDb.saveAuditLogs(parsed.audit_logs.filter((l: unknown) => Boolean(l && typeof l === 'object')));
    }
    if (Array.isArray(parsed.custom_scenarios) && parsed.custom_scenarios.length > 0) {
      db.importScenarioPack(JSON.stringify({ scenarios: parsed.custom_scenarios }));
    }
    if (Array.isArray(parsed.scenarios) && parsed.scenarios.length > 0) {
      db.importScenarioPack(JSON.stringify({ scenarios: parsed.scenarios }));
    }
    return true;
  },

  resetToDefaultSeeds: () => {
    localDb.saveScatInvestigations(DEFAULT_SCAT_INVESTIGATIONS);
    localDb.saveCustomScenarios([]);
    localDb.saveProcesses(defaultSeedProcesses);
    localDb.saveHazards(defaultSeedHazards);
    localDb.saveBarriers(defaultSeedBarriers);
    localDb.saveAuditLogs([]);
  }
};
