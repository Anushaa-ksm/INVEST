const express = require('express');
const router = express.Router();
const { predict, getTrends } = require('../controllers/goldController');
const { protect } = require('../middleware/authMiddleware');

router.post('/predict', protect, predict);
router.get('/trends', protect, getTrends);

module.exports = router;
