import type {
  ScatContactItem,
  ScatImmediateCauseItem,
  ScatBasicCauseItem,
  ScatNacItem,
  ScatInvestigation,
  ScatTrainingScenario
} from './types';

// ============================================================================
// 1. SCAT BLOCK 2: CONTACT / ENERGY TRANSFER TYPES (EC)
// ============================================================================
export const SCAT_CONTACTS: ScatContactItem[] = [
  {
    code: 'EC-01',
    title: 'Struck Against (Running or Bumping Into)',
    description: 'Worker or moving equipment makes forceful contact with a stationary object or structure.',
    energyCategory: 'Kinetic',
    linkedImmediateCodes: ['SA-01', 'SA-03', 'SA-07', 'SA-08', 'SC-01', 'SC-04', 'SC-07', 'SC-09']
  },
  {
    code: 'EC-02',
    title: 'Struck By (Hit by Moving Object or Projectile)',
    description: 'Uncontrolled kinetic impact from falling, flying, swinging, or rolling objects or mobile plant.',
    energyCategory: 'Kinetic',
    linkedImmediateCodes: ['SA-01', 'SA-02', 'SA-04', 'SA-06', 'SA-07', 'SC-01', 'SC-03', 'SC-04', 'SC-05']
  },
  {
    code: 'EC-03',
    title: 'Fall to Lower Level',
    description: 'Loss of support or balance resulting in gravitational fall from elevation, platform, ladder, or opening.',
    energyCategory: 'Potential / Pressure',
    linkedImmediateCodes: ['SA-02', 'SA-04', 'SA-06', 'SA-08', 'SC-01', 'SC-02', 'SC-03', 'SC-07']
  },
  {
    code: 'EC-04',
    title: 'Fall on Same Level (Slip and Trip)',
    description: 'Loss of traction or foot obstruction causing a fall on the working surface.',
    energyCategory: 'Kinetic',
    linkedImmediateCodes: ['SA-03', 'SA-06', 'SC-02', 'SC-04', 'SC-07', 'SC-09']
  },
  {
    code: 'EC-05',
    title: 'Caught In, On, or Between (Pinch / Crush / Entangle)',
    description: 'Body part or equipment caught in nip points, rotating machinery, or crushed between moving/fixed objects.',
    energyCategory: 'Kinetic',
    linkedImmediateCodes: ['SA-01', 'SA-02', 'SA-04', 'SA-08', 'SA-09', 'SC-01', 'SC-03', 'SC-04', 'SC-05']
  },
  {
    code: 'EC-06',
    title: 'Contact with High-Pressure Fluid or Stored Energy Release',
    description: 'Sudden release of compressed gas, hydraulic oil, steam pressure, or mechanical spring tension.',
    energyCategory: 'Potential / Pressure',
    linkedImmediateCodes: ['SA-02', 'SA-04', 'SA-05', 'SA-09', 'SC-01', 'SC-03', 'SC-05', 'SC-06']
  },
  {
    code: 'EC-07',
    title: 'Contact with Extreme Temperature (Thermal Burn / Scald / Cold)',
    description: 'Exposure to live steam, hot surfaces, molten material, flash flame, or cryogenic fluids.',
    energyCategory: 'Thermal',
    linkedImmediateCodes: ['SA-02', 'SA-05', 'SA-06', 'SA-09', 'SC-01', 'SC-02', 'SC-03', 'SC-06', 'SC-08']
  },
  {
    code: 'EC-08',
    title: 'Contact with Electrical Current or Arc Flash',
    description: 'Direct contact with energized conductors, backfeed, static discharge, or arc flash thermal energy.',
    energyCategory: 'Electrical',
    linkedImmediateCodes: ['SA-01', 'SA-02', 'SA-04', 'SA-06', 'SA-09', 'SC-01', 'SC-02', 'SC-03', 'SC-05']
  },
  {
    code: 'EC-09',
    title: 'Contact with Hazardous Chemical / Toxic / Corrosive Substance',
    description: 'Inhalation, skin absorption, splash, or ingestion of acids, caustics, toxic vapors, or asphyxiants.',
    energyCategory: 'Chemical',
    linkedImmediateCodes: ['SA-02', 'SA-05', 'SA-06', 'SA-07', 'SC-02', 'SC-03', 'SC-06', 'SC-08', 'SC-09']
  },
  {
    code: 'EC-10',
    title: 'Exposure to Ionizing / Non-Ionizing Radiation or Noise',
    description: 'Unshielded exposure to radioactive sources, X-rays, class 4 lasers, UV arcs, or extreme acoustic energy.',
    energyCategory: 'Radiation',
    linkedImmediateCodes: ['SA-01', 'SA-02', 'SA-04', 'SA-06', 'SC-01', 'SC-02', 'SC-05', 'SC-08']
  }
];

