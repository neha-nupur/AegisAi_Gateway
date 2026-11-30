// AegisAI MongoDB Initialization Script
// Creates a least-privilege application user for the SecurityAudit microservice.

const dbName = process.env.MONGO_INITDB_DATABASE || 'aegis_audit';
const appUser = process.env.MONGO_APP_USER;
const appPassword = process.env.MONGO_APP_PASSWORD;

if (!appUser || !appPassword) {
  throw new Error('MONGO_APP_USER and MONGO_APP_PASSWORD must be set for MongoDB initialization.');
}

const targetDb = db.getSiblingDB(dbName);
const existingUser = targetDb.getUser(appUser);

if (!existingUser) {
  targetDb.createUser({
    user: appUser,
    pwd: appPassword,
    roles: [{ role: 'readWrite', db: dbName }]
  });
  print(`Created least-privilege MongoDB user '${appUser}' on database '${dbName}'.`);
} else {
  print(`MongoDB user '${appUser}' already exists on database '${dbName}', preserving credentials.`);
}

