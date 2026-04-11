const FinancialRecord = require('../models/FinancialRecord');
const asyncHandler = require('../utils/asyncHandler');

const getSummary = asyncHandler(async (req, res) => {
  const summary = await FinancialRecord.aggregate([
    { $match: { isDeleted: false } },
    {
      $group: {
        _id: '$type',
        total: { $sum: '$amount' },
      },
    },
  ]);

  const income = summary.find((item) => item._id === 'income')?.total || 0;
  const expense = summary.find((item) => item._id === 'expense')?.total || 0;

  const categoryTotals = await FinancialRecord.aggregate([
    { $match: { isDeleted: false } },
    {
      $group: {
        _id: '$category',
        total: { $sum: '$amount' },
      },
    },
    { $sort: { total: -1 } },
  ]);

  const recentActivity = await FinancialRecord.find({ isDeleted: false })
    .sort({ date: -1, createdAt: -1 })
    .limit(10)
    .select('amount type category date notes createdAt')
    .lean();

  res.status(200).json({
    success: true,
    data: {
      totalIncome: income,
      totalExpenses: expense,
      netBalance: income - expense,
      categoryTotals: categoryTotals.map((item) => ({
        category: item._id,
        total: item.total,
      })),
      recentActivity,
    },
  });
});

const getMonthlyTrends = asyncHandler(async (req, res) => {
  const trends = await FinancialRecord.aggregate([
    { $match: { isDeleted: false } },
    {
      $group: {
        _id: {
          year: { $year: '$date' },
          month: { $month: '$date' },
          type: '$type',
        },
        total: { $sum: '$amount' },
      },
    },
    {
      $group: {
        _id: {
          year: '$_id.year',
          month: '$_id.month',
        },
        buckets: {
          $push: {
            type: '$_id.type',
            total: '$total',
          },
        },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  const formatted = trends.map((item) => {
    const income = item.buckets.find((b) => b.type === 'income')?.total || 0;
    const expense = item.buckets.find((b) => b.type === 'expense')?.total || 0;

    return {
      year: item._id.year,
      month: item._id.month,
      income,
      expense,
      net: income - expense,
    };
  });

  res.status(200).json({
    success: true,
    data: formatted,
  });
});

module.exports = {
  getSummary,
  getMonthlyTrends,
};