// ============================================================================
// 2. SCAT BLOCK 3: IMMEDIATE / DIRECT CAUSES (SA & SC)
// ============================================================================
export const SCAT_IMMEDIATE_CAUSES: ScatImmediateCauseItem[] = [
  // --- SUBSTANDARD ACTS (SA) ---
  {
    code: 'SA-01',
    category: 'Substandard Act',
    title: 'Operating Equipment Without Authority or Qualification',
    description: 'Operating machinery, vehicles, or valves without sign-off, permit, or clearance.',
    linkedBasicCodes: ['PF-02', 'PF-05', 'PF-07', 'JF-01', 'JF-06']
  },
  {
    code: 'SA-02',
    category: 'Substandard Act',
    title: 'Failure to Warn, Secure, or Lockout / Tagout (LOTO)',
    description: 'Failing to isolate energy sources, bleed residual pressure, apply locks/tags, or post warnings.',
    linkedBasicCodes: ['PF-03', 'PF-04', 'PF-05', 'PF-07', 'JF-01', 'JF-02', 'JF-05', 'JF-06']
  },
  {
    code: 'SA-03',
    category: 'Substandard Act',
    title: 'Operating at Improper Speed or Rate',
    description: 'Driving, feeding material, or pressurizing/depressurizing systems too fast or outside safe limits.',
    linkedBasicCodes: ['PF-04', 'PF-06', 'PF-07', 'JF-01', 'JF-02', 'JF-06']
  },
  {
    code: 'SA-04',
    category: 'Substandard Act',
    title: 'Making Safety Devices or Interlocks Inoperable',
    description: 'Bypassing limit switches, removing physical guards, jumpering relays, or silencing alarms.',
    linkedBasicCodes: ['PF-04', 'PF-05', 'PF-07', 'JF-01', 'JF-02', 'JF-04', 'JF-06', 'JF-08']
  },
  {
    code: 'SA-05',
    category: 'Substandard Act',
    title: 'Using Defective or Improper Tools / Equipment',
    description: 'Continuing to operate equipment with known leaks, worn fittings, or using improvised tools.',
    linkedBasicCodes: ['PF-05', 'PF-07', 'JF-01', 'JF-03', 'JF-04', 'JF-05', 'JF-07']
  },
  {
    code: 'SA-06',
    category: 'Substandard Act',
    title: 'Failing to Use Required PPE Properly',
    description: 'Omission of face shields, chemical suits, harnesses, or wearing degraded/incorrectly rated PPE.',
    linkedBasicCodes: ['PF-03', 'PF-05', 'PF-07', 'JF-01', 'JF-03', 'JF-05', 'JF-06']
  },
  {
    code: 'SA-07',
    category: 'Substandard Act',
    title: 'Improper Loading, Placement, or Mixing',
    description: 'Overloading hoists/racks, unstable staging of parts, or incompatible chemical transfer setup.',
    linkedBasicCodes: ['PF-01', 'PF-05', 'PF-06', 'JF-01', 'JF-02', 'JF-05', 'JF-06']
  },
  {
    code: 'SA-08',
    category: 'Substandard Act',
    title: 'Improper Position or Line-of-Fire Exposure',
    description: 'Standing in the trajectory of stored energy, under suspended loads, or reaching into pinch zones.',
    linkedBasicCodes: ['PF-01', 'PF-03', 'PF-05', 'PF-06', 'JF-02', 'JF-05', 'JF-06']
  },
  {
    code: 'SA-09',
    category: 'Substandard Act',
    title: 'Servicing or Clearing Equipment in Operation',
    description: 'Cleaning, lubricating, unjamming, or adjusting machinery while still energized or pressurized.',
    linkedBasicCodes: ['PF-04', 'PF-05', 'PF-07', 'JF-01', 'JF-02', 'JF-05', 'JF-06']
  },

  // --- SUBSTANDARD CONDITIONS (SC) ---
  {
    code: 'SC-01',
    category: 'Substandard Condition',
    title: 'Inadequate Guards, Barriers, or Containment',
    description: 'Missing machine guards, unshielded flanges, absent handrails, or breached secondary containment.',
    linkedBasicCodes: ['JF-01', 'JF-02', 'JF-03', 'JF-04', 'JF-05', 'JF-08']
  },
  {
    code: 'SC-02',
    category: 'Substandard Condition',
    title: 'Inadequate or Improper Protective Equipment Provided',
    description: 'PPE on site is wrong rating for the hazard, unavailable at point of use, or poorly maintained.',
    linkedBasicCodes: ['JF-01', 'JF-02', 'JF-03', 'JF-04', 'JF-05', 'JF-06']
  },
  {
    code: 'SC-03',
    category: 'Substandard Condition',
    title: 'Defective Tools, Equipment, Valves, or Materials',
    description: 'Corroded hoses, seized pressure relief valves, faulty gauges, or fatigued mechanical components.',
    linkedBasicCodes: ['JF-02', 'JF-03', 'JF-04', 'JF-05', 'JF-07', 'JF-08']
  },
  {
    code: 'SC-04',
    category: 'Substandard Condition',
    title: 'Congested Work Area or Restricted Access',
    description: 'Cramped maintenance access, blocked egress, or blind corners shared by pedestrians and forklifts.',
    linkedBasicCodes: ['JF-01', 'JF-02', 'JF-05', 'JF-06']
  },
  {
    code: 'SC-05',
    category: 'Substandard Condition',
    title: 'Inadequate Warning Systems, Labels, or Gauges',
    description: 'Illegible pipe markings, broken pressure indicators, silent gas detectors, or missing LOTO points.',
    linkedBasicCodes: ['JF-01', 'JF-02', 'JF-03', 'JF-04', 'JF-05', 'JF-06']
  },
  {
    code: 'SC-06',
    category: 'Substandard Condition',
    title: 'Fire, Explosion, or Uncontrolled Reaction Hazard',
    description: 'Accumulation of flammable vapors, runaway exothermic heating, or incompatible chemical residues.',
    linkedBasicCodes: ['JF-02', 'JF-03', 'JF-04', 'JF-06', 'JF-07']
  },
  {
    code: 'SC-07',
    category: 'Substandard Condition',
    title: 'Poor Housekeeping or Surface Disorder',
    description: 'Oil/fluid spills on walkways, uncoiled hoses across aisles, or scrap accumulation.',
    linkedBasicCodes: ['PF-07', 'JF-01', 'JF-04', 'JF-06']
  },
  {
    code: 'SC-08',
    category: 'Substandard Condition',
    title: 'Hazardous Atmospheric or Thermal Environment',
    description: 'Toxic vapors, oxygen deficiency, extreme radiant heat, steam leaks, or high noise levels.',
    linkedBasicCodes: ['JF-02', 'JF-04', 'JF-05', 'JF-06']
  },
  {
    code: 'SC-09',
    category: 'Substandard Condition',
    title: 'Inadequate Illumination or Ventilation',
    description: 'Glare, shadows hiding hazards, failed task lighting, or insufficient local exhaust ventilation.',
    linkedBasicCodes: ['JF-02', 'JF-04', 'JF-05']
  }
];

