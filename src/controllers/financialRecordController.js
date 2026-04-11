const FinancialRecord = require('../models/FinancialRecord');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/apiError');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildRecordFilter = (query) => {
  const filter = { isDeleted: false };

  if (query.type) {
    filter.type = query.type;
  }

  if (query.category) {
    filter.category = query.category;
  }

  if (query.q && typeof query.q === 'string' && query.q.trim()) {
    const regex = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [
      { category: regex },
      { notes: regex },
    ];
  }

  if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) {
      filter.date.$gte = new Date(query.startDate);
    }
    if (query.endDate) {
      filter.date.$lte = new Date(query.endDate);
    }
  }

  if (typeof query.minAmount === 'number' || typeof query.maxAmount === 'number') {
    filter.amount = {};
    if (typeof query.minAmount === 'number') {
      filter.amount.$gte = query.minAmount;
    }
    if (typeof query.maxAmount === 'number') {
      filter.amount.$lte = query.maxAmount;
    }
  }

  return filter;
};

const createRecord = asyncHandler(async (req, res) => {
  const record = await FinancialRecord.create({
    ...req.body,
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Financial record created successfully',
    data: record,
  });
});

const listRecords = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) > 0 ? Number(req.query.page) : 1;
  const limit = Number(req.query.limit) > 0 ? Number(req.query.limit) : 10;
  const skip = (page - 1) * limit;

  const filter = buildRecordFilter(req.query);

  const [records, total] = await Promise.all([
    FinancialRecord.find(filter)
      .populate('createdBy', 'name email role')
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    FinancialRecord.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    data: records,
  });
});

const getRecordById = asyncHandler(async (req, res) => {
  const record = await FinancialRecord.findOne({
    _id: req.params.id,
    isDeleted: false,
  }).populate('createdBy', 'name email role');

  if (!record) {
    throw new ApiError(404, 'Record not found');
  }

  res.status(200).json({
    success: true,
    data: record,
  });
});

const updateRecord = asyncHandler(async (req, res) => {
  const record = await FinancialRecord.findOne({
    _id: req.params.id,
    isDeleted: false,
  });

  if (!record) {
    throw new ApiError(404, 'Record not found');
  }

  Object.assign(record, req.body);
  await record.save();

  res.status(200).json({
    success: true,
    message: 'Record updated successfully',
    data: record,
  });
});

const deleteRecord = asyncHandler(async (req, res) => {
  const record = await FinancialRecord.findOne({
    _id: req.params.id,
    isDeleted: false,
  });

  if (!record) {
    throw new ApiError(404, 'Record not found');
  }

  record.isDeleted = true;
  await record.save();

  res.status(200).json({
    success: true,
    message: 'Record deleted successfully',
  });
});

module.exports = {
  createRecord,
  listRecords,
  getRecordById,
  updateRecord,
  deleteRecord,
};
