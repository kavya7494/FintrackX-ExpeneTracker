const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');

exports.getNotifications = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    const notifications = [];

    // 1. Budget alerts
    const budgets = await Budget.find({ user: userId, month, year });

    if (budgets.length > 0) {
      const spending = await Transaction.aggregate([
        {
          $match: {
            user: userId,
            type: 'expense',
            date: { $gte: startOfMonth, $lte: endOfMonth },
          },
        },
        { $group: { _id: '$category', spent: { $sum: '$amount' } } },
      ]);

      const spendMap = {};
      spending.forEach((s) => { spendMap[s._id] = s.spent; });

      budgets.forEach((b) => {
        const spent = spendMap[b.category] || 0;
        const pct = (spent / b.monthlyLimit) * 100;

        if (pct >= 100) {
          notifications.push({
            id: `budget-exceeded-${b._id}`,
            type: 'budget_exceeded',
            icon: '🚨',
            title: `${b.category} budget exceeded`,
            message: `You've spent ₹${spent.toLocaleString()} of ₹${b.monthlyLimit.toLocaleString()} (${pct.toFixed(0)}%)`,
            severity: 'error',
            createdAt: now,
          });
        } else if (pct >= 80) {
          notifications.push({
            id: `budget-warning-${b._id}`,
            type: 'budget_warning',
            icon: '⚠️',
            title: `${b.category} budget at ${pct.toFixed(0)}%`,
            message: `You've spent ₹${spent.toLocaleString()} of ₹${b.monthlyLimit.toLocaleString()}`,
            severity: 'warning',
            createdAt: now,
          });
        }
      });
    }

    // 2. Recent large transactions (top 3 this month by amount)
    const recentLarge = await Transaction.find({
      user: userId,
      date: { $gte: startOfMonth, $lte: endOfMonth },
    })
      .sort({ amount: -1 })
      .limit(3)
      .populate('wallet', 'name');

    recentLarge.forEach((tx) => {
      notifications.push({
        id: `large-tx-${tx._id}`,
        type: 'large_transaction',
        icon: tx.type === 'income' ? '💰' : '💸',
        title: `Large ${tx.type}: ${tx.category}`,
        message: `₹${tx.amount.toLocaleString()} ${tx.type === 'income' ? 'received in' : 'spent from'} ${tx.wallet?.name || 'wallet'}`,
        severity: 'info',
        createdAt: tx.date,
      });
    });

    // 3. Recent transactions (last 5)
    const recent = await Transaction.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('wallet', 'name');

    recent.forEach((tx) => {
      if (!notifications.find((n) => n.id === `large-tx-${tx._id}`)) {
        notifications.push({
          id: `recent-tx-${tx._id}`,
          type: 'transaction',
          icon: tx.type === 'income' ? '📈' : '📉',
          title: `${tx.type === 'income' ? 'Income' : 'Expense'}: ${tx.category}`,
          message: `₹${tx.amount.toLocaleString()} - ${tx.description || tx.category}`,
          severity: 'info',
          createdAt: tx.createdAt,
        });
      }
    });

    // Sort by severity then date
    const severityOrder = { error: 0, warning: 1, info: 2 };
    notifications.sort((a, b) => {
      const sev = severityOrder[a.severity] - severityOrder[b.severity];
      if (sev !== 0) return sev;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    const unreadCount = notifications.filter((n) => n.severity !== 'info').length;

    res.status(200).json({
      success: true,
      data: {
        notifications: notifications.slice(0, 15),
        unreadCount,
      },
    });
  } catch (error) {
    next(error);
  }
};
