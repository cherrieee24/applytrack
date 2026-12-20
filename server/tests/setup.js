// Shared helpers: spin up an in-memory MongoDB so tests never touch a real database.
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongo;

async function startTestDB() {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}

async function clearTestDB() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

async function stopTestDB() {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
}

module.exports = { startTestDB, clearTestDB, stopTestDB };
