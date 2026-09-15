const express = require('express');
const router = express.Router();
const userCtrl = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { restrictTo } = require('../middleware/rbac');

router.use(protect);
router.get('/', userCtrl.getUsers);
router.post('/', restrictTo('SUPER ADMIN'), userCtrl.createUser);
router.put('/:id', restrictTo('SUPER ADMIN'), userCtrl.updateUser);
router.delete('/:id', restrictTo('SUPER ADMIN'), userCtrl.deleteUser);
router.post('/:id/reset-password', restrictTo('SUPER ADMIN'), userCtrl.resetUserPassword);

module.exports = router;
