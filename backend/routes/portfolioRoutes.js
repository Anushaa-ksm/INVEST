const express = require('express');
const router = express.Router();
const { saveInvestment, getInvestments, updateStatus, deleteInvestment } = require('../controllers/portfolioController');
const { protect } = require('../middleware/authMiddleware');

router.post('/save', protect, saveInvestment);
router.get('/get', protect, getInvestments);
router.patch('/:id/status', protect, updateStatus);
router.delete('/:id', protect, deleteInvestment);

module.exports = router;
