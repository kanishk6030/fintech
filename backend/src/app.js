const express = require('express');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const financialRecordRoutes = require('./routes/financialRecordRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const aiRoutes = require('./routes/aiRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

app.set('trust proxy', 1);

const apiWindowMs = Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000);
const apiMaxRequests = Number(process.env.RATE_LIMIT_MAX_REQUESTS || 100);
const authWindowMs = Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000);
const authMaxRequests = Number(process.env.AUTH_RATE_LIMIT_MAX_REQUESTS || 20);

const frontendOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
const frontendOrigins = (process.env.FRONTEND_ORIGINS || '')
	.split(',')
	.map((origin) => origin.trim())
	.filter(Boolean);

const allowedOrigins = [frontendOrigin, ...frontendOrigins];

const apiLimiter = rateLimit({
	windowMs: apiWindowMs,
	max: apiMaxRequests,
	standardHeaders: true,
	legacyHeaders: false,
	message: {
		success: false,
		message: 'Too many requests. Please try again later.',
	},
});

const authLimiter = rateLimit({
	windowMs: authWindowMs,
	max: authMaxRequests,
	standardHeaders: true,
	legacyHeaders: false,
	message: {
		success: false,
		message: 'Too many authentication requests. Please try again later.',
	},
});

app.use(express.json());
app.use(cookieParser());
const corsOptions = {
	origin: (origin, callback) => {
		if (!origin) {
			return callback(null, true);
		}
		if (allowedOrigins.includes(origin)) {
			return callback(null, true);
		}
		return callback(new Error('Not allowed by CORS'));
	},
	credentials: true,
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));
app.use('/api', apiLimiter);
app.use('/api/auth', authLimiter);

app.get('/api/health', (req, res) => {
	res.status(200).json({
		success: true,
		message: 'Finance backend is running',
	});
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/records', financialRecordRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/ai', aiRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
