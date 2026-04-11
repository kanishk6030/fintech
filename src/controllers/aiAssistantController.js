const { GoogleGenAI } = require('@google/genai');
const FinancialRecord = require('../models/FinancialRecord');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/apiError');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL_NAME = process.env.GEMINI_MODEL_NAME || 'gemini-1.5-flash';

if (!GEMINI_API_KEY) {
  // eslint-disable-next-line no-console
  console.warn('[AI Assistant] GEMINI_API_KEY is not set. /api/ai/assistant will return 503.');
}

const buildUserSpendingSummary = async (userId) => {
  const now = new Date();
  const sixMonthsAgo = new Date(now);
  sixMonthsAgo.setMonth(now.getMonth() - 6);

  const [byCategory, byMonth] = await Promise.all([
    FinancialRecord.aggregate([
      { $match: { createdBy: userId, isDeleted: false, date: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { category: '$category', type: '$type' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
      { $limit: 30 },
    ]),
    FinancialRecord.aggregate([
      { $match: { createdBy: userId, isDeleted: false, date: { $gte: sixMonthsAgo } } },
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
          _id: { year: '$_id.year', month: '$_id.month' },
          buckets: {
            $push: { type: '$_id.type', total: '$total' },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
  ]);

  const categoryLines = byCategory.map((item) => {
    const category = item._id.category;
    const type = item._id.type;
    return `${type} | ${category} | total=${item.total.toFixed(2)} | count=${item.count}`;
  });

  const monthlyLines = byMonth.map((item) => {
    const year = item._id.year;
    const month = item._id.month;
    const income = item.buckets.find((b) => b.type === 'income')?.total || 0;
    const expense = item.buckets.find((b) => b.type === 'expense')?.total || 0;
    const net = income - expense;
    return `${year}-${String(month).padStart(2, '0')} | income=${income.toFixed(2)} | expense=${expense.toFixed(2)} | net=${net.toFixed(2)}`;
  });

  return {
    byCategory: categoryLines,
    byMonth: monthlyLines,
  };
};

const askAssistant = asyncHandler(async (req, res) => {
  if (!GEMINI_API_KEY) {
    throw new ApiError(503, 'AI assistant is not configured. Please set GEMINI_API_KEY.');
  }

  const question = String(req.body?.question || '').trim();

  if (!question) {
    throw new ApiError(400, 'Please provide a question for the assistant.');
  }

  const userId = req.user?.id || req.user?._id;
  if (!userId) {
    throw new ApiError(401, 'Unauthorized');
  }

  const summary = await buildUserSpendingSummary(userId);

  const systemInstructions = `You are a friendly personal finance coach.
You ONLY use the data I provide about this user plus general common-sense budgeting advice.
You must not invent specific numbers that are not in the data.
Focus on:
- Where the user is spending the most
- Big changes across months
- 3-5 specific, practical suggestions to control expenses and improve savings.
Reply in short paragraphs and bullet points, avoid technical jargon.`;

  const prompt = [
    systemInstructions,
    '\n\n=== USER QUESTION ===',
    question,
    '\n\n=== CATEGORY SPENDING (last ~6 months) ===',
    summary.byCategory.join('\n') || 'No category data available.',
    '\n\n=== MONTHLY SUMMARY ===',
    summary.byMonth.join('\n') || 'No monthly data available.',
    '\n\nNow answer the user.',
  ].join('\n');

  const ai = new GoogleGenAI({
    apiKey: GEMINI_API_KEY,
  });

  let responseText;
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL_NAME,
      contents: prompt,
    });

    responseText = response.text;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[AI Assistant] Gemini API error:', error?.message || error);
    throw new ApiError(502, 'The AI assistant is temporarily unavailable. Please try again later.');
  }

  return res.status(200).json({
    success: true,
    data: {
      answer: responseText,
    },
  });
});

module.exports = {
  askAssistant,
};
