const createModel = require('./modelHelper');

const schemaDef = {
      username: { type: String, required: true, unique: true },
      email: { type: String, required: true, unique: true, lowercase: true },
      password: { type: String, required: true },
      role: { type: String, enum: ['SUPER ADMIN', 'DEVOPS ADMIN', 'DEVOPS ENGINEER', 'DEVELOPER', 'RELEASE MANAGER', 'VIEWER'], default: 'VIEWER' },
      status: { type: String, enum: ['active', 'inactive', 'suspended'], default: 'active' },
      avatar: { type: String, default: '' },
      team: { type: String, default: 'Engineering' },
      department: { type: String, default: 'Platform Ops' },
      phone: { type: String, default: '' },
      bio: { type: String, default: '' },
      lastLogin: { type: Date, default: Date.now },
      preferences: {
        theme: { type: String, default: 'dark' },
        notifications: { type: Boolean, default: true },
        emailAlerts: { type: Boolean, default: true }
      }
    };

const User = createModel('User', schemaDef);
module.exports = User;
