const Notification = require('../models/Notification');

exports.getAll = async (req, res, next) => {
  try {
    const notifs = await Notification.find();
    res.json({ success: true, count: notifs.length, data: notifs });
  } catch (err) {
    next(err);
  }
};

exports.markRead = async (req, res, next) => {
  try {
    const notif = await Notification.findByIdAndUpdate(req.params.id, { isRead: true });
    res.json({ success: true, data: notif });
  } catch (err) {
    next(err);
  }
};

exports.markAllRead = async (req, res, next) => {
  try {
    const notifs = await Notification.find();
    for (const n of notifs) {
      await Notification.findByIdAndUpdate(n._id, { isRead: true });
    }
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await Notification.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Notification removed' });
  } catch (err) {
    next(err);
  }
};
