const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const xlsx = require('xlsx');

// ── Load Locations Statically for Dropdown ──────────────────────────────────────────────
let datasetLocations = [];
try {
  const workbook = xlsx.readFile(path.join(__dirname, '../data/chennai_real_estate_ai_dataset_1500.xlsx'));
  const sheetName = workbook.SheetNames[0];
  const records = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);
  datasetLocations = [...new Set(records.map(r => r.Location ? r.Location.trim() : ''))].filter(l => l).sort();
} catch (e) {
  console.error("Failed to load locations", e);
}

const getLocationList = (req, res) => {
  res.json({ locations: datasetLocations });
};

// ── Python ML Engine Invocation ──────────────────────────────────────────────
const runPythonML = (inputData) => {
  return new Promise((resolve, reject) => {
    const pyScript = path.join(__dirname, '../ml/real_estate_engine.py');
    // Using default 'python' command. Ensure python 3 is in PATH.
    const pythonProcess = spawn('python', [pyScript]);

    let dataString = '';
    let errorString = '';

    pythonProcess.stdout.on('data', (data) => {
      dataString += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      errorString += data.toString();
    });

    pythonProcess.on('close', (code) => {
      if (code !== 0) {
        console.error('Python Error:', errorString);
        reject(new Error(errorString || 'Python ML engine failed'));
      } else {
        try {
          const result = JSON.parse(dataString);
          resolve(result);
        } catch (e) {
          console.error('Python parsing error on string:', dataString);
          reject(new Error('Failed to parse Python ML output'));
        }
      }
    });

    // Send the JSON input to Python script via stdin
    pythonProcess.stdin.write(JSON.stringify(inputData));
    pythonProcess.stdin.end();
  });
};

const predict = async (req, res) => {
  try {
    const { location, intent, years } = req.body;
    if (!location || !intent || !years) {
      return res.status(400).json({ message: 'location, intent, and years are required' });
    }

    const inputData = { mode: 'predict', ...req.body };
    const result = await runPythonML(inputData);
    
    if (result.error) {
      return res.status(500).json({ message: result.error });
    }
    
    // Add backward compatibility for frontend scores and factors so UI doesn't break
    if (!result.scores) {
      result.scores = { composite: result.marketConfidence / 10 };
      result.factors = [
        {
          label: 'Historical Trend Confidence',
          score: result.marketConfidence / 10,
          weight: '40%',
          detail: 'Based on dataset volatility and records.',
          positive: result.marketConfidence > 60
        },
        {
          label: 'Expected Market Growth',
          score: Math.min(10, result.cagr / 2),
          weight: '60%',
          detail: `XGBoost projects ${result.annualizedReturn}% annualized return.`,
          positive: result.annualizedReturn > 6
        }
      ];
    }
    
    res.json(result);
  } catch (err) {
    console.error('Predict API error:', err);
    res.status(500).json({ message: 'Prediction failed', error: err.message });
  }
};

const compareAreas = async (req, res) => {
  try {
    const inputData = { mode: 'compare', ...req.body };
    const result = await runPythonML(inputData);
    
    if (result.error) {
      return res.status(500).json({ message: result.error });
    }
    
    // Map output to match frontend expectations
    if (result.comparison) {
      result.comparison = result.comparison.map(c => ({
        ...c,
        growthRate: c.annualizedReturn, // map to existing prop
        compositeScore: c.confidence / 10 // scale to 10
      }));
    }
    
    res.json(result);
  } catch (err) {
    console.error('Compare API error:', err);
    res.status(500).json({ message: 'Comparison failed', error: err.message });
  }
};

module.exports = { predict, getLocationList, compareAreas };
