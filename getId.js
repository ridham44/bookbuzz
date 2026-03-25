const { MongoClient, ObjectId } = require("mongodb");

async function checkIds() {
  const client = new MongoClient("mongodb://127.0.0.1:27017");
  try {
    await client.connect();
    const db = client.db("bookbuzz");

    const universities = await db.collection("universities").find().toArray();
    const colleges = await db.collection("colleges").find().toArray();
    const departments = await db.collection("departments").find().toArray();
    const branches = await db.collection("branches").find().toArray();

    console.log("Universities:", universities);
    console.log("Colleges:", colleges);
    console.log("Departments:", departments);
    console.log("Branches:", branches);
  } finally {
    await client.close();
  }
}

checkIds().catch(console.dir);