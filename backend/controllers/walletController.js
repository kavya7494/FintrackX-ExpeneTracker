const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const AppError = require('../utils/AppError');
const { validateWallet } = require('../utils/validators');

exports.createWallet = async (req, res, next) => {
  try {
    validateWallet(req.body);

    const { name, type, balance, icon, color } = req.body;

    const existingWallet = await Wallet.findOne({
      user: req.user._id,
      name: name.trim(),
      type,
    });

    if (existingWallet) {
      throw new AppError('You already have a wallet with this name and type.', 409);
    }

    const wallet = await Wallet.create({
      user: req.user._id,
      name: name.trim(),
      type,
      balance: balance || 0,
      icon: icon || getDefaultIcon(type),
      color: color || getDefaultColor(type),
    });

    res.status(201).json({
      success: true,
      message: 'Wallet created successfully.',
      data: { wallet },
    });
  } catch (error) {
    next(error);
  }
};

exports.getWallets = async (req, res, next) => {
  try {
    const wallets = await Wallet.find({ user: req.user._id, isActive: true }).sort({ createdAt: -1 });

    const walletsWithStats = await Promise.all(
      wallets.map(async (wallet) => {
        const stats = await Transaction.aggregate([
          { $match: { wallet: wallet._id } },
          {
            $group: {
              _id: '$type',
              total: { $sum: '$amount' },
              count: { $sum: 1 },
            },
          },
        ]);

        const totalIncome = stats.find((s) => s._id === 'income')?.total || 0;
        const totalExpense = stats.find((s) => s._id === 'expense')?.total || 0;

        return {
          ...wallet.toObject(),
          totalIncome,
          totalExpense,
          transactionCount: stats.reduce((sum, s) => sum + s.count, 0),
        };
      })
    );

    res.status(200).json({
      success: true,
      data: { wallets: walletsWithStats },
    });
  } catch (error) {
    next(error);
  }
};

exports.getWalletById = async (req, res, next) => {
  try {
    const wallet = await Wallet.findOne({ _id: req.params.id, user: req.user._id });
    if (!wallet) {
      throw new AppError('Wallet not found.', 404);
    }

    const stats = await Transaction.aggregate([
      { $match: { wallet: wallet._id } },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    const recentTransactions = await Transaction.find({ wallet: wallet._id })
      .sort({ date: -1 })
      .limit(10);

    const totalIncome = stats.find((s) => s._id === 'income')?.total || 0;
    const totalExpense = stats.find((s) => s._id === 'expense')?.total || 0;

    res.status(200).json({
      success: true,
      data: {
        wallet: {
          ...wallet.toObject(),
          totalIncome,
          totalExpense,
          recentTransactions,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateWallet = async (req, res, next) => {
  try {
    const { name, icon, color, type, balance } = req.body;
    const wallet = await Wallet.findOne({ _id: req.params.id, user: req.user._id });

    if (!wallet) {
      throw new AppError('Wallet not found.', 404);
    }

    if (name) wallet.name = name.trim();
    if (icon) wallet.icon = icon;
    if (color) wallet.color = color;
    if (type) wallet.type = type;
    if (balance !== undefined) wallet.balance = balance;

    await wallet.save();

    res.status(200).json({
      success: true,
      message: 'Wallet updated successfully.',
      data: { wallet },
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteWallet = async (req, res, next) => {
  try {
    const wallet = await Wallet.findOne({ _id: req.params.id, user: req.user._id });
    if (!wallet) {
      throw new AppError('Wallet not found.', 404);
    }

    await Transaction.deleteMany({ wallet: wallet._id });
    await Wallet.findByIdAndDelete(wallet._id);

    res.status(200).json({
      success: true,
      message: 'Wallet and associated transactions deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

function getDefaultIcon(type) {
  const icons = { bank: '🏦', upi: '📱', credit_card: '💳', cash: '💵' };
  return icons[type] || '💰';
}

function getDefaultColor(type) {
  const colors = { bank: '#10B981', upi: '#8B5CF6', credit_card: '#F59E0B', cash: '#06B6D4' };
  return colors[type] || '#10B981';
}
