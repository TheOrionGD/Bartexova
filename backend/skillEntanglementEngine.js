/**
 * Bartexova Multi-Skill Synergy & Spatio-Temporal Bundle Optimization Engine
 * 
 * Solves multi-skill trade bundle optimization using mathematical synergy vectors,
 * spatio-temporal schedule overlap distributions, and friction energy minimization:
 * 
 * J_friction(Trade) = - α * SynergyCoherence(Skills_A, Skills_B) - β * SpatioTemporalOverlap(Ψ_A, Ψ_B) + γ * |ΔV|
 * 
 * Modules:
 * 1. Multi-Skill Vector Synergy Coherence Matrix
 * 2. Spatio-Temporal Schedule & Distance Overlap Distribution
 * 3. Friction Energy Minimizing Trade Package Recommender
 */

import { evaluateSkillValuation } from './skillValuationEngine.js';

// Pre-defined skill synergy clusters for complementarity coherence calculation
const SYNERGY_CLUSTERS = [
  ['programming', 'web', 'coding', 'design', 'ui', 'ux', 'seo'],
  ['music', 'instruments', 'singing', 'production', 'audio'],
  ['fitness', 'nutrition', 'coaching', 'wellness', 'yoga'],
  ['cooking', 'baking', 'culinary', 'meal prep'],
  ['language', 'conversation', 'grammar', 'translation'],
  ['gardening', 'horticulture', 'landscaping', 'plants']
];

/**
 * Calculate Multi-Skill Synergy Coherence Matrix C
 */
export function calculateSkillCoherence(skillsA = [], skillsB = []) {
  if (!skillsA.length || !skillsB.length) return 0.50;

  let coherenceSum = 0;
  let pairCount = 0;

  for (const sA of skillsA) {
    const titleA = (sA.title || '').toLowerCase();
    const catA = (sA.category || '').toLowerCase();

    for (const sB of skillsB) {
      const titleB = (sB.title || '').toLowerCase();
      const catB = (sB.category || '').toLowerCase();

      pairCount++;

      const isSynergistic = SYNERGY_CLUSTERS.some(cluster =>
        cluster.some(w => titleA.includes(w) || catA.includes(w)) &&
        cluster.some(w => titleB.includes(w) || catB.includes(w))
      );

      if (isSynergistic) {
        coherenceSum += 0.90;
      } else {
        coherenceSum += 0.60;
      }
    }
  }

  const avgCoherence = pairCount > 0 ? coherenceSum / pairCount : 0.50;
  return parseFloat(Math.min(1.0, Math.max(0.1, avgCoherence)).toFixed(2));
}

/**
 * Calculate Spatio-Temporal Schedule & Distance Overlap Distribution Ψ(t, L)
 */
export function calculateSpatioTemporalOverlap({ scheduleA = [], locA = {}, scheduleB = [], locB = {} }) {
  let scheduleScore = 0.50;
  if (scheduleA.length > 0 && scheduleB.length > 0) {
    const commonSlots = scheduleA.filter(slot => scheduleB.includes(slot));
    scheduleScore = commonSlots.length > 0 ? 0.90 : 0.30;
  }

  let geoScore = 0.80;
  if (locA.latitude != null && locA.longitude != null && locB.latitude != null && locB.longitude != null) {
    const R = 6371;
    const dLat = (locB.latitude - locA.latitude) * (Math.PI / 180);
    const dLon = (locB.longitude - locA.longitude) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(locA.latitude * (Math.PI / 180)) * Math.cos(locB.latitude * (Math.PI / 180)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distKm = R * c;

    // Exponential distance decay: e^(-dist/10)
    geoScore = Math.exp(-distKm / 10);
  }

  const combinedOverlap = (scheduleScore * 0.6) + (geoScore * 0.4);
  return parseFloat(Math.min(1.0, Math.max(0.1, combinedOverlap)).toFixed(2));
}

/**
 * Compute Friction Energy Metric J_friction(Trade)
 */
export function calculateTradeFrictionEnergy({ coherence, spatioTemporalOverlap, valuationDelta }) {
  const alpha = 0.45;
  const beta = 0.35;
  const gamma = 0.20;

  const energy = (-alpha * coherence) - (beta * spatioTemporalOverlap) + (gamma * Math.abs(valuationDelta));
  return parseFloat(energy.toFixed(3));
}

/**
 * Synergy-Optimized Multi-Skill Trade Package Recommender
 */
export async function findOptimalEntangledBundles({ userA, userB, db = null }) {
  const offeredA = userA.skillsOffered || [];
  const wantedA = userA.skillsWanted || [];
  const offeredB = userB.skillsOffered || [];
  const wantedB = userB.skillsWanted || [];

  const bundles = [];

  for (const skillA of offeredA) {
    for (const skillB of offeredB) {
      const isAOfferedToB = wantedB.some(w => (w.category || '').toLowerCase() === (skillA.category || '').toLowerCase() || (skillA.title || '').toLowerCase().includes((w.title || '').toLowerCase()));
      const isBOfferedToA = wantedA.some(w => (w.category || '').toLowerCase() === (skillB.category || '').toLowerCase() || (skillB.title || '').toLowerCase().includes((w.title || '').toLowerCase()));

      const coherence = calculateSkillCoherence([skillA], [skillB]);
      const overlap = calculateSpatioTemporalOverlap({
        scheduleA: userA.schedule || ['weekend_afternoon'],
        locA: { latitude: userA.latitude, longitude: userA.longitude },
        scheduleB: userB.schedule || ['weekend_afternoon'],
        locB: { latitude: userB.latitude, longitude: userB.longitude }
      });

      const evalA = await evaluateSkillValuation({ title: skillA.title, category: skillA.category, providerStats: userA, db });
      const evalB = await evaluateSkillValuation({ title: skillB.title, category: skillB.category, providerStats: userB, db });

      const valuationDelta = Math.abs(evalA.valuationScore - evalB.valuationScore);
      const frictionEnergy = calculateTradeFrictionEnergy({ coherence, spatioTemporalOverlap: overlap, valuationDelta });

      const harmonyScore = Math.min(99, Math.max(40, Math.round((0.80 - frictionEnergy) * 100)));

      bundles.push({
        packageId: `synergy-${skillA.title.toLowerCase().replace(/\s+/g, '-')}-${skillB.title.toLowerCase().replace(/\s+/g, '-')}`,
        offerUserA: skillA,
        offerUserB: skillB,
        coherence,
        spatioTemporalOverlap: overlap,
        frictionEnergy,
        harmonyScore,
        reciprocalMatch: isAOfferedToB && isBOfferedToA,
        recommendedPackageText: `Trade 1 hr of ${skillA.title} for 1 hr of ${skillB.title} (${harmonyScore}% Synergy Harmony)`
      });
    }
  }

  return bundles.sort((a, b) => a.frictionEnergy - b.frictionEnergy);
}

// Alias for Hamiltonian metric
export const calculateHamiltonianEnergy = calculateTradeFrictionEnergy;
