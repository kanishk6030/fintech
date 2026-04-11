const express = require('express');
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');
const {
	register,
	login,
	refreshAccessToken,
	logout,
	logoutAll,
	forgotPassword,
	resetPassword,
	verifyEmail,
	getProfile,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const {
	validateRegisterPayload,
	validateLoginPayload,
	validateForgotPasswordPayload,
	validateResetPasswordPayload,
} = require('../middleware/validateMiddleware');

const router = express.Router();

const loginLimiter = rateLimit({
	windowMs: Number(process.env.LOGIN_RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
	max: Number(process.env.LOGIN_RATE_LIMIT_MAX_REQUESTS || 10),
	standardHeaders: true,
	legacyHeaders: false,
	keyGenerator: (req) => {
		const email = (req.body && req.body.email) || 'unknown';
		return `${ipKeyGenerator(req)}-${email}`;
	},
	message: {
		success: false,
		message: 'Too many login attempts. Please try again later.',
	},
});

const forgotPasswordLimiter = rateLimit({
	windowMs: Number(
		process.env.FORGOT_PASSWORD_RATE_LIMIT_WINDOW_MS || 60 * 60 * 1000
	),
	max: Number(process.env.FORGOT_PASSWORD_RATE_LIMIT_MAX_REQUESTS || 5),
	standardHeaders: true,
	legacyHeaders: false,
	keyGenerator: (req) => {
		const email = (req.body && req.body.email) || 'unknown';
		return `${ipKeyGenerator(req)}-${email}`;
	},
	message: {
		success: false,
		message:
			'Too many password reset requests. Please try again later.',
	},
});

router.post('/register', validateRegisterPayload, register);
router.post('/login', loginLimiter, validateLoginPayload, login);
router.post('/refresh', refreshAccessToken);
router.post('/logout', logout);
router.post('/logout-all', protect, logoutAll);
router.post(
	'/forgot-password',
	forgotPasswordLimiter,
	validateForgotPasswordPayload,
	forgotPassword
);
router.post('/reset-password', validateResetPasswordPayload, resetPassword);
router.get('/verify-email', verifyEmail);
router.get('/me', protect, getProfile);

module.exports = router;
