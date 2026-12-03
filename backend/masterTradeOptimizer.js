/**
 * Bartexova Adaptive Multi-Party Skill Barter Optimization and Settlement Engine
 * 
 * Unifies:
 * 1. Multi-Party Skill Exchange Graph Discovery (matchingEngine.js)
 * 2. Closed-Loop Adaptive Skill Valuation & Relative Parity (skillValuationEngine.js)
 * 3. Non-Telescoping Cycle Settlement-Obligation Dispersion Constraint Δ_cycle (masterTradeOptimizer.js)
 * 4. Multi-Feature Spatial Safety Venue Evaluator (safeZones.js)
 * 5. Multi-Skill Synergy & Spatio-Temporal Overlap (skillEntanglementEngine.js)
 * 
 * Two-Stage Optimization Architecture:
 * Stage 1: True Non-Dominated Pareto Dominance Filtering (x_i ≻ x_j) -> Pareto Frontier P
 * Stage 2: Deterministic Preference Ranking over Non-Dominated Set P using Scalar Decision Function S(x)
 */

import { findTwoSidedMatches, findMultiPartyCycles } from './matchingEngine.js';
import { getDynamicNearbySafeZones } from './safeZones.js';
import { evaluateSkillValuation, calculateExchangeParityRatio } from './skillValuationEngine.js';
import { calculateSkillCoherence, calculateSpatioTemporalOverlap } from './skillEntanglementEngine.js';

/**
 * Non-Telescoping Cycle Settlement-Obligation Dispersion Constraint Evaluator
 * Computes individual participant settlement obligations O_i = q_i * V_i,
 * calculates the mean cycle settlement baseline O_bar = (1/N) * Σ O_i,
 * and derives the cycle settlement-obligation dispersion as:
 * 
 * Δ_cycle = Σ |O_i - O_bar|
 * 
 * Feasibility Condition: Δ_cycle <= epsilon (where epsilon in [epsilon_min, epsilon_max])
 */
export async function evaluateCycleSettlementObligationDispersionConstraint(cycleLegs = [], db = null, epsilon = 3.50) {
  if (!cycleLegs || cycleLegs.length === 0) {
    return { netCycleCreditDelta: 0.0, isCycleFeasible: true, legEvaluations: [] };
  }

  const N = cycleLegs.length;
  const legEvaluations = [];
  let totalCycleObligation = 0.0;

  // 1. Calculate individual participant settlement obligations O_i = q_i * V_i
  for (let i = 0; i < N; i++) {
    const leg = cycleLegs[i];
    const duration_i = leg.durationHours || 1.0;

    const eval_i = await evaluateSkillValuation({
      title: leg.skill.title,
      category: leg.skill.category,
      providerStats: leg.fromUser,
      db
    });

    const obligation_i = parseFloat((duration_i * eval_i.hourlyCreditValue).toFixed(2));
    totalCycleObligation += obligation_i;

    legEvaluations.push({
      fromUser: leg.fromUser,
      toUser: leg.toUser,
      skill: leg.skill,
      durationHours: duration_i,
      hourlyCreditValue: eval_i.hourlyCreditValue,
      obligation_i
    });
  }

  // 2. Mean cycle settlement baseline O_bar = (1/N) * Σ O_i
  const O_bar = parseFloat((totalCycleObligation / N).toFixed(2));

  // 3. Cycle settlement-obligation dispersion Δ_cycle = Σ |O_i - O_bar|
  let netCycleCreditDelta = 0.0;
  for (const legEval of legEvaluations) {
    legEval.deviationFromBaseline = parseFloat(Math.abs(legEval.obligation_i - O_bar).toFixed(2));
    netCycleCreditDelta += legEval.deviationFromBaseline;
  }

  netCycleCreditDelta = parseFloat(netCycleCreditDelta.toFixed(2));
  const isCycleFeasible = netCycleCreditDelta <= epsilon;

  return {
    netCycleCreditDelta,
    O_bar,
    epsilon,
    isCycleFeasible,
    legEvaluations,
    constraintStatus: isCycleFeasible
      ? `Cycle-Level Settlement-Obligation Dispersion Balanced (Dev: ${netCycleCreditDelta} <= ${epsilon})`
      : `Cycle-Level Settlement-Obligation Dispersion Exceeds Epsilon (${netCycleCreditDelta} > ${epsilon})`
  };
}

