// Gold Controller — intent (buy/sell) + type + budget flow
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');

// ── Load gold dataset once ──────────────────────────────────────────
let goldData = [];
let yearlyAvg = {};

try {
  const raw = fs.readFileSync(path.join(__dirname, '../data/gold_data.csv'), 'utf8');
  const records = parse(raw, { columns: true, skip_empty_lines: true, cast: true });

  goldData = records
    .filter(r => r['22K Rate'] && r['24K Rate'] && r.Year)
    .map(r => ({
      date:    r.Date,
      rate22k: parseFloat(r['22K Rate']),
      rate24k: parseFloat(r['24K Rate']),
      month:   parseInt(r.Month),
      year:    parseInt(r.Year)
    }))
    .filter(r => !isNaN(r.rate22k) && !isNaN(r.rate24k));

  // Yearly averages
  const years = [...new Set(goldData.map(r => r.year))].sort();
  years.forEach(yr => {
    const yd = goldData.filter(r => r.year === yr);
    yearlyAvg[yr] = {
      avg22k: yd.reduce((a,b)=>a+b.rate22k,0)/yd.length,
      avg24k: yd.reduce((a,b)=>a+b.rate24k,0)/yd.length,
      count:  yd.length
    };
  });

  console.log(`✅ Gold data: ${goldData.length} records, ${years.length} years (${years[0]}–${years[years.length-1]})`);
} catch (err) {
  console.error('❌ Gold data load failed:', err.message);
}

// ── Helpers ─────────────────────────────────────────────────────────

/** CAGR from first to last year in dataset */
const calcCAGR = (field) => {
  const years = Object.keys(yearlyAvg).map(Number).sort();
  if (years.length < 2) return 0.10;
  const n = years[years.length-1] - years[0];
  const start = yearlyAvg[years[0]][field];
  const end   = yearlyAvg[years[years.length-1]][field];
  return parseFloat((Math.pow(end/start, 1/n) - 1).toFixed(4));
};

/** Latest year's average price from dataset */
const latestAvgPrice = (field) => {
  const years = Object.keys(yearlyAvg).map(Number).sort();
  const latest = years[years.length-1];
  return parseFloat(yearlyAvg[latest][field].toFixed(2));
};

/** Yearly historical trend scaled to current market price */
const historicalTrend = (field, currentPrice) => {
  const entries = Object.keys(yearlyAvg).map(Number).sort()
    .map(yr => ({ year: yr, price: yearlyAvg[yr][field], type: 'historical' }));
  const lastRaw = entries[entries.length-1].price;
  const scale   = currentPrice / lastRaw;
  return entries.map(e => ({ year: e.year, price: parseFloat((e.price*scale).toFixed(2)), type: 'historical' }));
};

// ── Route handlers ───────────────────────────────────────────────────

