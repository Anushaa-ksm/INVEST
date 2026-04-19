import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const strategies = [
  {
    id: 'conservative', title: 'Conservative', subtitle: 'Capital Preservation', icon: '🛡️',
    borderColor: 'border-blue-700/40', activeBg: 'bg-blue-900/20', badgeCls: 'bg-blue-900/50 text-blue-300 border border-blue-700/30',
    returnRange: '6–9%', risk: 'Low', riskColor: 'text-green-400', horizon: '5–10 years', minInvestment: '₹2L+',
    allocation: [{ asset: 'Physical Gold', pct: 40 }, { asset: 'Real Estate (Tier 2)', pct: 35 }, { asset: 'Savings/FD', pct: 25 }],
    description: 'Prioritises safety of capital over high returns. Ideal for retirees or risk-averse investors who want steady, predictable growth.',
    tips: ['Focus on established residential areas with stable demand', 'Allocate 40% to gold as inflation hedge', 'Reinvest returns annually for compounding', 'Avoid speculative or under-construction properties']
  },
  {
    id: 'balanced', title: 'Balanced', subtitle: 'Growth + Safety', icon: '⚖️',
    borderColor: 'border-primary-700/40', activeBg: 'bg-primary-900/20', badgeCls: 'bg-primary-900/50 text-primary-300 border border-primary-700/30',
    returnRange: '10–14%', risk: 'Medium', riskColor: 'text-yellow-400', horizon: '3–7 years', minInvestment: '₹5L+',
    allocation: [{ asset: 'Real Estate (Metro)', pct: 45 }, { asset: 'Digital Gold', pct: 30 }, { asset: 'Physical Gold', pct: 15 }, { asset: 'Liquid Funds', pct: 10 }],
    description: 'The most popular strategy. Balances growth potential with manageable risk. Suitable for working professionals with a 5–7 year horizon.',
    tips: ['Target metro Chennai areas with composite score ≥ 7', 'Mix digital and physical gold for flexibility', 'Review and rebalance portfolio every 12 months', 'Keep 10% liquid for opportunistic investments']
  },
  {
    id: 'aggressive', title: 'Aggressive', subtitle: 'Maximum Growth', icon: '🚀',
    borderColor: 'border-orange-700/40', activeBg: 'bg-orange-900/20', badgeCls: 'bg-orange-900/50 text-orange-300 border border-orange-700/30',
    returnRange: '15%+', risk: 'High', riskColor: 'text-red-400', horizon: '1–3 years', minInvestment: '₹10L+',
    allocation: [{ asset: 'Real Estate (High Growth)', pct: 60 }, { asset: 'Digital Gold', pct: 30 }, { asset: 'Cash', pct: 10 }],
    description: 'For investors with high risk tolerance seeking maximum returns. Focuses on high-growth real estate areas and liquid gold investments.',
    tips: ['Target areas with growth ≥ 12% and score ≥ 8/10', 'Prefer under-construction properties for capital gains', 'Use digital gold for quick exit opportunities', 'Set strict exit targets and stick to them']
  }
];

const chartData = [
  { year: '1yr', conservative: 7, balanced: 12, aggressive: 18 },
  { year: '3yr', conservative: 22, balanced: 40, aggressive: 65 },
  { year: '5yr', conservative: 40, balanced: 76, aggressive: 120 },
  { year: '10yr', conservative: 97, balanced: 200, aggressive: 340 },
];

