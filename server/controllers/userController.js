const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User = require('../models/User');
const { logAudit } = require('../middleware/audit');
const { ROLE_PERMISSIONS } = require('../middleware/rbac');

const ALLOWED_ROLES = Object.keys(ROLE_PERMISSIONS);
const ALLOWED_STATUSES = ['active', 'inactive', 'suspended'];

const sanitizeUser = (doc) => {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete plain.password;
  return plain;
};

exports.getUsers = async (req, res, next) => {
  try {
    const { search, role, status } = req.query || {};
    let users = await User.find();
    if (search) {
      const q = String(search).toLowerCase();
      users = users.filter(u => (u.username && u.username.toLowerCase().includes(q)) || (u.email && u.email.toLowerCase().includes(q)));
    }
    if (role) users = users.filter(u => u.role === role);
    if (status) users = users.filter(u => u.status === status);

    const safeUsers = users.map(sanitizeUser);

    res.json({ success: true, count: safeUsers.length, users: safeUsers });
  } catch (err) {
    next(err);
  }
};

exports.createUser = async (req, res, next) => {
  try {
    const { username, email, password, role = 'VIEWER', team, department, status = 'active' } = req.body;
    if (!username || typeof username !== 'string' || !username.trim() || !email || typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Valid username and email are required' });
    }
    if (!ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({ success: false, message: `Invalid role '${role}'` });
    }
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status '${status}'` });
    }
    if (password !== undefined && (typeof password !== 'string' || password.length < 8)) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedUsername = username.trim();
    const existing = await User.findOne({ $or: [{ email: normalizedEmail }, { username: trimmedUsername }] });
    if (existing) {
      return res.status(409).json({ success: false, message: 'User already exists' });
    }

    const rawPassword = password || crypto.randomBytes(16).toString('base64url');
    const hashedPassword = await bcrypt.hash(rawPassword, 10);
    const user = await User.create({
      username: trimmedUsername,
      email: normalizedEmail,
      password: hashedPassword,
      role,
      team,
      department,
      status
    });

    await logAudit(req, 'CREATE_USER', 'User', user._id, 'SUCCESS', { username: trimmedUsername, role });
    res.status(201).json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { role, status, team, department } = req.body;
    const updates = {};
    if (role !== undefined) {
      if (!ALLOWED_ROLES.includes(role)) {
        return res.status(400).json({ success: false, message: `Invalid role '${role}'` });
      }
      updates.role = role;
    }
    if (status !== undefined) {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: `Invalid status '${status}'` });
      }
      updates.status = status;
    }
    if (team !== undefined) updates.team = team;
    if (department !== undefined) updates.department = department;

    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await logAudit(req, 'UPDATE_USER', 'User', req.params.id, 'SUCCESS', updates);
    res.json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await logAudit(req, 'DELETE_USER', 'User', req.params.id, 'SUCCESS', { username: user.username });
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (err) {
    next(err);
  }
};

exports.resetUserPassword = async (req, res, next) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'newPassword must be at least 8 characters' });
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const updated = await User.findByIdAndUpdate(req.params.id, { password: hashedPassword }, { new: true });
    if (!updated) return res.status(404).json({ success: false, message: 'User not found' });
    await logAudit(req, 'ADMIN_RESET_PASSWORD', 'User', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Password reset successfully' });
  } catch (err) {
    next(err);
  }
};
