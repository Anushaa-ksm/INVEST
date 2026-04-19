// Real Estate Controller — Chennai only, dataset-driven
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');

// ── Load dataset once ──────────────────────────────────────────────
let dataset = [];
try {
  const raw = fs.readFileSync(path.join(__dirname, '../data/real_estate_data.csv'), 'utf8');
  const records = parse(raw, { columns: true, skip_empty_lines: true, cast: true });
  dataset = records
    .filter(r => r.price && r.area && r.location)
    .map(r => ({
      price:    parseFloat(r.price),
      area:     parseFloat(r.area),
      status:   (r.status || '').trim(),
      bhk:      parseInt(r.bhk) || 2,
      age:      parseInt(r.age) || 0,
      location: (r.location || '').trim(),
      builder:  (r.builder || '').trim()
    }))
    .filter(r => !isNaN(r.price) && !isNaN(r.area) && r.price > 0 && r.area > 0);
  console.log(`✅ Loaded ${dataset.length} real estate records across ${[...new Set(dataset.map(r=>r.location))].length} Chennai locations`);
} catch (err) {
  console.error('❌ Failed to load real estate data:', err.message);
}

// ── Helpers ────────────────────────────────────────────────────────

/** All unique locations sorted */
const getAllLocations = () =>
  [...new Set(dataset.map(r => r.location))].sort((a,b) => a.localeCompare(b));

/** Rows for a location (case-insensitive) */
const getRows = (location) => {
  const loc = location.trim().toLowerCase();
  return dataset.filter(r => r.location.toLowerCase() === loc);
};

/** Average price/sqft for a location */
const avgPricePerSqft = (rows) => {
  if (!rows.length) return null;
  const vals = rows.map(r => (r.price * 100000) / r.area);
  return vals.reduce((a,b) => a+b, 0) / vals.length;
};

/** City-wide average price/sqft */
const cityAvgPricePerSqft = () => {
  const vals = dataset.map(r => (r.price * 100000) / r.area);
  return vals.reduce((a,b) => a+b, 0) / vals.length;
};

/** Annual growth rate derived from price premium vs city average
 *  City baseline = 7 %. Each 10 % premium/discount shifts rate ±1 %.
 */
const deriveGrowthRate = (location) => {
  const rows = getRows(location);
  const locAvg  = rows.length ? avgPricePerSqft(rows) : null;
  const cityAvg = cityAvgPricePerSqft();
  if (!locAvg) return { growthRate: 0.07, locationFound: false };
  const ratio = locAvg / cityAvg;
  const raw   = 0.07 + (ratio - 1) * 0.10;
  return {
    growthRate:    parseFloat(Math.max(0.02, Math.min(0.16, raw)).toFixed(4)),
    locationFound: true,
    locAvg,
    cityAvg,
    ratio
  };
};

/** Infrastructure score (rule-based) */
const infraScore = (location) => {
  const loc = location.toLowerCase();
  const high = ['velachery','adyar','t nagar','anna nagar','porur','mogappair','sholinganallur','perungudi','guindy','nungambakkam','kilpauk','besant nagar','royapettah','alwarpet'];
  const med  = ['tambaram','ambattur','chromepet','pallavaram','selaiyur','virugambakkam','koyambedu','madipakkam','perambur','kolathur','villivakkam','vadapalani'];
  if (high.some(h => loc.includes(h))) return 9;
  if (med.some(m  => loc.includes(m))) return 6;
  return 4;
};

/** Demand score from record count */
const demandScore = (location) => {
  const n = getRows(location).length;
  if (n > 80) return 9;
  if (n > 40) return 7;
  if (n > 15) return 5;
  if (n >  0) return 3;
  return 2;
};

/** Stability score from price CV */
const stabilityScore = (location) => {
  const rows = getRows(location);
  if (rows.length < 3) return 5;
  const prices = rows.map(r => r.price);
  const mean   = prices.reduce((a,b)=>a+b,0) / prices.length;
  const cv     = Math.sqrt(prices.reduce((a,b)=>a+Math.pow(b-mean,2),0)/prices.length) / mean;
  if (cv < 0.20) return 9;
  if (cv < 0.40) return 7;
  if (cv < 0.60) return 5;
  return 3;
};

/** Composite score: 40% growth + 20% infra + 20% demand + 20% stability */
const compositeScore = (growthRate, location) => {
  const gs = parseFloat(Math.min(10, (growthRate / 0.16) * 10).toFixed(2));
  const is_ = infraScore(location);
  const ds  = demandScore(location);
  const ss  = stabilityScore(location);
  const cs  = parseFloat((0.4*gs + 0.2*is_ + 0.2*ds + 0.2*ss).toFixed(2));
  return { growth: gs, infrastructure: is_, demand: ds, stability: ss, composite: cs };
};

