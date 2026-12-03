/**
 * Bartexova Closed-Loop Adaptive Skill Exchange Valuation & Parity Engine
 * 
 * Computes dynamic relative skill valuations, exchange parity ratios,
 * and time-credit adjustments through a closed-loop multi-channel feedback control system:
 * 
 * V(S, P, D, t, L) = C(S) * M(P) * Ω(S, D, t, L) * E_{t+1}(S, P)
 * 
 * Persistent Closed-Loop Feedback Control:
 * Q_error = |H_predicted - H_actual| / max(H_predicted, 0.10)
 * E_{t+1} = clamp(E_t + delta_comp - delta_disp - alpha * Q_error, 0.70, 1.30)
 */

const COMPLEXITY_TIERS = {
  technology: 2.20,
  programming: 2.30,
  coding: 2.30,
  software: 2.30,
  web: 2.10,
  ai: 2.50,
  data: 2.20,
  design: 1.90,
  business: 1.85,
  marketing: 1.80,
  finance: 2.00,
  legal: 2.40,
  music: 1.80,
  instruments: 1.85,
  language: 1.65,
  fitness: 1.50,
  wellness: 1.50,
  culinary: 1.55,
  cooking: 1.50,
  trades: 1.70,
  repair: 1.65,
  woodworking: 1.75,
  gardening: 1.30,
  horticulture: 1.35,
  home: 1.25,
  general: 1.00
};

const KEYWORD_COMPLEXITY_BOOSTS = [
  { keywords: ['advanced', 'expert', 'masterclass', 'fullstack', 'machine learning', 'architecture'], boost: 0.35 },
  { keywords: ['intermediate', 'coaching', 'production', 'custom', 'pro'], boost: 0.20 },
  { keywords: ['basics', 'intro', 'beginner', 'conversational', 'assistance'], boost: -0.15 }
];

