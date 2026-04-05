const express = require('express');
const { register, login, getProfile } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { validateRegisterPayload, validateLoginPayload } = require('../middleware/validateMiddleware');

const router = express.Router();

router.post('/register', validateRegisterPayload, register);
router.post('/login', validateLoginPayload, login);
router.get('/me', protect, getProfile);

module.exports = router;
