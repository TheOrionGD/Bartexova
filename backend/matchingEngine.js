/**
 * Barterly Two-Sided & Multi-Party Matching Engine
 * 
 * Detects:
 * 1. Reciprocal 1:1 matches (User A offers what B wants, and B offers what A wants).
 * 2. Multi-party trade cycles (3-way or 4-way cycles: A -> B -> C -> A, etc.).
 */

// Normalized comparison: trim, lowercase, strip noise words
function normalizeTitle(title) {
  if (!title) return '';
  return title
    .toLowerCase()
    .replace(/\b(lessons|tutoring|help|practice|class|classes|training|instruction)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const SYNONYM_CLUSTERS = [
  ['guitar', 'piano', 'singing', 'music', 'drums', 'ukulele', 'vocal', 'bass', 'instrument'],
  ['web design', 'design', 'ui', 'ux', 'graphic design', 'logo', 'figma', 'photoshop', 'illustrator'],
  ['fitness', 'yoga', 'workout', 'personal fitness', 'meditation', 'pilates', 'coaching', 'trainer'],
  ['cooking', 'baking', 'chef', 'food', 'culinary', 'meal prep', 'kitchen'],
  ['spanish', 'french', 'german', 'english', 'mandarin', 'italian', 'japanese', 'language', 'conversation'],
  ['plumbing', 'woodworking', 'carpentry', 'home', 'repair', 'handyman', 'maintenance'],
  ['gardening', 'plants', 'landscaping', 'botany', 'organic gardening', 'yard']
];

function areSemanticSynonyms(termA, termB) {
  const normA = normalizeTitle(termA);
  const normB = normalizeTitle(termB);
  if (!normA || !normB) return false;
  return SYNONYM_CLUSTERS.some(cluster =>
    cluster.some(word => normA.includes(word)) && cluster.some(word => normB.includes(word))
  );
}

export function findMatchingSkills(offeredList, wantedList) {
  const matches = [];
  if (!offeredList || !wantedList) return matches;

  for (const offered of offeredList) {
    for (const wanted of wantedList) {
      const offeredTitleNorm = normalizeTitle(offered.title);
      const wantedTitleNorm = normalizeTitle(wanted.title);
      const offeredCatNorm = (offered.category || '').toLowerCase().trim();
      const wantedCatNorm = (wanted.category || '').toLowerCase().trim();

      if (!offeredTitleNorm || !wantedTitleNorm) continue;

      // Exact title match
      if (offeredTitleNorm === wantedTitleNorm) {
        matches.push({ offeredSkill: offered, wantedSkill: wanted, score: 100 });
      }
      // Substring title match
      else if (offeredTitleNorm.includes(wantedTitleNorm) || wantedTitleNorm.includes(offeredTitleNorm)) {
        matches.push({ offeredSkill: offered, wantedSkill: wanted, score: 92 });
      }
      // Semantic synonym match
      else if (areSemanticSynonyms(offered.title, wanted.title)) {
        matches.push({ offeredSkill: offered, wantedSkill: wanted, score: 85 });
      }
      // Category tag match
      else if (offeredCatNorm && wantedCatNorm && offeredCatNorm === wantedCatNorm) {
        matches.push({ offeredSkill: offered, wantedSkill: wanted, score: 78 });
      }
    }
  }

  // Sort by highest match score
  return matches.sort((a, b) => b.score - a.score);
}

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

    const reciprocalOfferAtoB = findMatchingSkills(currentUser.skillsOffered, candidate.skillsWanted);
    const reciprocalOfferBtoA = findMatchingSkills(candidate.skillsOffered, currentUser.skillsWanted);

    if (reciprocalOfferAtoB.length > 0 && reciprocalOfferBtoA.length > 0) {
      const bestAtoB = reciprocalOfferAtoB[0];
      const bestBtoA = reciprocalOfferBtoA[0];

      matches.push({
        matchedUser: {
          _id: candidate._id.toString(),
          name: candidate.name,
          email: candidate.email,
          neighborhood: candidate.neighborhood,
          bio: candidate.bio,
          averageRating: candidate.averageRating !== undefined ? candidate.averageRating : 0.0,
          totalTradesCompleted: candidate.completedTradeCount || candidate.totalTradesCompleted || 0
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

  return matches.sort((a, b) => b.matchPercentage - a.matchPercentage);
}

export function findMultiPartyCycles(currentUser, allUsers) {
  if (!currentUser || !currentUser.skillsOffered || !currentUser.skillsWanted) {
    return [];
  }

  const cycles = [];
  const currentId = currentUser._id.toString();

  // Helper to check match score between userX and userY
  function getBestMatch(userX, userY) {
    const matches = findMatchingSkills(userX.skillsOffered, userY.skillsWanted);
    return matches.length > 0 ? matches[0] : null;
  }

  // DFS cycle search
  // Users available for loops (excluding currentUser who is our anchor)
  const candidateUsers = allUsers.filter(u => u._id.toString() !== currentId);

  // 1. Find Elena -> B
  for (const userB of candidateUsers) {
    const matchAtoB = getBestMatch(currentUser, userB);
    if (!matchAtoB) continue;

    // 2. Find B -> C
    const candidateUsersC = candidateUsers.filter(u => u._id.toString() !== userB._id.toString());
    for (const userC of candidateUsersC) {
      const matchBtoC = getBestMatch(userB, userC);
      if (!matchBtoC) continue;

      // Check if C -> A finishes a 3-way cycle
      const matchCtoA = getBestMatch(userC, currentUser);
      if (matchCtoA) {
        const score = Math.min(matchAtoB.score, matchBtoC.score, matchCtoA.score);
        cycles.push({
          cycleType: 'THREE_PARTY_CYCLE',
          legs: [
            {
              fromUser: { _id: currentUser._id.toString(), name: currentUser.name, neighborhood: currentUser.neighborhood },
              toUser: { _id: userB._id.toString(), name: userB.name, neighborhood: userB.neighborhood },
              skill: matchAtoB.offeredSkill
            },
            {
              fromUser: { _id: userB._id.toString(), name: userB.name, neighborhood: userB.neighborhood },
              toUser: { _id: userC._id.toString(), name: userC.name, neighborhood: userC.neighborhood },
              skill: matchBtoC.offeredSkill
            },
            {
              fromUser: { _id: userC._id.toString(), name: userC.name, neighborhood: userC.neighborhood },
              toUser: { _id: currentUser._id.toString(), name: currentUser.name, neighborhood: currentUser.neighborhood },
              skill: matchCtoA.offeredSkill
            }
          ],
          matchPercentage: score
        });
      }

      // 3. Find C -> D (for 4-way cycles)
      const candidateUsersD = candidateUsersC.filter(u => u._id.toString() !== userC._id.toString());
      for (const userD of candidateUsersD) {
        const matchCtoD = getBestMatch(userC, userD);
        if (!matchCtoD) continue;

        // Check if D -> A finishes a 4-way cycle
        const matchDtoA = getBestMatch(userD, currentUser);
        if (matchDtoA) {
          const score = Math.min(matchAtoB.score, matchBtoC.score, matchCtoD.score, matchDtoA.score);
          cycles.push({
            cycleType: 'FOUR_PARTY_CYCLE',
            legs: [
              {
                fromUser: { _id: currentUser._id.toString(), name: currentUser.name, neighborhood: currentUser.neighborhood },
                toUser: { _id: userB._id.toString(), name: userB.name, neighborhood: userB.neighborhood },
                skill: matchAtoB.offeredSkill
              },
              {
                fromUser: { _id: userB._id.toString(), name: userB.name, neighborhood: userB.neighborhood },
                toUser: { _id: userC._id.toString(), name: userC.name, neighborhood: userC.neighborhood },
                skill: matchBtoC.offeredSkill
              },
              {
                fromUser: { _id: userC._id.toString(), name: userC.name, neighborhood: userC.neighborhood },
                toUser: { _id: userD._id.toString(), name: userD.name, neighborhood: userD.neighborhood },
                skill: matchCtoD.offeredSkill
              },
              {
                fromUser: { _id: userD._id.toString(), name: userD.name, neighborhood: userD.neighborhood },
                toUser: { _id: currentUser._id.toString(), name: currentUser.name, neighborhood: currentUser.neighborhood },
                skill: matchDtoA.offeredSkill
              }
            ],
            matchPercentage: score
          });
        }
      }
    }
  }

  // Sort cycles by highest match score
  return cycles.sort((a, b) => b.matchPercentage - a.matchPercentage);
}
