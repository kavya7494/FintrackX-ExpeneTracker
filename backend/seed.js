require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Wallet = require('./models/Wallet');
const Transaction = require('./models/Transaction');
const Budget = require('./models/Budget');
const { categories } = require('./config/constants');

const MONGO_URI = process.env.MONGO_URI;

const seed = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    await User.deleteMany({});
    await Wallet.deleteMany({});
    await Transaction.deleteMany({});
    await Budget.deleteMany({});
    console.log('Cleared existing data.');

    const adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@fintrackx.com',
      password: 'Admin@123',
      role: 'admin',
    });

    const demoUser = await User.create({
      name: 'Demo User',
      email: 'demo@fintrackx.com',
      password: 'Demo@123',
      role: 'user',
    });

    const testUser = await User.create({
      name: 'John Doe',
      email: 'john@fintrackx.com',
      password: 'John@123',
      role: 'user',
    });

    console.log('Users created.');

    const wallets = await Wallet.insertMany([
      { user: demoUser._id, name: 'HDFC Savings', type: 'bank', balance: 85000, icon: '🏦', color: '#10B981' },
      { user: demoUser._id, name: 'Google Pay', type: 'upi', balance: 12500, icon: '📱', color: '#8B5CF6' },
      { user: demoUser._id, name: 'ICICI Credit Card', type: 'credit_card', balance: 45000, icon: '💳', color: '#F59E0B' },
      { user: demoUser._id, name: 'Cash Wallet', type: 'cash', balance: 5600, icon: '💵', color: '#06B6D4' },
      { user: testUser._id, name: 'SBI Savings', type: 'bank', balance: 62000, icon: '🏦', color: '#10B981' },
      { user: testUser._id, name: 'PhonePe', type: 'upi', balance: 8200, icon: '📱', color: '#8B5CF6' },
    ]);

    console.log('Wallets created.');

    const now = new Date();
    const transactions = [];

    const incomeCategories = ['Salary', 'Freelance', 'Investments'];
    const expenseCategories = ['Food & Dining', 'Transportation', 'Shopping', 'Entertainment', 'Utilities', 'Healthcare', 'Groceries', 'Subscriptions', 'Personal Care'];

    for (let monthOffset = 5; monthOffset >= 0; monthOffset--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1);

      transactions.push({
        user: demoUser._id,
        wallet: wallets[0]._id,
        amount: 75000 + Math.floor(Math.random() * 10000),
        type: 'income',
        category: 'Salary',
        description: 'Monthly salary',
        date: new Date(monthDate.getFullYear(), monthDate.getMonth(), 1),
      });

      if (monthOffset % 2 === 0) {
        transactions.push({
          user: demoUser._id,
          wallet: wallets[0]._id,
          amount: 15000 + Math.floor(Math.random() * 10000),
          type: 'income',
          category: 'Freelance',
          description: 'Freelance project payment',
          date: new Date(monthDate.getFullYear(), monthDate.getMonth(), 15),
        });
      }

      const expenseCount = 8 + Math.floor(Math.random() * 7);
      for (let i = 0; i < expenseCount; i++) {
        const cat = expenseCategories[Math.floor(Math.random() * expenseCategories.length)];
        const day = 1 + Math.floor(Math.random() * 28);
        let amount;

        switch (cat) {
          case 'Food & Dining': amount = 200 + Math.floor(Math.random() * 1800); break;
          case 'Transportation': amount = 100 + Math.floor(Math.random() * 900); break;
          case 'Shopping': amount = 500 + Math.floor(Math.random() * 4500); break;
          case 'Entertainment': amount = 300 + Math.floor(Math.random() * 2200); break;
          case 'Utilities': amount = 800 + Math.floor(Math.random() * 2200); break;
          case 'Healthcare': amount = 500 + Math.floor(Math.random() * 3500); break;
          case 'Groceries': amount = 400 + Math.floor(Math.random() * 2600); break;
          case 'Subscriptions': amount = 199 + Math.floor(Math.random() * 800); break;
          case 'Personal Care': amount = 200 + Math.floor(Math.random() * 1300); break;
          default: amount = 300 + Math.floor(Math.random() * 2000);
        }

        const walletIndex = Math.floor(Math.random() * 4);
        transactions.push({
          user: demoUser._id,
          wallet: wallets[walletIndex]._id,
          amount,
          type: 'expense',
          category: cat,
          description: `${cat} expense`,
          notes: i % 3 === 0 ? 'Regular expense' : '',
          isRecurring: cat === 'Subscriptions' || cat === 'Utilities',
          recurringFrequency: (cat === 'Subscriptions' || cat === 'Utilities') ? 'monthly' : null,
          date: new Date(monthDate.getFullYear(), monthDate.getMonth(), day),
        });
      }
    }

    for (let monthOffset = 3; monthOffset >= 0; monthOffset--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1);

      transactions.push({
        user: testUser._id,
        wallet: wallets[4]._id,
        amount: 55000 + Math.floor(Math.random() * 5000),
        type: 'income',
        category: 'Salary',
        description: 'Monthly salary',
        date: new Date(monthDate.getFullYear(), monthDate.getMonth(), 1),
      });

      for (let i = 0; i < 5; i++) {
        const cat = expenseCategories[Math.floor(Math.random() * expenseCategories.length)];
        const day = 1 + Math.floor(Math.random() * 28);
        const amount = 300 + Math.floor(Math.random() * 3000);
        const walletIndex = Math.random() > 0.5 ? 4 : 5;

        transactions.push({
          user: testUser._id,
          wallet: wallets[walletIndex]._id,
          amount,
          type: 'expense',
          category: cat,
          description: `${cat} payment`,
          date: new Date(monthDate.getFullYear(), monthDate.getMonth(), day),
        });
      }
    }

    await Transaction.insertMany(transactions);
    console.log(`${transactions.length} transactions created.`);

    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    await Budget.insertMany([
      { user: demoUser._id, category: 'Food & Dining', monthlyLimit: 8000, month: currentMonth, year: currentYear },
      { user: demoUser._id, category: 'Transportation', monthlyLimit: 3000, month: currentMonth, year: currentYear },
      { user: demoUser._id, category: 'Shopping', monthlyLimit: 10000, month: currentMonth, year: currentYear },
      { user: demoUser._id, category: 'Entertainment', monthlyLimit: 5000, month: currentMonth, year: currentYear },
      { user: demoUser._id, category: 'Utilities', monthlyLimit: 4000, month: currentMonth, year: currentYear },
      { user: demoUser._id, category: 'Groceries', monthlyLimit: 6000, month: currentMonth, year: currentYear },
      { user: demoUser._id, category: 'Subscriptions', monthlyLimit: 2000, month: currentMonth, year: currentYear },
      { user: testUser._id, category: 'Food & Dining', monthlyLimit: 5000, month: currentMonth, year: currentYear },
      { user: testUser._id, category: 'Shopping', monthlyLimit: 8000, month: currentMonth, year: currentYear },
    ]);

    console.log('Budgets created.');
    console.log('\n========================================');
    console.log('  SEED COMPLETED SUCCESSFULLY');
    console.log('========================================');
    console.log('\nDemo Credentials:');
    console.log('  Admin:  admin@fintrackx.com / Admin@123');
    console.log('  User:   demo@fintrackx.com  / Demo@123');
    console.log('  User:   john@fintrackx.com  / John@123');
    console.log('========================================\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seed();
