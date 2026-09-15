const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { logAudit } = require('../middleware/audit');

exports.getUsers = async (req, res, next) => {
  try {
    const { search, role, status } = req.query;
    let users = await User.find();
    if (search) {
      const q = search.toLowerCase();
      users = users.filter(u => (u.username && u.username.toLowerCase().includes(q)) || (u.email && u.email.toLowerCase().includes(q)));
    }
    if (role) users = users.filter(u => u.role === role);
    if (status) users = users.filter(u => u.status === status);

    const safeUsers = users.map(u => {
      const copy = { ...u };
      delete copy.password;
      return copy;
    });

    res.json({ success: true, count: safeUsers.length, users: safeUsers });
  } catch (err) {
    next(err);
  }
};

exports.createUser = async (req, res, next) => {
  try {
    const { username, email, password, role = 'VIEWER', team, department, status = 'active' } = req.body;
    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      return res.status(409).json({ success: false, message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password || 'DevOpsHub@2026!', 10);
    const user = await User.create({
      username,
      email: email.toLowerCase(),
      password: hashedPassword,
      role,
      team,
      department,
      status
    });

    await logAudit(req, 'CREATE_USER', 'User', user._id, 'SUCCESS', { username, role });
    const safeUser = { ...user };
    delete safeUser.password;
    res.status(201).json({ success: true, user: safeUser });
  } catch (err) {
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { role, status, team, department } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { role, status, team, department });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await logAudit(req, 'UPDATE_USER', 'User', req.params.id, 'SUCCESS', { role, status });
    const safeUser = { ...user };
    delete safeUser.password;
    res.json({ success: true, user: safeUser });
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
    const { newPassword = 'DevOpsHub@Reset2026!' } = req.body;
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await User.findByIdAndUpdate(req.params.id, { password: hashedPassword });
    await logAudit(req, 'ADMIN_RESET_PASSWORD', 'User', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Password reset successfully', tempPassword: newPassword });
  } catch (err) {
    next(err);
  }
};