/** Budget-aware properties in an area */
const propertiesInBudget = (location, budgetLakhs, intent) => {
  const rows = getRows(location);
  if (!rows.length) return { matches: [], totalInArea: 0 };
  const budget = parseFloat(budgetLakhs);

  let matches;
  if (intent === 'buy') {
    // Show properties at or under budget
    matches = rows.filter(r => r.price <= budget * 1.15); // allow 15% over for negotiation
  } else {
    // Selling — show comparable properties (what yours might be worth)
    const mid = budget;
    matches = rows.filter(r => r.price >= mid * 0.7 && r.price <= mid * 1.3);
  }

  return {
    matches: matches.slice(0, 5).map(r => ({
      price: r.price,
      area:  r.area,
      bhk:   r.bhk,
      status: r.status,
      pricePerSqft: parseFloat(((r.price * 100000) / r.area).toFixed(0))
    })),
    totalInArea: rows.length,
    minPrice: Math.min(...rows.map(r=>r.price)),
    maxPrice: Math.max(...rows.map(r=>r.price)),
    avgPrice: parseFloat((rows.reduce((a,b)=>a+b.price,0)/rows.length).toFixed(2))
  };
};

// ── Route handlers ─────────────────────────────────────────────────

// GET /api/realestate/locations
const getLocationList = (req, res) => {
  try {
    res.json({ locations: getAllLocations() });
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch locations' });
  }
};

