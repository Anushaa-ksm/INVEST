const express = require('express');
const router = express.Router();
const { predict, getLocationList, compareAreas } = require('../controllers/realEstateController');
const { protect } = require('../middleware/authMiddleware');

router.post('/predict', protect, predict);
router.get('/locations', protect, getLocationList);
router.post('/compare', protect, compareAreas);

module.exports = router;
