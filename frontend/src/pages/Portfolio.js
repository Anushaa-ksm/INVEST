import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import RecommendationBadge from '../components/RecommendationBadge';
import { Link } from 'react-router-dom';

// Next investment suggestions based on what user already has
const NextSuggestions = ({ investments }) => {
  const hasRealEstate = investments.some(i => i.type === 'real_estate');
  const hasGold = investments.some(i => i.type === 'gold');
  const hasInvested = investments.some(i => i.investmentStatus === 'invested');
  const buySignals = investments.filter(i => i.recommendation === 'buy').length;
  const totalInvested = investments.filter(i => i.investmentStatus === 'invested').length;

  const suggestions = [];

  if (!hasGold) {
    suggestions.push({
      icon: '🥇', title: 'Diversify with Gold',
      desc: 'You haven\'t analysed gold yet. Gold acts as a hedge against inflation and real estate downturns. Consider allocating 20–30% of your portfolio to gold.',
      action: 'Analyse Gold', link: '/gold', color: 'border-yellow-800/40 bg-yellow-900/10'
    });
  }
  if (!hasRealEstate) {
    suggestions.push({
      icon: '🏠', title: 'Explore Real Estate',
      desc: 'Real estate offers stable long-term appreciation. Chennai property data shows 7–12% annual growth in select areas.',
      action: 'Analyse Real Estate', link: '/real-estate', color: 'border-primary-800/40 bg-primary-900/10'
    });
  }
  if (hasRealEstate && hasGold && !hasInvested) {
    suggestions.push({
      icon: '✅', title: 'Mark Your Investments',
      desc: 'You have analyses but haven\'t marked any as "Invested". Track real capital by clicking "Mark as Invested" on the ones you\'ve actually put money into.',
      action: null, link: null, color: 'border-green-800/40 bg-green-900/10'
    });
  }
  if (buySignals >= 2 && totalInvested === 0) {
    suggestions.push({
      icon: '🚀', title: `${buySignals} Buy Signals Detected`,
      desc: `You have ${buySignals} investments with a BUY recommendation but none marked as invested. Consider converting your analyses into real investments.`,
      action: null, link: null, color: 'border-blue-800/40 bg-blue-900/10'
    });
  }
  if (investments.length >= 3 && totalInvested >= 2) {
    suggestions.push({
      icon: '🎯', title: 'Review Investment Strategies',
      desc: 'With multiple investments active, it\'s a good time to review which strategy (Conservative / Balanced / Aggressive) best fits your current portfolio.',
      action: 'View Strategies', link: '/strategies', color: 'border-purple-800/40 bg-purple-900/10'
    });
  }
  if (investments.length === 0) {
    suggestions.push({
      icon: '🌱', title: 'Start Your First Analysis',
      desc: 'Begin with either real estate or gold. Run a prediction, save it, and mark it as invested if you deploy capital.',
      action: 'Analyse Real Estate', link: '/real-estate', color: 'border-primary-800/40 bg-primary-900/10'
    });
    suggestions.push({
      icon: '🥇', title: 'Or Try Gold Analysis',
      desc: 'Gold is a great first investment for beginners — low barrier to entry, high liquidity, and stable long-term returns.',
      action: 'Analyse Gold', link: '/gold', color: 'border-yellow-800/40 bg-yellow-900/10'
    });
  }

  if (suggestions.length === 0) return null;

  return (
    <div className="mt-8">
      <h2 className="text-sm font-semibold text-dark-300 uppercase tracking-widest mb-4">💡 What to do next</h2>
      <div className="grid md:grid-cols-2 gap-4">
        {suggestions.map((s, i) => (
          <div key={i} className={`rounded-2xl border p-5 ${s.color}`}>
            <div className="flex items-start gap-3">
              <span className="text-2xl flex-shrink-0">{s.icon}</span>
              <div>
                <h3 className="font-bold text-white mb-1">{s.title}</h3>
                <p className="text-dark-300 text-sm leading-relaxed mb-3">{s.desc}</p>
                {s.action && s.link && (
                  <Link to={s.link} className="btn-primary text-xs py-1.5 px-4 inline-block">{s.action} →</Link>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Investment card with status toggle
const InvestmentCard = ({ inv, onDelete, onStatusChange }) => {
  const [toggling, setToggling] = useState(false);
  const [showInvNumInput, setShowInvNumInput] = useState(false);
  const [invNum, setInvNum] = useState(inv.investmentNumber || '');

  const handleToggle = async (newStatus) => {
    if (newStatus === 'invested') { setShowInvNumInput(true); return; }
    setToggling(true);
    try {
      await axios.patch(`/api/portfolio/${inv._id}/status`, { investmentStatus: newStatus });
      onStatusChange(inv._id, newStatus, inv.investmentNumber);
    } catch { alert('Failed to update status'); }
    finally { setToggling(false); }
  };

  const handleConfirmInvested = async () => {
    setToggling(true);
    try {
      await axios.patch(`/api/portfolio/${inv._id}/status`, { investmentStatus: 'invested', investmentNumber: invNum });
      onStatusChange(inv._id, 'invested', invNum);
      setShowInvNumInput(false);
    } catch { alert('Failed to update'); }
    finally { setToggling(false); }
  };

  const gainPct = inv.inputs?.currentPrice && inv.predictedPrice
    ? (((inv.predictedPrice - inv.inputs.currentPrice) / inv.inputs.currentPrice) * 100).toFixed(1)
    : null;

  return (
    <div className={`rounded-2xl border p-5 transition-all ${inv.investmentStatus === 'invested' ? 'border-primary-700/40 bg-primary-950/30' : 'border-dark-600 bg-dark-800'}`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{inv.type === 'real_estate' ? '🏠' : '🥇'}</span>
          <div>
            <div className="font-bold text-white capitalize text-sm">{inv.type === 'real_estate' ? 'Real Estate' : 'Gold Investment'}</div>
            <div className="text-xs text-dark-400">{new Date(inv.savedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <RecommendationBadge recommendation={inv.recommendation} showMessage={false} />
          <span className={inv.investmentStatus === 'invested' ? 'badge-invested text-xs' : 'badge-analyzed text-xs'}>
            {inv.investmentStatus === 'invested' ? '✅ Invested' : '🔍 Analyzed'}
          </span>
        </div>
      </div>

      {/* Details */}
      <div className="bg-dark-700/60 rounded-xl p-3 mb-3 text-sm space-y-1.5 border border-dark-600">
        {inv.type === 'real_estate' ? (
          <>
            <div className="flex justify-between"><span className="text-dark-400">Location</span><span className="font-medium text-white">{inv.inputs?.location}</span></div>
            <div className="flex justify-between"><span className="text-dark-400">Current Price</span><span className="font-medium text-white">₹{inv.inputs?.currentPrice}L</span></div>
            <div className="flex justify-between"><span className="text-dark-400">Predicted ({inv.inputs?.years}yr)</span><span className="font-semibold text-primary-300">₹{inv.predictedPrice?.toFixed(1)}L</span></div>
            {inv.growthRate && <div className="flex justify-between"><span className="text-dark-400">Growth</span><span className="text-white">{inv.growthRate}% p.a.</span></div>}
            {inv.score && <div className="flex justify-between"><span className="text-dark-400">Area Score</span><span className="text-white">{inv.score}/10</span></div>}
          </>
        ) : (
          <>
            <div className="flex justify-between"><span className="text-dark-400">Type</span><span className="font-medium text-white capitalize">{inv.inputs?.goldType === 'digital' ? 'Digital Gold' : `${inv.inputs?.goldType} Physical`}</span></div>
            <div className="flex justify-between"><span className="text-dark-400">Current</span><span className="font-medium text-white">₹{inv.inputs?.currentPrice}/g</span></div>
            <div className="flex justify-between"><span className="text-dark-400">Predicted ({inv.inputs?.years}yr)</span><span className="font-semibold text-yellow-400">₹{inv.predictedPrice?.toFixed(0)}/g</span></div>
            {inv.growthRate && <div className="flex justify-between"><span className="text-dark-400">CAGR</span><span className="text-white">{inv.growthRate}% p.a.</span></div>}
          </>
        )}
        {inv.investmentStatus === 'invested' && inv.investmentNumber && (
          <div className="flex justify-between pt-1 border-t border-dark-600">
            <span className="text-dark-400">Inv. No.</span>
            <span className="text-primary-300 font-mono text-xs">{inv.investmentNumber}</span>
          </div>
        )}
      </div>

      {/* Gain */}
      {gainPct && (
        <div className={`flex items-center justify-between text-sm rounded-xl px-3 py-2 mb-3 ${parseFloat(gainPct) >= 0 ? 'bg-green-900/20 border border-green-800/30' : 'bg-red-900/20 border border-red-800/30'}`}>
          <span className="text-dark-300">Expected Gain</span>
          <span className={`font-bold ${parseFloat(gainPct) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {parseFloat(gainPct) >= 0 ? '+' : ''}{gainPct}%
          </span>
        </div>
      )}

      {/* Investment number input */}
      {showInvNumInput && (
        <div className="mb-3 p-3 bg-primary-900/20 border border-primary-800/30 rounded-xl">
          <p className="text-xs text-primary-300 mb-2 font-medium">Enter investment reference number (optional)</p>
          <input
            type="text"
            placeholder="e.g. TXN-2024-001 or leave blank"
            value={invNum}
            onChange={e => setInvNum(e.target.value)}
            className="input-field text-sm py-2 mb-2"
          />
          <div className="flex gap-2">
            <button onClick={handleConfirmInvested} disabled={toggling}
              className="btn-primary text-xs py-1.5 px-3 flex-1">
              {toggling ? 'Saving...' : '✅ Confirm Invested'}
            </button>
            <button onClick={() => setShowInvNumInput(false)} className="btn-secondary text-xs py-1.5 px-3">Cancel</button>
          </div>
        </div>
      )}

      {/* Status toggle */}
      {!showInvNumInput && (
        <div className="flex gap-2 mb-2">
          {inv.investmentStatus === 'analyzed' ? (
            <button onClick={() => handleToggle('invested')} disabled={toggling}
              className="flex-1 bg-primary-700 hover:bg-primary-600 text-white text-xs font-semibold py-2 rounded-xl transition-all">
              {toggling ? '...' : '✅ Mark as Invested'}
            </button>
          ) : (
            <button onClick={() => handleToggle('analyzed')} disabled={toggling}
              className="flex-1 bg-dark-600 hover:bg-dark-500 text-dark-200 text-xs font-semibold py-2 rounded-xl transition-all border border-dark-500">
              {toggling ? '...' : '🔍 Revert to Analyzed'}
            </button>
          )}
        </div>
      )}

      <button onClick={() => onDelete(inv._id)}
        className="w-full text-red-500 hover:text-red-400 hover:bg-red-900/20 text-xs font-medium py-1.5 rounded-xl transition-all border border-transparent hover:border-red-800/30">
        🗑️ Remove
      </button>
    </div>
  );
};

const Portfolio = () => {
  const [investments, setInvestments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [filter, setFilter] = useState('all');

  const fetchInvestments = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/portfolio/get');
      setInvestments(res.data.investments || []);
    } catch { setInvestments([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchInvestments(); }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this from your portfolio?')) return;
    setDeleting(id);
    try {
      await axios.delete(`/api/portfolio/${id}`);
      setInvestments(prev => prev.filter(i => i._id !== id));
    } catch { alert('Failed to delete'); }
    finally { setDeleting(null); }
  };

  const handleStatusChange = (id, newStatus, invNum) => {
    setInvestments(prev => prev.map(i => i._id === id ? { ...i, investmentStatus: newStatus, investmentNumber: invNum } : i));
  };

  const filtered = filter === 'all' ? investments
    : filter === 'invested' ? investments.filter(i => i.investmentStatus === 'invested')
    : filter === 'analyzed' ? investments.filter(i => i.investmentStatus === 'analyzed')
    : investments.filter(i => i.type === filter);

  const investedCount = investments.filter(i => i.investmentStatus === 'invested').length;
  const analyzedCount = investments.filter(i => i.investmentStatus === 'analyzed').length;
  const buyCount = investments.filter(i => i.recommendation === 'buy').length;

  return (
    <div className="min-h-screen bg-dark-900">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-3xl font-bold text-white flex items-center gap-2">💼 My Portfolio</h1>
            <p className="text-dark-300 mt-1">Track your analyses and real investments</p>
          </div>
          <div className="flex gap-2">
            <Link to="/real-estate" className="btn-primary text-sm py-2 px-4">+ Real Estate</Link>
            <Link to="/gold" className="btn-secondary text-sm py-2 px-4">+ Gold</Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Total Saved', value: investments.length, icon: '📊', color: 'text-white' },
            { label: 'Invested', value: investedCount, icon: '✅', color: 'text-primary-300' },
            { label: 'Analyzed Only', value: analyzedCount, icon: '🔍', color: 'text-dark-200' },
            { label: 'Buy Signals', value: buyCount, icon: '📈', color: 'text-green-400' },
          ].map(s => (
            <div key={s.label} className="card border-dark-600 p-4 text-center">
              <div className="text-xl mb-1">{s.icon}</div>
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-dark-400 mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Filter */}
        <div className="flex flex-wrap gap-2 mb-5">
          {[
            { val: 'all', label: 'All' },
            { val: 'invested', label: '✅ Invested' },
            { val: 'analyzed', label: '🔍 Analyzed' },
            { val: 'real_estate', label: '🏠 Real Estate' },
            { val: 'gold', label: '🥇 Gold' },
          ].map(f => (
            <button key={f.val} onClick={() => setFilter(f.val)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${filter === f.val ? 'bg-primary-600 text-white' : 'bg-dark-700 text-dark-300 border border-dark-600 hover:bg-dark-600'}`}>
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="card py-16 text-center border-dark-600">
            <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-dark-400 mt-3">Loading portfolio...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="card py-16 text-center border-dark-600">
            <div className="text-5xl mb-4">💼</div>
            <h3 className="font-bold text-white text-lg mb-2">
              {filter === 'all' ? 'No investments saved yet' : `No ${filter.replace('_', ' ')} entries`}
            </h3>
            <p className="text-dark-400 text-sm mb-6">
              {filter === 'all' ? 'Run a prediction and save it to see your portfolio here.' : 'Try a different filter.'}
            </p>
            {filter === 'all' && (
              <div className="flex gap-3 justify-center">
                <Link to="/real-estate" className="btn-primary text-sm">Analyse Real Estate</Link>
                <Link to="/gold" className="btn-secondary text-sm">Analyse Gold</Link>
              </div>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {filtered.map(inv => (
              <InvestmentCard
                key={inv._id}
                inv={inv}
                onDelete={handleDelete}
                onStatusChange={handleStatusChange}
              />
            ))}
          </div>
        )}

        {/* What to do next */}
        <NextSuggestions investments={investments} />
      </div>
    </div>
  );
};

export default Portfolio;