// POST /api/realestate/predict
// Body: { location, intent ("buy"|"sell"), budget (lakhs), years }
const predict = (req, res) => {
  try {
    let { location, intent, budget, years } = req.body;

    // Validate
    if (!location || !intent || !budget || !years)
      return res.status(400).json({ message: 'location, intent, budget, and years are required' });

    intent  = intent.toLowerCase();
    budget  = parseFloat(budget);
    years   = parseInt(years);

    if (!['buy','sell'].includes(intent))
      return res.status(400).json({ message: 'intent must be "buy" or "sell"' });
    if (isNaN(budget) || budget <= 0)
      return res.status(400).json({ message: 'budget must be a positive number in Lakhs' });
    if (isNaN(years) || years < 1 || years > 30)
      return res.status(400).json({ message: 'years must be 1–30' });

    const { growthRate, locationFound, locAvg, cityAvg } = deriveGrowthRate(location);
    const scores = compositeScore(growthRate, location);

    // Future price = budget × (1 + growthRate)^years
    const futurePrice = parseFloat((budget * Math.pow(1 + growthRate, years)).toFixed(2));
    const totalGain   = parseFloat((futurePrice - budget).toFixed(2));
    const gainPct     = parseFloat(((totalGain / budget) * 100).toFixed(2));

    // Recommendation logic
    let recommendation, recommendationReason;
    if (intent === 'buy') {
      if (growthRate >= 0.08) {
        recommendation = 'buy';
        recommendationReason = `${location} shows ${(growthRate*100).toFixed(1)}% annual growth — above the 8% threshold. Your ₹${budget}L investment is projected to grow to ₹${futurePrice}L in ${years} years (+${gainPct}%). Strong buy signal.`;
      } else if (growthRate >= 0.04) {
        recommendation = 'wait';
        recommendationReason = `${location} grows at ${(growthRate*100).toFixed(1)}% p.a. (moderate range: 4–8%). Consider waiting 6–12 months for a better entry point or negotiate hard on price.`;
      } else {
        recommendation = 'avoid';
        recommendationReason = `${location} shows only ${(growthRate*100).toFixed(1)}% growth p.a. — below 4%. Your ₹${budget}L may not appreciate meaningfully. Look at higher-growth areas instead.`;
      }
    } else {
      // Selling intent
      if (growthRate >= 0.08) {
        recommendation = 'hold';
        recommendationReason = `${location} is still in a high-growth phase (${(growthRate*100).toFixed(1)}% p.a.). If you hold for ${years} more years, your property could be worth ₹${futurePrice}L. Consider holding rather than selling now.`;
      } else if (growthRate >= 0.04) {
        recommendation = 'sell';
        recommendationReason = `${location}'s growth has moderated to ${(growthRate*100).toFixed(1)}% p.a. If you've held for several years and made gains, now is a reasonable time to sell and redeploy capital to higher-growth areas.`;
      } else {
        recommendation = 'sell_now';
        recommendationReason = `${location} is showing weak growth (${(growthRate*100).toFixed(1)}% p.a.). Selling sooner rather than later is advisable before values stagnate further.`;
      }
    }

    // Trend data: 5 historical + future predicted
    const currentYear = new Date().getFullYear();
    const trendData = [];
    for (let i = -5; i <= years; i++) {
      trendData.push({
        year: currentYear + i,
        price: parseFloat((budget * Math.pow(1 + growthRate, i)).toFixed(2)),
        type: i <= 0 ? 'historical' : 'predicted'
      });
    }

    // Budget-aware similar properties
    const { matches: similarProperties, totalInArea, minPrice, maxPrice, avgPrice } = propertiesInBudget(location, budget, intent);

    // Factor explanations for WHY
    const factors = [
      {
        label: 'Growth Rate',
        score: scores.growth,
        weight: '40%',
        detail: `${(growthRate*100).toFixed(1)}% p.a. — ${growthRate >= 0.08 ? 'above city average (strong)' : growthRate >= 0.04 ? 'moderate' : 'below city average (weak)'}. City-wide avg ≈ 7%.`,
        positive: growthRate >= 0.08 ? true : growthRate >= 0.04 ? null : false
      },
      {
        label: 'Infrastructure',
        score: scores.infrastructure,
        weight: '20%',
        detail: scores.infrastructure >= 8 ? 'Well-connected — metro/bus access, good roads, civic amenities.' : scores.infrastructure >= 5 ? 'Moderate infrastructure — developing area.' : 'Limited connectivity — may slow appreciation.',
        positive: scores.infrastructure >= 7 ? true : scores.infrastructure >= 5 ? null : false
      },
      {
        label: 'Market Demand',
        score: scores.demand,
        weight: '20%',
        detail: `${totalInArea} property listings found in dataset — ${scores.demand >= 7 ? 'high buyer activity' : scores.demand >= 4 ? 'moderate activity' : 'low buyer interest'}.`,
        positive: scores.demand >= 7 ? true : scores.demand >= 4 ? null : false
      },
      {
        label: 'Price Stability',
        score: scores.stability,
        weight: '20%',
        detail: scores.stability >= 7 ? 'Low price variance — consistent, predictable appreciation.' : scores.stability >= 4 ? 'Moderate variance — some price fluctuations.' : 'High variance — unpredictable pricing, higher risk.',
        positive: scores.stability >= 7 ? true : scores.stability >= 4 ? null : false
      }
    ];

    res.json({
      // Input echo
      location, intent, budget, years,
      // Growth
      growthRate: parseFloat((growthRate * 100).toFixed(2)),
      locationFound,
      locAvgPricePerSqft: locAvg ? parseFloat(locAvg.toFixed(0)) : null,
      cityAvgPricePerSqft: parseFloat(cityAvg.toFixed(0)),
      // Prediction
      futurePrice, totalGain, totalGainPercent: gainPct,
      // Recommendation
      recommendation, recommendationReason,
      // Scores
      scores,
      // Explanation factors
      factors,
      // Chart data
      trendData,
      // Similar properties in budget
      similarProperties,
      marketSnapshot: { totalInArea, minPrice, maxPrice, avgPrice }
    });

  } catch (err) {
    console.error('Predict error:', err);
    res.status(500).json({ message: 'Prediction failed', error: err.message });
  }
};

// POST /api/realestate/compare
const compareAreas = (req, res) => {
  try {
    const { locations, intent, budget, years } = req.body;
    if (!locations || locations.length < 2)
      return res.status(400).json({ message: 'Provide at least 2 locations' });

    const results = locations.map(location => {
      const { growthRate, locationFound } = deriveGrowthRate(location);
      const futurePrice = parseFloat((parseFloat(budget) * Math.pow(1 + growthRate, parseInt(years))).toFixed(2));
      const scores = compositeScore(growthRate, location);
      let recommendation;
      if (intent === 'sell') {
        recommendation = growthRate >= 0.08 ? 'hold' : growthRate >= 0.04 ? 'sell' : 'sell_now';
      } else {
        recommendation = growthRate >= 0.08 ? 'buy' : growthRate >= 0.04 ? 'wait' : 'avoid';
      }
      return { location, growthRate: parseFloat((growthRate*100).toFixed(2)), futurePrice, recommendation, compositeScore: scores.composite, scores, locationFound };
    });

    res.json({ comparison: results });
  } catch (err) {
    res.status(500).json({ message: 'Comparison failed', error: err.message });
  }
};

module.exports = { predict, getLocationList, compareAreas };
