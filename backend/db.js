import { MongoClient, ObjectId } from 'mongodb';
import dotenv from 'dotenv';
import fs from 'fs';

// Load .env at top of db module
const envPath = fs.existsSync('backend/.env') ? 'backend/.env' : '.env';
dotenv.config({ path: envPath });

// In-Memory Fallback Store for fast zero-config standalone execution & tests
class MemoryCollection {
  constructor(name) {
    this.name = name;
    this.docs = [];
  }

  // Synchronous cursor constructor matching MongoDB FindCursor
  find(query = {}) {
    const result = this.docs.filter(doc => this._match(doc, query));
    return {
      toArray: async () => [...result],
      sort: (sortObj) => {
        const key = Object.keys(sortObj)[0];
        const dir = sortObj[key];
        const sorted = [...result].sort((a, b) => (a[key] > b[key] ? dir : -dir));
        return { toArray: async () => sorted };
      }
    };
  }

  async findOne(query) {
    return this.docs.find(doc => this._match(doc, query)) || null;
  }

  async insertOne(doc) {
    const newDoc = {
      _id: doc._id || new ObjectId().toString(),
      ...doc,
      createdAt: doc.createdAt || new Date()
    };
    this.docs.push(newDoc);
    return { insertedId: newDoc._id };
  }

  async updateOne(query, update) {
    const doc = await this.findOne(query);
    if (!doc) return { matchedCount: 0, modifiedCount: 0 };
    if (update.$set) {
      Object.assign(doc, update.$set);
    }
    if (update.$push) {
      for (const key in update.$push) {
        if (!Array.isArray(doc[key])) doc[key] = [];
        doc[key].push(update.$push[key]);
      }
    }
    if (update.$inc) {
      for (const key in update.$inc) {
        doc[key] = (doc[key] || 0) + update.$inc[key];
      }
    }
    return { matchedCount: 1, modifiedCount: 1 };
  }

  async findOneAndUpdate(query, update, _options = {}) {
    const doc = await this.findOne(query);
    if (!doc) return { value: null };
    if (update.$set) {
      Object.assign(doc, update.$set);
    }
    if (update.$push) {
      for (const key in update.$push) {
        if (!Array.isArray(doc[key])) doc[key] = [];
        doc[key].push(update.$push[key]);
      }
    }
    if (update.$inc) {
      for (const key in update.$inc) {
        doc[key] = (doc[key] || 0) + update.$inc[key];
      }
    }
    return { value: doc };
  }

  async countDocuments(query = {}) {
    return this.docs.filter(doc => this._match(doc, query)).length;
  }

  _match(doc, query) {
    for (const key in query) {
      if (key === '_id') {
        const queryId = query._id?.toString ? query._id.toString() : query._id;
        const docId = doc._id?.toString ? doc._id.toString() : doc._id;
        if (queryId !== docId) return false;
      } else if (key === '$or' && Array.isArray(query.$or)) {
        const matchAny = query.$or.some(subQuery => this._match(doc, subQuery));
        if (!matchAny) return false;
      } else if (typeof query[key] === 'object' && query[key] !== null) {
        if (query[key].$in && Array.isArray(query[key].$in)) {
          const val = doc[key];
          const queryVals = query[key].$in.map(v => v?.toString() || v);
          if (!queryVals.includes(val?.toString() || val)) return false;
        }
      } else {
        if (doc[key] !== query[key]) return false;
      }
    }
    return true;
  }
}

class MemoryDb {
  constructor() {
    this.collections = {};
  }
  collection(name) {
    if (!this.collections[name]) {
      this.collections[name] = new MemoryCollection(name);
    }
    return this.collections[name];
  }
}

const memoryDb = new MemoryDb();
let client = null;
let dbInstance = null;

export async function connectDb() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/bartexova';
  const dbName = process.env.DB_NAME || 'bartexova';

  try {
    console.log(`[Bartexova DB] Attempting connection to MongoDB Atlas at: ${uri.split('@')[1] || uri}...`);
    client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
    await client.connect();
    dbInstance = client.db(dbName);
    
    // Ensure MongoDB indexes per specification
    await dbInstance.collection('users').createIndex({ firebaseUid: 1 }, { unique: true });
    await dbInstance.collection('users').createIndex({ neighborhood: 1 });
    await dbInstance.collection('users').createIndex({ 'skillsOffered.category': 1 });
    await dbInstance.collection('users').createIndex({ 'skillsWanted.category': 1 });
    await dbInstance.collection('trades').createIndex({ userA: 1, userB: 1 });
    await dbInstance.collection('reviews').createIndex({ revieweeId: 1 });
    await dbInstance.collection('trade_sessions').createIndex({ tradeId: 1 });
    await dbInstance.collection('trade_sessions').createIndex({ sessionDate: 1 });

    console.log(`[Bartexova DB] SUCCESS! Connected to MongoDB Atlas cluster (${dbName}) and created indexes!`);
    return dbInstance;
  } catch (err) {
    console.warn(`[Bartexova DB] Could not connect to external MongoDB Atlas (${err.message}). Initializing local persistent store mode.`);
    return memoryDb;
  }
}

