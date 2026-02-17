const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const Wallet = require('../models/Wallet');
const { generateInsights } = require('../services/insightService');
const { generateFinancialReport } = require('../services/pdfService');
const { sendMonthlySummaryEmail } = require('../services/emailService');
const { getMonthDateRange } = require('../utils/helpers');
const AppError = require('../utils/AppError');

exports.getDashboardAnalytics = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const year = parseInt(req.query.year) || now.getFullYear();
    const month = parseInt(req.query.month) || now.getMonth() + 1;

    const [insights, wallets, monthlyTrend, walletComparison] = await Promise.all([
      generateInsights(userId, year, month),
      Wallet.find({ user: userId, isActive: true }),
      getMonthlyTrend(userId),
      getWalletComparison(userId),
    ]);

    const totalBalance = wallets.reduce((sum, w) => sum + w.balance, 0);

    res.status(200).json({
      success: true,
      data: {
        totalBalance,
        walletCount: wallets.length,
        ...insights,
        monthlyTrend,
        walletComparison,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getInsights = async (req, res, next) => {
  try {
    const now = new Date();
    const year = parseInt(req.query.year) || now.getFullYear();
    const month = parseInt(req.query.month) || now.getMonth() + 1;

    const insights = await generateInsights(req.user._id, year, month);

    res.status(200).json({
      success: true,
      data: insights,
    });
  } catch (error) {
    next(error);
  }
};

exports.getIncomeVsExpense = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const months = parseInt(req.query.months) || 12;

    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() - months + 1, 1);

    const data = await Transaction.aggregate([
      { $match: { user: userId, date: { $gte: startDate } } },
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
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const chartData = {};
    data.forEach((item) => {
      const key = `${item._id.year}-${String(item._id.month).padStart(2, '0')}`;
      if (!chartData[key]) {
        chartData[key] = {
          month: key,
          label: new Date(item._id.year, item._id.month - 1).toLocaleString('default', { month: 'short', year: '2-digit' }),
          income: 0,
          expense: 0,
        };
      }
      chartData[key][item._id.type] = item.total;
    });

    const result = Object.values(chartData).sort((a, b) => a.month.localeCompare(b.month));

    res.status(200).json({
      success: true,
      data: { chart: result },
    });
  } catch (error) {
    next(error);
  }
};

exports.getCategoryBreakdown = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const year = parseInt(req.query.year) || now.getFullYear();
    const month = parseInt(req.query.month) || now.getMonth() + 1;
    const type = req.query.type || 'expense';

    const { start, end } = getMonthDateRange(year, month);

    const data = await Transaction.aggregate([
      { $match: { user: userId, type, date: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]);

    const totalAmount = data.reduce((sum, d) => sum + d.total, 0);
    const result = data.map((d) => ({
      category: d._id,
      total: d.total,
      count: d.count,
      percentage: totalAmount > 0 ? parseFloat(((d.total / totalAmount) * 100).toFixed(1)) : 0,
    }));

    res.status(200).json({
      success: true,
      data: { breakdown: result, total: totalAmount },
    });
  } catch (error) {
    next(error);
  }
};

exports.getSavingsGrowth = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const months = parseInt(req.query.months) || 12;

    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() - months + 1, 1);

    const data = await Transaction.aggregate([
      { $match: { user: userId, date: { $gte: startDate } } },
      {
        $group: {
          _id: { year: { $year: '$date' }, month: { $month: '$date' }, type: '$type' },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const monthlyMap = {};
    data.forEach((item) => {
      const key = `${item._id.year}-${String(item._id.month).padStart(2, '0')}`;
      if (!monthlyMap[key]) {
        monthlyMap[key] = {
          month: key,
          label: new Date(item._id.year, item._id.month - 1).toLocaleString('default', { month: 'short', year: '2-digit' }),
          income: 0,
          expense: 0,
          savings: 0,
        };
      }
      monthlyMap[key][item._id.type] = item.total;
    });

    let cumulativeSavings = 0;
    const result = Object.values(monthlyMap)
      .sort((a, b) => a.month.localeCompare(b.month))
      .map((m) => {
        m.savings = m.income - m.expense;
        cumulativeSavings += m.savings;
        m.cumulativeSavings = cumulativeSavings;
        return m;
      });

    res.status(200).json({
      success: true,
      data: { chart: result },
    });
  } catch (error) {
    next(error);
  }
};

exports.getSpendingTrend = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const days = parseInt(req.query.days) || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const data = await Transaction.aggregate([
      { $match: { user: userId, type: 'expense', date: { $gte: startDate } } },
      {
        $group: {
          _id: { year: { $year: '$date' }, month: { $month: '$date' }, day: { $dayOfMonth: '$date' } },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
    ]);

    const result = data.map((d) => ({
      date: `${d._id.year}-${String(d._id.month).padStart(2, '0')}-${String(d._id.day).padStart(2, '0')}`,
      amount: d.total,
      count: d.count,
    }));

    res.status(200).json({
      success: true,
      data: { chart: result },
    });
  } catch (error) {
    next(error);
  }
};

exports.downloadReport = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const year = parseInt(req.query.year) || now.getFullYear();
    const month = parseInt(req.query.month) || now.getMonth() + 1;

    const { start, end } = getMonthDateRange(year, month);
    const monthName = new Date(year, month - 1).toLocaleString('default', { month: 'long' });

    const [insights, categoryBreakdown, wallets] = await Promise.all([
      generateInsights(userId, year, month),
      Transaction.aggregate([
        { $match: { user: userId, type: 'expense', date: { $gte: start, $lte: end } } },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      Wallet.find({ user: userId, isActive: true }),
    ]);

    const reportData = {
      userName: req.user.name,
      period: `${monthName} ${year}`,
      totalIncome: insights.currentIncome,
      totalExpense: insights.currentExpense,
      savings: insights.currentSavings,
      categoryBreakdown,
      insights: insights.insights,
      walletSummary: wallets.map((w) => ({ name: w.name, type: w.type, balance: w.balance })),
    };

    const pdfBuffer = await generateFinancialReport(reportData);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=FinTrackX-Report-${monthName}-${year}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

exports.sendMonthlySummary = async (req, res, next) => {
  try {
    const now = new Date();
    const year = parseInt(req.query.year) || now.getFullYear();
    const month = parseInt(req.query.month) || now.getMonth() + 1;

    const insights = await generateInsights(req.user._id, year, month);

    await sendMonthlySummaryEmail(req.user.email, req.user.name, {
      totalIncome: insights.currentIncome,
      totalExpense: insights.currentExpense,
      savings: insights.currentSavings,
      insights: insights.insights,
    });

    res.status(200).json({
      success: true,
      message: 'Monthly summary email sent successfully.',
    });
  } catch (error) {
    next(error);
  }
};

async function getMonthlyTrend(userId) {
  const now = new Date();
  const startDate = new Date(now.getFullYear(), now.getMonth() - 11, 1);

  const data = await Transaction.aggregate([
    { $match: { user: userId, date: { $gte: startDate } } },
    {
      $group: {
        _id: { year: { $year: '$date' }, month: { $month: '$date' }, type: '$type' },
        total: { $sum: '$amount' },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  const monthlyMap = {};
  data.forEach((item) => {
    const key = `${item._id.year}-${String(item._id.month).padStart(2, '0')}`;
    if (!monthlyMap[key]) {
      monthlyMap[key] = {
        month: key,
        label: new Date(item._id.year, item._id.month - 1).toLocaleString('default', { month: 'short' }),
        income: 0,
        expense: 0,
      };
    }
    monthlyMap[key][item._id.type] = item.total;
  });

  return Object.values(monthlyMap).sort((a, b) => a.month.localeCompare(b.month));
}

async function getWalletComparison(userId) {
  const wallets = await Wallet.find({ user: userId, isActive: true });

  const result = await Promise.all(
    wallets.map(async (wallet) => {
      const stats = await Transaction.aggregate([
        { $match: { wallet: wallet._id } },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]);

      return {
        name: wallet.name,
        type: wallet.type,
        balance: wallet.balance,
        income: stats.find((s) => s._id === 'income')?.total || 0,
        expense: stats.find((s) => s._id === 'expense')?.total || 0,
      };
    })
  );

  return result;
}
