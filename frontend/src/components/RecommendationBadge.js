import React from 'react';

const icons = { buy: '📈', wait: '⏳', sell: '📉' };
const messages = {
  buy: 'Strong Buy — Growth rate ≥ 8% p.a.',
  wait: 'Hold & Watch — Growth rate 4–8% p.a.',
  sell: 'Consider Selling — Growth rate < 4% p.a.',
};

const RecommendationBadge = ({ recommendation, showMessage = true }) => {
  if (!recommendation) return null;
  const rec = recommendation.toLowerCase();
  return (
    <div className={`inline-flex flex-col gap-1 ${showMessage ? 'w-full' : ''}`}>
      <span className={`badge-${rec} gap-1.5`}>
        <span>{icons[rec]}</span>
        <span className="capitalize">{rec}</span>
      </span>
      {showMessage && <p className="text-xs text-dark-300 mt-1">{messages[rec]}</p>}
    </div>
  );
};

export default RecommendationBadge;
