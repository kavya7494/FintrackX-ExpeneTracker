const express = require('express');
const router = express.Router();
const walletController = require('../controllers/walletController');
const authenticate = require('../middlewares/authenticate');

router.use(authenticate);

router.post('/', walletController.createWallet);
router.get('/', walletController.getWallets);
router.get('/:id', walletController.getWalletById);
router.put('/:id', walletController.updateWallet);
router.delete('/:id', walletController.deleteWallet);

module.exports = router;