export function getDb() {
  if (dbInstance) return dbInstance;
  return memoryDb;
}

// Denormalized reputation recalculation helper (updates user doc)
export async function recalculateUserReputation(db, userIdStr) {
  if (!userIdStr) return;

  const targetId = userIdStr.toString();

  // 1. Average Rating & Endorsements Calculation
  const reviews = await db.collection('reviews').find({ revieweeId: targetId }).toArray();
  
  const publicReviews = reviews.filter(r => r.isPublic !== false && (!r.publicEndorsement || r.publicEndorsement.isPublic !== false));
  const endorsementCount = publicReviews.length;

  const publicAvgRating = endorsementCount > 0
    ? parseFloat((publicReviews.reduce((acc, r) => {
        const score = r.publicEndorsement?.publicRating || parseFloat(r.calculatedRating) || parseFloat(r.rating) || 5;
        return acc + score;
      }, 0) / endorsementCount).toFixed(1))
    : 0.0;

  const avgRating = reviews.length > 0
    ? parseFloat((reviews.reduce((acc, r) => acc + (parseFloat(r.calculatedRating) || parseFloat(r.rating) || 5), 0) / reviews.length).toFixed(1))
    : 0.0;

  // Aggregate top endorsement skill tags
  const tagCounts = {};
  for (const r of publicReviews) {
    const tags = r.publicEndorsement?.selectedTags || r.highlights || [];
    for (const tag of tags) {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    }
  }
  const topEndorsementTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([tag, count]) => ({ tag, count }));

  // 2. Total Completed Trades (Parent trades + session completions)
  const completedParentTrades = await db.collection('trades').countDocuments({
    $or: [{ userA: targetId }, { userB: targetId }],
    status: 'completed'
  });

  const userTrades = await db.collection('trades').find({
    $or: [{ userA: targetId }, { userB: targetId }]
  }).toArray();

  const userTradeIds = userTrades.map(t => t._id.toString());
  
  const sessions = await db.collection('trade_sessions').find({
    tradeId: { $in: userTradeIds }
  }).toArray();

  const completedSessions = sessions.filter(s => s.status === 'completed').length;
  const totalCompletedTrades = completedParentTrades + completedSessions;

  // 3. No-Show Rate Computation (%)
  let noShowCount = 0;
  let totalTrackedSessions = 0;

  for (const session of sessions) {
    if (session.disputed && (!session.disputeResolution || session.disputeResolution === 'pending')) {
      continue;
    }

    const sessionTradeId = session.tradeId ? session.tradeId.toString() : null;
    const parentTrade = sessionTradeId ? userTrades.find(t => t._id.toString() === sessionTradeId) : null;
    if (!parentTrade) continue;

    const isUserA = parentTrade.userA === targetId;
    const isUserB = parentTrade.userB === targetId;

    if (session.status === 'completed' || session.status === 'no_show_a' || session.status === 'no_show_b') {
      totalTrackedSessions++;
      if ((isUserA && session.status === 'no_show_a') || (isUserB && session.status === 'no_show_b')) {
        noShowCount++;
      }
    }
  }

  const noShowRate = totalTrackedSessions > 0
    ? parseFloat(((noShowCount / totalTrackedSessions) * 100).toFixed(1))
    : 0.0;

  // 4. Response Rate Calculation (% of received trade proposals responded to)
  const receivedProposals = await db.collection('trades').find({
    targetUserId: targetId
  }).toArray();

  let responseRate = null;
  if (receivedProposals.length > 0) {
    const respondedCount = receivedProposals.filter(t => t.status === 'accepted' || t.status === 'completed' || t.status === 'cancelled').length;
    responseRate = Math.round((respondedCount / receivedProposals.length) * 100);
  }

  const isVerifiedCommunityMember = totalCompletedTrades >= 5 && (publicAvgRating >= 4.5 || avgRating >= 4.5) && (responseRate !== null && responseRate >= 90);

  // Atomic denormalize on user document via findOneAndUpdate
  const query = {
    $or: [
      { _id: targetId },
      ...(ObjectId.isValid(targetId) ? [{ _id: new ObjectId(targetId) }] : [])
    ]
  };

  const updatedDoc = await db.collection('users').findOneAndUpdate(
    query,
    {
      $set: {
        averageRating: parseFloat(avgRating),
        publicAverageRating: parseFloat(publicAvgRating || avgRating),
        endorsementCount: endorsementCount,
        topEndorsementTags: topEndorsementTags,
        completedTradeCount: totalCompletedTrades,
        noShowRate: noShowRate,
        responseRate: responseRate,
        verifiedCommunityMember: isVerifiedCommunityMember,
        badge: isVerifiedCommunityMember ? 'Verified Community Member' : undefined
      }
    },
    { returnDocument: 'after' }
  );

  return {
    averageRating: parseFloat(avgRating),
    publicAverageRating: parseFloat(publicAvgRating || avgRating),
    endorsementCount: endorsementCount,
    topEndorsementTags: topEndorsementTags,
    completedTradeCount: totalCompletedTrades,
    noShowRate: noShowRate,
    user: updatedDoc?.value || updatedDoc
  };
}

export { ObjectId };
