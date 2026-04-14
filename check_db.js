const mongoose = require('mongoose');

async function checkDB() {
  try {
    const authConn = await mongoose.createConnection('mongodb://localhost:27017/authDB').asPromise();
    console.log('Connected to Auth DB');
    const users = await authConn.db.collection('users').find({}).toArray();
    console.log('--- Auth DB Users ---');
    users.forEach(u => {
      console.log(`User: ${u.username}, Email: ${u.email}, ID: ${u._id}, Type: ${typeof u._id}`);
      if (typeof u._id === 'object') {
          console.log(`ID String: ${u._id.toString()}`);
      }
    });

    const userConn = await mongoose.createConnection('mongodb://localhost:27017/userDB').asPromise();
    console.log('\nConnected to User DB');
    const profiles = await userConn.db.collection('profiles').find({}).toArray();
    console.log('--- User DB Profiles ---');
    profiles.forEach(p => {
      console.log(`Profile: ${p.username}, Email: ${p.email}, UserID: ${p.userId}, Type: ${typeof p.userId}`);
    });

    await authConn.close();
    await userConn.close();
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

checkDB();
