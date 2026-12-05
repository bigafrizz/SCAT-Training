// TypeScript Definitions for Operational Process Risk Assessment

export type EnergyCategory = 
  | 'Kinetic' 
  | 'Chemical' 
  | 'Electrical' 
  | 'Thermal' 
  | 'Radiation' 
  | 'Potential / Pressure';

export interface Process {
  process_id: string;
  process_name: string;
  location: string;
  operational_scope: string;
  created_at: string;
}

export interface Hazard {
  hazard_id: string;
  process_id: string;
  energy_category: EnergyCategory;
  criticality: number; // 1-5
  likelihood: number;  // 1-5
  vulnerability: number; // 1-5
  hazard_name?: string;
  created_at?: string;
}

// Full Process context including its hazards and optional barriers
export interface ProcessWithHazards extends Process {
  hazards: Hazard[];
  barriers?: Barrier[];
}

export type BarrierType = 
  | 'Elimination' 
  | 'Substitution' 
  | 'Engineering' 
  | 'Administrative' 
  | 'PPE';

export interface Barrier {
  barrier_id: string;
  hazard_id: string;
  barrier_name: string;
  control_type: BarrierType;
  created_at?: string;
}

export interface AuditLog {
  log_id: string;
  process_id: string;
  user_name: string;
  action: 'Create' | 'Update' | 'Delete';
  change_reason: string;
  details?: string;
  created_at: string;
}

// ============================================================================
// SCAT (Systematic Cause Analysis Technique) Root Cause & Training Definitions
// ============================================================================

export type LossCategory =
  | 'Personal Injury / Illness'
  | 'Property / Equipment Damage'
  | 'Process / Production Loss'
  | 'Environmental Release'
  | 'High-Potential Near Miss';

export type SeverityPotential =
  | 'Minor'
  | 'Moderate'
  | 'Serious'
  | 'Major / Catastrophic';

// P = Inadequate Program, S = Inadequate Standards, C = Inadequate Compliance
export type ControlFailureLevel = 'P' | 'S' | 'C';

export interface ScatContactItem {
  code: string;
  title: string;
  description: string;
  energyCategory: EnergyCategory;
  linkedImmediateCodes: string[];
}

export interface ScatImmediateCauseItem {
  code: string;
  category: 'Substandard Act' | 'Substandard Condition';
  title: string;
  description: string;
  linkedBasicCodes: string[];
}

export interface ScatBasicCauseItem {
  code: string;
  category: 'Personal Factor' | 'Job / System Factor';
  title: string;
  description: string;
  subItems: string[];
  linkedNacCodes: string[];
}

export interface ScatNacItem {
  code: string;
  title: string;
  description: string;
  pDesc: string;
  sDesc: string;
  cDesc: string;
}

export interface ScatControlSelection {
  nacCode: string;
  failures: ControlFailureLevel[];
  correctiveAction: string;
  owner: string;
  dueDate: string;
}

export interface ScatInvestigation {
  investigation_id: string;
  title: string;
  incident_date: string;
  location: string;
  investigator: string;
  loss_category: LossCategory;
  severity_potential: SeverityPotential;
  event_description: string;
  process_id?: string;
  contact_codes: string[];
  immediate_cause_codes: string[];
  immediate_notes: Record<string, string>;
  basic_cause_codes: string[];
  basic_notes: Record<string, string>;
  control_needs: ScatControlSelection[];
  status: 'Draft' | 'In Review' | 'Completed / Verified';
  created_at: string;
  updated_at: string;
}

export interface ScatTrainingScenario {
  scenario_id: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  industry: string;
  location: string;
  loss_category: LossCategory;
  severity_potential: SeverityPotential;
  summary: string;
  narrative: string;
  evidenceClues: {
    category: 'Scene Observation' | 'Witness Interview' | 'Maintenance / Document Log' | 'Management Audit';
    text: string;
    hintDomino: 'Contact' | 'Immediate Cause' | 'Basic Cause' | 'Lack of Control';
  }[];
  expectedContactCodes: string[];
  expectedImmediateCodes: string[];
  expectedBasicCodes: string[];
  expectedNacCodes: { nacCode: string; expectedPSC: ControlFailureLevel[] }[];
  debriefExplanation: string;
  isCustom?: boolean;
  author?: string;
  created_at?: string;
}