export const evaluateCycleValuationBalanceConstraint = evaluateCycleSettlementObligationDispersionConstraint;
export const evaluateCycleValuationConservation = evaluateCycleSettlementObligationDispersionConstraint;

/**
 * Stage 1: True Pareto Dominance Check (A ≻ B)
 */
export function ParetoDominates(candA, candB) {
  const vecA = [
    candA.breakdown.matchConfidenceScore,
    candA.breakdown.valuationParityScore,
    candA.breakdown.spatialSafetyScore,
    candA.breakdown.synergyHarmonyScore
  ];

  const vecB = [
    candB.breakdown.matchConfidenceScore,
    candB.breakdown.valuationParityScore,
    candB.breakdown.spatialSafetyScore,
    candB.breakdown.synergyHarmonyScore
  ];

  let atLeastAsGood = true;
  let strictlyBetter = false;

  for (let i = 0; i < vecA.length; i++) {
    if (vecA[i] < vecB[i]) {
      atLeastAsGood = false;
      break;
    }
    if (vecA[i] > vecB[i]) {
      strictlyBetter = true;
    }
  }

  return atLeastAsGood && strictlyBetter;
}

/**
 * Stage 1: Compute Non-Dominated Pareto Frontier Set P
 */
export function computeParetoFrontier(candidatesArray) {
  const paretoFrontier = [];

  for (let i = 0; i < candidatesArray.length; i++) {
    const candA = candidatesArray[i];
    let isDominated = false;

    for (let j = 0; j < candidatesArray.length; j++) {
      if (i === j) continue;
      const candB = candidatesArray[j];

      if (ParetoDominates(candB, candA)) {
        isDominated = true;
        break;
      }
    }

    if (!isDominated) {
      paretoFrontier.push({
        ...candA,
        isParetoOptimal: true
      });
    }
  }

  return paretoFrontier;
}

/**
 * Multi-Objective Performance Vector Evaluator
 */
export async function evaluateTradeParetoScore({ userA, userB, skillOfferedByA, skillOfferedByB, db = null }) {
  const coherence = calculateSkillCoherence([skillOfferedByA], [skillOfferedByB]);
  const matchConfidenceScore = Math.round(coherence * 100);

  const parityEval = await calculateExchangeParityRatio({
    skillA: skillOfferedByA,
    providerA: userA,
    skillB: skillOfferedByB,
    providerB: userB,
    db
  });

  const valuationParityScore = Math.round(Math.max(40, 100 - (Math.abs(parityEval.exchangeParity.boundedParityRatio - 1.0) * 30)));

  let spatialSafetyScore = 85;
  let recommendedSafeZone = null;

  if (userA.latitude != null && userA.longitude != null && userB.latitude != null && userB.longitude != null) {
    const safeZones = await getDynamicNearbySafeZones({
      lat: userA.latitude,
      lng: userA.longitude,
      partnerLat: userB.latitude,
      partnerLng: userB.longitude,
      maxDistanceKm: 15
    });

    if (safeZones.length > 0) {
      recommendedSafeZone = safeZones[0];
      spatialSafetyScore = recommendedSafeZone.safetyScore || 90;
    }
  }

  const spatioTemporalOverlap = calculateSpatioTemporalOverlap({
    scheduleA: userA.schedule || ['weekend_afternoon'],
    locA: { latitude: userA.latitude, longitude: userA.longitude },
    scheduleB: userB.schedule || ['weekend_afternoon'],
    locB: { latitude: userB.latitude, longitude: userB.longitude }
  });
  const synergyHarmonyScore = Math.round(((coherence * 0.5) + (spatioTemporalOverlap * 0.5)) * 100);

  // Stage 2 Scalar Preference Decision Score S(x)
  const w1 = 0.30, w2 = 0.25, w3 = 0.25, w4 = 0.20;
  const masterScore = Math.round(
    (w1 * matchConfidenceScore) +
    (w2 * valuationParityScore) +
    (w3 * spatialSafetyScore) +
    (w4 * synergyHarmonyScore)
  );

  return {
    masterScore,
    breakdown: {
      matchConfidenceScore,
      valuationParityScore,
      spatialSafetyScore,
      synergyHarmonyScore
    },
    valuationParity: parityEval,
    recommendedSafeZone,
    tradeQualityLabel: masterScore >= 88
      ? 'Optimal Master Non-Dominated Match'
      : masterScore >= 75
      ? 'High-Harmony Trade Match'
      : 'Standard Exchange Match'
  };
}

