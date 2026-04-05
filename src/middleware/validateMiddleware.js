const { body, param, query, validationResult } = require('express-validator');
const ApiError = require('../utils/apiError');
const { ROLES, RECORD_TYPES } = require('../utils/constants');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (errors.isEmpty()) {
    return next();
  }

  const details = errors.array().map((error) => `${error.path}: ${error.msg}`);
  return next(new ApiError(400, 'Validation failed', details));
};

const validateRegisterPayload = [
  body('name').isString().trim().isLength({ min: 2, max: 100 }).withMessage('name must be between 2 and 100 characters'),
  body('email').isString().trim().isEmail().withMessage('email must be a valid email address').normalizeEmail(),
  body('password').isString().isLength({ min: 6 }).withMessage('password must be at least 6 characters'),
  body('role').optional().isIn(Object.values(ROLES)).withMessage('role must be one of: viewer, analyst, admin'),
  handleValidationErrors,
];

const validateLoginPayload = [
  body('email').isString().trim().notEmpty().withMessage('email is required').isEmail().withMessage('email must be a valid email address').normalizeEmail(),
  body('password').isString().notEmpty().withMessage('password is required'),
  handleValidationErrors,
];

const validateRecordListQuery = [
  query('type').optional().isIn(Object.values(RECORD_TYPES)).withMessage('type must be one of: income, expense'),
  query('category').optional().isString().trim().notEmpty().withMessage('category must be a non-empty string'),
  query('q').optional().isString().trim().notEmpty().withMessage('q must be a non-empty string'),
  query('startDate').optional().isISO8601().withMessage('startDate must be a valid date string'),
  query('endDate').optional().isISO8601().withMessage('endDate must be a valid date string'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer').toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100').toInt(),
  handleValidationErrors,
];

const validateFinancialRecordPayload = [
  body('amount').isFloat({ min: 0 }).withMessage('amount must be a non-negative number').toFloat(),
  body('type').isIn(Object.values(RECORD_TYPES)).withMessage('type must be one of: income, expense'),
  body('category').isString().trim().notEmpty().withMessage('category is required').isLength({ max: 100 }).withMessage('category must be at most 100 characters'),
  body('date').isISO8601().withMessage('date must be a valid date string').toDate(),
  body('notes').optional().isString().withMessage('notes must be a string').isLength({ max: 500 }).withMessage('notes must be at most 500 characters').trim(),
  handleValidationErrors,
];

const validateFinancialRecordUpdatePayload = [
  body().custom((_, { req }) => {
    const allowedFields = ['amount', 'type', 'category', 'date', 'notes'];
    const providedFields = Object.keys(req.body || {});

    if (!providedFields.length) {
      throw new Error('at least one field is required for update');
    }

    const hasOnlyAllowedFields = providedFields.every((field) => allowedFields.includes(field));
    if (!hasOnlyAllowedFields) {
      throw new Error('request contains unsupported fields');
    }

    return true;
  }),
  body('amount').optional().isFloat({ min: 0 }).withMessage('amount must be a non-negative number').toFloat(),
  body('type').optional().isIn(Object.values(RECORD_TYPES)).withMessage('type must be one of: income, expense'),
  body('category').optional().isString().trim().notEmpty().withMessage('category must be a non-empty string').isLength({ max: 100 }).withMessage('category must be at most 100 characters'),
  body('date').optional().isISO8601().withMessage('date must be a valid date string').toDate(),
  body('notes').optional().isString().withMessage('notes must be a string').isLength({ max: 500 }).withMessage('notes must be at most 500 characters').trim(),
  handleValidationErrors,
];

const validateUserUpdatePayload = [
  body().custom((_, { req }) => {
    const allowedFields = ['role', 'isActive'];
    const providedFields = Object.keys(req.body || {});

    if (!providedFields.length) {
      throw new Error('at least one field is required for update');
    }

    const hasOnlyAllowedFields = providedFields.every((field) => allowedFields.includes(field));
    if (!hasOnlyAllowedFields) {
      throw new Error('request contains unsupported fields');
    }

    return true;
  }),
  body('role').optional().isIn(Object.values(ROLES)).withMessage('role must be one of: viewer, analyst, admin'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean').toBoolean(),
  handleValidationErrors,
];

const validateObjectIdParam = (paramName) => [
  param(paramName).isMongoId().withMessage(`Invalid ${paramName}`),
  handleValidationErrors,
];

module.exports = {
  validateRegisterPayload,
  validateLoginPayload,
  validateRecordListQuery,
  validateFinancialRecordPayload,
  validateFinancialRecordUpdatePayload,
  validateUserUpdatePayload,
  validateObjectIdParam,
};
