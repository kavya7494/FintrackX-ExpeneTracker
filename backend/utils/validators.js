const validator = require('validator');
const AppError = require('./AppError');
const { categories, walletTypes } = require('../config/constants');

const validateRegistration = (data) => {
  const { name, email, password } = data;
  if (!name || !email || !password) {
    throw new AppError('Name, email, and password are required', 400);
  }
  if (name.trim().length < 2 || name.trim().length > 50) {
    throw new AppError('Name must be between 2 and 50 characters', 400);
  }
  if (!validator.isEmail(email)) {
    throw new AppError('Please provide a valid email address', 400);
  }
  if (password.length < 8) {
    throw new AppError('Password must be at least 8 characters long', 400);
  }
  if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
    throw new AppError('Password must contain uppercase, lowercase, and a number', 400);
  }
};

const validateLogin = (data) => {
  const { email, password } = data;
  if (!email || !password) {
    throw new AppError('Email and password are required', 400);
  }
  if (!validator.isEmail(email)) {
    throw new AppError('Please provide a valid email address', 400);
  }
};

const validateWallet = (data) => {
  const { name, type, balance } = data;
  if (!name || !type) {
    throw new AppError('Wallet name and type are required', 400);
  }
  if (name.trim().length < 1 || name.trim().length > 50) {
    throw new AppError('Wallet name must be between 1 and 50 characters', 400);
  }
  if (!walletTypes.includes(type)) {
    throw new AppError(`Wallet type must be one of: ${walletTypes.join(', ')}`, 400);
  }
  if (balance !== undefined && (isNaN(balance) || balance < 0)) {
    throw new AppError('Balance must be a non-negative number', 400);
  }
};

const validateTransaction = (data) => {
  const { wallet, amount, type, category } = data;
  if (!wallet || !amount || !type || !category) {
    throw new AppError('Wallet, amount, type, and category are required', 400);
  }
  if (isNaN(amount) || amount <= 0) {
    throw new AppError('Amount must be a positive number', 400);
  }
  if (!['income', 'expense'].includes(type)) {
    throw new AppError('Transaction type must be income or expense', 400);
  }
  if (!categories.includes(category)) {
    throw new AppError(`Category must be one of: ${categories.join(', ')}`, 400);
  }
};

const validateBudget = (data) => {
  const { category, monthlyLimit } = data;
  if (!category || !monthlyLimit) {
    throw new AppError('Category and monthly limit are required', 400);
  }
  if (!categories.includes(category)) {
    throw new AppError(`Category must be one of: ${categories.join(', ')}`, 400);
  }
  if (isNaN(monthlyLimit) || monthlyLimit <= 0) {
    throw new AppError('Monthly limit must be a positive number', 400);
  }
};

module.exports = {
  validateRegistration,
  validateLogin,
  validateWallet,
  validateTransaction,
  validateBudget,
};
