const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const config = require('../config/config');
const { logAudit } = require('../middleware/audit');

const signToken = (user) => {
  return jwt.sign({ id: user._id, role: user.role, username: user.username }, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN
  });
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      await logAudit(null, 'LOGIN_FAILED', 'User', '', 'FAILED', { email: normalizedEmail, reason: 'User not found' });
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      await logAudit(null, 'LOGIN_FAILED', 'User', user._id, 'FAILED', { email, reason: 'Bad password' });
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'Account is ' + user.status });
    }

    await User.findByIdAndUpdate(user._id, { lastLogin: new Date() });
    const token = signToken(user);
    await logAudit({ user }, 'LOGIN', 'User', user._id, 'SUCCESS', { email });

    const safeUser = { ...user };
    delete safeUser.password;

    res.json({
      success: true,
      token,
      user: safeUser
    });
  } catch (err) {
    next(err);
  }
};

exports.register = async (req, res, next) => {
  try {
    const { username, email, password, department = 'Engineering' } = req.body;
    const role = 'VIEWER';
    if (!username || typeof username !== 'string' || !email || typeof email !== 'string' || !password || typeof password !== 'string') {
      return res.status(400).json({ success: false, message: 'Valid username, email, and password are required' });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
    }

    const existing = await User.findOne({ $or: [{ email: email.toLowerCase() }, { username }] });
    if (existing) {
      return res.status(409).json({ success: false, message: 'User with this email or username already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      username,
      email: email.toLowerCase(),
      password: hashedPassword,
      role,
      department,
      status: 'active',
      lastLogin: new Date()
    });

    const token = signToken(user);
    await logAudit({ user }, 'REGISTER', 'User', user._id, 'SUCCESS', { email, role });

    const safeUser = { ...user };
    delete safeUser.password;

    res.status(201).json({
      success: true,
      token,
      user: safeUser
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const safeUser = { ...req.user };
    delete safeUser.password;
    res.json({ success: true, user: safeUser });
  } catch (err) {
    next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { username, phone, department, bio, preferences } = req.body;
    if (username !== undefined && (typeof username !== 'string' || !username.trim())) {
      return res.status(400).json({ success: false, message: 'Username must be a non-empty string' });
    }
    const updated = await User.findByIdAndUpdate(req.user._id, {
      username: username !== undefined ? username.trim() : req.user.username,
      phone: phone !== undefined ? phone : req.user.phone,
      department: department || req.user.department,
      bio: bio !== undefined ? bio : req.user.bio,
      preferences: preferences || req.user.preferences
    });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await logAudit(req, 'UPDATE_PROFILE', 'User', req.user._id, 'SUCCESS');
    const safeUser = { ...updated };
    delete safeUser.password;
    res.json({ success: true, user: safeUser });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || typeof currentPassword !== 'string' || !newPassword || typeof newPassword !== 'string') {
      return res.status(400).json({ success: false, message: 'Current and new password required' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'New password must be at least 8 characters' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Incorrect current password' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await User.findByIdAndUpdate(user._id, { password: hashedPassword });
    await logAudit(req, 'CHANGE_PASSWORD', 'User', req.user._id, 'SUCCESS');

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email || typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Valid email is required' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    jwt.sign({ id: user._id, purpose: 'password_reset' }, config.JWT_SECRET, { expiresIn: '15m' });
    await logAudit(null, 'FORGOT_PASSWORD_REQUEST', 'User', user._id, 'SUCCESS', { email: normalizedEmail });
    res.json({ success: true, message: 'Password reset link sent to ' + normalizedEmail });
  } catch (err) {
    next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || typeof token !== 'string' || !token.trim()) {
      return res.status(400).json({ success: false, message: 'Valid reset token is required' });
    }
    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'New password must be at least 8 characters' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, config.JWT_SECRET);
    } catch (_) {
      return res.status(401).json({ success: false, message: 'Invalid or expired reset token' });
    }
    if (!decoded || decoded.purpose !== 'password_reset' || !decoded.id) {
      return res.status(401).json({ success: false, message: 'Invalid password reset token' });
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await User.findByIdAndUpdate(user._id, { password: hashedPassword });
    await logAudit({ user }, 'RESET_PASSWORD', 'User', user._id, 'SUCCESS');
    res.json({ success: true, message: 'Password has been reset successfully. Please log in.' });
  } catch (err) {
    next(err);
  }
};
