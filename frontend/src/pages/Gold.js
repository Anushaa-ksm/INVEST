import React, { useState } from 'react';
import axios from 'axios';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, BarChart, Bar, Legend
} from 'recharts';
import Navbar from '../components/Navbar';

const recMeta = {
  buy:      { label: 'Good Time to Buy', color: 'text-green-400', bg: 'bg-green-900/20 border-green-700/40', icon: '📈' },
  wait:     { label: 'Wait / SIP Mode',  color: 'text-yellow-400', bg: 'bg-yellow-900/20 border-yellow-700/40', icon: '⏳' },
  avoid:    { label: 'Avoid for Now',    color: 'text-red-400',    bg: 'bg-red-900/20 border-red-700/40',      icon: '🚫' },
  hold:     { label: 'Hold — Strong Growth', color: 'text-blue-400', bg: 'bg-blue-900/20 border-blue-700/40', icon: '🛡️' },
  sell:     { label: 'Consider Selling', color: 'text-orange-400', bg: 'bg-orange-900/20 border-orange-700/40', icon: '💸' },
  sell_now: { label: 'Sell Now',         color: 'text-red-400',    bg: 'bg-red-900/20 border-red-700/40',      icon: '⚠️' },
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
      await axios.post('/api/portfolio/save', {
        type: 'gold',
        inputs: { intent: form.intent, goldType: form.goldType, budget: parseFloat(form.budget), years: parseInt(form.years) },
        predictedPrice: result.futureValue,
        growthRate: result.cagr,
        recommendation: result.recommendation,
        investmentStatus: 'analyzed'
      });
      setSaved(true);
    } catch { alert('Failed to save'); } finally { setSaving(false); }
  };

  const reset = () => { setStep(0); setResult(null); setForm({ intent:'', goldType:'', budget:'', years:'5' }); setSaved(false); setError(''); };

  const currentYear = new Date().getFullYear();
  const rec = result ? recMeta[result.recommendation] : null;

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
                {/* Verdict */}
                <div className={`rounded-2xl border p-5 ${rec?.bg}`}>
                  <div className="flex items-start justify-between flex-wrap gap-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-2xl">{rec?.icon}</span>
                        <span className={`text-xl font-bold ${rec?.color}`}>{rec?.label}</span>
                      </div>
                      <p className="text-white font-semibold text-sm">
                        {goldTypeLabels[result.goldType]} — {form.intent === 'buy' ? 'Buy Analysis' : 'Sell Analysis'}
                      </p>
                    </div>
                    <div className="text-right text-sm">
                      <p className="text-dark-400">CAGR</p>
                      <p className="text-white font-bold text-lg">{result.cagr}% p.a.</p>
                    </div>
                  </div>
                  <p className="text-dark-200 text-sm leading-relaxed">{result.recommendationReason}</p>
                  <button onClick={handleSave} disabled={saving || saved}
                    className={`mt-3 text-sm py-2 px-4 rounded-xl font-semibold transition-all ${saved ? 'bg-dark-600 text-dark-400 cursor-not-allowed' : 'bg-yellow-600 hover:bg-yellow-500 text-white shadow-md'}`}>
                    {saved ? '✅ Saved to Portfolio' : saving ? 'Saving...' : '💾 Save to Portfolio'}
                  </button>
                </div>

                {/* Summary stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: form.intent==='buy' ? 'Future Value' : 'Proj. Value', value: `₹${result.futureValue?.toLocaleString()}`, sub: `in ${result.years} yrs` },
                    { label: 'Total Gain', value: `+${result.gainPct}%`, sub: `₹${result.totalGain?.toLocaleString()}` },
                    { label: 'Dataset Ref Price', value: `₹${result.latestDatasetPrice}/g`, sub: 'latest yearly avg' },
                    { label: form.intent==='buy' ? 'Can Buy ≈' : 'Gold Held ≈', value: `${result.gramsCanBuy}g`, sub: 'at dataset ref price' }
                  ].map((s,i) => (
                    <div key={i} className="rounded-2xl border border-yellow-800/30 bg-yellow-900/10 text-center p-4">
                      <div className="text-lg font-bold text-yellow-400">{s.value}</div>
                      <div className="text-xs font-medium text-white mt-1">{s.label}</div>
                      <div className="text-xs text-dark-500">{s.sub}</div>
                    </div>
                  ))}
                </div>

                {/* Trend chart */}
                <div className="card border-dark-600">
                  <h3 className="font-bold text-white mb-1">Gold Price Trend (₹/gram) — Historical & Projected</h3>
                  <p className="text-dark-500 text-xs mb-4">Historical data from dataset (2012–2023) scaled to current reference. Yellow = predicted.</p>
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={result.trendData}>
                      <defs>
                        <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35}/>
                          <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                      <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#737373' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#737373' }} tickFormatter={v=>`₹${(v/1000).toFixed(0)}k`} />
                      <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #404040', borderRadius: 12, color: '#fff' }}
                        formatter={v => [`₹${Math.round(v)}/g`]} />
                      <ReferenceLine x={currentYear} stroke="#f59e0b" strokeDasharray="4 4"
                        label={{ value: 'Now', position: 'top', fontSize: 10, fill: '#fbbf24' }} />
                      <Area type="monotone" dataKey="price" stroke="#f59e0b" strokeWidth={2.5} fill="url(#goldGrad)"
                        dot={(props) => {
                          const { cx, cy, payload } = props;
                          return <circle key={payload.year} cx={cx} cy={cy} r={4}
                            fill={payload.type==='predicted' ? '#22c55e' : '#f59e0b'} stroke="none" />;
                        }} />
                    </AreaChart>
                  </ResponsiveContainer>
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