const Strategies = () => {
  const [active, setActive] = useState('balanced');
  const selected = strategies.find(s => s.id === active);

  return (
    <div className="min-h-screen bg-dark-900">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold text-white flex items-center gap-2">🎯 Investment Strategies</h1>
          <p className="text-dark-300 mt-1">Proven frameworks for every risk appetite</p>
        </div>

        <div className="grid md:grid-cols-3 gap-4 mb-8">
          {strategies.map(s => (
            <button key={s.id} onClick={() => setActive(s.id)}
              className={`card text-left transition-all hover:shadow-xl border-2 ${active === s.id ? s.borderColor + ' ' + s.activeBg : 'border-dark-600 hover:border-dark-500'}`}>
              <div className="flex items-start justify-between mb-2">
                <span className="text-3xl">{s.icon}</span>
                <span className={`text-xs font-semibold px-2 py-1 rounded-full ${s.badgeCls}`}>{s.risk} Risk</span>
              </div>
              <h3 className="font-bold text-white text-lg">{s.title}</h3>
              <p className="text-dark-400 text-sm">{s.subtitle}</p>
              <div className="mt-3 pt-3 border-t border-dark-600 grid grid-cols-2 gap-2 text-xs">
                <div><span className="text-dark-400">Return:</span> <span className="font-semibold text-primary-300">{s.returnRange}</span></div>
                <div><span className="text-dark-400">Horizon:</span> <span className="font-semibold text-white">{s.horizon}</span></div>
              </div>
            </button>
          ))}
        </div>

        {selected && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="space-y-5">
              <div className="card border-dark-600">
                <h2 className="font-bold text-white mb-1 flex items-center gap-2 text-base">
                  <span>{selected.icon}</span> {selected.title} Strategy
                  <span className={`text-xs px-2 py-0.5 rounded-full ml-1 ${selected.badgeCls}`}>{selected.risk} Risk</span>
                </h2>
                <p className="text-dark-300 text-sm leading-relaxed mb-4">{selected.description}</p>
                <div className="grid grid-cols-3 gap-3 text-center">
                  {[
                    { label: 'Return', val: selected.returnRange, color: 'text-primary-300' },
                    { label: 'Horizon', val: selected.horizon, color: 'text-white' },
                    { label: 'Min. Investment', val: selected.minInvestment, color: 'text-yellow-400' },
                  ].map(item => (
                    <div key={item.label} className="bg-dark-700 rounded-xl p-3 border border-dark-600">
                      <div className={`font-bold text-sm ${item.color}`}>{item.val}</div>
                      <div className="text-xs text-dark-400 mt-0.5">{item.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card border-dark-600">
                <h3 className="font-bold text-white mb-4">Asset Allocation</h3>
                <div className="space-y-3">
                  {selected.allocation.map(a => (
                    <div key={a.asset}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-dark-300">{a.asset}</span>
                        <span className="font-semibold text-white">{a.pct}%</span>
                      </div>
                      <div className="w-full bg-dark-600 rounded-full h-2.5">
                        <div className="bg-primary-500 h-2.5 rounded-full" style={{ width: `${a.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card border-dark-600">
                <h3 className="font-bold text-white mb-3">💡 Expert Tips</h3>
                <ul className="space-y-2">
                  {selected.tips.map((tip, i) => (
                    <li key={i} className="flex gap-2 text-sm text-dark-300">
                      <span className="text-primary-400 font-bold flex-shrink-0">→</span>{tip}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-5">
              <div className="card border-dark-600">
                <h3 className="font-bold text-white mb-1">Projected Returns (% on ₹10L)</h3>
                <p className="text-xs text-dark-400 mb-4">Illustrative returns across all strategies</p>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                    <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#a3a3a3' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#a3a3a3' }} tickFormatter={v => `${v}%`} />
                    <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #404040', borderRadius: 12, color: '#fff' }} formatter={(v, n) => [`${v}%`, n]} />
                    <Legend wrapperStyle={{ color: '#a3a3a3' }} />
                    <Bar dataKey="conservative" name="Conservative" fill="#60a5fa" radius={[4,4,0,0]} />
                    <Bar dataKey="balanced" name="Balanced" fill="#7c3aed" radius={[4,4,0,0]} />
                    <Bar dataKey="aggressive" name="Aggressive" fill="#f97316" radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="rounded-2xl border border-yellow-800/30 bg-yellow-900/10 p-5">
                <h3 className="font-bold text-yellow-300 mb-2 text-sm">⚠️ Disclaimer</h3>
                <p className="text-yellow-200/70 text-xs leading-relaxed">
                  All projections are based on historical data and rule-based models. Past performance does not guarantee future results. Please consult a SEBI-registered financial advisor before making significant investment decisions.
                </p>
              </div>

              <div className="card-purple">
                <h3 className="font-bold text-white text-lg mb-2">Ready to invest?</h3>
                <p className="text-primary-300 text-sm mb-4">Use our tools to find properties and gold aligned with your {selected.title} strategy.</p>
                <div className="flex gap-3">
                  <Link to="/real-estate" className="btn-primary text-sm py-2 px-4">Real Estate →</Link>
                  <Link to="/gold" className="btn-secondary text-sm py-2 px-4">Gold →</Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Strategies;
