/**
 * Barterly Two-Sided Matching Engine
 * Detects reciprocal skill matches where:
 * User A offers what User B wants AND User B offers what User A wants.
 */

export function findTwoSidedMatches(currentUser, allUsers) {
  if (!currentUser || !currentUser.skillsOffered || !currentUser.skillsWanted) {
    return [];
  }

  const matches = [];

  for (const candidate of allUsers) {
    // Cannot match with oneself
    if (candidate._id.toString() === currentUser._id.toString()) {
      continue;
    }

    if (!candidate.skillsOffered || !candidate.skillsWanted) {
      continue;
    }

    // Step 1: Check what current user offers that candidate wants
    const reciprocalOfferAtoB = findMatchingSkills(currentUser.skillsOffered, candidate.skillsWanted);

    // Step 2: Check what candidate offers that current user wants
    const reciprocalOfferBtoA = findMatchingSkills(candidate.skillsOffered, currentUser.skillsWanted);

    // Only surface as a match if reciprocity is TWO-SIDED!
    if (reciprocalOfferAtoB.length > 0 && reciprocalOfferBtoA.length > 0) {
      const bestAtoB = reciprocalOfferAtoB[0];
      const bestBtoA = reciprocalOfferBtoA[0];

      matches.push({
        matchedUser: {
          _id: candidate._id,
          name: candidate.name,
          email: candidate.email,
          neighborhood: candidate.neighborhood,
          bio: candidate.bio,
          averageRating: candidate.averageRating || 5.0,
          totalTradesCompleted: candidate.totalTradesCompleted || 0
        },
        youOffer: bestAtoB.offeredSkill,
        theyWant: bestAtoB.wantedSkill,
        theyOffer: bestBtoA.offeredSkill,
        youWant: bestBtoA.wantedSkill,
        matchType: 'TWO_SIDED_RECIPROCAL',
        matchPercentage: Math.min(bestAtoB.score, bestBtoA.score)
      });
    }
  }

  // Sort matches by highest match percentage
  return matches.sort((a, b) => b.matchPercentage - a.matchPercentage);
}

function findMatchingSkills(offeredList, wantedList) {
  const matches = [];

  for (const offered of offeredList) {
    for (const wanted of wantedList) {
      const offeredTitleNorm = offered.title.toLowerCase().trim();
      const wantedTitleNorm = wanted.title.toLowerCase().trim();
      const offeredCatNorm = (offered.category || '').toLowerCase().trim();
      const wantedCatNorm = (wanted.category || '').toLowerCase().trim();

      // Exact title match
      if (offeredTitleNorm === wantedTitleNorm) {
        matches.push({ offeredSkill: offered, wantedSkill: wanted, score: 100 });
      }
      // Substring title match
      else if (offeredTitleNorm.includes(wantedTitleNorm) || wantedTitleNorm.includes(offeredTitleNorm)) {
        matches.push({ offeredSkill: offered, wantedSkill: wanted, score: 90 });
      }
      // Category match
      else if (offeredCatNorm && wantedCatNorm && offeredCatNorm === wantedCatNorm) {
        matches.push({ offeredSkill: offered, wantedSkill: wanted, score: 80 });
      }
    }
  }

  return matches;
}
