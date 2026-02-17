const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');
const AppError = require('../utils/AppError');
const { validateBudget } = require('../utils/validators');

exports.createBudget = async (req, res, next) => {
  try {
    validateBudget(req.body);

    const { category, monthlyLimit } = req.body;
    const now = new Date();
    const month = req.body.month || now.getMonth() + 1;
    const year = req.body.year || now.getFullYear();

    const existing = await Budget.findOne({
      user: req.user._id,
      category,
      month,
      year,
    });

    if (existing) {
      existing.monthlyLimit = monthlyLimit;
      existing.alertSent80 = false;
      existing.alertSent100 = false;
      await existing.save();

      return res.status(200).json({
        success: true,
        message: 'Budget updated successfully.',
        data: { budget: existing },
      });
    }

    const budget = await Budget.create({
      user: req.user._id,
      category,
      monthlyLimit,
      month,
      year,
    });

    res.status(201).json({
      success: true,
      message: 'Budget created successfully.',
      data: { budget },
    });
  } catch (error) {
    next(error);
  }
};

exports.getBudgets = async (req, res, next) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month) || now.getMonth() + 1;
    const year = parseInt(req.query.year) || now.getFullYear();

    const budgets = await Budget.find({
      user: req.user._id,
      month,
      year,
    }).sort({ category: 1 });

    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    const spendingData = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          type: 'expense',
          date: { $gte: startOfMonth, $lte: endOfMonth },
        },
      },
      {
        $group: {
          _id: '$category',
          spent: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    const spendingMap = {};
    spendingData.forEach((s) => {
      spendingMap[s._id] = { spent: s.spent, count: s.count };
    });

    const budgetsWithSpending = budgets.map((budget) => {
      const spending = spendingMap[budget.category] || { spent: 0, count: 0 };
      const percentage = (spending.spent / budget.monthlyLimit) * 100;
      return {
        ...budget.toObject(),
        spent: spending.spent,
        transactionCount: spending.count,
        percentage: parseFloat(percentage.toFixed(1)),
        status: percentage >= 100 ? 'exceeded' : percentage >= 80 ? 'warning' : 'safe',
      };
    });

    res.status(200).json({
      success: true,
      data: {
        budgets: budgetsWithSpending,
        month,
        year,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getBudgetById = async (req, res, next) => {
  try {
    const budget = await Budget.findOne({ _id: req.params.id, user: req.user._id });
    if (!budget) {
      throw new AppError('Budget not found.', 404);
    }

    const startOfMonth = new Date(budget.year, budget.month - 1, 1);
    const endOfMonth = new Date(budget.year, budget.month, 0, 23, 59, 59, 999);

    const spending = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          category: budget.category,
          type: 'expense',
          date: { $gte: startOfMonth, $lte: endOfMonth },
        },
      },
      {
        $group: {
          _id: null,
          spent: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    const spent = spending[0]?.spent || 0;
    const percentage = (spent / budget.monthlyLimit) * 100;

    res.status(200).json({
      success: true,
      data: {
        budget: {
          ...budget.toObject(),
          spent,
          percentage: parseFloat(percentage.toFixed(1)),
          status: percentage >= 100 ? 'exceeded' : percentage >= 80 ? 'warning' : 'safe',
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateBudget = async (req, res, next) => {
  try {
    const { monthlyLimit } = req.body;
    if (!monthlyLimit || isNaN(monthlyLimit) || monthlyLimit <= 0) {
      throw new AppError('Monthly limit must be a positive number.', 400);
    }

    const budget = await Budget.findOne({ _id: req.params.id, user: req.user._id });
    if (!budget) {
      throw new AppError('Budget not found.', 404);
    }

    budget.monthlyLimit = monthlyLimit;
    budget.alertSent80 = false;
    budget.alertSent100 = false;
    await budget.save();

    res.status(200).json({
      success: true,
      message: 'Budget updated successfully.',
      data: { budget },
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteBudget = async (req, res, next) => {
  try {
    const budget = await Budget.findOne({ _id: req.params.id, user: req.user._id });
    if (!budget) {
      throw new AppError('Budget not found.', 404);
    }

    await Budget.findByIdAndDelete(budget._id);

    res.status(200).json({
      success: true,
      message: 'Budget deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
