import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

const ModuleCard = ({ icon, title, desc, to, gradient }) => (
  <Link to={to} className={`rounded-2xl border border-dark-600 p-6 hover:shadow-xl transition-all hover:scale-[1.02] group bg-gradient-to-br ${gradient} hover:border-primary-700/50`}>
    <div className="text-4xl mb-3">{icon}</div>
    <h3 className="font-bold text-white text-lg mb-1 group-hover:text-primary-300 transition-colors">{title}</h3>
    <p className="text-dark-300 text-sm leading-relaxed">{desc}</p>
    <div className="mt-4 text-primary-400 text-sm font-semibold flex items-center gap-1">
      Explore <span className="group-hover:translate-x-1 transition-transform inline-block">→</span>
    </div>
  </Link>
);

const Dashboard = () => {
  const { user } = useAuth();
  const [portfolioStats, setPortfolioStats] = useState({ count: 0, invested: 0, analyzed: 0 });

  useEffect(() => {
    axios.get('/api/portfolio/get').then(res => {
      const investments = res.data.investments || [];
      setPortfolioStats({
        count: investments.length,
        invested: investments.filter(i => i.investmentStatus === 'invested').length,
        analyzed: investments.filter(i => i.investmentStatus === 'analyzed').length,
      });
    }).catch(() => {});
  }, []);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="min-h-screen bg-dark-900">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero header */}
        <div className="mb-8 card-purple">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-primary-400 text-sm font-medium mb-1">InvestWise Dashboard</p>
              <h1 className="font-display text-3xl font-bold text-white">
                {greeting()}, <span className="text-primary-300">{user?.name?.split(' ')[0]}</span> 👋
              </h1>
              <p className="text-dark-300 mt-1">Your investment command centre. What would you like to analyse?</p>
            </div>
            <div className="flex gap-3">
              <Link to="/real-estate" className="btn-primary text-sm py-2 px-4">+ Analyse</Link>
              <Link to="/portfolio" className="btn-secondary text-sm py-2 px-4">Portfolio</Link>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { icon: '💼', label: 'Total Saved', value: portfolioStats.count },
            { icon: '✅', label: 'Invested', value: portfolioStats.invested },
            { icon: '🔍', label: 'Analyzed Only', value: portfolioStats.analyzed },
            { icon: '📊', label: 'Data Points', value: '4,500+' },
          ].map(s => (
            <div key={s.label} className="card flex items-center gap-3">
              <div className="w-11 h-11 bg-primary-900/50 rounded-xl flex items-center justify-center text-xl flex-shrink-0 border border-primary-800/30">{s.icon}</div>
              <div>
                <div className="text-xl font-bold text-white">{s.value}</div>
                <div className="text-xs text-dark-300">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Modules */}
        <h2 className="text-sm font-semibold text-dark-300 uppercase tracking-widest mb-4">Investment Modules</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <ModuleCard icon="🏠" title="Real Estate" desc="Predict future land prices using Chennai location data." to="/real-estate" gradient="from-dark-800 to-primary-950" />
          <ModuleCard icon="🥇" title="Gold Investment" desc="Analyse physical vs digital gold with 10+ year history." to="/gold" gradient="from-dark-800 to-yellow-950" />
          <ModuleCard icon="🎯" title="Strategies" desc="Conservative, balanced, and aggressive investment plans." to="/strategies" gradient="from-dark-800 to-blue-950" />
          <ModuleCard icon="💼" title="My Portfolio" desc="View saved predictions with investment/analysis status." to="/portfolio" gradient="from-dark-800 to-primary-950" />
        </div>

        {/* Tips */}
        <div className="card border-primary-800/30 bg-gradient-to-r from-primary-950/60 to-dark-800">
          <h3 className="font-bold text-white mb-3 flex items-center gap-2"><span>💡</span> Investment Insights</h3>
          <ul className="space-y-2 text-sm text-dark-200">
            <li className="flex gap-2"><span className="text-primary-400 font-bold">→</span> Areas with growth ≥ 8% are strong Buy candidates for 5–10 year horizons.</li>
            <li className="flex gap-2"><span className="text-primary-400 font-bold">→</span> Diversify across real estate and gold to balance risk and liquidity.</li>
            <li className="flex gap-2"><span className="text-primary-400 font-bold">→</span> Digital gold offers instant exit — ideal for short-term investors.</li>
            <li className="flex gap-2"><span className="text-primary-400 font-bold">→</span> Mark investments as "Invested" in your portfolio to track real capital deployed.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