// ============================================================================
// 3. SCAT BLOCK 4: BASIC / UNDERLYING CAUSES (PF & JF)
// ============================================================================
export const SCAT_BASIC_CAUSES: ScatBasicCauseItem[] = [
  // --- PERSONAL FACTORS (PF) ---
  {
    code: 'PF-01',
    category: 'Personal Factor',
    title: 'Inadequate Physical / Physiological Capability',
    description: 'Physical limitations relative to task ergonomic or sensory demands.',
    subItems: [
      'Inappropriate height, weight, size, strength, or reach for valve/equipment access',
      'Restricted range of body movement or vision/hearing deficiency',
      'Respiratory or environmental sensitivity'
    ],
    linkedNacCodes: ['NAC-02', 'NAC-04', 'NAC-05', 'NAC-08']
  },
  {
    code: 'PF-02',
    category: 'Personal Factor',
    title: 'Inadequate Mental / Psychological Capability',
    description: 'Cognitive load, memory, coordination, or comprehension mismatches with system complexity.',
    subItems: [
      'Slow reaction time or poor mechanical aptitude for complex sequence',
      'Memory failure on multi-step unassisted checklists',
      'Difficulty comprehending technical schematics'
    ],
    linkedNacCodes: ['NAC-02', 'NAC-04', 'NAC-12']
  },
  {
    code: 'PF-03',
    category: 'Personal Factor',
    title: 'Physical or Physiological Stress',
    description: 'Acute fatigue, shift exhaustion, thermal stress, or sensory overload degrading performance.',
    subItems: [
      'Fatigue due to excessive overtime, night shift rotation, or lack of rest',
      'Exposure to extreme heat, cold, noise, or vibration',
      'Hypoglycemia, illness, or medication effects'
    ],
    linkedNacCodes: ['NAC-01', 'NAC-04', 'NAC-06', 'NAC-10']
  },
  {
    code: 'PF-04',
    category: 'Personal Factor',
    title: 'Mental or Psychological Stress',
    description: 'Schedule pressure, conflicting instructions, distraction, or frustration inducing shortcuts.',
    subItems: [
      'Preoccupation with production targets or turnaround deadlines',
      'Conflicting demands between safety compliance and throughput speed',
      'Extreme monotony/complacency on routine tasks or confusing instructions'
    ],
    linkedNacCodes: ['NAC-01', 'NAC-02', 'NAC-04', 'NAC-06', 'NAC-11']
  },
  {
    code: 'PF-05',
    category: 'Personal Factor',
    title: 'Lack of Knowledge',
    description: 'Insufficient training, uncommunicated hazards, or misunderstood operating procedures.',
    subItems: [
      'Inadequate initial orientation or hazard awareness training',
      'Misunderstood SOP, LOTO diagram, or chemical SDS instructions',
      'Unaware of recent process/equipment modifications'
    ],
    linkedNacCodes: ['NAC-02', 'NAC-04', 'NAC-08', 'NAC-09', 'NAC-11']
  },
  {
    code: 'PF-06',
    category: 'Personal Factor',
    title: 'Lack of Skill',
    description: 'Insufficient hands-on practice, coaching, or rare execution of non-routine tasks.',
    subItems: [
      'Inadequate hands-on instruction or supervised qualification',
      'Infrequently performed task (e.g., annual turnaround or emergency isolation)',
      'Lack of simulator or drill practice on abnormal conditions'
    ],
    linkedNacCodes: ['NAC-02', 'NAC-04', 'NAC-06', 'NAC-07', 'NAC-12']
  },
  {
    code: 'PF-07',
    category: 'Personal Factor',
    title: 'Improper Motivation',
    description: 'System rewards unsafe shortcuts or penalizes safe behavior (time/effort disincentives).',
    subItems: [
      'Unsafe shortcut saves time/effort and is tacitly accepted by supervision',
      'Proper safe procedure is overly cumbersome or unrewarded',
      'Negative peer pressure or lack of positive safety reinforcement'
    ],
    linkedNacCodes: ['NAC-01', 'NAC-02', 'NAC-06', 'NAC-08', 'NAC-11']
  },

  // --- JOB / SYSTEM FACTORS (JF) ---
  {
    code: 'JF-01',
    category: 'Job / System Factor',
    title: 'Inadequate Leadership and/or Supervision',
    description: 'Unclear accountability, weak front-line oversight, or prioritizing production over barrier integrity.',
    subItems: [
      'Unclear or conflicting assignment of safety responsibility',
      'Inadequate pre-job briefing, walkdown, or permit verification',
      'Failure to correct known prior deviations or audit findings'
    ],
    linkedNacCodes: ['NAC-01', 'NAC-02', 'NAC-05', 'NAC-06', 'NAC-08', 'NAC-11']
  },
  {
    code: 'JF-02',
    category: 'Job / System Factor',
    title: 'Inadequate Engineering / Design / Change Management',
    description: 'Flawed human-factors design, missing inherent safeguards, or unassessed Management of Change (MOC).',
    subItems: [
      'Inadequate hazard assessment during design or facility layout',
      'Ergonomic/human-factors trap (valves or gauges placed out of reach/sight)',
      'Unassessed field modification (MOC bypass) or missing technical review'
    ],
    linkedNacCodes: ['NAC-03', 'NAC-04', 'NAC-10']
  },
  {
    code: 'JF-03',
    category: 'Job / System Factor',
    title: 'Inadequate Purchasing / Procurement / Material Control',
    description: 'Substandard parts, missing safety specs in requisitions, or unverified contractor/vendor supplies.',
    subItems: [
      'Safety specifications omitted from purchase orders (e.g., pressure/chemical rating)',
      'Improper material substitution or lack of receiving inspection/traceability',
      'Inadequate contractor pre-qualification or oversight'
    ],
    linkedNacCodes: ['NAC-03', 'NAC-09', 'NAC-10', 'NAC-12']
  },
  {
    code: 'JF-04',
    category: 'Job / System Factor',
    title: 'Inadequate Maintenance (Preventive & Corrective)',
    description: 'Deferred repairs, missing preventive inspection schedules, or incomplete maintenance sign-off.',
    subItems: [
      'Inadequate preventive lubrication, calibration, or relief-valve testing',
      'Known equipment defects deferred in maintenance backlog without interim controls',
      'Improper reassembly or lack of post-maintenance functional testing'
    ],
    linkedNacCodes: ['NAC-01', 'NAC-03', 'NAC-10']
  },
  {
    code: 'JF-05',
    category: 'Job / System Factor',
    title: 'Inadequate Tools, Equipment, and Instrumentation',
    description: 'Right tools or isolation devices unavailable, poorly placed, or human-factors mismatched.',
    subItems: [
      'Required specialty tools or LOTO devices unavailable at the job site',
      'Inadequate human-factors design of controls/displays',
      'Lack of backup instrumentation for critical parameters'
    ],
    linkedNacCodes: ['NAC-03', 'NAC-04', 'NAC-09', 'NAC-10']
  },
  {
    code: 'JF-06',
    category: 'Job / System Factor',
    title: 'Inadequate Work Standards / Procedures (SOP / JSA)',
    description: 'Procedures are missing, outdated, contradictory, or impractical to execute in the field.',
    subItems: [
      'Lack of written SOP or Job Safety Analysis (JSA) for critical/non-routine task',
      'Existing procedure contradicts actual field piping/equipment configuration',
      'Inadequate communication or accessibility of procedures at the workface'
    ],
    linkedNacCodes: ['NAC-01', 'NAC-04', 'NAC-06', 'NAC-08', 'NAC-11']
  },
  {
    code: 'JF-07',
    category: 'Job / System Factor',
    title: 'Excessive Wear and Tear',
    description: 'Components operated beyond design life, corroded, or subjected to harsh duty without monitoring.',
    subItems: [
      'Service life extended beyond OEM replacement intervals',
      'Inadequate corrosion/erosion monitoring on high-energy piping or hoses',
      'Harsh environmental loading without upgraded inspection frequency'
    ],
    linkedNacCodes: ['NAC-03', 'NAC-10']
  },
  {
    code: 'JF-08',
    category: 'Job / System Factor',
    title: 'Abuse, Misuse, or Normalization of Deviance',
    description: 'Long-standing workarounds or equipment misuse tolerated by the organization.',
    subItems: [
      'Intentional bypass of interlocks tolerated to clear frequent jams',
      'Equipment used outside design envelope without engineering approval',
      'Historical near-misses normalized as "part of the job"'
    ],
    linkedNacCodes: ['NAC-01', 'NAC-05', 'NAC-06', 'NAC-08']
  }
];

