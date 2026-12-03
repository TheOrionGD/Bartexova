import { connectDb, getDb } from './db.js';

async function clearData() {
  console.log('Connecting to database...');
  await connectDb();
  const db = getDb();
  
  console.log('Clearing collections...');
  const collections = ['users', 'trades', 'reviews', 'trade_sessions', 'messages'];
  
  for (const col of collections) {
    try {
       const collection = db.collection(col);
       if (collection.deleteMany) {
         await collection.deleteMany({});
       } else if (collection.docs) {
         collection.docs = [];
       }
       console.log(`Cleared ${col}`);
    } catch (err) {
       console.log(`Could not clear ${col}: ${err.message}`);
    }
  }
  
  console.log('Database successfully cleared!');
  process.exit(0);
}

clearData();
