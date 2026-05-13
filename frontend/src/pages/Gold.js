import React, { useState } from 'react';
import axios from 'axios';
import {
  ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, BarChart, Bar, Legend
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
  const steps = ['Intent', 'Gold Type', 'Budget', 'Results'];
  return (
    <div className="flex items-center gap-2 mb-6">
      {steps.map((s, i) => (
        <React.Fragment key={s}>
          <div className={`flex items-center gap-1.5 text-sm font-medium ${i < step ? 'text-yellow-500' : i === step ? 'text-white' : 'text-dark-500'}`}>
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${i < step ? 'bg-yellow-600' : i === step ? 'bg-yellow-700 ring-2 ring-yellow-400' : 'bg-dark-700'}`}>
              {i < step ? '✓' : i + 1}
            </div>
            <span className="hidden sm:inline">{s}</span>
          </div>
          {i < steps.length - 1 && <div className={`flex-1 h-0.5 ${i < step ? 'bg-yellow-600' : 'bg-dark-700'}`} />}
        </React.Fragment>
      ))}
    </div>
  );
};

const Gold = () => {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ intent: '', goldType: '', budget: '', years: '5' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const handleIntent = (intent) => { setForm(f => ({...f, intent})); setStep(1); };
  const handleGoldType = (goldType) => { setForm(f => ({...f, goldType})); setStep(2); };

  const handlePredict = async () => {
    setError('');
    if (!form.budget || isNaN(parseFloat(form.budget))) return setError('Please enter a valid budget');
    setLoading(true);
    try {
      const res = await axios.post('/api/gold/predict', {
        intent: form.intent, goldType: form.goldType,
        budget: parseFloat(form.budget), years: parseInt(form.years)
      });
      setResult(res.data);
      setStep(3);
      setSaved(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Prediction failed');
    } finally { setLoading(false); }
  };

  const handleSave = async () => {
    if (!result) return;
    setSaving(true);
    try {
      let recStr = 'wait';
      if (result.actionSignal.includes('BUY')) recStr = 'buy';
      if (result.actionSignal.includes('SELL')) recStr = 'sell';

      await axios.post('/api/portfolio/save', {
        type: 'gold',
        inputs: { intent: form.intent, goldType: form.goldType, budget: parseFloat(form.budget), years: parseInt(form.years) },
        predictedPrice: result.futurePrice,
        growthRate: result.cagr,
        recommendation: recStr,
        score: result.investmentScore,
        investmentStatus: 'analyzed'
      });
      setSaved(true);
    } catch { alert('Failed to save'); } finally { setSaving(false); }
  };

  const reset = () => { setStep(0); setResult(null); setForm({ intent:'', goldType:'', budget:'', years:'5' }); setSaved(false); setError(''); };

  const rec = result ? (recMeta[result.actionSignal] || recMeta['HOLD']) : null;

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0]?.payload;
    return (
      <div className="bg-dark-800 border border-dark-600 rounded-xl px-4 py-3 text-xs shadow-xl min-w-[150px]">
        <p className="text-white font-bold mb-2 text-sm border-b border-dark-600 pb-1">Year: {label}</p>
        <p className="text-yellow-400 font-semibold mb-1">Market Price: ₹{payload[0].value?.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}/g</p>
        {d.type === 'predicted' && (
          <p className="text-dark-300 mb-2">
            Range: ₹{d.lower_bound?.toLocaleString(undefined, {maximumFractionDigits: 0})} - ₹{d.upper_bound?.toLocaleString(undefined, {maximumFractionDigits: 0})}/g
          </p>
        )}
        <p className={`mt-2 font-semibold ${d?.type === 'predicted' ? 'text-yellow-400' : 'text-green-400'}`}>
          {d?.type === 'predicted' ? '🔮 AI Forecast' : '📅 Historical Trend'}
        </p>
      </div>
    );
  };

  const goldTypeLabels = { '22k': '22K Physical Gold', '24k': '24K Physical Gold', 'digital': 'Digital Gold (24K)' };
  const goldTypeIcons  = { '22k': '📿', '24k': '🪙', 'digital': '💻' };

  const cmpData = result ? [
    { name: 'Liquidity', '22K Phys': result.comparison.physical22k.liquidity, '24K Phys': result.comparison.physical24k.liquidity, 'Digital': result.comparison.digital.liquidity },
    { name: 'Cost Eff.', '22K Phys': result.comparison.physical22k.costEfficiency, '24K Phys': result.comparison.physical24k.costEfficiency, 'Digital': result.comparison.digital.costEfficiency },
    { name: 'Stability', '22K Phys': result.comparison.physical22k.stability, '24K Phys': result.comparison.physical24k.stability, 'Digital': result.comparison.digital.stability },
  ] : [];

  return (
    <div className="min-h-screen bg-dark-900">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="font-display text-3xl font-bold text-white flex items-center gap-2">🥇 Gold Investment</h1>
            <p className="text-dark-400 mt-1 text-sm">10+ years of 22K & 24K price history · CAGR-based predictions</p>
          </div>
          {step > 0 && <button onClick={reset} className="btn-secondary text-sm py-2 px-4">← Start Over</button>}
        </div>

        <StepBar step={step} />

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Wizard */}
          <div className="lg:col-span-1 space-y-4">

            {/* Step 0: Intent */}
            <div className={`card border-2 transition-all ${step === 0 ? 'border-yellow-600' : 'border-dark-600 opacity-70'}`}>
              <div className="flex items-center gap-2 mb-3">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${step > 0 ? 'bg-yellow-600' : 'bg-yellow-700 ring-2 ring-yellow-400'}`}>
                  {step > 0 ? '✓' : '1'}
                </div>
                <h2 className="font-bold text-white">What do you want to do?</h2>
              </div>
              {step === 0 ? (
                <div className="flex gap-3">
                  <button onClick={() => handleIntent('buy')}
                    className="flex-1 p-4 rounded-xl border-2 border-green-700/40 bg-green-900/20 hover:border-green-500 transition-all text-center">
                    <div className="text-3xl mb-1">🛒</div>
                    <div className="font-bold text-green-400 text-sm">Buy Gold</div>
                    <div className="text-dark-400 text-xs mt-1">Invest in gold</div>
                  </button>
                  <button onClick={() => handleIntent('sell')}
                    className="flex-1 p-4 rounded-xl border-2 border-orange-700/40 bg-orange-900/20 hover:border-orange-500 transition-all text-center">
                    <div className="text-3xl mb-1">💸</div>
                    <div className="font-bold text-orange-400 text-sm">Sell Gold</div>
                    <div className="text-dark-400 text-xs mt-1">Should I sell now?</div>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xl">{form.intent === 'buy' ? '🛒' : '💸'}</span>
                  <div>
                    <p className="text-white font-semibold">{form.intent === 'buy' ? 'Buy Gold' : 'Sell Gold'}</p>
                    <button onClick={() => setStep(0)} className="text-yellow-400 text-xs hover:underline">Change</button>
                  </div>
                </div>
              )}
            </div>

            {/* Step 1: Gold Type */}
            {step >= 1 && (
              <div className={`card border-2 transition-all ${step === 1 ? 'border-yellow-600' : 'border-dark-600 opacity-70'}`}>
                <div className="flex items-center gap-2 mb-3">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${step > 1 ? 'bg-yellow-600' : 'bg-yellow-700 ring-2 ring-yellow-400'}`}>
                    {step > 1 ? '✓' : '2'}
                  </div>
                  <h2 className="font-bold text-white">Gold Type</h2>
                </div>
                {step === 1 ? (
                  <div className="space-y-2">
                    {[
                      { type: '22k', icon: '📿', title: '22K Physical', desc: 'Jewellery grade — most common in India', sub: 'Making charges apply' },
                      { type: '24k', icon: '🪙', title: '24K Physical', desc: 'Coins & bars — purest physical form', sub: 'No making charges' },
                      { type: 'digital', icon: '💻', title: 'Digital Gold', desc: 'Buy/sell instantly online — 24K purity', sub: 'Min. ₹1 investment' },
                    ].map(g => (
                      <button key={g.type} onClick={() => handleGoldType(g.type)}
                        className="w-full text-left p-4 rounded-xl border-2 border-dark-600 bg-dark-700 hover:border-yellow-500 hover:bg-yellow-900/10 transition-all flex items-center gap-3">
                        <span className="text-2xl">{g.icon}</span>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-white text-sm">{g.title}</p>
                          <p className="text-dark-400 text-xs">{g.desc}</p>
                          <p className="text-yellow-600 text-xs mt-0.5">{g.sub}</p>
                        </div>
                        <span className="text-dark-500">→</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{goldTypeIcons[form.goldType]}</span>
                    <div>
                      <p className="text-white font-semibold">{goldTypeLabels[form.goldType]}</p>
                      <button onClick={() => setStep(1)} className="text-yellow-400 text-xs hover:underline">Change</button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Budget + Years */}
            {step >= 2 && (
              <div className={`card border-2 transition-all ${step === 2 ? 'border-yellow-600' : 'border-dark-600 opacity-70'}`}>
                <div className="flex items-center gap-2 mb-3">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${step > 2 ? 'bg-yellow-600' : 'bg-yellow-700 ring-2 ring-yellow-400'}`}>
                    {step > 2 ? '✓' : '3'}
                  </div>
                  <h2 className="font-bold text-white">{form.intent === 'buy' ? 'Investment Amount' : 'Current Gold Value'}</h2>
                </div>
                {step === 2 ? (
                  <div className="space-y-4">
                    {error && <div className="bg-red-900/30 border border-red-700/40 text-red-400 px-3 py-2 rounded-xl text-xs">{error}</div>}
                    <div>
                      <label className="label">{form.intent === 'buy' ? 'Total Budget' : 'Current Value'} (₹)</label>
                      <input type="number" placeholder="e.g. 50000"
                        value={form.budget} onChange={e => setForm(f=>({...f,budget:e.target.value}))}
                        className="input-field" min="1" step="100" />
                      <p className="text-dark-500 text-xs mt-1">Enter total amount in Indian Rupees (₹)</p>
                    </div>
                    <div>
                      <label className="label">
                        {form.intent === 'buy' ? 'Plan to hold for' : 'Projection period'}: <span className="text-yellow-400">{form.years} years</span>
                      </label>
                      <input type="range" min="1" max="30" value={form.years}
                        onChange={e => setForm(f=>({...f,years:e.target.value}))} className="w-full accent-yellow-500" />
                      <div className="flex justify-between text-xs text-dark-500 mt-1"><span>1 yr</span><span>30 yrs</span></div>
                    </div>
                    <button onClick={handlePredict} disabled={loading}
                      className="w-full bg-yellow-600 hover:bg-yellow-500 text-white font-semibold py-2.5 px-6 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg">
                      {loading ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>Analysing...</> : '🔍 Get Gold Analysis'}
                    </button>
                  </div>
                ) : (
                  <div className="text-sm text-dark-300 space-y-1">
                    <p><span className="text-white">Amount:</span> ₹{parseFloat(form.budget).toLocaleString()}</p>
                    <p><span className="text-white">Period:</span> {form.years} years</p>
                    <button onClick={() => setStep(2)} className="text-yellow-400 text-xs hover:underline">Change</button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Results */}
          <div className="lg:col-span-2 space-y-5">
            {step === 3 && result && (
              <>
                {/* 1. INVESTMENT INTELLIGENCE PANEL */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="rounded-xl bg-dark-800 border border-yellow-500/30 p-4 flex flex-col justify-center">
                    <p className="text-xs text-dark-300 uppercase tracking-wider mb-1">AI Intel Score</p>
                    <div className="flex items-end gap-2">
                      <span className="text-3xl font-bold text-white">{result.investmentScore}</span>
                      <span className="text-xs text-dark-400 pb-1">/ 100</span>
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
                    <p className="text-xs text-dark-300 uppercase tracking-wider mb-1">AI Confidence</p>
                    <div className="flex items-center justify-between">
                       <span className="text-xl font-bold text-blue-400">{result.marketConfidence}%</span>
                    </div>
                  </div>
                  <div className="bg-dark-800 rounded-xl p-4 border border-dark-600">
                    <p className="text-xs text-dark-300 uppercase tracking-wider mb-1">Momentum</p>
                    <div className="flex items-center justify-between">
                       <span className="text-xl font-bold text-yellow-400">{result.momentumStrength}x</span>
                    </div>
                  </div>
                </div>

                {/* 2. ADVANCED FORECAST GRAPH */}
                <div className="card border border-dark-600 bg-dark-800/50 shadow-2xl">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-6 gap-4">
                     <div>
                        <h3 className="font-display font-bold text-xl text-white mb-1 flex items-center gap-2">
                          <span className="text-yellow-500">🥇</span> Market Price Forecast (₹/g)
                        </h3>
                        <p className="text-xs text-dark-400">Actual Gold Market Price with Volatility Bounds</p>
                     </div>
                     <div className="bg-dark-900 border border-dark-700 rounded-lg px-4 py-2 text-right">
                        <p className="text-[10px] text-dark-400 uppercase tracking-widest mb-1">{result.years} Yr Horizon Price</p>
                        <p className="text-yellow-500 font-bold text-lg leading-none">
                          ₹{result.trendData[result.trendData.length - 1].market_price.toLocaleString()}/g
                        </p>
                     </div>
                  </div>

                  <ResponsiveContainer width="100%" height={320}>
                    <ComposedChart data={result.trendData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" vertical={false} />
                      <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#737373' }} axisLine={false} tickLine={false} />
                      <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#737373' }} tickFormatter={v=>`₹${(v/1000).toFixed(0)}k`} axisLine={false} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      
                      <ReferenceLine x={result.currentYear} stroke="#fbbf24" strokeDasharray="4 4"
                        label={{ value: 'Today', position: 'insideTopLeft', fontSize: 10, fill: '#fbbf24' }} />
                      
                      {/* Uncertainty Bands */}
                      <Area type="monotone" dataKey="upper_bound" stroke="none" fill="#3b82f6" fillOpacity={0.05} />
                      <Area type="monotone" dataKey="lower_bound" stroke="none" fill="#0f172a" fillOpacity={0.8} />
                      
                      <Line type="monotone" dataKey="market_price" strokeWidth={3} 
                        stroke="url(#colorGradient)" 
                        dot={(props) => {
                          const { cx, cy, payload } = props;
                          return <circle key={payload.year} cx={cx} cy={cy} r={4} fill="#111"
                            stroke={payload.type==='predicted' ? '#f59e0b' : '#10b981'} strokeWidth={2} />;
                        }} />
                        <defs>
                           <linearGradient id="colorGradient" x1="0" y1="0" x2="1" y2="0">
                              <stop offset="0%" stopColor="#10b981" />
                              <stop offset="60%" stopColor="#eab308" />
                              <stop offset="100%" stopColor="#f59e0b" />
                           </linearGradient>
                        </defs>
                    </ComposedChart>
                  </ResponsiveContainer>
                  
                  <div className="flex flex-wrap gap-4 mt-6 text-[11px] text-dark-400 justify-center">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-green-500 inline-block"/>Historical Trend</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-yellow-500 inline-block"/>AI Forecast Horizon</span>
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-blue-500/20 border border-blue-500/40 inline-block"/>Volatility Confidence Band</span>
                  </div>
                </div>

                {/* 3. INVESTMENT PROJECTION PANEL */}
                <div className="card border border-dark-600 bg-gradient-to-r from-dark-800 to-dark-900 shadow-xl">
                  <h3 className="font-display font-bold text-xl text-white mb-1 flex items-center gap-2">
                    <span className="text-green-500">💰</span> User Investment Projection
                  </h3>
                  <p className="text-xs text-dark-400 mb-6">Estimated Portfolio Growth based on {result.years} Year Forecast</p>
                  
                  <div className="grid md:grid-cols-3 gap-6">
                    <div className="bg-dark-900/50 rounded-xl p-5 border border-dark-700 text-center flex flex-col justify-center">
                      <p className="text-xs text-dark-400 uppercase tracking-widest mb-2">Initial {form.intent === 'buy' ? 'Investment' : 'Value'}</p>
                      <p className="text-2xl font-bold text-white">{formatINR(result.budget || result.purchasePrice || result.currentEstimatedValue)}</p>
                    </div>
                    
                    <div className="flex items-center justify-center text-dark-500">
                      <span className="text-4xl">→</span>
                    </div>
                    
                    <div className="bg-green-900/10 rounded-xl p-5 border border-green-500/30 text-center flex flex-col justify-center">
                      <p className="text-xs text-green-400/80 uppercase tracking-widest mb-2">Estimated Future Value</p>
                      <p className="text-3xl font-bold text-green-400">{formatINR(result.futurePrice)}</p>
                    </div>
                  </div>
                </div>

                {/* 4. VISUAL INTERPRETATION PANELS */}
                <div className="grid lg:grid-cols-2 gap-4">
                  <div className="bg-dark-800 rounded-xl p-5 border border-dark-600">
                    <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                       <span className="text-yellow-500">📊</span> Forecast Interpretation
                    </h4>
                    <ul className="space-y-2 text-sm text-dark-200 list-disc pl-4">
                      {result.forecastInterpretation?.map((text, idx) => (
                        <li key={idx} className="leading-relaxed">{text}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-dark-800 rounded-xl p-5 border border-dark-600">
                    <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                       <span className="text-yellow-500">💰</span> ROI Analysis
                    </h4>
                    <ul className="space-y-2 text-sm text-dark-200 list-disc pl-4">
                      {result.roiAnalysis?.map((text, idx) => (
                        <li key={idx} className="leading-relaxed">{text}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* 5. AI DECISION SUPPORT & REASONING */}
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
                      className={`mt-6 text-sm py-2.5 px-4 rounded-xl font-semibold transition-all ${saved ? 'bg-dark-600 text-dark-400 cursor-not-allowed' : 'bg-yellow-600 hover:bg-yellow-500 text-white shadow-md'}`}>
                      {saved ? '✅ Saved to Portfolio' : saving ? 'Saving...' : '💾 Save to Portfolio'}
                    </button>
                  </div>

                  <div className="flex flex-col gap-5">
                    {/* RISK ANALYSIS */}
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
                    
                    {/* SMART ALERTS */}
                    <div className="card bg-dark-800 border-dark-600 flex-1">
                      <h3 className="text-xs uppercase tracking-widest text-dark-300 mb-3">Smart Alerts</h3>
                      <div className="space-y-3">
                        {result.smartAlerts?.map((alertItem, idx) => (
                          <div key={idx} className="bg-dark-900/50 p-3 rounded-lg border border-dark-700/50">
                            <div className="flex items-center gap-2 mb-1 text-sm font-bold text-white">
                              <span className="text-yellow-500">⚡</span> {alertItem.alert}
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

                {/* 6. INVESTMENT SUMMARY REPORT */}
                <div className="card bg-dark-800 border-yellow-500/20">
                  <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                    <span className="text-yellow-500">📋</span> AI Investment Summary Report
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div><span className="text-dark-400 block mb-1">Target Asset</span><span className="text-white font-semibold">{goldTypeLabels[result.goldType]}</span></div>
                    <div><span className="text-dark-400 block mb-1">Forecast Horizon</span><span className="text-white font-semibold">{result.years} Years</span></div>
                    <div><span className="text-dark-400 block mb-1">Action Recommendation</span><span className={`font-bold ${rec?.color}`}>{result.actionSignal}</span></div>
                    <div><span className="text-dark-400 block mb-1">Expected Appreciation</span><span className="text-green-400 font-semibold">+{result.totalGainPercent}%</span></div>
                    <div><span className="text-dark-400 block mb-1">Investment Outlook</span><span className="text-white font-semibold">{result.roiAnalysis?.[3]?.split(': ')[1] || 'Moderate'}</span></div>
                    <div><span className="text-dark-400 block mb-1">Confidence Level</span><span className="text-white font-semibold">{result.marketConfidence}%</span></div>
                    <div><span className="text-dark-400 block mb-1">Risk Profile</span><span className="text-white font-semibold">{result.riskLevel}</span></div>
                    <div><span className="text-dark-400 block mb-1">AI Intelligence Score</span><span className="text-white font-semibold">{result.investmentScore}/100</span></div>
                  </div>
                </div>

                {/* Gold type comparison */}
                <div className="card border-dark-600">
                  <h3 className="font-bold text-white mb-4">Gold Type Comparison</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={cmpData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#a3a3a3' }} />
                      <YAxis domain={[0,10]} tick={{ fontSize: 11, fill: '#a3a3a3' }} />
                      <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #404040', borderRadius: 12, color: '#fff' }} />
                      <Legend wrapperStyle={{ color: '#a3a3a3' }} />
                      <Bar dataKey="22K Phys" fill="#f59e0b" radius={[4,4,0,0]} />
                      <Bar dataKey="24K Phys" fill="#fbbf24" radius={[4,4,0,0]} />
                      <Bar dataKey="Digital" fill="#7c3aed" radius={[4,4,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>

                  <div className="grid md:grid-cols-3 gap-3 mt-4">
                    {[
                      { key: 'physical22k', label: '📿 22K Physical', cagr: result.comparison.physical22k.cagr },
                      { key: 'physical24k', label: '🪙 24K Physical', cagr: result.comparison.physical24k.cagr },
                      { key: 'digital',     label: '💻 Digital Gold', cagr: result.comparison.digital.cagr },
                    ].map(({ key, label, cagr }) => {
                      const d = result.comparison[key];
                      return (
                        <div key={key} className={`bg-dark-700 rounded-xl p-4 border text-sm ${form.goldType === key.replace('physical22k','22k').replace('physical24k','24k') ? 'border-yellow-600' : 'border-dark-600'}`}>
                          <div className="font-bold text-white mb-2 text-xs">{label}</div>
                          <div className="text-yellow-400 font-bold mb-2">{cagr}% CAGR</div>
                          <div className="space-y-1">
                            {[['Liquidity', d.liquidity], ['Cost Eff.', d.costEfficiency], ['Stability', d.stability]].map(([l, v]) => (
                              <div key={l}>
                                <div className="flex justify-between text-xs mb-0.5"><span className="text-dark-400">{l}</span><span className="text-white">{v}/10</span></div>
                                <div className="w-full bg-dark-600 rounded-full h-1">
                                  <div className="bg-yellow-500 h-1 rounded-full" style={{width:`${v*10}%`}} />
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="mt-2 text-xs text-dark-400">Min: ₹{d.minInvestment.toLocaleString()}</div>
                          <div className="mt-1.5 space-y-0.5">
                            {d.pros?.slice(0,2).map(p => <div key={p} className="text-xs text-green-400">✓ {p}</div>)}
                            {d.cons?.slice(0,2).map(c => <div key={c} className="text-xs text-red-400">✗ {c}</div>)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {step < 3 && (
              <div className="card border-dark-600 flex flex-col items-center justify-center py-20 text-center">
                <div className="text-6xl mb-4">🥇</div>
                <h3 className="font-bold text-white text-lg mb-2">3 steps to gold analysis</h3>
                <div className="text-dark-400 text-sm space-y-1">
                  <p>① Choose Buy or Sell</p>
                  <p>② Select gold type (22K / 24K / Digital)</p>
                  <p>③ Enter your budget & time horizon</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Gold;