// ============================================================================
// 4. SCAT BLOCK 5: LACK OF CONTROL / MANAGEMENT SYSTEM NEEDS (NAC)
// ============================================================================
export const SCAT_NAC_ITEMS: ScatNacItem[] = [
  {
    code: 'NAC-01',
    title: 'Leadership, Accountability & Administration',
    description: 'Management safety policy, clear safety responsibilities, and stop-work authority enforcement.',
    pDesc: 'No formal safety accountability policy or stop-work authority program exists.',
    sDesc: 'Supervisor safety responsibilities and production-vs-safety escalation standards are vague.',
    cDesc: 'Stop-work authority and supervisory walkdown standards exist on paper but are not followed.'
  },
  {
    code: 'NAC-02',
    title: 'Management & Worker Competency Training',
    description: 'Structured onboarding, hazard qualification, refresher drills, and competency verification.',
    pDesc: 'No formal qualification or hands-on competency program exists for this operation.',
    sDesc: 'Training curriculum lacks specific coverage of abnormal energy isolation or emergency steps.',
    cDesc: 'Required training/recertification was skipped or signed off without practical verification.'
  },
  {
    code: 'NAC-03',
    title: 'Planned Inspections & Preventive Maintenance',
    description: 'Scheduled equipment integrity inspections, PM work orders, and critical barrier audits.',
    pDesc: 'No preventive maintenance or critical guard/valve inspection program is established.',
    sDesc: 'Inspection checklists omit critical wear components, relief valves, or hose expiry dates.',
    cDesc: 'Scheduled inspections/PMs were overdue, pencil-whipped, or findings were left uncorrected.'
  },
  {
    code: 'NAC-04',
    title: 'Critical Task Analysis & Work Procedures (SOP / JSA)',
    description: 'Systematic identification of critical tasks and development of step-by-step safe work procedures.',
    pDesc: 'No Job Safety Analysis (JSA) or critical task procedure program is in place.',
    sDesc: 'Written SOP/JSA is outdated, missing LOTO/bleed verification steps, or inaccurate.',
    cDesc: 'Valid SOP/JSA exists, but crew did not review or follow it during task execution.'
  },
  {
    code: 'NAC-05',
    title: 'Incident & Near-Miss Investigation System',
    description: 'Reporting, root cause analysis, and closure tracking of prior precursors and near-misses.',
    pDesc: 'No near-miss reporting or structured root cause analysis system exists.',
    sDesc: 'Investigation standards stop at worker blame ("be more careful") instead of systemic causes.',
    cDesc: 'Corrective actions from previous similar near-misses were never implemented or verified.'
  },
  {
    code: 'NAC-06',
    title: 'Planned Task Observation & Behavioral Coaching',
    description: 'Front-line supervisory observation of critical tasks to detect drift and coach safe execution.',
    pDesc: 'No planned task observation program exists for supervisors.',
    sDesc: 'Observation forms lack criteria for energy isolation and line-of-fire positioning.',
    cDesc: 'Supervisors rarely conduct field observations or ignore shortcuts when observed.'
  },
  {
    code: 'NAC-07',
    title: 'Emergency Preparedness & Response Drills',
    description: 'Emergency isolation, rescue readiness, chemical showers, and response simulations.',
    pDesc: 'No emergency response plan or rescue capability exists for this scenario.',
    sDesc: 'Emergency procedures do not specify rapid isolation valves or antidote/wash locations.',
    cDesc: 'Emergency showers/alarms were blocked, untested, or crew had not practiced drills.'
  },
  {
    code: 'NAC-08',
    title: 'Organizational Rules & Permit-to-Work (PTW / LOTO)',
    description: 'Permit-to-Work, Lockout/Tagout (LOTO), Confined Space, and Hot Work control systems.',
    pDesc: 'No formal Permit-to-Work or energy isolation (LOTO) program exists.',
    sDesc: 'LOTO standard lacks zero-energy verification (try-step) or multi-craft lock rules.',
    cDesc: 'Permit/LOTO rules were bypassed, locks omitted, or zero-energy try-step skipped.'
  },
  {
    code: 'NAC-09',
    title: 'Personal Protective Equipment (PPE) Program',
    description: 'Hazard-matched PPE specification, point-of-use availability, and fit/condition auditing.',
    pDesc: 'No formal PPE hazard assessment program exists.',
    sDesc: 'PPE standards do not specify chemical/thermal splash ratings for transfer operations.',
    cDesc: 'Specified PPE was unavailable in the work area or not worn during the task.'
  },
  {
    code: 'NAC-10',
    title: 'Engineering, Design & Management of Change (MOC)',
    description: 'Human-factors engineering, inherently safer design, and formal Management of Change reviews.',
    pDesc: 'No Management of Change (MOC) or engineering safety review program exists.',
    sDesc: 'Engineering standards lack human-factors reachability or fail-safe interlock criteria.',
    cDesc: 'Temporary jumper, hose change, or equipment modification was made without an MOC.'
  },
  {
    code: 'NAC-11',
    title: 'Shift Handover & Pre-Job Communications',
    description: 'Structured shift turnover logs, pre-job toolbox talks, and simultaneous operations (SIMOPS) coordination.',
    pDesc: 'No structured shift handover or pre-job briefing process exists.',
    sDesc: 'Handover protocol does not require logging bypassed guards, active permits, or valve states.',
    cDesc: 'Incoming shift was not briefed on partially isolated lines or active maintenance.'
  },
  {
    code: 'NAC-12',
    title: 'Purchasing, Contractor & Material Controls',
    description: 'Technical safety vetting of replacement parts, hoses, chemicals, and third-party contractors.',
    pDesc: 'No safety vetting process exists for procurement or contractor onboarding.',
    sDesc: 'Purchasing specs do not mandate OEM pressure/corrosion ratings on replacement parts.',
    cDesc: 'Uncertified replacement component was installed without quality receiving check.'
  }
];

