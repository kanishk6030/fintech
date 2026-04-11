const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/apiError');

const ACCESS_TOKEN_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m';
const REFRESH_TOKEN_TTL_DAYS = Number(process.env.REFRESH_TOKEN_TTL_DAYS || 7);
const PASSWORD_RESET_TOKEN_TTL_MINUTES = Number(process.env.PASSWORD_RESET_TOKEN_TTL_MINUTES || 60);
const EMAIL_VERIFICATION_TOKEN_TTL_HOURS = Number(process.env.EMAIL_VERIFICATION_TOKEN_TTL_HOURS || 24);
const REQUIRE_EMAIL_VERIFICATION = String(process.env.REQUIRE_EMAIL_VERIFICATION || '').toLowerCase() === 'true';

const signAccessToken = (user) =>
  jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: ACCESS_TOKEN_EXPIRES_IN,
    }
  );

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const setRefreshTokenCookie = (res, refreshToken) => {
  const maxAgeMs = REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: maxAgeMs,
    path: '/api/auth',
  });
};

const clearRefreshTokenCookie = (res) => {
  res.clearCookie('refreshToken', {
    path: '/api/auth',
  });
};

const addRefreshTokenToUser = async (user, refreshToken, req) => {
  const now = Date.now();
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(now + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  user.refreshTokens = user.refreshTokens || [];
  user.refreshTokens.push({
    tokenHash,
    createdAt: new Date(now),
    expiresAt,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
  });

  await user.save({ validateBeforeSave: false });
};

const rotateRefreshTokenForUser = async (user, oldRefreshToken, newRefreshToken, req) => {
  const oldHash = hashToken(oldRefreshToken);
  const now = Date.now();
  const expiresAt = new Date(now + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
  const newHash = hashToken(newRefreshToken);

  user.refreshTokens = (user.refreshTokens || []).filter((entry) => entry.tokenHash !== oldHash);
  user.refreshTokens.push({
    tokenHash: newHash,
    createdAt: new Date(now),
    expiresAt,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
  });

  await user.save({ validateBeforeSave: false });
};

const removeRefreshTokenByRawToken = async (refreshToken) => {
  const tokenHash = hashToken(refreshToken);

  await User.updateOne(
    {
      'refreshTokens.tokenHash': tokenHash,
    },
    {
      $pull: { refreshTokens: { tokenHash } },
    }
  );
};

const clearAllRefreshTokensForUser = async (userId) => {
  await User.findByIdAndUpdate(userId, {
    $set: { refreshTokens: [] },
  });
};

const buildAuthResponsePayload = (user, accessToken, message = 'Login successful') => ({
  success: true,
  message,
  data: {
    token: accessToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      isEmailVerified: user.isEmailVerified,
    },
  },
});

const createAndStoreEmailVerificationToken = async (user) => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expires = new Date(Date.now() + EMAIL_VERIFICATION_TOKEN_TTL_HOURS * 60 * 60 * 1000);

  user.emailVerificationToken = tokenHash;
  user.emailVerificationExpires = expires;
  await user.save({ validateBeforeSave: false });

  const frontendBaseUrl = process.env.FRONTEND_URL || process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
  const normalizedBase = frontendBaseUrl.replace(/\/$/, '');
  const verifyUrl = `${normalizedBase}/verify-email?token=${rawToken}`;

  // eslint-disable-next-line no-console
  console.log(`[Email verification] Send this link to ${user.email}: ${verifyUrl}`);
};

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'A user with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
  });

  await createAndStoreEmailVerificationToken(user);

  return res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      isEmailVerified: user.isEmailVerified,
    },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid credentials');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account is inactive. Contact an admin.');
  }

  if (REQUIRE_EMAIL_VERIFICATION && !user.isEmailVerified) {
    throw new ApiError(403, 'Please verify your email before logging in.');
  }

  const accessToken = signAccessToken(user);
  const refreshToken = crypto.randomBytes(40).toString('hex');

  await addRefreshTokenToUser(user, refreshToken, req);
  setRefreshTokenCookie(res, refreshToken);

  return res.status(200).json(buildAuthResponsePayload(user, accessToken));
});

const refreshAccessToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.cookies || {};

  if (!refreshToken) {
    throw new ApiError(401, 'Refresh token is missing');
  }

  const tokenHash = hashToken(refreshToken);
  const now = new Date();

  const user = await User.findOne({
    'refreshTokens.tokenHash': tokenHash,
    'refreshTokens.expiresAt': { $gt: now },
    isActive: true,
  });

  if (!user) {
    clearRefreshTokenCookie(res);
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const storedToken = (user.refreshTokens || []).find((entry) => entry.tokenHash === tokenHash);
  if (!storedToken || storedToken.expiresAt <= now) {
    user.refreshTokens = (user.refreshTokens || []).filter((entry) => entry.tokenHash !== tokenHash);
    await user.save({ validateBeforeSave: false });
    clearRefreshTokenCookie(res);
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const newAccessToken = signAccessToken(user);
  const newRefreshToken = crypto.randomBytes(40).toString('hex');

  await rotateRefreshTokenForUser(user, refreshToken, newRefreshToken, req);
  setRefreshTokenCookie(res, newRefreshToken);

  return res.status(200).json(
    buildAuthResponsePayload(user, newAccessToken, 'Token refreshed')
  );
});

const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.cookies || {};

  if (refreshToken) {
    await removeRefreshTokenByRawToken(refreshToken);
  }

  clearRefreshTokenCookie(res);

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

const logoutAll = asyncHandler(async (req, res) => {
  await clearAllRefreshTokensForUser(req.user.id);
  clearRefreshTokenCookie(res);

  return res.status(200).json({
    success: true,
    message: 'Logged out from all devices',
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (user) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expires = new Date(
      Date.now() + PASSWORD_RESET_TOKEN_TTL_MINUTES * 60 * 1000
    );

    user.passwordResetToken = tokenHash;
    user.passwordResetExpires = expires;
    await user.save({ validateBeforeSave: false });

    const frontendBaseUrl = process.env.FRONTEND_URL || process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
    const normalizedBase = frontendBaseUrl.replace(/\/$/, '');
    const resetUrl = `${normalizedBase}/reset-password?token=${rawToken}`;

    // eslint-disable-next-line no-console
    console.log(`[Password reset] Send this link to ${user.email}: ${resetUrl}`);
  }

  return res.status(200).json({
    success: true,
    message:
      'If an account with that email exists, a password reset link has been sent.',
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const tokenHash = hashToken(token);
  const now = new Date();

  const user = await User.findOne({
    passwordResetToken: tokenHash,
    passwordResetExpires: { $gt: now },
  }).select('+password');

  if (!user) {
    throw new ApiError(400, 'Reset token is invalid or has expired');
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.refreshTokens = [];
  await user.save();

  clearRefreshTokenCookie(res);

  return res.status(200).json({
    success: true,
    message: 'Password has been reset successfully. You can now log in.',
  });
});

const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.query;

  if (!token) {
    throw new ApiError(400, 'Verification token is required');
  }

  const tokenHash = hashToken(token);
  const now = new Date();

  const user = await User.findOne({
    emailVerificationToken: tokenHash,
    emailVerificationExpires: { $gt: now },
  });

  if (!user) {
    throw new ApiError(400, 'Verification token is invalid or has expired');
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save({ validateBeforeSave: false });

  return res.status(200).json({
    success: true,
    message: 'Email verified successfully.',
  });
});

const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: req.user,
  });
});

module.exports = {
  register,
  login,
  refreshAccessToken,
  logout,
  logoutAll,
  forgotPassword,
  resetPassword,
  verifyEmail,
  getProfile,
};
