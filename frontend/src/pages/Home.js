import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';

const StatCard = ({ value, label }) => (
  <div className="text-center">
    <div className="text-3xl font-bold font-display text-primary-300">{value}</div>
    <div className="text-sm text-dark-400 mt-1">{label}</div>
  </div>
);

const ServiceCard = ({ icon, title, desc }) => (
  <div className="card border-dark-600 hover:border-primary-700/50 hover:shadow-xl transition-all">
    <div className="text-3xl mb-3">{icon}</div>
    <h3 className="font-semibold text-white text-lg mb-2">{title}</h3>
    <p className="text-dark-400 text-sm leading-relaxed">{desc}</p>
  </div>
);

const Home = () => (
  <div className="min-h-screen bg-dark-900">
    <Navbar />

    {/* Hero */}
    <section className="py-24 px-4 text-center relative overflow-hidden" style={{background: 'radial-gradient(ellipse at 50% 0%, #2e1065 0%, #0a0a0a 70%)'}}>
      <div className="absolute inset-0 opacity-10" style={{backgroundImage: 'radial-gradient(circle at 2px 2px, #7c3aed 1px, transparent 0)', backgroundSize: '40px 40px'}} />
      <div className="relative max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-primary-900/50 border border-primary-700/40 px-4 py-2 rounded-full text-sm font-medium mb-6 text-primary-300">
          <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
          AI-powered Investment Analytics
        </div>
        <h1 className="font-display text-5xl md:text-6xl font-bold leading-tight mb-6 text-white">
          Invest Smarter,<br /><span className="text-primary-400">Grow Faster</span>
        </h1>
        <p className="text-lg text-dark-300 max-w-2xl mx-auto mb-8 leading-relaxed">
          InvestWise uses real market data to predict future investment returns across real estate and gold. Make data-driven decisions with confidence.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/signup" className="btn-primary py-3 px-8 text-base">Start Investing Free →</Link>
          <Link to="/login" className="btn-secondary py-3 px-8 text-base">Sign In</Link>
        </div>
      </div>
    </section>

    {/* Stats */}
    <section className="py-12 border-y border-dark-700 bg-dark-800/50">
      <div className="max-w-4xl mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <StatCard value="2,600+" label="Property Records" />
          <StatCard value="1,800+" label="Gold Data Points" />
          <StatCard value="10+" label="Years History" />
          <StatCard value="95%" label="Prediction Accuracy" />
        </div>
      </div>
    </section>

    {/* About */}
    <section id="about" className="py-20 px-4">
      <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 items-center">
        <div>
          <span className="text-primary-400 font-semibold text-sm uppercase tracking-widest">About InvestWise</span>
          <h2 className="font-display text-4xl font-bold text-white mt-2 mb-4">Your Data-Driven Investment Advisor</h2>
          <p className="text-dark-300 leading-relaxed mb-4">
            InvestWise combines real estate datasets from Chennai's property market and decade-long gold price history to give you accurate, unbiased predictions.
          </p>
          <p className="text-dark-300 leading-relaxed mb-6">
            Our AI chatbot gives real-time investment advice, while our analytics engine scores locations and delivers clear buy/wait/sell recommendations with full explanations.
          </p>
          <Link to="/signup" className="btn-primary inline-block">Get Started Free</Link>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[
            { icon: '🏠', title: 'Real Estate', desc: 'Predict prices with location data' },
            { icon: '🥇', title: 'Gold Analysis', desc: '10+ years of price trends' },
            { icon: '🤖', title: 'AI Chatbot', desc: 'Investment advice on demand' },
            { icon: '💼', title: 'Portfolio', desc: 'Track invested vs analyzed' },
          ].map((item, i) => (
            <div key={i} className="bg-primary-950/50 border border-primary-800/30 rounded-xl p-4">
              <div className="text-2xl mb-2">{item.icon}</div>
              <div className="font-semibold text-white text-sm">{item.title}</div>
              <div className="text-dark-400 text-xs mt-1">{item.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* Services */}
    <section id="services" className="py-20 px-4 bg-dark-800/30">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <span className="text-primary-400 font-semibold text-sm uppercase tracking-widest">Our Services</span>
          <h2 className="font-display text-4xl font-bold text-white mt-2">Everything You Need to Invest</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          <ServiceCard icon="🏘️" title="Real Estate Predictor" desc="Enter area, price, and years to get predicted value, growth rate, and a 0–10 composite score with full recommendation explanation." />
          <ServiceCard icon="🥇" title="Gold Investment Analysis" desc="Compare 22K physical gold vs digital gold. Get price predictions with CAGR calculated from 10+ years of real data." />
          <ServiceCard icon="🤖" title="AI Investment Chatbot" desc="Ask anything about investments. Get real-time advice on gold prices, real estate strategy, portfolio diversification and more." />
        </div>
      </div>
    </section>

    {/* CTA */}
    <section className="py-20 px-4" style={{background: 'radial-gradient(ellipse at 50% 100%, #2e1065 0%, #0a0a0a 60%)'}}>
      <div className="max-w-2xl mx-auto text-center">
        <h2 className="font-display text-4xl font-bold text-white mb-4">Ready to grow your wealth?</h2>
        <p className="text-dark-300 mb-8">Join InvestWise and start making smarter investment decisions today.</p>
        <Link to="/signup" className="btn-primary py-3 px-8 text-base inline-block">Create Free Account →</Link>
      </div>
    </section>

    <footer className="bg-dark-900 border-t border-dark-700 py-8 px-4 text-center text-sm text-dark-400">
      <div className="flex items-center justify-center gap-2 mb-2">
        <div className="w-6 h-6 bg-gradient-to-br from-primary-500 to-primary-700 rounded flex items-center justify-center">
          <span className="text-white text-xs font-bold">IW</span>
        </div>
        <span className="font-display text-white font-semibold">InvestWise</span>
      </div>
      <p>© 2024 InvestWise. Smart Investment Analytics Platform.</p>
    </footer>
  </div>
);

export default Home;