// ============================================================================
// 5. DIAGNOSTIC QUALITY & ROOT CAUSE DEPTH EVALUATOR
// ============================================================================
export interface ScatQualityDiagnostic {
  rigorScore: number; // 0 - 100
  gradeLabel: 'Systemic Root Cause Verified' | 'Moderate Depth (Gaps Remain)' | 'Surface-Level / Incomplete';
  warnings: {
    severity: 'critical' | 'warning' | 'info';
    title: string;
    detail: string;
  }[];
  strengths: string[];
}

export const evaluateScatInvestigationQuality = (inv: ScatInvestigation): ScatQualityDiagnostic => {
  const warnings: ScatQualityDiagnostic['warnings'] = [];
  const strengths: string[] = [];
  let score = 0;

  // 1. Event Description & Contact check (up to 20 pts)
  if (inv.event_description.trim().length >= 25 && inv.contact_codes.length > 0) {
    score += 20;
    strengths.push(`Identified ${inv.contact_codes.length} energy contact transfer mechanism(s).`);
  } else {
    warnings.push({
      severity: 'warning',
      title: 'Incomplete Event / Contact Definition (Domino 1–2)',
      detail: 'Ensure the incident description is specific and at least one Contact / Energy Transfer code (EC) is selected.'
    });
  }

  // 2. Immediate Causes check & Blame Trap check (up to 25 pts)
  const selectedImmediate = SCAT_IMMEDIATE_CAUSES.filter(ic => inv.immediate_cause_codes.includes(ic.code));
  const acts = selectedImmediate.filter(ic => ic.category === 'Substandard Act');
  const conditions = selectedImmediate.filter(ic => ic.category === 'Substandard Condition');

  if (selectedImmediate.length > 0) {
    score += 15;
    if (acts.length > 0 && conditions.length === 0) {
      warnings.push({
        severity: 'warning',
        title: 'Human-Error Bias Alert (Domino 3)',
        detail: 'Only Substandard Acts (worker behaviors) are selected with zero Substandard Conditions. In SCAT, almost every unsafe act occurs alongside physical/environmental conditions (e.g., guarding, layout, gauges).'
      });
    } else if (conditions.length > 0) {
      score += 10;
      strengths.push('Balanced Immediate Cause analysis covering physical/system conditions alongside actions.');
    }
  } else {
    warnings.push({
      severity: 'critical',
      title: 'Missing Immediate Causes (Domino 3)',
      detail: 'Select at least one Substandard Act or Substandard Condition triggered by the Contact Type.'
    });
  }

  // 3. Basic Causes check (up to 25 pts)
  const selectedBasic = SCAT_BASIC_CAUSES.filter(bc => inv.basic_cause_codes.includes(bc.code));
  const personalFactors = selectedBasic.filter(bc => bc.category === 'Personal Factor');
  const jobFactors = selectedBasic.filter(bc => bc.category === 'Job / System Factor');

  if (selectedBasic.length > 0) {
    score += 15;
    if (personalFactors.length > 0 && jobFactors.length === 0) {
      warnings.push({
        severity: 'critical',
        title: 'Blame Trap Detected: No Job / System Factors (Domino 4)',
        detail: 'Stopping at Personal Factors (e.g., lack of knowledge or motivation) without identifying Job/System Factors (supervision, engineering, maintenance, work standards) fails to uncover systemic root causes.'
      });
    } else if (jobFactors.length > 0) {
      score += 10;
      strengths.push(`Traced symptoms to ${jobFactors.length} underlying Job / System root factor(s).`);
    }
  } else {
    warnings.push({
      severity: 'critical',
      title: 'Missing Basic / Underlying Causes (Domino 4)',
      detail: 'Immediate causes are only symptoms! You must drill into Personal and Job/System Basic Causes.'
    });
  }

  // Check cross-reference continuity between Domino 3 and Domino 4
  if (selectedImmediate.length > 0 && selectedBasic.length > 0) {
    const validLinkedBasic = new Set(selectedImmediate.flatMap(ic => ic.linkedBasicCodes));
    const hasLinked = selectedBasic.some(bc => validLinkedBasic.has(bc.code));
    if (!hasLinked) {
      warnings.push({
        severity: 'info',
        title: 'Non-Standard SCAT Cross-Reference (Domino 3 ➔ 4)',
        detail: 'None of the selected Basic Causes are in the standard SCAT cross-reference list for your selected Immediate Causes. Verify causal linkage.'
      });
    }
  }

  // Check cross-reference continuity between Domino 4 and Domino 5
  if (selectedBasic.length > 0 && inv.control_needs.length > 0) {
    const validLinkedNacs = new Set(selectedBasic.flatMap(bc => bc.linkedNacCodes));
    const hasLinkedNac = inv.control_needs.some(cn => validLinkedNacs.has(cn.nacCode));
    if (!hasLinkedNac) {
      warnings.push({
        severity: 'info',
        title: 'Non-Standard SCAT Cross-Reference (Domino 4 ➔ 5)',
        detail: 'None of the selected Management System Controls (NAC) are in the standard SCAT cross-reference list for your selected Basic Causes.'
      });
    }
  }

  // 4. Management System Lack of Control & P/S/C CAPA check (up to 30 pts)
  if (inv.control_needs.length > 0) {
    score += 15;
    const withPSC = inv.control_needs.filter(c => c.failures.length > 0);
    const withCAPA = inv.control_needs.filter(c => c.correctiveAction.trim().length > 10);
    if (withPSC.length === inv.control_needs.length && withCAPA.length === inv.control_needs.length) {
      score += 15;
      strengths.push(`Defined ${inv.control_needs.length} Management System control gap(s) with full P/S/C classification and CAPAs.`);
    } else {
      score += 5;
      warnings.push({
        severity: 'warning',
        title: 'Incomplete P/S/C or Corrective Action Plan (Domino 5)',
        detail: 'Ensure every selected Management System element specifies whether the failure was Program (P), Standards (S), or Compliance (C) and includes a concrete corrective action.'
      });
    }
  } else {
    warnings.push({
      severity: 'critical',
      title: 'Missing Management System Control Needs (Domino 5)',
      detail: 'A SCAT investigation is incomplete until Basic Causes are mapped to Management System (NAC) failures and corrective actions.'
    });
  }

  const gradeLabel =
    score >= 85
      ? 'Systemic Root Cause Verified'
      : score >= 55
        ? 'Moderate Depth (Gaps Remain)'
        : 'Surface-Level / Incomplete';

  return {
    rigorScore: Math.min(100, score),
    gradeLabel,
    warnings,
    strengths
  };
};

