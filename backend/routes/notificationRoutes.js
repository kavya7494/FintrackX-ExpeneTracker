const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const authenticate = require('../middlewares/authenticate');

router.use(authenticate);

router.get('/', notificationController.getNotifications);

module.exports = router;
