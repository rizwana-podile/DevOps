const Notification = require('../models/Notification');

exports.getAll = async (req, res, next) => {
  try {
    const query = req.query || {};
    let notifs = await Notification.find();
    if (!Array.isArray(notifs)) notifs = [];

    const unreadCount = notifs.filter(n => !n.isRead).length;
    if (query.unreadOnly === 'true') {
      notifs = notifs.filter(n => !n.isRead);
    }
    const parsedLimit = Number(query.limit);
    const limit = Number.isInteger(parsedLimit) && parsedLimit >= 1 ? Math.min(parsedLimit, 200) : 50;
    const data = notifs.slice(0, limit);

    res.json({ success: true, count: data.length, unreadCount, data });
  } catch (err) {
    next(err);
  }
};

exports.markRead = async (req, res, next) => {
  try {
    const notif = await Notification.findByIdAndUpdate(req.params.id, { isRead: true });
    if (!notif) return res.status(404).json({ success: false, message: 'Notification not found' });
    res.json({ success: true, data: notif });
  } catch (err) {
    next(err);
  }
};

exports.markAllRead = async (req, res, next) => {
  try {
    const notifs = await Notification.find();
    const unread = (Array.isArray(notifs) ? notifs : []).filter(n => !n.isRead);
    for (const n of unread) {
      await Notification.findByIdAndUpdate(n._id, { isRead: true });
    }
    res.json({ success: true, updatedCount: unread.length, message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const deleted = await Notification.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Notification not found' });
    res.json({ success: true, message: 'Notification removed' });
  } catch (err) {
    next(err);
  }
};
