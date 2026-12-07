const bcrypt = require('bcryptjs');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');

const DEMO_USERS = [
  { username: 'superadmin', email: 'admin@devopshub.io', role: 'SUPER ADMIN', department: 'Platform Ops' },
  { username: 'devopsadmin', email: 'devops.admin@devopshub.io', role: 'DEVOPS ADMIN', department: 'Infrastructure' },
  { username: 'engineer', email: 'engineer@devopshub.io', role: 'DEVOPS ENGINEER', department: 'SRE' },
  { username: 'developer', email: 'dev@devopshub.io', role: 'DEVELOPER', department: 'Engineering' },
  { username: 'releasemanager', email: 'release@devopshub.io', role: 'RELEASE MANAGER', department: 'Release Ops' },
  { username: 'viewer', email: 'viewer@devopshub.io', role: 'VIEWER', department: 'Audit' }
];

async function seedUsers() {
  const defaultPassword = process.env.DEMO_SEED_PASSWORD || 'DevOpsHub@2026!';
  const passwordHash = await bcrypt.hash(defaultPassword, 10);
  let created = 0;

  for (const item of DEMO_USERS) {
    const existing = await User.findOne({ email: item.email });
    if (!existing) {
      await User.create({
        ...item,
        password: passwordHash,
        status: 'active'
      });
      created += 1;
    }
  }
  return { total: DEMO_USERS.length, created };
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      const summary = await seedUsers();
      console.log(`Seeded DevOpsHub users: ${summary.created} created (${summary.total} demo accounts verified).`);
      await disconnectDB();
    } catch (err) {
      console.error('Seed failed:', err);
      process.exit(1);
    }
  })();
}

module.exports = { seedUsers, DEMO_USERS };
