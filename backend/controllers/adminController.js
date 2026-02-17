const User = require('../models/User');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const AppError = require('../utils/AppError');

exports.getDashboard = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

    const [
      totalUsers,
      totalWallets,
      totalTransactions,
      totalBudgets,
      newUsersThisMonth,
      newUsersLastMonth,
      monthlyVolume,
      lastMonthVolume,
      topCategories,
      recentUsers,
      monthlyGrowth,
    ] = await Promise.all([
      User.countDocuments(),
      Wallet.countDocuments(),
      Transaction.countDocuments(),
      Budget.countDocuments(),
      User.countDocuments({ createdAt: { $gte: startOfMonth } }),
      User.countDocuments({ createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth } }),
      Transaction.aggregate([
        { $match: { date: { $gte: startOfMonth } } },
        { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Transaction.aggregate([
        { $match: { date: { $gte: startOfLastMonth, $lte: endOfLastMonth } } },
        { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Transaction.aggregate([
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      User.find().sort({ createdAt: -1 }).limit(10).select('name email role createdAt isBlocked'),
      getUserGrowthData(),
    ]);

    const thisMonthIncome = monthlyVolume.find((v) => v._id === 'income')?.total || 0;
    const thisMonthExpense = monthlyVolume.find((v) => v._id === 'expense')?.total || 0;
    const lastMonthIncome = lastMonthVolume.find((v) => v._id === 'income')?.total || 0;
    const lastMonthExpense = lastMonthVolume.find((v) => v._id === 'expense')?.total || 0;

    const thisMonthTxCount = monthlyVolume.reduce((s, v) => s + v.count, 0);
    const lastMonthTxCount = lastMonthVolume.reduce((s, v) => s + v.count, 0);

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalWallets,
          totalTransactions,
          totalBudgets,
          newUsersThisMonth,
          userGrowth: newUsersLastMonth > 0 ? (((newUsersThisMonth - newUsersLastMonth) / newUsersLastMonth) * 100).toFixed(1) : 100,
        },
        monthlyVolume: {
          income: thisMonthIncome,
          expense: thisMonthExpense,
          transactionCount: thisMonthTxCount,
          previousIncome: lastMonthIncome,
          previousExpense: lastMonthExpense,
          previousTransactionCount: lastMonthTxCount,
        },
        topCategories,
        recentUsers,
        monthlyGrowth,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, role, isBlocked } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    if (role) query.role = role;
    if (isBlocked !== undefined) query.isBlocked = isBlocked === 'true';

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [users, total] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      User.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: {
        users,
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

exports.toggleBlockUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError('User not found.', 404);
    }

    if (user.role === 'admin') {
      throw new AppError('Cannot block an admin user.', 400);
    }

    user.isBlocked = !user.isBlocked;
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      message: `User ${user.isBlocked ? 'blocked' : 'unblocked'} successfully.`,
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

exports.getPlatformAnalytics = async (req, res, next) => {
  try {
    const [transactionVolume, walletTypeDistribution, monthlyTransactionVolume] = await Promise.all([
      Transaction.aggregate([
        { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Wallet.aggregate([
        { $group: { _id: '$type', count: { $sum: 1 }, totalBalance: { $sum: '$balance' } } },
        { $sort: { count: -1 } },
      ]),
      Transaction.aggregate([
        {
          $group: {
            _id: { year: { $year: '$date' }, month: { $month: '$date' } },
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
    ]);

    const volumeData = monthlyTransactionVolume.map((item) => ({
      month: `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
      label: new Date(item._id.year, item._id.month - 1).toLocaleString('default', { month: 'short', year: '2-digit' }),
      total: item.total,
      count: item.count,
    }));

    res.status(200).json({
      success: true,
      data: {
        transactionVolume,
        walletTypeDistribution,
        monthlyTransactionVolume: volumeData,
      },
    });
  } catch (error) {
    next(error);
  }
};

async function getUserGrowthData() {
  const now = new Date();
  const startDate = new Date(now.getFullYear(), now.getMonth() - 11, 1);

  const data = await User.aggregate([
    { $match: { createdAt: { $gte: startDate } } },
    {
      $group: {
        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  return data.map((d) => ({
    month: `${d._id.year}-${String(d._id.month).padStart(2, '0')}`,
    label: new Date(d._id.year, d._id.month - 1).toLocaleString('default', { month: 'short' }),
    users: d.count,
  }));
}
