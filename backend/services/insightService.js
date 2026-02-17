const Transaction = require('../models/Transaction');
const { getMonthDateRange, getPreviousMonthRange, calculatePercentageChange } = require('../utils/helpers');

const generateInsights = async (userId, year, month) => {
  const { start: currentStart, end: currentEnd } = getMonthDateRange(year, month);
  const { start: prevStart, end: prevEnd } = getPreviousMonthRange(year, month);

  const [currentData, previousData, currentCategoryData, previousCategoryData] = await Promise.all([
    Transaction.aggregate([
      { $match: { user: userId, date: { $gte: currentStart, $lte: currentEnd } } },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Transaction.aggregate([
      { $match: { user: userId, date: { $gte: prevStart, $lte: prevEnd } } },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Transaction.aggregate([
      {
        $match: {
          user: userId,
          type: 'expense',
          date: { $gte: currentStart, $lte: currentEnd },
        },
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]),
    Transaction.aggregate([
      {
        $match: {
          user: userId,
          type: 'expense',
          date: { $gte: prevStart, $lte: prevEnd },
        },
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]),
  ]);

  const currentIncome = currentData.find((d) => d._id === 'income')?.total || 0;
  const currentExpense = currentData.find((d) => d._id === 'expense')?.total || 0;
  const previousIncome = previousData.find((d) => d._id === 'income')?.total || 0;
  const previousExpense = previousData.find((d) => d._id === 'expense')?.total || 0;

  const currentSavings = currentIncome - currentExpense;
  const previousSavings = previousIncome - previousExpense;

  const insights = [];

  const expenseChange = calculatePercentageChange(currentExpense, previousExpense);
  if (previousExpense > 0) {
    if (expenseChange > 0) {
      insights.push(
        `Your total spending increased by ${Math.abs(expenseChange).toFixed(1)}% compared to last month.`
      );
    } else if (expenseChange < 0) {
      insights.push(
        `Great job! Your total spending decreased by ${Math.abs(expenseChange).toFixed(1)}% compared to last month.`
      );
    } else {
      insights.push('Your spending remained the same as last month.');
    }
  }

  const incomeChange = calculatePercentageChange(currentIncome, previousIncome);
  if (previousIncome > 0) {
    if (incomeChange > 0) {
      insights.push(
        `Your income grew by ${Math.abs(incomeChange).toFixed(1)}% this month. Keep it up!`
      );
    } else if (incomeChange < 0) {
      insights.push(
        `Your income decreased by ${Math.abs(incomeChange).toFixed(1)}% compared to last month.`
      );
    }
  }

  const savingsDiff = currentSavings - previousSavings;
  if (previousSavings !== 0 || currentSavings !== 0) {
    if (savingsDiff > 0) {
      insights.push(
        `Savings improved by ₹${Math.abs(savingsDiff).toLocaleString()} compared to last month.`
      );
    } else if (savingsDiff < 0) {
      insights.push(
        `Savings dropped by ₹${Math.abs(savingsDiff).toLocaleString()} compared to last month. Review your expenses.`
      );
    }
  }

  if (currentCategoryData.length > 0) {
    const topCategory = currentCategoryData[0];
    const topCategoryPercentage = currentExpense > 0
      ? ((topCategory.total / currentExpense) * 100).toFixed(1)
      : 0;
    insights.push(
      `Your highest spending category is ${topCategory._id} at ₹${topCategory.total.toLocaleString()} (${topCategoryPercentage}% of total expenses).`
    );
  }

  const prevCategoryMap = {};
  previousCategoryData.forEach((c) => { prevCategoryMap[c._id] = c.total; });

  let highestGrowthCategory = null;
  let highestGrowthPct = 0;

  currentCategoryData.forEach((cat) => {
    const prevTotal = prevCategoryMap[cat._id] || 0;
    if (prevTotal > 0) {
      const change = calculatePercentageChange(cat.total, prevTotal);
      if (change > highestGrowthPct) {
        highestGrowthPct = change;
        highestGrowthCategory = cat._id;
      }
    }
  });

  if (highestGrowthCategory && highestGrowthPct > 5) {
    insights.push(
      `You spent ${highestGrowthPct.toFixed(0)}% more on ${highestGrowthCategory} this month compared to last month.`
    );
  }

  if (currentSavings > 0 && currentIncome > 0) {
    const savingsRate = ((currentSavings / currentIncome) * 100).toFixed(1);
    insights.push(`Your savings rate this month is ${savingsRate}%.`);
  } else if (currentSavings <= 0 && currentExpense > 0) {
    insights.push(
      'You are spending more than you earn this month. Consider cutting back on non-essential expenses.'
    );
  }

  if (insights.length === 0) {
    insights.push('Start adding transactions to receive personalized financial insights.');
  }

  return {
    currentIncome,
    currentExpense,
    currentSavings,
    previousIncome,
    previousExpense,
    previousSavings,
    incomeChange: parseFloat(incomeChange.toFixed(1)) || 0,
    expenseChange: parseFloat(expenseChange.toFixed(1)) || 0,
    topCategories: currentCategoryData.slice(0, 5),
    insights,
  };
};

module.exports = { generateInsights };
