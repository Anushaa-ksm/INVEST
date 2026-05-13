// Gold Controller — intent (buy/sell) + type + budget flow
const { spawn } = require('child_process');
const path = require('path');

const predict = (req, res) => {
  try {
    let { intent, goldType, budget, years, purchaseYear, purchasePrice } = req.body;

    if (!intent || !goldType || !years)
      return res.status(400).json({ message: 'intent, goldType, and years are required' });

    intent = intent.toLowerCase();
    goldType = goldType.toLowerCase();
    budget = parseFloat(budget) || 0;
    years = parseInt(years);
    purchaseYear = parseInt(purchaseYear);
    purchasePrice = parseFloat(purchasePrice);

    const payload = {
      intent, goldType, budget, years, purchaseYear, purchasePrice
    };

    const scriptPath = path.join(__dirname, '../ml/gold_engine.py');
    const process = spawn('python', [scriptPath]);
    let output = '';
    let errorOutput = '';

    process.stdout.on('data', (data) => { output += data.toString(); });
    process.stderr.on('data', (data) => { errorOutput += data.toString(); });

    process.on('close', (code) => {
      if (code !== 0) {
        console.error('Python Script Error:', errorOutput);
        return res.status(500).json({ message: 'ML Engine failed', error: errorOutput });
      }
      try {
        const result = JSON.parse(output);
        
        // Add static comparison data
        result.comparison = {
          physical22k: {
            cagr: parseFloat((result.cagr * 0.95).toFixed(2)), liquidity: 6, costEfficiency: 4, stability: 8, minInvestment: 5000,
            pros: ['Tangible asset', 'Cultural/jewellery value', 'Widely accepted'],
            cons: ['Making charges 10–20%', 'Locker/storage cost', 'Risk of theft']
          },
          physical24k: {
            cagr: result.cagr, liquidity: 7, costEfficiency: 5, stability: 8, minInvestment: 3000,
            pros: ['Pure gold bars/coins', 'No making charges', 'Easy to liquidate'],
            cons: ['Needs secure storage', 'Dealer spread on exit', 'Physical handling']
          },
          digital: {
            cagr: parseFloat((result.cagr + 0.5).toFixed(2)), liquidity: 9, costEfficiency: 9, stability: 6, minInvestment: 1,
            pros: ['Instant buy/sell', 'No storage cost', 'Fractional buying from ₹1', '24K guaranteed'],
            cons: ['Platform/counterparty risk', 'Internet dependency', 'No physical possession']
          }
        };
        
        res.json(result);
      } catch (e) {
        console.error('Failed to parse Python output:', output);
        res.status(500).json({ message: 'Invalid ML Engine response', output });
      }
    });

    process.stdin.write(JSON.stringify(payload));
    process.stdin.end();

  } catch (err) {
    console.error('Gold predict error:', err);
    res.status(500).json({ message: 'Prediction failed', error: err.message });
  }
};

const getTrends = (req, res) => {
  // Can be left as is or simplified if not used heavily by new dashboard.
  // The new dashboard uses trendData from predict.
  res.json({ trend22k: [], trend24k: [], cagr22k: 0, cagr24k: 0 });
};

module.exports = { predict, getTrends };