/**
 * Two-Stage Global Multi-Objective Trade Optimization Engine
 * Stage 1: Pareto Dominance Filtering -> Pareto Frontier P
 * Stage 2: Deterministic Preference Ranking over Non-Dominated Set P
 */
export async function findGlobalOptimalTrades(currentUser, allUsers, db = null) {
  if (!currentUser) return [];

  const reciprocalMatches = findTwoSidedMatches(currentUser, allUsers);
  const multiPartyCycles = findMultiPartyCycles(currentUser, allUsers);

  const rawEvaluatedCandidates = [];

  // Evaluate 1:1 Reciprocal Matches
  for (const match of reciprocalMatches) {
    const candidateUser = allUsers.find(u => u._id.toString() === match.matchedUser._id);
    if (!candidateUser) continue;

    const paretoEval = await evaluateTradeParetoScore({
      userA: currentUser,
      userB: candidateUser,
      skillOfferedByA: match.youOffer,
      skillOfferedByB: match.theyOffer,
      db
    });

    rawEvaluatedCandidates.push({
      tradeType: 'DIRECT_TWO_SIDED',
      matchedUser: match.matchedUser,
      youOffer: match.youOffer,
      theyOffer: match.theyOffer,
      masterScore: paretoEval.masterScore,
      breakdown: paretoEval.breakdown,
      valuationParity: paretoEval.valuationParity,
      recommendedSafeZone: paretoEval.recommendedSafeZone,
      tradeQualityLabel: paretoEval.tradeQualityLabel
    });
  }

  // Evaluate Multi-Party Cycles with Non-Telescoping Cycle Settlement-Obligation Dispersion Constraint
  for (const cycle of multiPartyCycles) {
    const cycleConstraint = await evaluateCycleSettlementObligationDispersionConstraint(cycle.legs, db);
    if (!cycleConstraint.isCycleFeasible) continue;

    const legScores = [];
    for (const leg of cycle.legs) {
      const fromU = allUsers.find(u => u._id.toString() === leg.fromUser._id) || currentUser;
      const toU = allUsers.find(u => u._id.toString() === leg.toUser._id) || currentUser;

      const evalResult = await evaluateTradeParetoScore({
        userA: fromU,
        userB: toU,
        skillOfferedByA: leg.skill,
        skillOfferedByB: { title: 'Cycle Skill Exchange', category: 'General' },
        db
      });
      legScores.push(evalResult.masterScore);
    }

    const bottleneckScore = Math.min(...legScores);

    rawEvaluatedCandidates.push({
      tradeType: cycle.cycleType,
      cycleLength: cycle.cycleLength,
      cycleLegs: cycle.legs,
      cycleValuationConstraint: cycleConstraint,
      masterScore: bottleneckScore,
      breakdown: {
        matchConfidenceScore: bottleneckScore,
        valuationParityScore: bottleneckScore,
        spatialSafetyScore: 85,
        synergyHarmonyScore: bottleneckScore
      },
      tradeQualityLabel: bottleneckScore >= 80 ? 'Optimal Balanced Multi-Party Cycle' : 'Standard Multi-Party Cycle'
    });
  }

  // Stage 1: Filter Non-Dominated Pareto Frontier P
  const paretoFrontier = computeParetoFrontier(rawEvaluatedCandidates);

  // Stage 2: Rank Non-Dominated Candidates by Scalar Preference Function S(x)
  return paretoFrontier.sort((a, b) => b.masterScore - a.masterScore);
}
