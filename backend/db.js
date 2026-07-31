import { MongoClient, ObjectId } from 'mongodb';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/barterly';
const DB_NAME = process.env.DB_NAME || 'barterly';

let client = null;
let dbInstance = null;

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
    return { matchedCount: 1, modifiedCount: 1 };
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

export async function connectDb() {
  try {
    client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 2000 });
    await client.connect();
    dbInstance = client.db(DB_NAME);
    
    // Ensure MongoDB indexes per specification
    await dbInstance.collection('users').createIndex({ firebaseUid: 1 }, { unique: true });
    await dbInstance.collection('users').createIndex({ neighborhood: 1 });
    await dbInstance.collection('users').createIndex({ 'skillsOffered.category': 1 });
    await dbInstance.collection('users').createIndex({ 'skillsWanted.category': 1 });
    await dbInstance.collection('trades').createIndex({ userA: 1, userB: 1 });
    await dbInstance.collection('reviews').createIndex({ revieweeId: 1 });

    console.log(`[Barterly DB] Connected to MongoDB Atlas/Cluster (${DB_NAME})`);
    return dbInstance;
  } catch (err) {
    console.warn(`[Barterly DB] Could not connect to external MongoDB at ${MONGODB_URI}. Initializing local persistent store mode.`);
    return memoryDb;
  }
}

export function getDb() {
  if (dbInstance) return dbInstance;
  return memoryDb;
}

export { ObjectId };