// ============================================================================
// 6. DEFAULT SEEDED SCAT INVESTIGATIONS
// ============================================================================
export const DEFAULT_SCAT_INVESTIGATIONS: ScatInvestigation[] = [
  {
    investigation_id: 'scat-inv-01',
    title: 'Boiler Blowdown Steam Scald During Valve Descaling',
    incident_date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    location: 'Utility Block C — Boiler #2',
    investigator: 'M. Frisbie (Lead RCA Specialist)',
    loss_category: 'Personal Injury / Illness',
    severity_potential: 'Major / Catastrophic',
    event_description:
      'While unbolting the bonnet on the primary boiler blowdown valve for annual descaling, trapped 180 PSI flash steam and condensate erupted from the flange, causing second-degree forearm scalds to the maintenance technician.',
    process_id: 'p1',
    contact_codes: ['EC-06', 'EC-07'],
    immediate_cause_codes: ['SA-02', 'SC-03', 'SC-05'],
    immediate_notes: {
      'SA-02': 'Upstream block valve was closed and locked, but the bleed/drain valve was plugged with scale and not verified for zero pressure.',
      'SC-03': 'Upstream gate valve seat had internal wire-drawing wear, allowing slow steam pass-by into the isolated spool.',
      'SC-05': 'Local pressure gauge between the block valve and blowdown valve had a cracked bourdon tube and read 0 PSI regardless of line pressure.'
    },
    basic_cause_codes: ['PF-04', 'PF-05', 'JF-04', 'JF-06'],
    basic_notes: {
      'PF-04': 'Turnaround schedule was 6 hours behind; technician felt pressure to open the flange before the afternoon shift handover.',
      'PF-05': 'Technician was unaware that scale buildup frequently clogs the 1/2-inch telltale bleed port without rodding.',
      'JF-04': 'Broken local pressure gauge had been reported 4 months prior on a work order but deferred as low priority.',
      'JF-06': 'Boiler LOTO procedure did not require rodding/verifying fluid flow from the bleed valve or checking gauge calibration before breaking flanges.'
    },
    control_needs: [
      {
        nacCode: 'NAC-04',
        failures: ['S'],
        correctiveAction: 'Revise High-Energy Steam LOTO SOP-104 to mandate double-block-and-bleed verification with physical bleed port rodding and independent thermal camera check prior to flange break.',
        owner: 'Process Safety Engineering',
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      },
      {
        nacCode: 'NAC-03',
        failures: ['S', 'C'],
        correctiveAction: 'Reclassify all isolation-boundary pressure gauges as Safety-Critical Instrumentation with mandatory 30-day repair SLA.',
        owner: 'Maintenance Superintendent',
        dueDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      }
    ],
    status: 'Completed / Verified',
    created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    investigation_id: 'scat-inv-02',
    title: 'Sulfuric Acid Unloading Camlock Hose Rupture',
    incident_date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    location: 'Chemical Dosing Area 2 — Bay B',
    investigator: 'S. Chen (HSE Investigator)',
    loss_category: 'Environmental Release',
    severity_potential: 'Serious',
    event_description:
      'During transfer of 98% concentrated sulfuric acid from a delivery tanker, the 2-inch flexible transfer hose ruptured near the male camlock fitting, spraying approximately 15 gallons of acid onto the containment pad.',
    process_id: 'p2',
    contact_codes: ['EC-06', 'EC-09'],
    immediate_cause_codes: ['SA-05', 'SC-01', 'SC-03'],
    immediate_notes: {
      'SA-05': 'Transfer hose with visible external kinking near the ferrule was connected and pressurized.',
      'SC-01': 'Flange/fitting spray shield sleeve had been removed the previous week and not replaced.',
      'SC-03': 'Internal EPDM liner of the hose was chemically degraded because an incompatible standard water hose had been substituted in stores.'
    },
    basic_cause_codes: ['JF-03', 'JF-04', 'JF-07'],
    basic_notes: {
      'JF-03': 'Warehouse procurement substituted a generic EPDM hose instead of PTFE-lined acid transfer hose due to vendor backorder.',
      'JF-04': 'Quarterly chemical hose hydrostatic/visual inspection program did not track hose serial tags.',
      'JF-07': 'Hose was stored coiled on the ground exposed to UV and vehicle traffic.'
    },
    control_needs: [
      {
        nacCode: 'NAC-12',
        failures: ['S', 'C'],
        correctiveAction: 'Lock ERP material master for chemical hoses so substitutions require formal Engineering MOC sign-off; color-code and tag all PTFE acid hoses.',
        owner: 'Supply Chain & Engineering Lead',
        dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      }
    ],
    status: 'In Review',
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
  }
];

