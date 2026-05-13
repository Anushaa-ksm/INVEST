import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, BarChart, Bar,
  Legend, ComposedChart, Line, Area
} from 'recharts';
import Navbar from '../components/Navbar';

const recMeta = {
  'STRONG BUY': { color: 'text-green-400', bg: 'bg-green-900/20 border-green-500/50', icon: '🚀' },
  'BUY': { color: 'text-green-400', bg: 'bg-green-900/20 border-green-500/50', icon: '📈' },
  'HOLD': { color: 'text-blue-400', bg: 'bg-blue-900/20 border-blue-500/50', icon: '🛡️' },
  'WAIT': { color: 'text-yellow-400', bg: 'bg-yellow-900/20 border-yellow-500/50', icon: '⏳' },
  'SELL': { color: 'text-orange-400', bg: 'bg-orange-900/20 border-orange-500/50', icon: '⚠️' },
  'STRONG SELL': { color: 'text-red-400', bg: 'bg-red-900/20 border-red-500/50', icon: '🚨' },
};

const formatINR = (value) => {
  if (value === undefined || value === null) return '0';
  const val = Number(value);
  if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)}Cr`;
  if (val >= 100000) return `₹${(val / 100000).toFixed(2)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(2)}K`;
  return `₹${val.toFixed(0)}`;
};

const StepBar = ({ step }) => {
  const steps = ['Location', 'Intent', 'Details', 'AI Analysis'];
  return (
    <div className="flex items-center gap-2 mb-6">
      {steps.map((s, i) => (
        <React.Fragment key={s}>
          <div className={`flex items-center gap-1.5 text-sm font-medium ${i < step ? 'text-primary-400' : i === step ? 'text-white' : 'text-dark-500'}`}>
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${i < step ? 'bg-primary-600' : i === step ? 'bg-primary-700 ring-2 ring-primary-400' : 'bg-dark-700'}`}>
              {i < step ? '✓' : i + 1}
            </div>
            <span className="hidden sm:inline">{s}</span>
          </div>
          {i < steps.length - 1 && <div className={`flex-1 h-0.5 ${i < step ? 'bg-primary-600' : 'bg-dark-700'}`} />}
        </React.Fragment>
      ))}
    </div>
  );
};

