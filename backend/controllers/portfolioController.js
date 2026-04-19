// Portfolio Controller
const Investment = require('../models/Investment');

// @route POST /api/portfolio/save
const saveInvestment = async (req, res) => {
  try {
    const { type, inputs, predictedPrice, growthRate, recommendation, score, investmentStatus, investmentNumber } = req.body;
    if (!type || !inputs || !predictedPrice || !recommendation) {
      return res.status(400).json({ message: 'type, inputs, predictedPrice, and recommendation are required' });
    }
    const investment = await Investment.create({
      userId: req.user._id,
      type, inputs, predictedPrice, growthRate, recommendation, score,
      investmentStatus: investmentStatus || 'analyzed',
      investmentNumber: investmentNumber || null
    });
    res.status(201).json({ message: 'Investment saved to portfolio', investment });
  } catch (error) {
    console.error('Save portfolio error:', error);
    res.status(500).json({ message: 'Failed to save investment', error: error.message });
  }
};

// @route GET /api/portfolio/get
const getInvestments = async (req, res) => {
  try {
    const investments = await Investment.find({ userId: req.user._id }).sort({ savedAt: -1 });
    res.json({ count: investments.length, investments });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch portfolio', error: error.message });
  }
};

// @route PATCH /api/portfolio/:id/status
const updateStatus = async (req, res) => {
  try {
    const { investmentStatus, investmentNumber } = req.body;
    const investment = await Investment.findOne({ _id: req.params.id, userId: req.user._id });
    if (!investment) return res.status(404).json({ message: 'Investment not found' });
    investment.investmentStatus = investmentStatus || investment.investmentStatus;
    if (investmentNumber !== undefined) investment.investmentNumber = investmentNumber;
    await investment.save();
    res.json({ message: 'Status updated', investment });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update status', error: error.message });
  }
};

// @route DELETE /api/portfolio/:id
const deleteInvestment = async (req, res) => {
  try {
    const investment = await Investment.findOne({ _id: req.params.id, userId: req.user._id });
    if (!investment) return res.status(404).json({ message: 'Investment not found' });
    await investment.deleteOne();
    res.json({ message: 'Investment removed from portfolio' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete investment', error: error.message });
  }
};

module.exports = { saveInvestment, getInvestments, updateStatus, deleteInvestment };
