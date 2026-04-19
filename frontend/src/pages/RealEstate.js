import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, BarChart, Bar,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Legend
} from 'recharts';
import Navbar from '../components/Navbar';

const recMeta = {
  buy:      { label: 'Strong Buy',    color: 'text-green-400',  bg: 'bg-green-900/20 border-green-700/40',  icon: '📈' },
  wait:     { label: 'Wait / Watch',  color: 'text-yellow-400', bg: 'bg-yellow-900/20 border-yellow-700/40', icon: '⏳' },
  avoid:    { label: 'Avoid',         color: 'text-red-400',    bg: 'bg-red-900/20 border-red-700/40',      icon: '🚫' },
  hold:     { label: 'Hold — Don\'t Sell Yet', color: 'text-blue-400', bg: 'bg-blue-900/20 border-blue-700/40', icon: '🛡️' },
  sell:     { label: 'Good Time to Sell', color: 'text-orange-400', bg: 'bg-orange-900/20 border-orange-700/40', icon: '💸' },
  sell_now: { label: 'Sell Now',      color: 'text-red-400',    bg: 'bg-red-900/20 border-red-700/40',      icon: '⚠️' },
};

// Step indicator
const StepBar = ({ step }) => {
  const steps = ['Location', 'Intent', 'Budget', 'Results'];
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
  const [step, setStep] = useState(0); // 0=location, 1=intent, 2=budget, 3=results
  const [locations, setLocations] = useState([]);
  const [form, setForm] = useState({ location: '', intent: '', budget: '', years: '5' });
  const [locSearch, setLocSearch] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  // Compare state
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

  const handleIntent = (intent) => {
    setForm(f => ({ ...f, intent }));
    setStep(2);
  };

  const handlePredict = async () => {
    setError('');
    if (!form.budget || isNaN(parseFloat(form.budget))) return setError('Please enter a valid budget');
    setLoading(true);
    try {
      const res = await axios.post('/api/realestate/predict', {
        location: form.location,
        intent: form.intent,
        budget: parseFloat(form.budget),
        years: parseInt(form.years)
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
      await axios.post('/api/portfolio/save', {
        type: 'real_estate',
        inputs: { location: form.location, intent: form.intent, budget: parseFloat(form.budget), years: parseInt(form.years) },
        predictedPrice: result.futurePrice,
        growthRate: result.growthRate,
        recommendation: result.recommendation,
        score: result.scores?.composite,
        investmentStatus: 'analyzed'
      });
      setSaved(true);
    } catch { alert('Failed to save'); } finally { setSaving(false); }
  };

  const handleCompare = async () => {
    const locs = cmpLocs.filter(l => l.trim());
    if (locs.length < 2) return;
    setCmpLoading(true);
    try {
      const res = await axios.post('/api/realestate/compare', {
        locations: locs, intent: form.intent || 'buy',
        budget: parseFloat(form.budget) || 50, years: parseInt(form.years) || 5
      });
      setCmpResult(res.data.comparison);
    } catch { alert('Comparison failed'); } finally { setCmpLoading(false); }
  };

  const reset = () => { setStep(0); setResult(null); setForm({ location:'', intent:'', budget:'', years:'5' }); setLocSearch(''); setSaved(false); setError(''); };

  const currentYear = new Date().getFullYear();
  const rec = result ? recMeta[result.recommendation] : null;

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0]?.payload;
    return (
      <div className="bg-dark-700 border border-dark-500 rounded-xl px-3 py-2 text-xs shadow-xl">
        <p className="text-white font-bold mb-1">{label}</p>
        <p className="text-primary-300">₹{payload[0].value?.toFixed(2)}L</p>
        <p className={d?.type === 'predicted' ? 'text-yellow-400' : 'text-green-400'}>
          {d?.type === 'predicted' ? '🔮 Predicted' : '📅 Historical'}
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
            <h1 className="font-display text-3xl font-bold text-white flex items-center gap-2">🏠 Chennai Real Estate</h1>
            <p className="text-dark-400 mt-1 text-sm">178 Chennai locations · 2,600+ property records</p>
          </div>
          {step > 0 && (
            <button onClick={reset} className="btn-secondary text-sm py-2 px-4">← Start Over</button>
          )}
        </div>

        <StepBar step={step} />

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left: wizard steps */}
          <div className="lg:col-span-1 space-y-4">

            {/* Step 0: Location */}
            <div className={`card border-2 transition-all ${step === 0 ? 'border-primary-600' : step > 0 ? 'border-dark-600 opacity-70' : 'border-dark-600'}`}>
              <div className="flex items-center gap-2 mb-3">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${step > 0 ? 'bg-primary-600' : 'bg-primary-700 ring-2 ring-primary-400'}`}>
                  {step > 0 ? '✓' : '1'}
                </div>
                <h2 className="font-bold text-white">Select Chennai Area</h2>
              </div>
              {step === 0 ? (
                <>
                  <input
                    type="text"
                    placeholder="Search area... e.g. Velachery"
                    value={locSearch}
                    onChange={e => setLocSearch(e.target.value)}
                    className="input-field mb-3"
                    autoFocus
                  />
                  <div className="grid grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-1">
                    {filteredLocs.map(loc => (
                      <button key={loc} onClick={() => handleLocSelect(loc)}
                        className="text-left text-xs px-3 py-2 rounded-lg bg-dark-700 hover:bg-primary-900/50 hover:border-primary-600 border border-dark-600 text-dark-200 hover:text-white transition-all truncate">
                        {loc}
                      </button>
                    ))}
                    {filteredLocs.length === 0 && <p className="text-dark-400 text-xs col-span-2 py-2">No areas match "{locSearch}"</p>}
                  </div>
                  <p className="text-dark-500 text-xs mt-2">{locations.length} areas available</p>
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-2xl">📍</span>
                  <div>
                    <p className="text-white font-semibold">{form.location}</p>
                    <button onClick={() => { setStep(0); setLocSearch(form.location); }} className="text-primary-400 text-xs hover:underline">Change</button>
                  </div>
                </div>
              )}
            </div>

            {/* Step 1: Intent */}
            {step >= 1 && (
              <div className={`card border-2 transition-all ${step === 1 ? 'border-primary-600' : 'border-dark-600 opacity-70'}`}>
                <div className="flex items-center gap-2 mb-3">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${step > 1 ? 'bg-primary-600' : 'bg-primary-700 ring-2 ring-primary-400'}`}>
                    {step > 1 ? '✓' : '2'}
                  </div>
                  <h2 className="font-bold text-white">What do you want to do?</h2>
                </div>
                {step === 1 ? (
                  <div className="flex gap-3">
                    <button onClick={() => handleIntent('buy')}
                      className="flex-1 p-4 rounded-xl border-2 border-green-700/40 bg-green-900/20 hover:border-green-500 transition-all text-center group">
                      <div className="text-3xl mb-1">🛒</div>
                      <div className="font-bold text-green-400 text-sm">Buy / Invest</div>
                      <div className="text-dark-400 text-xs mt-1">Analyse purchase potential</div>
                    </button>
                    <button onClick={() => handleIntent('sell')}
                      className="flex-1 p-4 rounded-xl border-2 border-orange-700/40 bg-orange-900/20 hover:border-orange-500 transition-all text-center group">
                      <div className="text-3xl mb-1">💸</div>
                      <div className="font-bold text-orange-400 text-sm">Sell</div>
                      <div className="text-dark-400 text-xs mt-1">Should I sell now?</div>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{form.intent === 'buy' ? '🛒' : '💸'}</span>
                    <div>
                      <p className="text-white font-semibold capitalize">{form.intent === 'buy' ? 'Buy / Invest' : 'Sell'}</p>
                      <button onClick={() => setStep(1)} className="text-primary-400 text-xs hover:underline">Change</button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Budget + Years */}
            {step >= 2 && (
              <div className={`card border-2 transition-all ${step === 2 ? 'border-primary-600' : 'border-dark-600 opacity-70'}`}>
                <div className="flex items-center gap-2 mb-3">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${step > 2 ? 'bg-primary-600' : 'bg-primary-700 ring-2 ring-primary-400'}`}>
                    {step > 2 ? '✓' : '3'}
                  </div>
                  <h2 className="font-bold text-white">
                    {form.intent === 'buy' ? 'Your Budget' : 'Property Value'}
                  </h2>
                </div>
                {step === 2 ? (
                  <div className="space-y-4">
                    {error && <div className="bg-red-900/30 border border-red-700/40 text-red-400 px-3 py-2 rounded-xl text-xs">{error}</div>}
                    <div>
                      <label className="label">{form.intent === 'buy' ? 'Budget' : 'Current Property Value'} (₹ Lakhs)</label>
                      <input type="number" placeholder={form.intent === 'buy' ? 'e.g. 65' : 'e.g. 80'}
                        value={form.budget} onChange={e => setForm(f => ({...f, budget: e.target.value}))}
                        className="input-field" min="1" step="0.1" />
                    </div>
                    <div>
                      <label className="label">
                        {form.intent === 'buy' ? 'Plan to hold for' : 'Projection period'}: <span className="text-primary-300">{form.years} years</span>
                      </label>
                      <input type="range" min="1" max="30" value={form.years}
                        onChange={e => setForm(f => ({...f, years: e.target.value}))} className="w-full accent-primary-500" />
                      <div className="flex justify-between text-xs text-dark-500 mt-1"><span>1 yr</span><span>30 yrs</span></div>
                    </div>
                    <button onClick={handlePredict} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
                      {loading ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Analysing...</> : '🔍 Get Analysis'}
                    </button>
                  </div>
                ) : (
                  <div className="text-sm text-dark-300 space-y-1">
                    <p><span className="text-white">Budget:</span> ₹{form.budget}L</p>
                    <p><span className="text-white">Period:</span> {form.years} years</p>
                    <button onClick={() => setStep(2)} className="text-primary-400 text-xs hover:underline">Change</button>
                  </div>
                )}
              </div>
            )}

            {/* Compare widget (shown after first result) */}
            {step === 3 && (
              <div className="card border-dark-600">
                <button onClick={() => setShowCompare(!showCompare)} className="font-bold text-white flex items-center justify-between w-full">
                  <span>⚖️ Compare with Another Area</span>
                  <span className="text-dark-400 text-sm">{showCompare ? '▲' : '▼'}</span>
                </button>
                {showCompare && (
                  <div className="mt-3 space-y-3">
                    {[0,1].map(i => (
                      <div key={i}>
                        <label className="label">Area {i+1}</label>
                        <input type="text" list="loc-list" placeholder={i===0 ? form.location : 'e.g. Adyar'}
                          value={cmpLocs[i]} onChange={e => { const a=[...cmpLocs]; a[i]=e.target.value; setCmpLocs(a); }}
                          className="input-field" />
                      </div>
                    ))}
                    <datalist id="loc-list">{locations.map(l => <option key={l} value={l} />)}</datalist>
                    <button onClick={handleCompare} disabled={cmpLoading} className="btn-secondary w-full text-sm">
                      {cmpLoading ? 'Comparing...' : 'Compare'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: results */}
          <div className="lg:col-span-2 space-y-5">
            {step === 3 && result && (
              <>
                {/* Verdict banner */}
                <div className={`rounded-2xl border p-5 ${rec?.bg}`}>
                  <div className="flex items-start justify-between flex-wrap gap-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-2xl">{rec?.icon}</span>
                        <span className={`text-xl font-bold ${rec?.color}`}>{rec?.label}</span>
                      </div>
                      <p className="text-white font-semibold text-sm">
                        {form.intent === 'buy' ? `Buy in ${result.location}?` : `Sell in ${result.location}?`}
                      </p>
                    </div>
                    <div className="text-right text-sm">
                      <p className="text-dark-400">Growth Rate</p>
                      <p className="text-white font-bold text-lg">{result.growthRate}% p.a.</p>
                    </div>
                  </div>
                  <p className="text-dark-200 text-sm leading-relaxed">{result.recommendationReason}</p>
                  <button onClick={handleSave} disabled={saving || saved}
                    className={`mt-3 text-sm py-2 px-4 rounded-xl font-semibold transition-all ${saved ? 'bg-dark-600 text-dark-400 cursor-not-allowed' : 'btn-primary'}`}>
                    {saved ? '✅ Saved to Portfolio' : saving ? 'Saving...' : '💾 Save to Portfolio'}
                  </button>
                </div>

                {/* Summary stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: 'Future Value', value: `₹${result.futurePrice}L`, sub: `in ${result.years} yrs` },
                    { label: 'Total Gain', value: `+${result.totalGainPercent}%`, sub: `₹${result.totalGain}L` },
                    { label: 'Area Score', value: `${result.scores?.composite}/10`, sub: 'composite' },
                    { label: 'Avg Market Price', value: `₹${result.marketSnapshot?.avgPrice}L`, sub: `${result.marketSnapshot?.totalInArea} listings` }
                  ].map((s,i) => (
                    <div key={i} className="card-purple text-center p-4">
                      <div className="text-lg font-bold text-primary-300">{s.value}</div>
                      <div className="text-xs font-medium text-white mt-1">{s.label}</div>
                      <div className="text-xs text-dark-500">{s.sub}</div>
                    </div>
                  ))}
                </div>

                {/* WHY section */}
                <div className="card border-dark-600">
                  <h3 className="font-bold text-white mb-4 flex items-center gap-2">🧠 Why this recommendation?</h3>
                  <div className="space-y-3">
                    {result.factors?.map((f, i) => (
                      <div key={i} className="flex gap-3 items-start bg-dark-700/50 rounded-xl p-3 border border-dark-600">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 ${f.positive === true ? 'bg-green-900/50 text-green-400' : f.positive === false ? 'bg-red-900/50 text-red-400' : 'bg-yellow-900/50 text-yellow-400'}`}>
                          {f.score}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                            <span className={`font-semibold text-sm ${f.positive === true ? 'text-green-400' : f.positive === false ? 'text-red-400' : 'text-yellow-400'}`}>{f.label}</span>
                            <span className="text-dark-500 text-xs">{f.weight} weight</span>
                          </div>
                          <p className="text-dark-300 text-xs leading-relaxed">{f.detail}</p>
                          <div className="w-full bg-dark-600 rounded-full h-1.5 mt-2">
                            <div className={`h-1.5 rounded-full ${f.positive === true ? 'bg-green-500' : f.positive === false ? 'bg-red-500' : 'bg-yellow-500'}`}
                              style={{ width: `${(f.score/10)*100}%` }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 pt-3 border-t border-dark-600 text-xs text-dark-400">
                    Formula: Composite = 0.4×Growth + 0.2×Infrastructure + 0.2×Demand + 0.2×Stability
                  </div>
                </div>

                {/* Trend chart */}
                <div className="card border-dark-600">
                  <h3 className="font-bold text-white mb-1">Price Trend — Historical & Projected</h3>
                  <div className="grid grid-cols-3 gap-3 mb-4 text-xs">
                    {[
                      { label: 'Your Budget', val: `₹${result.budget}L` },
                      { label: 'Projected (${result.years}yr)', val: `₹${result.futurePrice}L` },
                      { label: 'Formula', val: `PV×(1+${result.growthRate}%)^${result.years}` }
                    ].map(s => (
                      <div key={s.label} className="bg-dark-700 rounded-xl p-2.5 border border-dark-600 text-center">
                        <p className="text-primary-300 font-bold">{s.val}</p>
                        <p className="text-dark-400 mt-0.5">{s.label}</p>
                      </div>
                    ))}
                  </div>
                  <ResponsiveContainer width="100%" height={260}>
                    <AreaChart data={result.trendData}>
                      <defs>
                        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#7c3aed" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                      <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#737373' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#737373' }} tickFormatter={v=>`₹${v}L`} />
                      <Tooltip content={<CustomTooltip />} />
                      <ReferenceLine x={currentYear} stroke="#7c3aed" strokeDasharray="4 4"
                        label={{ value: 'Now', position: 'top', fontSize: 10, fill: '#a78bfa' }} />
                      <Area type="monotone" dataKey="price" stroke="#7c3aed" strokeWidth={2.5} fill="url(#areaGrad)"
                        dot={(props) => {
                          const { cx, cy, payload } = props;
                          return <circle key={payload.year} cx={cx} cy={cy} r={4}
                            fill={payload.type==='predicted' ? '#f59e0b' : '#22c55e'} stroke="none" />;
                        }} />
                    </AreaChart>
                  </ResponsiveContainer>
                  <div className="flex gap-4 mt-2 text-xs text-dark-500">
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-green-500 inline-block"/>Historical (simulated)</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-yellow-400 inline-block"/>Predicted</span>
                  </div>
                </div>

                {/* Radar */}
                <div className="card border-dark-600">
                  <h3 className="font-bold text-white mb-4">Area Score Breakdown</h3>
                  <div className="grid md:grid-cols-2 gap-4 items-center">
                    <ResponsiveContainer width="100%" height={220}>
                      <RadarChart data={[
                        { subject: 'Growth', score: result.scores?.growth, fullMark: 10 },
                        { subject: 'Infra', score: result.scores?.infrastructure, fullMark: 10 },
                        { subject: 'Demand', score: result.scores?.demand, fullMark: 10 },
                        { subject: 'Stability', score: result.scores?.stability, fullMark: 10 },
                      ]}>
                        <PolarGrid stroke="#2a2a2a" />
                        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12, fill: '#a3a3a3' }} />
                        <PolarRadiusAxis angle={30} domain={[0,10]} tick={{ fontSize: 9, fill: '#737373' }} />
                        <Radar dataKey="score" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.35} />
                      </RadarChart>
                    </ResponsiveContainer>
                    <div className="space-y-3 text-sm">
                      {[
                        { l: 'Growth (40%)', v: result.scores?.growth },
                        { l: 'Infrastructure (20%)', v: result.scores?.infrastructure },
                        { l: 'Demand (20%)', v: result.scores?.demand },
                        { l: 'Stability (20%)', v: result.scores?.stability },
                      ].map(s => (
                        <div key={s.l}>
                          <div className="flex justify-between mb-1"><span className="text-dark-300">{s.l}</span><span className="font-semibold text-primary-300">{s.v}/10</span></div>
                          <div className="w-full bg-dark-600 rounded-full h-2">
                            <div className="bg-primary-500 h-2 rounded-full" style={{width:`${s.v*10}%`}} />
                          </div>
                        </div>
                      ))}
                      <div className="pt-2 border-t border-dark-600 flex justify-between font-bold">
                        <span className="text-white">Composite</span>
                        <span className="text-primary-300">{result.scores?.composite}/10</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Similar properties in budget */}
                {result.similarProperties?.length > 0 && (
                  <div className="card border-dark-600">
                    <h3 className="font-bold text-white mb-1">
                      {form.intent === 'buy' ? '🏘️ Similar Properties in Your Budget' : '📊 Comparable Properties in Market'}
                    </h3>
                    <p className="text-dark-400 text-xs mb-4">
                      Market range in {result.location}: ₹{result.marketSnapshot?.minPrice}L – ₹{result.marketSnapshot?.maxPrice}L &nbsp;|&nbsp; Avg: ₹{result.marketSnapshot?.avgPrice}L
                    </p>
                    <div className="space-y-2">
                      {result.similarProperties.map((p, i) => (
                        <div key={i} className="flex items-center justify-between bg-dark-700 rounded-xl px-4 py-3 border border-dark-600 text-sm">
                          <div>
                            <span className="text-white font-semibold">{p.bhk} BHK</span>
                            <span className="text-dark-400 ml-2">·</span>
                            <span className="text-dark-300 ml-2">{p.area?.toFixed(0)} sqft</span>
                            <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${p.status === 'Ready to move' ? 'bg-green-900/40 text-green-400' : 'bg-yellow-900/40 text-yellow-400'}`}>{p.status}</span>
                          </div>
                          <div className="text-right">
                            <p className="text-primary-300 font-bold">₹{p.price}L</p>
                            <p className="text-dark-500 text-xs">₹{p.pricePerSqft}/sqft</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Compare results */}
                {cmpResult && (
                  <div className="card border-dark-600">
                    <h3 className="font-bold text-white mb-4">Area Comparison</h3>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={cmpResult}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                        <XAxis dataKey="location" tick={{ fontSize: 11, fill: '#a3a3a3' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#a3a3a3' }} />
                        <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #404040', borderRadius: 12, color: '#fff' }} />
                        <Legend wrapperStyle={{ color: '#a3a3a3' }} />
                        <Bar dataKey="compositeScore" name="Score /10" fill="#7c3aed" radius={[4,4,0,0]} />
                        <Bar dataKey="growthRate" name="Growth %" fill="#f59e0b" radius={[4,4,0,0]} />
                      </BarChart>
                    </ResponsiveContainer>
                    <div className="grid md:grid-cols-2 gap-3 mt-4">
                      {cmpResult.map(r => {
                        const m = recMeta[r.recommendation] || recMeta.wait;
                        return (
                          <div key={r.location} className="bg-dark-700 rounded-xl p-4 border border-dark-600 text-sm">
                            <div className="font-bold text-white mb-2">{r.location}</div>
                            <div className="space-y-1 text-dark-300">
                              <div className="flex justify-between"><span>Future:</span><span className="text-white">₹{r.futurePrice}L</span></div>
                              <div className="flex justify-between"><span>Growth:</span><span className="text-white">{r.growthRate}% p.a.</span></div>
                              <div className="flex justify-between"><span>Score:</span><span className="text-white">{r.compositeScore}/10</span></div>
                              <div className="flex justify-between items-center"><span>Signal:</span>
                                <span className={`text-xs font-bold ${m.color}`}>{m.icon} {m.label}</span>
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
                <div className="text-6xl mb-4">🏘️</div>
                <h3 className="font-bold text-white text-lg mb-2">3 steps to your analysis</h3>
                <div className="text-dark-400 text-sm space-y-1">
                  <p>① Pick a Chennai area</p>
                  <p>② Tell us if you want to Buy or Sell</p>
                  <p>③ Enter your budget & investment horizon</p>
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
