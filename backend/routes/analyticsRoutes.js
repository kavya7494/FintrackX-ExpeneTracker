const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const authenticate = require('../middlewares/authenticate');

router.use(authenticate);

router.get('/dashboard', analyticsController.getDashboardAnalytics);
router.get('/insights', analyticsController.getInsights);
router.get('/income-vs-expense', analyticsController.getIncomeVsExpense);
router.get('/category-breakdown', analyticsController.getCategoryBreakdown);
router.get('/savings-growth', analyticsController.getSavingsGrowth);
router.get('/spending-trend', analyticsController.getSpendingTrend);
router.get('/report/download', analyticsController.downloadReport);
router.post('/report/email', analyticsController.sendMonthlySummary);

module.exports = router;
