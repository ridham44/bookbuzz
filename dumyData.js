const { MongoClient, ObjectId } = require("mongodb");

async function run() {
  const client = new MongoClient("mongodb://127.0.0.1:27017");

  try {
    await client.connect();
    const db = client.db("bookbuzz");

    // Universities
    const universities = [
      { _id: new ObjectId(), name: "LJ University" },
      { _id: new ObjectId(), name: "Nirma University" }
    ];
    await db.collection("universities").insertMany(universities);

    // Colleges
    const colleges = [
      { _id: new ObjectId(), name: "Engineering College", universityId: universities[0]._id },
      { _id: new ObjectId(), name: "Commerce College", universityId: universities[0]._id },
      { _id: new ObjectId(), name: "Nursing College", universityId: universities[1]._id }
    ];
    await db.collection("colleges").insertMany(colleges);

    // Departments
    const departments = [
      { _id: new ObjectId(), name: "Computer Department", collegeId: colleges[0]._id },
      { _id: new ObjectId(), name: "Mechanical Department", collegeId: colleges[0]._id },
      { _id: new ObjectId(), name: "Accounting Department", collegeId: colleges[1]._id }
    ];
    await db.collection("departments").insertMany(departments);

    // Branches with semester duration
    const branches = [
      { _id: new ObjectId(), name: "CST Branch", departmentId: departments[0]._id, duration: 8 },
      { _id: new ObjectId(), name: "ME Branch", departmentId: departments[1]._id, duration: 8 },
      { _id: new ObjectId(), name: "Finance Branch", departmentId: departments[2]._id, duration: 6 }
    ];
    await db.collection("branches").insertMany(branches);

    console.log("Dummy data with semesters inserted!");
  } finally {
    await client.close();
  }
}

run().catch(console.dir);