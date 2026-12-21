const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const Notification = require('../../models/Notification');
const controller = require('../../controllers/notificationController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('notificationController guards', () => {
  it('supports unreadOnly filtering and reports unreadCount', async () => {
    Notification.find = async () => [{ _id: '1', isRead: false }, { _id: '2', isRead: true }];
    const res = makeRes();
    await controller.getAll({ query: { unreadOnly: 'true', limit: '10' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.unreadCount, 1);
    assert.equal(res.body.count, 1);
  });

  it('returns 404 when marking read or removing missing notification', async () => {
    Notification.findByIdAndUpdate = async () => null;
    Notification.findByIdAndDelete = async () => null;

    const r1 = makeRes();
    await controller.markRead({ params: { id: 'missing' } }, r1, (e) => { throw e; });
    assert.equal(r1.statusCode, 404);

    const r2 = makeRes();
    await controller.remove({ params: { id: 'missing' } }, r2, (e) => { throw e; });
    assert.equal(r2.statusCode, 404);
  });
});
