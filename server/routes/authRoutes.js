const express = require('express');
const router = express.Router();
const authCtrl = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/login', authCtrl.login);
router.post('/register', authCtrl.register);
router.get('/me', protect, authCtrl.getMe);
router.put('/profile', protect, authCtrl.updateProfile);
router.put('/change-password', protect, authCtrl.changePassword);
router.post('/forgot-password', authCtrl.forgotPassword);
router.post('/reset-password', authCtrl.resetPassword);

module.exports = router;
