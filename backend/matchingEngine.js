/**
 * Bartexova Multi-Party Heterogeneous Skill Exchange Cycle Discovery Engine
 * 
 * Executes general recursive Depth-First Search (DFS) to discover closed
 * circular trade loops of arbitrary length N (3 <= N <= N_max), constrained
 * by directional skill compatibility and bottleneck leg confidence scoring.
 */

// Normalized comparison: trim, lowercase, strip noise words
export function normalizeTitle(title) {
  if (!title) return '';
  return title
    .toLowerCase()
    .replace(/\b(lessons|tutoring|help|practice|class|classes|training|instruction|service)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const SYNONYM_CLUSTERS = [
  ['guitar', 'piano', 'singing', 'music', 'drums', 'ukulele', 'vocal', 'bass', 'instrument'],
  ['web design', 'design', 'ui', 'ux', 'graphic design', 'logo', 'figma', 'photoshop', 'illustrator', 'programming', 'coding', 'web'],
  ['fitness', 'yoga', 'workout', 'personal fitness', 'meditation', 'pilates', 'coaching', 'trainer'],
  ['cooking', 'baking', 'chef', 'food', 'culinary', 'meal prep', 'kitchen'],
  ['spanish', 'french', 'german', 'english', 'mandarin', 'italian', 'japanese', 'language', 'conversation'],
  ['plumbing', 'woodworking', 'carpentry', 'home', 'repair', 'handyman', 'maintenance'],
  ['gardening', 'plants', 'landscaping', 'botany', 'organic gardening', 'yard']
];

export function areSemanticSynonyms(termA, termB) {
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

      if (offeredTitleNorm === wantedTitleNorm) {
        matches.push({ offeredSkill: offered, wantedSkill: wanted, score: 100 });
      } else if (offeredTitleNorm.includes(wantedTitleNorm) || wantedTitleNorm.includes(offeredTitleNorm)) {
        matches.push({ offeredSkill: offered, wantedSkill: wanted, score: 92 });
      } else if (areSemanticSynonyms(offered.title, wanted.title)) {
        matches.push({ offeredSkill: offered, wantedSkill: wanted, score: 85 });
      } else if (offeredCatNorm && wantedCatNorm && offeredCatNorm === wantedCatNorm) {
        matches.push({ offeredSkill: offered, wantedSkill: wanted, score: 80 });
      }
    }
  }

  return matches.sort((a, b) => b.score - a.score);
}

export function findTwoSidedMatches(currentUser, allUsers) {
  if (!currentUser || !currentUser.skillsOffered || !currentUser.skillsWanted) return [];

  const matches = [];

  for (const candidate of allUsers) {
    if (candidate._id.toString() === currentUser._id.toString()) continue;
    if (!candidate.skillsOffered || !candidate.skillsWanted) continue;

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

/**
 * General Recursive N-Party DFS Cycle Finder (3 <= N <= N_max)
 */
export function findMultiPartyCycles(currentUser, allUsers, maxCycleLength = 4) {
  if (!currentUser || !currentUser.skillsOffered || !currentUser.skillsWanted) return [];

  const cycles = [];
  const startId = currentUser._id.toString();

  function getBestMatch(userX, userY) {
    const matches = findMatchingSkills(userX.skillsOffered, userY.skillsWanted);
    return matches.length > 0 ? matches[0] : null;
  }

  // Recursive DFS traversal
  function searchDFS(currentNode, currentPath, legsSoFar) {
    if (currentPath.length >= 3) {
      // Check if current node can loop back to start user
      const closingMatch = getBestMatch(currentNode, currentUser);
      if (closingMatch) {
        const fullLegs = [
          ...legsSoFar,
          {
            fromUser: { _id: currentNode._id.toString(), name: currentNode.name, neighborhood: currentNode.neighborhood },
            toUser: { _id: currentUser._id.toString(), name: currentUser.name, neighborhood: currentUser.neighborhood },
            skill: closingMatch.offeredSkill,
            score: closingMatch.score
          }
        ];

        const bottleneckScore = Math.min(...fullLegs.map(l => l.score));

        cycles.push({
          cycleType: fullLegs.length === 3 ? 'THREE_PARTY_CYCLE' : `${fullLegs.length}_PARTY_CYCLE`,
          cycleLength: fullLegs.length,
          legs: fullLegs,
          matchPercentage: bottleneckScore
        });
      }
    }

    if (currentPath.length >= maxCycleLength) return;

    for (const candidate of allUsers) {
      const candidateId = candidate._id.toString();
      // Avoid revisiting nodes in current path or start node
      if (currentPath.some(u => u._id.toString() === candidateId) || candidateId === startId) continue;

      const matchNext = getBestMatch(currentNode, candidate);
      if (matchNext) {
        const nextLeg = {
          fromUser: { _id: currentNode._id.toString(), name: currentNode.name, neighborhood: currentNode.neighborhood },
          toUser: { _id: candidate._id.toString(), name: candidate.name, neighborhood: candidate.neighborhood },
          skill: matchNext.offeredSkill,
          score: matchNext.score
        };

        searchDFS(candidate, [...currentPath, candidate], [...legsSoFar, nextLeg]);
      }
    }
  }

  searchDFS(currentUser, [currentUser], []);

  // Sort by highest bottleneck match score
  return cycles.sort((a, b) => b.matchPercentage - a.matchPercentage);
}