export function normalizeTitle(title) {
  if (!title) return '';
  return title
    .toLowerCase()
    .replace(/\b(lessons|tutoring|help|practice|class|classes|training|instruction|service)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Channel 1: Intrinsic Domain Complexity Score C(S)
 */
export function calculateBaseComplexity(title, category) {
  const normCategory = (category || 'general').toLowerCase().trim();
  const normTitle = normalizeTitle(title);
  let baseScore = 1.40;

  for (const [catKey, score] of Object.entries(COMPLEXITY_TIERS)) {
    if (normCategory.includes(catKey) || normTitle.includes(catKey)) {
      baseScore = score;
      break;
    }
  }

  for (const group of KEYWORD_COMPLEXITY_BOOSTS) {
    if (group.keywords.some(kw => normTitle.includes(kw))) {
      baseScore += group.boost;
    }
  }

  return parseFloat(Math.min(3.0, Math.max(0.8, baseScore)).toFixed(2));
}

/**
 * Channel 2: Provider Quality & Trust Multiplier M(P)
 */
export function calculateProviderMultiplier({ publicAvgRating = 4.5, totalCompletedTrades = 0, badge = null, emailVerified = false }) {
  let multiplier = 1.0;

  const ratingDelta = (publicAvgRating - 3.5);
  multiplier += ratingDelta * 0.10;

  const tradeBonus = Math.min(20, totalCompletedTrades) * 0.01;
  multiplier += tradeBonus;

  if (badge === 'Verified Community Member' || badge === 'Verified Pro') {
    multiplier += 0.15;
  }
  if (emailVerified) {
    multiplier += 0.05;
  }

  return parseFloat(Math.min(1.75, Math.max(0.75, multiplier)).toFixed(2));
}

/**
 * Channel 3: Temporal & Localized Dynamic Market Scarcity Index Ω(S, D, t, L)
 * Evaluates active demand vs supply within optional temporal window T and spatial region L
 */
export async function calculateTemporalScarcityIndex(title, category, db = null, temporalFactor = 1.0, spatialRegion = null) {
  const normTitle = normalizeTitle(title);
  const normCategory = (category || '').toLowerCase().trim();
  if (!db) return 1.0;

  try {
    const usersCol = db.collection('users');

    const demandQuery = {
      skillsWanted: {
        $elemMatch: {
          $or: [
            { category: new RegExp(normCategory, 'i') },
            { title: new RegExp(normTitle, 'i') }
          ]
        }
      }
    };

    const supplyQuery = {
      skillsOffered: {
        $elemMatch: {
          $or: [
            { category: new RegExp(normCategory, 'i') },
            { title: new RegExp(normTitle, 'i') }
          ]
        }
      }
    };

    if (spatialRegion && spatialRegion.latitude && spatialRegion.longitude) {
      const maxDistKm = spatialRegion.radiusKm || 25;
      const geoFilter = {
        latitude: { $gte: spatialRegion.latitude - (maxDistKm / 111), $lte: spatialRegion.latitude + (maxDistKm / 111) },
        longitude: { $gte: spatialRegion.longitude - (maxDistKm / 111), $lte: spatialRegion.longitude + (maxDistKm / 111) }
      };
      Object.assign(demandQuery, geoFilter);
      Object.assign(supplyQuery, geoFilter);
    }

    const demandCount = await usersCol.countDocuments(demandQuery);
    const supplyCount = await usersCol.countDocuments(supplyQuery);

    const supply = Math.max(1, supplyCount);
    const demand = Math.max(1, demandCount);
    const rawScarcity = (demand / supply) * temporalFactor;
    return parseFloat(Math.min(2.20, Math.max(0.60, rawScarcity)).toFixed(2));
  } catch (err) {
    return 1.0;
  }
}

/**
 * Valuation Prediction Error Signal Generator
 * Q_error = |H_predicted - H_actual| / max(H_predicted, 0.10)
 */
export function calculateValuationPredictionError(hPredicted, hActual) {
  if (hPredicted == null || hActual == null) return 0.0;
  const error = Math.abs(hPredicted - hActual) / Math.max(hPredicted, 0.10);
  return parseFloat(error.toFixed(3));
}

/**
 * Channel 4: Persistent Adaptive Valuation Prediction-Error Control Loop E_{t+1}
 * Updates persistent state E_{t+1} = clamp(E_t + delta_comp - delta_disp - alpha * Q_error, 0.70, 1.30)
 */
export function calculateOutcomeFeedbackFactor({ E_t = 1.0, completionRate = 0.95, disputeRate = 0.0, repeatTradeRate = 0.10, hPredicted = null, hActual = null }) {
  let feedbackFactor = E_t; // Persistent feedback state transition E_t -> E_{t+1}

  if (completionRate >= 0.90) {
    feedbackFactor += 0.06;
  } else if (completionRate < 0.80) {
    feedbackFactor -= 0.15;
  }

  if (disputeRate > 0.05) {
    feedbackFactor -= (disputeRate * 0.50);
  }

  if (repeatTradeRate > 0.15) {
    feedbackFactor += 0.05;
  }

  // Incorporate Valuation Prediction Error Feedback
  if (hPredicted != null && hActual != null) {
    const qError = calculateValuationPredictionError(hPredicted, hActual);
    if (qError > 0.25) {
      feedbackFactor -= (qError * 0.10);
    }
  }

  return parseFloat(Math.min(1.30, Math.max(0.70, feedbackFactor)).toFixed(2));
}

/**
 * Closed-Loop Composite Skill Valuation Engine
 */
export async function evaluateSkillValuation({ title, category, providerStats = {}, outcomeStats = {}, db = null, temporalFactor = 1.0, spatialRegion = null }) {
  const baseComplexity = calculateBaseComplexity(title, category);
  const providerMultiplier = calculateProviderMultiplier(providerStats);
  const scarcityIndex = await calculateTemporalScarcityIndex(title, category, db, temporalFactor, spatialRegion);
  const outcomeFactor = calculateOutcomeFeedbackFactor(outcomeStats);

  const rawScore = baseComplexity * providerMultiplier * scarcityIndex * outcomeFactor;
  const valuationScore = parseFloat(rawScore.toFixed(2));
  const hourlyCreditValue = parseFloat((valuationScore * 0.75).toFixed(2));

  return {
    title,
    category,
    valuationScore,
    hourlyCreditValue,
    breakdown: {
      baseComplexity,
      providerMultiplier,
      scarcityIndex,
      outcomeFactor
    },
    tierLabel: valuationScore >= 2.5
      ? 'High-Demand Premium Skill'
      : valuationScore >= 1.8
      ? 'Skilled Standard Exchange'
      : 'Foundational Community Service'
  };
}

/**
 * Adaptive Exchange Parity Engine
 */
export async function calculateExchangeParityRatio({ skillA, providerA = {}, outcomeA = {}, skillB, providerB = {}, outcomeB = {}, db = null, temporalFactor = 1.0 }) {
  const evalA = await evaluateSkillValuation({ title: skillA.title, category: skillA.category, providerStats: providerA, outcomeStats: outcomeA, db, temporalFactor });
  const evalB = await evaluateSkillValuation({ title: skillB.title, category: skillB.category, providerStats: providerB, outcomeStats: outcomeB, db, temporalFactor });

  const rawRatioAtoB = evalA.valuationScore / evalB.valuationScore;

  // Bounded Parity Clamping [0.50, 3.00]
  const boundedParityRatio = parseFloat(Math.min(3.00, Math.max(0.50, rawRatioAtoB)).toFixed(2));
  const creditDeltaForA = parseFloat((evalA.hourlyCreditValue - evalB.hourlyCreditValue).toFixed(2));

  let parityAssessment;
  if (Math.abs(boundedParityRatio - 1.0) <= 0.15) {
    parityAssessment = 'Balanced 1:1 Parity Trade';
  } else if (boundedParityRatio > 1.15) {
    parityAssessment = `Skill A carries higher valuation score (${boundedParityRatio}x bounded ratio). Recommended duration: 1 hr of Skill A to ${boundedParityRatio} hrs of Skill B, or +${creditDeltaForA} credit delta.`;
  } else {
    parityAssessment = `Skill B carries higher valuation score (${(1 / boundedParityRatio).toFixed(2)}x ratio). Recommended duration: ${boundedParityRatio} hrs of Skill A to 1 hr of Skill B, or +${Math.abs(creditDeltaForA)} credit delta.`;
  }

  return {
    skillA: evalA,
    skillB: evalB,
    exchangeParity: {
      rawRatio: parseFloat(rawRatioAtoB.toFixed(2)),
      boundedParityRatio,
      recommendedDurationRatioBFor1HourA: boundedParityRatio
    },
    creditAdjustment: {
      creditDeltaForA,
      suggestedCreditTransfer: Math.abs(creditDeltaForA) > 0.3 ? creditDeltaForA : 0
    },
    parityAssessment
  };
}

export const calculateFairExchangeRatio = calculateExchangeParityRatio;