// POST /api/gold/predict
// Body: { intent ("buy"|"sell"), goldType ("22k"|"24k"|"digital"), budget (₹ total), years }
const predict = (req, res) => {
  try {
    let { intent, goldType, budget, years } = req.body;

    if (!intent || !goldType || !budget || !years)
      return res.status(400).json({ message: 'intent, goldType, budget, and years are required' });

    intent   = intent.toLowerCase();
    goldType = goldType.toLowerCase();
    budget   = parseFloat(budget);
    years    = parseInt(years);

    if (!['buy','sell'].includes(intent))
      return res.status(400).json({ message: 'intent must be buy or sell' });
    if (!['22k','24k','digital'].includes(goldType))
      return res.status(400).json({ message: 'goldType must be 22k, 24k, or digital' });
    if (isNaN(budget) || budget <= 0)
      return res.status(400).json({ message: 'budget must be a positive number' });
    if (isNaN(years) || years < 1 || years > 30)
      return res.status(400).json({ message: 'years must be 1–30' });

    // Map goldType to dataset field
    const field = goldType === '22k' ? 'avg22k' : 'avg24k'; // digital → 24k pricing

    const cagr = calcCAGR(field);
    // Digital gold slight premium for liquidity
    const adjustedCAGR = goldType === 'digital' ? parseFloat((cagr + 0.005).toFixed(4)) : cagr;

    // Latest price per gram from dataset (for reference)
    const latestDatasetPrice = latestAvgPrice(field);

    // budget is the TOTAL amount in ₹ (not per gram)
    // We treat budget as ₹ total invested. We calculate grams and future value.
    // For simplicity, future value = budget × (1 + CAGR)^years
    const futureValue = parseFloat((budget * Math.pow(1 + adjustedCAGR, years)).toFixed(2));
    const totalGain   = parseFloat((futureValue - budget).toFixed(2));
    const gainPct     = parseFloat(((totalGain/budget)*100).toFixed(2));

    // How many grams can budget buy at latest price
    const gramsCanBuy = parseFloat((budget / latestDatasetPrice).toFixed(3));
    const futureGramValue = parseFloat((latestDatasetPrice * Math.pow(1 + adjustedCAGR, years)).toFixed(2));

    // Recommendation
    let recommendation, recommendationReason;
    if (intent === 'buy') {
      if (adjustedCAGR >= 0.08) {
        recommendation = 'buy';
        recommendationReason = `Gold (${goldType.toUpperCase()}) has a CAGR of ${(adjustedCAGR*100).toFixed(1)}% — strong performance. Your ₹${budget.toLocaleString()} investment is projected to grow to ₹${futureValue.toLocaleString()} in ${years} years (+${gainPct}%). Good time to buy.`;
      } else if (adjustedCAGR >= 0.04) {
        recommendation = 'wait';
        recommendationReason = `Gold's CAGR of ${(adjustedCAGR*100).toFixed(1)}% is moderate. Consider a SIP approach — invest in monthly tranches to average out price fluctuations rather than one lump sum.`;
      } else {
        recommendation = 'avoid';
        recommendationReason = `Gold's current CAGR of ${(adjustedCAGR*100).toFixed(1)}% is below 4%. Other assets may offer better returns for your ₹${budget.toLocaleString()} at this time.`;
      }
    } else {
      // Selling
      if (adjustedCAGR >= 0.08) {
        recommendation = 'hold';
        recommendationReason = `Gold is still in a strong growth phase (${(adjustedCAGR*100).toFixed(1)}% CAGR). If you hold for ${years} more years, your investment could grow by ${gainPct}%. Consider holding.`;
      } else if (adjustedCAGR >= 0.04) {
        recommendation = 'sell';
        recommendationReason = `Gold growth has moderated to ${(adjustedCAGR*100).toFixed(1)}% CAGR. If you've made significant gains already, realising profits and diversifying makes sense.`;
      } else {
        recommendation = 'sell_now';
        recommendationReason = `Gold is in a weak phase (${(adjustedCAGR*100).toFixed(1)}% CAGR). Selling and redeploying into real estate or higher-growth assets is advisable.`;
      }
    }

    // Trend data: last 10 historical + future
    const hist = historicalTrend(field, latestDatasetPrice);
    const currentYear = new Date().getFullYear();
    const futureTrend = [];
    for (let i = 1; i <= years; i++) {
      futureTrend.push({
        year: currentYear + i,
        price: parseFloat((latestDatasetPrice * Math.pow(1+adjustedCAGR, i)).toFixed(2)),
        type: 'predicted'
      });
    }
    const trendData = [...hist.slice(-10), ...futureTrend];

    // Comparison: physical vs digital
    const phys22kCAGR = parseFloat((calcCAGR('avg22k')*100).toFixed(2));
    const phys24kCAGR = parseFloat((calcCAGR('avg24k')*100).toFixed(2));
    const digCAGR     = parseFloat(((calcCAGR('avg24k')+0.005)*100).toFixed(2));

    const comparison = {
      physical22k: {
        cagr: phys22kCAGR, liquidity: 6, costEfficiency: 4, stability: 8, minInvestment: 5000,
        pros: ['Tangible asset', 'Cultural/jewellery value', 'Widely accepted'],
        cons: ['Making charges 10–20%', 'Locker/storage cost', 'Risk of theft']
      },
      physical24k: {
        cagr: phys24kCAGR, liquidity: 7, costEfficiency: 5, stability: 8, minInvestment: 3000,
        pros: ['Pure gold bars/coins', 'No making charges', 'Easy to liquidate'],
        cons: ['Needs secure storage', 'Dealer spread on exit', 'Physical handling']
      },
      digital: {
        cagr: digCAGR, liquidity: 9, costEfficiency: 9, stability: 6, minInvestment: 1,
        pros: ['Instant buy/sell', 'No storage cost', 'Fractional buying from ₹1', '24K guaranteed'],
        cons: ['Platform/counterparty risk', 'Internet dependency', 'No physical possession']
      }
    };

    res.json({
      intent, goldType, budget, years,
      cagr: parseFloat((adjustedCAGR*100).toFixed(2)),
      latestDatasetPrice,
      gramsCanBuy,
      futureGramValue,
      futureValue, totalGain, gainPct,
      recommendation, recommendationReason,
      trendData,
      comparison,
      dataYears: Object.keys(yearlyAvg).length
    });

  } catch (err) {
    console.error('Gold predict error:', err);
    res.status(500).json({ message: 'Prediction failed', error: err.message });
  }
};

// GET /api/gold/trends
const getTrends = (req, res) => {
  try {
    const trend22k = Object.keys(yearlyAvg).map(Number).sort()
      .map(yr => ({ year: yr, price: parseFloat(yearlyAvg[yr].avg22k.toFixed(2)), type: 'historical' }));
    const trend24k = Object.keys(yearlyAvg).map(Number).sort()
      .map(yr => ({ year: yr, price: parseFloat(yearlyAvg[yr].avg24k.toFixed(2)), type: 'historical' }));
    res.json({ trend22k, trend24k, cagr22k: parseFloat((calcCAGR('avg22k')*100).toFixed(2)), cagr24k: parseFloat((calcCAGR('avg24k')*100).toFixed(2)) });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch trends' });
  }
};

module.exports = { predict, getTrends };
