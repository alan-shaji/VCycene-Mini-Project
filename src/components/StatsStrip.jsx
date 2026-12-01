import React from 'react';

export default function StatsStrip({ urgentCount, lateReplyCount, totalCount, resolvedCount }) {
  const cards = [
    { label: 'Handle First (Urgent)', value: urgentCount, color: 'var(--danger)' },
    { label: 'Past 1-Business-Day Reply Rule', value: lateReplyCount, color: 'var(--warn)' },
    { label: 'Total Tickets in Queue', value: totalCount, color: 'var(--text)' },
    { label: 'Marked Resolved', value: resolvedCount, color: 'var(--primary)' }
  ];

  return (
    <div className="stats-grid">
      {cards.map((card) => (
        <div key={card.label} className="stat-card">
          <div className="stat-label">{card.label}</div>
          <div className="stat-value" style={{ color: card.color }}>
            {card.value}
          </div>
        </div>
      ))}
    </div>
  );
}