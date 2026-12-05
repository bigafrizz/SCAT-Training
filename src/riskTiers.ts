// =============================================================================
// Single source of truth for classifying a C x L x V risk score (0-125).
// Every screen (Dashboard KPIs/filters, Process cards, Details, Simulator,
// Risk Matrix dots) MUST use these helpers so the same score never gets a
// different label on different pages.
//
// Tier boundaries split the 1-125 range at 25 / 50 / 75 (20% / 40% / 60%
// of the max score) to give four tiers matching the 4-color risk matrix.
// Adjust RISK_TIER_BOUNDS here to change them app-wide.
// =============================================================================

export type RiskTier = 'eliminated' | 'low' | 'medium' | 'high' | 'extreme';

/** Inclusive upper bound of each tier. Scores above `high` are Extreme. */
export const RISK_TIER_BOUNDS = {
  low: 24,
  medium: 49,
  high: 74
} as const;

export const getRiskTier = (score: number): RiskTier => {
  if (score <= 0) return 'eliminated';
  if (score <= RISK_TIER_BOUNDS.low) return 'low';
  if (score <= RISK_TIER_BOUNDS.medium) return 'medium';
  if (score <= RISK_TIER_BOUNDS.high) return 'high';
  return 'extreme';
};

export interface RiskTierStyle {
  label: string;
  /** Human-readable score range, e.g. "25-49" */
  range: string;
  text: string;
  border: string;
  bg: string;
  ring: string;
  /** SVG stroke utility class */
  stroke: string;
  /** Solid background for small indicator dots */
  dot: string;
  /** Raw hex color for SVG fills/markers */
  hex: string;
}

// NOTE: class names are written out in full so Tailwind's scanner picks them up.
export const RISK_TIER_STYLES: Record<RiskTier, RiskTierStyle> = {
  eliminated: {
    label: 'Eliminated',
    range: '0',
    text: 'text-emerald-400',
    border: 'border-emerald-500/30',
    bg: 'bg-emerald-500/10',
    ring: 'ring-emerald-500/20',
    stroke: 'stroke-emerald-500',
    dot: 'bg-emerald-400',
    hex: '#10b981'
  },
  low: {
    label: 'Low Risk',
    range: `1-${RISK_TIER_BOUNDS.low}`,
    text: 'text-emerald-400',
    border: 'border-emerald-500/30',
    bg: 'bg-emerald-500/10',
    ring: 'ring-emerald-500/20',
    stroke: 'stroke-emerald-500',
    dot: 'bg-emerald-400',
    hex: '#10b981'
  },
  medium: {
    label: 'Medium Risk',
    range: `${RISK_TIER_BOUNDS.low + 1}-${RISK_TIER_BOUNDS.medium}`,
    text: 'text-yellow-400',
    border: 'border-yellow-500/30',
    bg: 'bg-yellow-500/10',
    ring: 'ring-yellow-500/20',
    stroke: 'stroke-yellow-400',
    dot: 'bg-yellow-400',
    hex: '#facc15'
  },
  high: {
    label: 'High Risk',
    range: `${RISK_TIER_BOUNDS.medium + 1}-${RISK_TIER_BOUNDS.high}`,
    text: 'text-orange-400',
    border: 'border-orange-500/30',
    bg: 'bg-orange-500/10',
    ring: 'ring-orange-500/20',
    stroke: 'stroke-orange-500',
    dot: 'bg-orange-400',
    hex: '#f97316'
  },
  extreme: {
    label: 'Extreme Risk',
    range: `${RISK_TIER_BOUNDS.high + 1}+`,
    text: 'text-rose-400',
    border: 'border-rose-500/30',
    bg: 'bg-rose-500/10',
    ring: 'ring-rose-500/20',
    stroke: 'stroke-rose-500',
    dot: 'bg-rose-500',
    hex: '#f43f5e'
  }
};

export const getRiskTierStyle = (score: number): RiskTierStyle => RISK_TIER_STYLES[getRiskTier(score)];