// ============================================================================
// 7. INTERACTIVE SCAT TRAINING CASE STUDIES
// ============================================================================
export const SCAT_TRAINING_SCENARIOS: ScatTrainingScenario[] = [
  {
    scenario_id: 'train-01',
    title: 'Case 1: Primary Jaw Crusher Clearing Pinch Injury',
    difficulty: 'Beginner',
    industry: 'Mining & Mineral Processing',
    location: 'Ore Processing Plant — Crusher Deck',
    loss_category: 'Personal Injury / Illness',
    severity_potential: 'Major / Catastrophic',
    summary: 'An operator suffered a crushed hand when clearing a bridged boulder from the jaw crusher feed chute while the flywheel was still coasting down.',
    narrative:
      'At 02:15 AM during the night shift, oversized granite ore bridged across the throat of Primary Jaw Crusher #1. The operator hit the local E-Stop button on the console, walked down to the crusher deck, unlatched the hinged inspection gate, and reached in with a 4-foot prybar to dislodge a wedged rock. The heavy crusher flywheel—which takes 90 seconds to coast to a full stop after power cut—still had kinetic momentum. As the rock shifted, the toggle plate cycled once more, pinching the prybar and crushing the operator’s gloved left hand against the chute wall.',
    evidenceClues: [
      {
        category: 'Scene Observation',
        text: 'The hinged inspection gate had an electromagnetic safety interlock switch, but a steel bolt had been taped over the actuator magnet to keep the gate unlocked at all times.',
        hintDomino: 'Immediate Cause'
      },
      {
        category: 'Witness Interview',
        text: 'Operator statement: "Rock bridges happen 4 or 5 times a shift when wet ore comes from Pit B. If we do a full main-breaker LOTO in the MCC downstairs and wait 2 minutes for the flywheel every time, we lose an hour of tonnage and get called on the radio by the control room."',
        hintDomino: 'Basic Cause'
      },
      {
        category: 'Maintenance / Document Log',
        text: 'The hydraulic rock-breaker boom mounted above the crusher—designed to clear jams remotely—has been out of service for 3 weeks awaiting a replacement hydraulic seal kit.',
        hintDomino: 'Basic Cause'
      },
      {
        category: 'Management Audit',
        text: 'Supervisor task observations had not been performed on the night shift in 6 months, and no interim JSA was issued when the remote hydraulic rock-breaker went out of service.',
        hintDomino: 'Lack of Control'
      }
    ],
    expectedContactCodes: ['EC-05', 'EC-02'],
    expectedImmediateCodes: ['SA-02', 'SA-04', 'SA-09', 'SC-01', 'SC-03'],
    expectedBasicCodes: ['PF-04', 'PF-07', 'JF-01', 'JF-04', 'JF-06', 'JF-08'],
    expectedNacCodes: [
      { nacCode: 'NAC-03', expectedPSC: ['C'] },
      { nacCode: 'NAC-04', expectedPSC: ['S', 'C'] },
      { nacCode: 'NAC-06', expectedPSC: ['C'] },
      { nacCode: 'NAC-08', expectedPSC: ['C'] }
    ],
    debriefExplanation:
      'A classic surface-level investigation would stop at "Worker bypassed interlock and failed to LOTO" (SA-02 / SA-04). Using SCAT, we trace *why* the shortcut happened: the remote hydraulic rock-breaker was broken for 3 weeks (JF-04 Inadequate Maintenance), no interim safe procedure was created for manual clearing (JF-06 Inadequate Work Standards), production pressure penalized the 15-minute downstairs MCC lockout walk (PF-04 / PF-07), and the taped interlock had been normalized across shifts without supervisory correction (JF-01 / JF-08).'
  },
  {
    scenario_id: 'train-02',
    title: 'Case 2: Switchgear 480V Arc Flash During MCC Bucket Racking',
    difficulty: 'Intermediate',
    industry: 'Heavy Manufacturing & Utilities',
    location: 'Substation B — MCC Room 4',
    loss_category: 'High-Potential Near Miss',
    severity_potential: 'Major / Catastrophic',
    summary: 'An electrician experienced a 480V arc flash while racking in a replacement motor starter bucket on an energized bus; the bucket shutter mechanism jammed and shorted phase-to-ground.',
    narrative:
      'At 14:30, a maintenance electrician was assigned to swap out a failed 50HP pump starter bucket in 480V Motor Control Center (MCC) Lineup 4B. Because the MCC bus also fed two active cooling tower fans, operations declined to de-energize the entire vertical bus section. While the electrician pushed the replacement bucket into the energized stabs, a bent mechanical guide pin caused the stab assembly to cock sideways, contact-arcing against the grounded steel housing. The upstream main breaker tripped in 4 cycles, vaporizing the copper stabs and scorching the cabinet door.',
    evidenceClues: [
      {
        category: 'Scene Observation',
        text: 'The electrician was wearing standard FR cotton shirt and safety glasses, rather than the Category 3 (25 cal/cm²) Arc Flash Suit required by the panel label.',
        hintDomino: 'Immediate Cause'
      },
      {
        category: 'Maintenance / Document Log',
        text: 'The replacement MCC bucket came from the "refurbished spares" shelf in the electrical shop. Its guide pin had been slightly bent when dropped two months ago, and there is no pre-installation dimensional check sheet for spare buckets.',
        hintDomino: 'Basic Cause'
      },
      {
        category: 'Witness Interview',
        text: 'Lead Electrician: "Our Energized Electrical Work Permit policy says racking buckets on a live 480V bus is routine maintenance and doesn’t require a live-work permit—even though industry standard NFPA 70E treats racking on an energized bus as high-risk energized work."',
        hintDomino: 'Lack of Control'
      },
      {
        category: 'Scene Observation',
        text: 'The Category 3 Arc Flash hood in the substation locker had a cracked polycarbonate visor and missing ventilation pack.',
        hintDomino: 'Immediate Cause'
      }
    ],
    expectedContactCodes: ['EC-08', 'EC-07'],
    expectedImmediateCodes: ['SA-05', 'SA-06', 'SA-09', 'SC-02', 'SC-03'],
    expectedBasicCodes: ['PF-05', 'JF-02', 'JF-03', 'JF-04', 'JF-06'],
    expectedNacCodes: [
      { nacCode: 'NAC-04', expectedPSC: ['S'] },
      { nacCode: 'NAC-08', expectedPSC: ['S', 'C'] },
      { nacCode: 'NAC-09', expectedPSC: ['C'] },
      { nacCode: 'NAC-12', expectedPSC: ['S'] }
    ],
    debriefExplanation:
      'SCAT reveals both hardware and management system root causes: (1) Defective refurbished spare bucket installed without pre-use inspection (SC-03 -> JF-03/JF-04 -> NAC-12 Standards); (2) Racking on an energized bus was misclassified by obsolete site rules as "routine" exempt from an Energized Work Permit (SA-09 -> JF-06 -> NAC-08 Standards Inadequate); and (3) Degraded arc-flash PPE in the substation locker was not maintained (SC-02 -> JF-04 -> NAC-09 Compliance).'
  },
  {
    scenario_id: 'train-03',
    title: 'Case 3: Nitrogen Purge Confined Space Asphyxiation Near-Miss',
    difficulty: 'Advanced',
    industry: 'Petrochemical & Refining',
    location: 'Reactor Unit 3 — Vessel V-301',
    loss_category: 'High-Potential Near Miss',
    severity_potential: 'Major / Catastrophic',
    summary: 'An inspector preparing to enter a reactor vessel collapsed at the manway skirt after nitrogen back-leaked through a single isolation valve; personal 4-gas monitor alarmed at 14.2% O2.',
    narrative:
      'During a turnaround on Reactor V-301, the vessel had been purged with nitrogen the previous night and then ventilated with air blowers for morning inspection entry. At 07:15 AM, the Confined Space Attendant tested the internal atmosphere from the top manway (20.9% O2). At 08:40 AM, as the API inspector leaned over the lower skirt manway to set up lighting, his personal 4-gas clip monitor went into high alarm at 14.2% O2. He felt dizzy, stepped back immediately, and evacuated safely.',
    evidenceClues: [
      {
        category: 'Scene Observation',
        text: 'The 1-inch utility nitrogen purge manifold connected to the bottom of V-301 was only isolated with a single quarter-turn ball valve—no physical blind flange (skillet) or physical disconnection had been installed.',
        hintDomino: 'Immediate Cause'
      },
      {
        category: 'Scene Observation',
        text: 'A contractor crew working on adjacent Vessel V-302 had accidentally bumped the shared nitrogen manifold lever handle from 90° closed to ~15° cracked open while dragging welding leads through the congested pipe rack.',
        hintDomino: 'Immediate Cause'
      },
      {
        category: 'Maintenance / Document Log',
        text: 'Night-to-day shift handover log stated "V-301 isolated and ready for entry," even though the blinding crew had run out of 150# 1-inch spectacle blinds on night shift and left the utility N2 line unblinded.',
        hintDomino: 'Basic Cause'
      },
      {
        category: 'Management Audit',
        text: 'The Confined Space Entry Permit was signed by the Area Supervisor at the control room desk without walking down the physical blind list on the vessel.',
        hintDomino: 'Lack of Control'
      }
    ],
    expectedContactCodes: ['EC-09', 'EC-06'],
    expectedImmediateCodes: ['SA-02', 'SC-01', 'SC-04', 'SC-08'],
    expectedBasicCodes: ['PF-03', 'JF-01', 'JF-02', 'JF-05', 'JF-06'],
    expectedNacCodes: [
      { nacCode: 'NAC-01', expectedPSC: ['C'] },
      { nacCode: 'NAC-08', expectedPSC: ['S', 'C'] },
      { nacCode: 'NAC-11', expectedPSC: ['S', 'C'] }
    ],
    debriefExplanation:
      'Why did lethal nitrogen enter a permitted confined space? Tracing the SCAT chain: (1) Contact with oxygen-deficient atmosphere (EC-09) stemmed from an unblinded nitrogen line (SA-02 / SC-01) and congested pipe rack where welding leads snagged an unguarded quarter-turn valve handle (SC-04); (2) Basic causes included missing spectacle blinds at the jobsite (JF-05), inaccurate shift turnover communication (NAC-11), and desk-signing of the Confined Space Entry Permit without field verification of positive isolation (JF-01 -> NAC-08 Compliance).'
  }
];