const RealEstate = () => {
  const [step, setStep] = useState(0);
  const [locations, setLocations] = useState([]);
  const [form, setForm] = useState({ 
    location: '', intent: '', budget: '', years: '5',
    purchaseYear: new Date().getFullYear() - 5, purchasePrice: ''
  });
  const [locSearch, setLocSearch] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const [showCompare, setShowCompare] = useState(false);
  const [cmpLocs, setCmpLocs] = useState(['', '']);
  const [cmpResult, setCmpResult] = useState(null);
  const [cmpLoading, setCmpLoading] = useState(false);

  useEffect(() => {
    axios.get('/api/realestate/locations').then(r => setLocations(r.data.locations || [])).catch(() => {});
  }, []);

  const filteredLocs = locSearch
    ? locations.filter(l => l.toLowerCase().includes(locSearch.toLowerCase())).slice(0, 12)
    : locations.slice(0, 12);

  const handleLocSelect = (loc) => {
    setForm(f => ({ ...f, location: loc }));
    setLocSearch(loc);
    setStep(1);
  };

  const handlePredict = async () => {
    setError('');
    if (form.intent === 'buy') {
      if (!form.budget || isNaN(parseFloat(form.budget))) return setError('Please enter a valid budget');
    } else {
      if (!form.purchasePrice || isNaN(parseFloat(form.purchasePrice))) return setError('Please enter a valid purchase price');
      if (!form.purchaseYear || isNaN(parseInt(form.purchaseYear))) return setError('Please enter a valid purchase year');
    }

    setLoading(true);
    try {
      const res = await axios.post('/api/realestate/predict', {
        location: form.location,
        intent: form.intent,
        budget: form.intent === 'buy' ? parseFloat(form.budget) : undefined,
        purchaseYear: form.intent === 'sell' ? parseInt(form.purchaseYear) : undefined,
        purchasePrice: form.intent === 'sell' ? parseFloat(form.purchasePrice) : undefined,
        years: parseInt(form.years)
      });
      setResult(res.data);
      setStep(3);
      setSaved(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Prediction failed');
    } finally { setLoading(false); }
  };



  const handleCompare = async () => {
    const locs = cmpLocs.filter(l => l.trim());
    if (locs.length < 2) return;
    setCmpLoading(true);
    try {
      const res = await axios.post('/api/realestate/compare', {
        locations: locs, years: parseInt(form.years) || 5
      });
      setCmpResult(res.data.comparison);
    } catch { alert('Comparison failed'); } finally { setCmpLoading(false); }
  };

  const handleSave = async () => {
    if (!result) return;
    setSaving(true);
    try {
      let recStr = 'wait';
      if (result.actionSignal.includes('BUY')) recStr = 'buy';
      if (result.actionSignal.includes('SELL')) recStr = 'sell';

      await axios.post('/api/portfolio/save', {
        type: 'real_estate',
        inputs: { location: form.location, intent: form.intent, budget: parseFloat(form.budget), purchaseYear: parseInt(form.purchaseYear), purchasePrice: parseFloat(form.purchasePrice), years: parseInt(form.years) },
        predictedPrice: result.futurePrice,
        growthRate: result.totalGainPercent,
        recommendation: recStr,
        score: result.investmentScore,
        investmentStatus: 'analyzed'
      });
      setSaved(true);
    } catch { alert('Failed to save'); } finally { setSaving(false); }
  };

  const currentYear = result?.currentYear || new Date().getFullYear();
  
  // Default to hold if unknown recommendation string from python
  const rec = result ? (recMeta[result.actionSignal] || recMeta['HOLD']) : null;

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0]?.payload;
    return (
      <div className="bg-dark-800 border border-dark-600 rounded-xl px-4 py-3 text-xs shadow-xl min-w-[150px]">
        <p className="text-white font-bold mb-2 text-sm border-b border-dark-600 pb-1">Year: {label}</p>
        <p className="text-primary-300 font-semibold mb-1">Valuation: {formatINR(payload[0].value * 100000)}</p>
        {d.type === 'predicted' && (
          <p className="text-dark-300 mb-2">
            Range: {formatINR(d.lower_bound * 100000)} - {formatINR(d.upper_bound * 100000)}
          </p>
        )}
        {d.sqft_market_rate && <p className="text-dark-400 text-[10px]">Mkt Rate: {formatINR(d.sqft_market_rate)}/sqft</p>}
        <p className={`mt-2 font-semibold ${d?.type === 'predicted' ? 'text-yellow-400' : 'text-green-400'}`}>
          {d?.type === 'predicted' ? '🔮 AI Forecast' : '📅 Historical Trend'}
        </p>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-dark-900">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="font-display text-3xl font-bold text-white flex items-center gap-2">🤖 Real Estate ML Analytics</h1>
            <p className="text-dark-400 mt-1 text-sm">Powered by XGBoost & Time-Series Forecasting</p>
          </div>
          {step > 0 && (
            <button onClick={() => { setStep(0); setResult(null); setSaved(false); }} className="btn-secondary text-sm py-2 px-4">← Reset</button>
          )}
        </div>

        <StepBar step={step} />

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-4">
            {/* Step 0: Location */}
            <div className={`card border-2 transition-all ${step === 0 ? 'border-primary-600' : 'border-dark-600 opacity-70'}`}>
              <div className="flex items-center gap-2 mb-3">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${step > 0 ? 'bg-primary-600' : 'bg-primary-700'}`}>
                  {step > 0 ? '✓' : '1'}
                </div>
                <h2 className="font-bold text-white">Select Area</h2>
              </div>
              {step === 0 ? (
                <>
                  <input type="text" list="main-loc-list" placeholder="Search area... e.g. Velachery" value={locSearch} onChange={e => {
                    setLocSearch(e.target.value);
                    if (locations.includes(e.target.value)) handleLocSelect(e.target.value);
                  }} className="input-field mb-3" autoFocus />
                  <datalist id="main-loc-list">{locations.map(l => <option key={l} value={l} />)}</datalist>
                  <div className="grid grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-1">
                    {filteredLocs.map(loc => (
                      <button key={loc} onClick={() => handleLocSelect(loc)} className="text-left text-xs px-3 py-2 rounded-lg bg-dark-700 hover:bg-primary-900/50 hover:border-primary-600 border border-dark-600 text-dark-200 hover:text-white transition-all truncate">
                        {loc}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">📍</span>
                    <p className="text-white font-semibold">{form.location}</p>
                  </div>
                  <button onClick={() => { setStep(0); setLocSearch(form.location); }} className="text-primary-400 text-xs hover:underline">Edit</button>
                </div>
              )}
            </div>

            {/* Step 1: Intent */}
            {step >= 1 && (
              <div className={`card border-2 transition-all ${step === 1 ? 'border-primary-600' : 'border-dark-600 opacity-70'}`}>
                <div className="flex items-center gap-2 mb-3">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${step > 1 ? 'bg-primary-600' : 'bg-primary-700'}`}>
                    {step > 1 ? '✓' : '2'}
                  </div>
                  <h2 className="font-bold text-white">Investment Intent</h2>
                </div>
                {step === 1 ? (
                  <div className="flex gap-3">
                    <button onClick={() => { setForm(f => ({ ...f, intent: 'buy' })); setStep(2); }} className="flex-1 p-4 rounded-xl border-2 border-green-700/40 bg-green-900/20 hover:border-green-500 text-center">
                      <div className="text-3xl mb-1">🛒</div>
                      <div className="font-bold text-green-400 text-sm">Buy Market</div>
                    </button>
                    <button onClick={() => { setForm(f => ({ ...f, intent: 'sell' })); setStep(2); }} className="flex-1 p-4 rounded-xl border-2 border-orange-700/40 bg-orange-900/20 hover:border-orange-500 text-center">
                      <div className="text-3xl mb-1">💸</div>
                      <div className="font-bold text-orange-400 text-sm">Sell Equity</div>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{form.intent === 'buy' ? '🛒' : '💸'}</span>
                      <p className="text-white font-semibold capitalize">{form.intent}</p>
                    </div>
                    <button onClick={() => setStep(1)} className="text-primary-400 text-xs hover:underline">Edit</button>
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Form */}
            {step >= 2 && (
              <div className={`card border-2 transition-all ${step === 2 ? 'border-primary-600' : 'border-dark-600 opacity-70'}`}>
                <div className="flex items-center gap-2 mb-3">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${step > 2 ? 'bg-primary-600' : 'bg-primary-700'}`}>
                    {step > 2 ? '✓' : '3'}
                  </div>
                  <h2 className="font-bold text-white">Financial Details</h2>
                </div>
                {step === 2 ? (
                  <div className="space-y-4">
                    {error && <div className="bg-red-900/30 border border-red-700/40 text-red-400 px-3 py-2 rounded-xl text-xs">{error}</div>}
                    
                    {form.intent === 'buy' ? (
                      <div>
                        <label className="label">Capital Budget (₹ Lakhs)</label>
                        <input type="number" placeholder="e.g. 65" value={form.budget} onChange={e => setForm(f => ({...f, budget: e.target.value}))} className="input-field" min="1" />
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="label">Purchase Year</label>
                          <input type="number" value={form.purchaseYear} onChange={e => setForm(f => ({...f, purchaseYear: e.target.value}))} className="input-field" min="1990" max={currentYear} />
                        </div>
                        <div>
                          <label className="label">Purchase Price (₹L)</label>
                          <input type="number" value={form.purchasePrice} onChange={e => setForm(f => ({...f, purchasePrice: e.target.value}))} className="input-field" min="1" />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="label">Forecast Horizon: <span className="text-primary-300">{form.years} years</span></label>
                      <input type="range" min="1" max="10" value={form.years} onChange={e => setForm(f => ({...f, years: e.target.value}))} className="w-full accent-primary-500" />
                    </div>
                    <button onClick={handlePredict} disabled={loading} className="btn-primary w-full">
                      {loading ? 'Running Models...' : 'Run XGBoost Analysis'}
                    </button>
                  </div>
                ) : (
                  <div className="text-sm text-dark-300 flex justify-between">
                    <div>
                      {form.intent === 'buy' ? <p>Budget: ₹{form.budget}L</p> : <p>Bought: {form.purchaseYear} @ ₹{form.purchasePrice}L</p>}
                      <p>Horizon: {form.years} yrs</p>
                    </div>
                    <button onClick={() => setStep(2)} className="text-primary-400 text-xs hover:underline">Edit</button>
                  </div>
                )}
              </div>
            )}
            
            {step === 3 && (
              <div className="card border-dark-600">
                <button onClick={() => setShowCompare(!showCompare)} className="font-bold text-white flex items-center justify-between w-full">
                  <span>⚖️ ML Area Comparison</span>
                  <span className="text-dark-400 text-sm">{showCompare ? '▲' : '▼'}</span>
                </button>
                {showCompare && (
                  <div className="mt-3 space-y-3">
                    {[0,1].map(i => (
                      <div key={i}>
                        <label className="label">Location {i+1}</label>
                        <input type="text" list="loc-list" placeholder={i===0 ? form.location : 'e.g. Adyar'}
                          value={cmpLocs[i]} onChange={e => { const a=[...cmpLocs]; a[i]=e.target.value; setCmpLocs(a); }}
                          className="input-field" />
                      </div>
                    ))}
                    <datalist id="loc-list">{locations.map(l => <option key={l} value={l} />)}</datalist>
                    <button onClick={handleCompare} disabled={cmpLoading} className="btn-secondary w-full text-sm">
                      {cmpLoading ? 'Comparing...' : 'Run Comparison'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-2 space-y-5">
            {step === 3 && result && (
              <>
                {/* 1. INVESTMENT INTELLIGENCE PANEL */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="card-purple flex flex-col justify-center border border-primary-500/30">
                    <p className="text-xs text-dark-300 uppercase tracking-wider mb-1">Investment Score</p>
                    <div className="flex items-end gap-2">
                      <span className="text-4xl font-bold text-white">{result.investmentScore}</span>
                      <span className="text-sm text-dark-400 pb-1">/ 100</span>
                    </div>
                  </div>
                  <div className="bg-dark-800 rounded-xl p-4 border border-dark-600">
                    <p className="text-xs text-dark-300 uppercase tracking-wider mb-1">Risk Level</p>
                    <div className={`text-xl font-bold ${result.riskLevel === 'Low' ? 'text-green-400' : result.riskLevel === 'Moderate' ? 'text-yellow-400' : 'text-red-400'}`}>
                      {result.riskLevel} Risk
                    </div>
                  </div>
                  <div className="bg-dark-800 rounded-xl p-4 border border-dark-600">
                    <p className="text-xs text-dark-300 uppercase tracking-wider mb-1">Market Stability</p>
                    <div className={`text-xl font-bold ${result.marketStability === 'High' ? 'text-green-400' : result.marketStability === 'Moderate' ? 'text-yellow-400' : 'text-red-400'}`}>
                      {result.marketStability}
                    </div>
                  </div>
                  <div className="bg-dark-800 rounded-xl p-4 border border-dark-600">
                    <p className="text-xs text-dark-300 uppercase tracking-wider mb-1">Forecast Confidence</p>
                    <div className="flex items-center justify-between">
                       <span className="text-xl font-bold text-blue-400">{result.marketConfidence}%</span>
                       <span className="text-xs text-dark-400">±{result.volatilityIndex}% Vol</span>
                    </div>
                  </div>
                </div>

                {/* 2. ADVANCED FORECAST GRAPH */}
                <div className="card border border-dark-600 bg-dark-800/50 shadow-2xl">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-6 gap-4">
                     <div>
                        <h3 className="font-display font-bold text-xl text-white mb-1 flex items-center gap-2">
                          <span className="text-primary-400">📈</span> AI Forecast Matrix
                        </h3>
                        <p className="text-xs text-dark-400">Time-Series Confidence Intervals via Volatility Shading</p>
                     </div>
                     <div className="bg-dark-900 border border-dark-700 rounded-lg px-4 py-2 text-right">
                        <p className="text-[10px] text-dark-400 uppercase tracking-widest mb-1">Horizon Value</p>
                        <p className="text-primary-400 font-bold text-lg leading-none">
                          ₹{result.budget || result.purchasePrice}L → ₹{result.futurePrice}L
                        </p>
                     </div>
                  </div>

                  <ResponsiveContainer width="100%" height={320}>
                    <ComposedChart data={result.trendData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" vertical={false} />
                      <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#737373' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#737373' }} tickFormatter={v=>`₹${v}L`} axisLine={false} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      
                      <ReferenceLine x={result.currentYear} stroke="#a78bfa" strokeDasharray="4 4"
                        label={{ value: 'Today', position: 'insideTopLeft', fontSize: 10, fill: '#a78bfa' }} />
                      
                      {/* Uncertainty Bands */}
                      <Area type="monotone" dataKey="upper_bound" stroke="none" fill="#3b82f6" fillOpacity={0.05} />
                      <Area type="monotone" dataKey="lower_bound" stroke="none" fill="#0f172a" fillOpacity={0.8} />
                      
                      <Line type="monotone" dataKey="price" strokeWidth={3} 
                        stroke="url(#colorGradient)" 
                        dot={(props) => {
                          const { cx, cy, payload } = props;
                          return <circle key={payload.year} cx={cx} cy={cy} r={4} fill="#111"
                            stroke={payload.type==='predicted' ? '#f59e0b' : '#10b981'} strokeWidth={2} />;
                        }} />
                        <defs>
                           <linearGradient id="colorGradient" x1="0" y1="0" x2="1" y2="0">
                              <stop offset="0%" stopColor="#10b981" />
                              <stop offset="60%" stopColor="#7c3aed" />
                              <stop offset="100%" stopColor="#f59e0b" />
                           </linearGradient>
                        </defs>
                    </ComposedChart>
                  </ResponsiveContainer>
                  
                  <div className="flex flex-wrap gap-4 mt-6 text-[11px] text-dark-400 justify-center">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-green-500 inline-block"/>Historical Trend</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-yellow-400 inline-block"/>AI Forecast Horizon</span>
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-blue-500/20 border border-blue-500/40 inline-block"/>Volatility Confidence Band</span>
                  </div>
                </div>

                {/* 3. VISUAL INTERPRETATION PANELS (Below Graph) */}
                <div className="grid lg:grid-cols-2 gap-4">
                  <div className="bg-dark-800 rounded-xl p-5 border border-dark-600">
                    <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                       <span className="text-primary-400">📊</span> Forecast Interpretation
                    </h4>
                    <ul className="space-y-2 text-sm text-dark-200 list-disc pl-4">
                      {result.forecastInterpretation?.map((text, idx) => (
                        <li key={idx} className="leading-relaxed">{text}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-dark-800 rounded-xl p-5 border border-dark-600">
                    <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                       <span className="text-primary-400">💰</span> ROI Analysis
                    </h4>
                    <ul className="space-y-2 text-sm text-dark-200 list-disc pl-4">
                      {result.roiAnalysis?.map((text, idx) => (
                        <li key={idx} className="leading-relaxed">{text}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* 4. AI DECISION SUPPORT & REASONING */}
                <div className="grid lg:grid-cols-2 gap-5">
                  <div className={`rounded-2xl border p-6 flex flex-col justify-start ${rec?.bg}`}>
                    <h3 className="text-xs uppercase tracking-widest text-dark-300 mb-4">Primary Action Signal</h3>
                    <div className="flex items-center gap-3 mb-5 pb-5 border-b border-white/10">
                      <div className="w-16 h-16 rounded-xl bg-dark-900/60 flex items-center justify-center text-3xl shadow-inner">
                        {rec?.icon}
                      </div>
                      <div>
                        <div className={`text-3xl font-bold ${rec?.color}`}>{result.actionSignal}</div>
                        <p className="text-white text-sm font-semibold opacity-90 mt-1">↳ {result.areaClassification}</p>
                      </div>
                    </div>
                    
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">AI Reasoning</h4>
                    <ul className="space-y-2 text-sm text-dark-200 list-disc pl-4">
                      {result.recommendationReasoning?.map((reason, idx) => (
                        <li key={idx} className="leading-relaxed">{reason}</li>
                      ))}
                    </ul>
                    
                    <button onClick={handleSave} disabled={saving || saved}
                      className={`mt-6 text-sm py-2.5 px-4 rounded-xl font-semibold transition-all ${saved ? 'bg-dark-600 text-dark-400 cursor-not-allowed' : 'bg-primary-600 hover:bg-primary-500 text-white shadow-md'}`}>
                      {saved ? '✅ Saved to Portfolio' : saving ? 'Saving...' : '💾 Save to Portfolio'}
                    </button>
                  </div>

                  <div className="flex flex-col gap-5">
                    {/* RISK ANALYSIS EXPLANATION */}
                    <div className="card bg-dark-800 border-dark-600 flex-1">
                      <h3 className="text-xs uppercase tracking-widest text-dark-300 mb-3">Risk Profile Analysis</h3>
                      <div className="flex items-center gap-2 mb-3">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${result.riskLevel === 'Low' ? 'bg-green-900/30 text-green-400' : result.riskLevel === 'Moderate' ? 'bg-yellow-900/30 text-yellow-400' : 'bg-red-900/30 text-red-400'}`}>
                          {result.riskLevel} Risk
                        </span>
                      </div>
                      <ul className="space-y-2 text-sm text-dark-200 list-disc pl-4">
                        {result.riskReasons?.map((reason, idx) => (
                          <li key={idx} className="leading-relaxed">{reason}</li>
                        ))}
                      </ul>
                    </div>
                    
                    {/* SMART ALERTS EXPLANATIONS */}
                    <div className="card bg-dark-800 border-dark-600 flex-1">
                      <h3 className="text-xs uppercase tracking-widest text-dark-300 mb-3">Smart Alerts</h3>
                      <div className="space-y-3">
                        {result.smartAlerts?.map((alertItem, idx) => (
                          <div key={idx} className="bg-dark-900/50 p-3 rounded-lg border border-dark-700/50">
                            <div className="flex items-center gap-2 mb-1 text-sm font-bold text-white">
                              <span className="text-primary-400">⚡</span> {alertItem.alert}
                            </div>
                            <div className="text-xs text-dark-300 pl-6 leading-relaxed">
                              {alertItem.reason}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 5. INVESTMENT SUMMARY REPORT */}
                <div className="card bg-dark-800 border-primary-500/20">
                  <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                    <span className="text-primary-400">📋</span> AI Investment Summary Report
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div><span className="text-dark-400 block mb-1">Target Area</span><span className="text-white font-semibold">{result.location}</span></div>
                    <div><span className="text-dark-400 block mb-1">Forecast Horizon</span><span className="text-white font-semibold">{result.years} Years</span></div>
                    <div><span className="text-dark-400 block mb-1">Action Recommendation</span><span className={`font-bold ${rec?.color}`}>{result.actionSignal}</span></div>
                    <div><span className="text-dark-400 block mb-1">Expected Appreciation</span><span className="text-primary-400 font-semibold">+{result.totalGainPercent}%</span></div>
                    <div><span className="text-dark-400 block mb-1">Investment Outlook</span><span className="text-white font-semibold">{result.roiAnalysis?.[3]?.split(': ')[1] || 'Moderate'}</span></div>
                    <div><span className="text-dark-400 block mb-1">Confidence Level</span><span className="text-white font-semibold">{result.marketConfidence}%</span></div>
                    <div><span className="text-dark-400 block mb-1">Risk Profile</span><span className="text-white font-semibold">{result.riskLevel}</span></div>
                    <div><span className="text-dark-400 block mb-1">AI Intelligence Score</span><span className="text-white font-semibold">{result.investmentScore}/100</span></div>
                  </div>
                </div>

                {cmpResult && (
                  <div className="card border-dark-600">
                    <h3 className="font-bold text-white mb-1">Comparative Market Analysis</h3>
                    <p className="text-xs text-dark-400 mb-4">Benchmarking Historical CAGR vs Future Annualized Return</p>
                    
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={cmpResult} margin={{ top: 20, right: 20, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" vertical={false} />
                        <XAxis dataKey="location" tick={{ fontSize: 11, fill: '#a3a3a3' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#a3a3a3' }} tickFormatter={v=>`${v}%`} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #404040', borderRadius: 12, color: '#fff' }} />
                        <Legend wrapperStyle={{ color: '#a3a3a3', fontSize: '12px' }} />
                        <Bar dataKey="cagr" name="Past CAGR (%)" fill="#3b82f6" radius={[4,4,0,0]} barSize={30} />
                        <Bar dataKey="annualizedReturn" name="Future Predicted ROI (%)" fill="#7c3aed" radius={[4,4,0,0]} barSize={30} />
                      </BarChart>
                    </ResponsiveContainer>
                    
                    <div className="grid md:grid-cols-2 gap-3 mt-4 border-t border-dark-700 pt-4">
                      {cmpResult.map(r => {
                        const m = recMeta[r.actionSignal] || recMeta['HOLD'];
                        return (
                          <div key={r.location} className={`bg-dark-800 rounded-xl p-4 border text-sm ${r.rank === 1 ? 'border-primary-500 shadow-lg shadow-primary-500/10' : 'border-dark-600'}`}>
                            <div className="flex justify-between items-center mb-3">
                               <div className="font-bold text-white text-base flex flex-col items-start">
                                 {r.location} 
                                 {r.rank === 1 && <span className="text-primary-400 text-[10px] mt-1 px-2 py-0.5 bg-primary-900/30 rounded-full border border-primary-500/30 uppercase tracking-wider">🏆 Best Growth Area</span>}
                               </div>
                               <span className="text-xs px-2 py-1 bg-dark-700 text-dark-300 rounded-lg">Rank #{r.rank}</span>
                            </div>
                            <div className="space-y-2 text-dark-300">
                              <div className="flex justify-between"><span>Annualized Yield:</span><span className="text-white font-semibold">{r.annualizedReturn}%</span></div>
                              <div className="flex justify-between"><span>Market Confidence:</span><span className="text-white">{r.confidence}%</span></div>
                              <div className="flex justify-between items-center mt-2 pt-2 border-t border-dark-700"><span>Action:</span>
                                <span className={`text-xs font-bold ${m.color}`}>{m.icon} {r.actionSignal || 'HOLD'}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {step < 3 && (
              <div className="card border-dark-600 flex flex-col items-center justify-center py-20 text-center">
                <div className="text-6xl mb-4 opacity-50">🤖</div>
                <h3 className="font-bold text-white text-lg mb-2">Awaiting Parameters</h3>
                <div className="text-dark-400 text-sm space-y-1">
                  <p>Input your variables to trigger the XGBoost valuation engine.</p>
                  <p>The time-series forecaster will map your property's 5-10 year trajectory.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RealEstate;
