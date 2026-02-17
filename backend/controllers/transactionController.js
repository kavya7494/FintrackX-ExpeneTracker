const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const Wallet = require('../models/Wallet');
const Budget = require('../models/Budget');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { validateTransaction } = require('../utils/validators');
const { sendBudgetAlertEmail } = require('../services/emailService');

const checkBudgetAlerts = async (userId, category, date) => {
  try {
    const month = date.getMonth() + 1;
    const year = date.getFullYear();

    const budget = await Budget.findOne({ user: userId, category, month, year });
    if (!budget) return;

    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    const result = await Transaction.aggregate([
      {
        $match: {
          user: userId,
          category,
          type: 'expense',
          date: { $gte: startOfMonth, $lte: endOfMonth },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const totalSpent = result[0]?.total || 0;
    const percentage = (totalSpent / budget.monthlyLimit) * 100;

    const user = await User.findById(userId);

    if (percentage >= 100 && !budget.alertSent100) {
      budget.alertSent100 = true;
      budget.alertSent80 = true;
      await budget.save();
      if (user) {
        await sendBudgetAlertEmail(user.email, user.name, category, totalSpent, budget.monthlyLimit, percentage);
      }
    } else if (percentage >= 80 && !budget.alertSent80) {
      budget.alertSent80 = true;
      await budget.save();
      if (user) {
        await sendBudgetAlertEmail(user.email, user.name, category, totalSpent, budget.monthlyLimit, percentage);
      }
    }
  } catch (error) {
    console.error('[Budget Alert] Error checking budget:', error.message);
  }
};

exports.createTransaction = async (req, res, next) => {
  try {
    validateTransaction(req.body);

    const { wallet, amount, type, category, description, notes, isRecurring, recurringFrequency, date, tags } = req.body;

    const walletDoc = await Wallet.findOne({ _id: wallet, user: req.user._id });
    if (!walletDoc) {
      throw new AppError('Wallet not found or does not belong to you.', 404);
    }

    if (type === 'expense' && walletDoc.balance < amount) {
      throw new AppError('Insufficient wallet balance for this expense.', 400);
    }

    const transaction = await Transaction.create({
      user: req.user._id,
      wallet: walletDoc._id,
      amount,
      type,
      category,
      description: description || '',
      notes: notes || '',
      isRecurring: isRecurring || false,
      recurringFrequency: isRecurring ? recurringFrequency : null,
      date: date ? new Date(date) : new Date(),
      tags: tags || [],
    });

    if (type === 'income') {
      walletDoc.balance += amount;
    } else {
      walletDoc.balance -= amount;
    }
    await walletDoc.save();

    if (type === 'expense') {
      await checkBudgetAlerts(req.user._id, category, transaction.date);
    }

    res.status(201).json({
      success: true,
      message: 'Transaction created successfully.',
      data: { transaction },
    });
  } catch (error) {
    next(error);
  }
};

exports.getTransactions = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      type,
      category,
      wallet,
      startDate,
      endDate,
      minAmount,
      maxAmount,
      isRecurring,
      search,
      sortBy = 'date',
      sortOrder = 'desc',
    } = req.query;

    const query = { user: req.user._id };

    if (type) query.type = type;
    if (category) query.category = category;
    if (wallet) query.wallet = wallet;
    if (isRecurring !== undefined) query.isRecurring = isRecurring === 'true';

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    if (minAmount || maxAmount) {
      query.amount = {};
      if (minAmount) query.amount.$gte = parseFloat(minAmount);
      if (maxAmount) query.amount.$lte = parseFloat(maxAmount);
    }

    if (search) {
      query.$or = [
        { description: { $regex: search, $options: 'i' } },
        { notes: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [transactions, total] = await Promise.all([
      Transaction.find(query)
        .populate('wallet', 'name type icon color')
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      Transaction.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: {
        transactions,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getTransactionById = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      user: req.user._id,
    }).populate('wallet', 'name type icon color');

    if (!transaction) {
      throw new AppError('Transaction not found.', 404);
    }

    res.status(200).json({
      success: true,
      data: { transaction },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!transaction) {
      throw new AppError('Transaction not found.', 404);
    }

    const walletDoc = await Wallet.findById(transaction.wallet);
    if (!walletDoc) {
      throw new AppError('Associated wallet not found.', 404);
    }

    if (transaction.type === 'income') {
      walletDoc.balance -= transaction.amount;
    } else {
      walletDoc.balance += transaction.amount;
    }

    const { amount, type, category, description, notes, isRecurring, recurringFrequency, date, tags } = req.body;

    if (amount !== undefined) transaction.amount = amount;
    if (type) transaction.type = type;
    if (category) transaction.category = category;
    if (description !== undefined) transaction.description = description;
    if (notes !== undefined) transaction.notes = notes;
    if (isRecurring !== undefined) transaction.isRecurring = isRecurring;
    if (recurringFrequency !== undefined) transaction.recurringFrequency = recurringFrequency;
    if (date) transaction.date = new Date(date);
    if (tags) transaction.tags = tags;

    if (transaction.type === 'income') {
      walletDoc.balance += transaction.amount;
    } else {
      if (walletDoc.balance < transaction.amount) {
        throw new AppError('Insufficient wallet balance after update.', 400);
      }
      walletDoc.balance -= transaction.amount;
    }

    await Promise.all([transaction.save(), walletDoc.save()]);

    res.status(200).json({
      success: true,
      message: 'Transaction updated successfully.',
      data: { transaction },
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!transaction) {
      throw new AppError('Transaction not found.', 404);
    }

    const walletDoc = await Wallet.findById(transaction.wallet);
    if (walletDoc) {
      if (transaction.type === 'income') {
        walletDoc.balance -= transaction.amount;
      } else {
        walletDoc.balance += transaction.amount;
      }
      await walletDoc.save();
    }

    await Transaction.findByIdAndDelete(transaction._id);

    res.status(200).json({
      success: true,
      message: 'Transaction deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

exports.getTransactionStats = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    const [monthlyStats, categoryStats, monthlyTrend, recentTransactions] = await Promise.all([
      Transaction.aggregate([
        { $match: { user: userId, date: { $gte: startOfMonth, $lte: endOfMonth } } },
        { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Transaction.aggregate([
        { $match: { user: userId, type: 'expense', date: { $gte: startOfMonth, $lte: endOfMonth } } },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { user: userId } },
        {
          $group: {
            _id: {
              year: { $year: '$date' },
              month: { $month: '$date' },
              type: '$type',
            },
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Transaction.find({ user: userId })
        .populate('wallet', 'name type icon color')
        .sort({ date: -1 })
        .limit(5),
    ]);

    const monthlyIncome = monthlyStats.find((s) => s._id === 'income')?.total || 0;
    const monthlyExpense = monthlyStats.find((s) => s._id === 'expense')?.total || 0;

    const trendMap = {};
    monthlyTrend.forEach((item) => {
      const key = `${item._id.year}-${String(item._id.month).padStart(2, '0')}`;
      if (!trendMap[key]) trendMap[key] = { month: key, income: 0, expense: 0 };
      trendMap[key][item._id.type] = item.total;
    });
    const trend = Object.values(trendMap).sort((a, b) => a.month.localeCompare(b.month)).slice(-12);

    res.status(200).json({
      success: true,
      data: {
        monthlyIncome,
        monthlyExpense,
        monthlySavings: monthlyIncome - monthlyExpense,
        categoryBreakdown: categoryStats,
        monthlyTrend: trend,
        recentTransactions,
      },
    });
  } catch (error) {
    next(error);
  }
};
