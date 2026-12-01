import React, { useMemo } from 'react';

function classifyIssue(issueText = '') {
  const lower = issueText.toLowerCase();
  if (lower.includes('refund') || lower.includes('return label') || lower.includes('sent the unit back')) {
    return 'Refunds & Returns';
  }
  if (lower.includes('cycle') || lower.includes('pauses') || lower.includes('stops')) {
    return 'Cycle Stops / Pauses';
  }
  if (lower.includes('crushed') || lower.includes('cracked') || lower.includes('replacement')) {
    return 'Damage & Replacements';
  }
  return 'Setup, Onboarding & Other';
}

export default function VisualCharts({ tickets }) {
  const stats = useMemo(() => {
    const total = tickets.length || 1;
    const resolved = tickets.filter((t) => t.status === 'resolved').length;
    const open = tickets.filter((t) => t.status === 'open').length;
    const waiting = tickets.filter((t) => t.status.startsWith('waiting')).length;

    const categories = [
      'Cycle Stops / Pauses',
      'Refunds & Returns',
      'Damage & Replacements',
      'Setup, Onboarding & Other'
    ];

    const issueBreakdown = categories.map((cat) => {
      const matching = tickets.filter((t) => classifyIssue(t.issue) === cat);
      return {
        category: cat,
        total: matching.length,
        resolved: matching.filter((t) => t.status === 'resolved').length,
        open: matching.filter((t) => t.status === 'open').length,
        waiting: matching.filter((t) => t.status.startsWith('waiting')).length
      };
    });

    const maxIssueCount = Math.max(1, ...issueBreakdown.map((d) => d.total));

    const priorityBars = [
      {
        label: 'Urgent First',
        count: tickets.filter((t) => t.analysis?.tier === 'P1').length,
        color: '#b91c1c'
      },
      {
        label: 'High Priority',
        count: tickets.filter((t) => t.analysis?.tier === 'P2').length,
        color: '#d97706'
      },
      {
        label: 'Standard Queue',
        count: tickets.filter((t) => t.analysis?.tier === 'P3').length,
        color: '#1d4ed8'
      },
      {
        label: 'Resolved',
        count: tickets.filter((t) => t.status === 'resolved').length,
        color: '#15803d'
      }
    ];

    const maxPriorityCount = Math.max(1, ...priorityBars.map((p) => p.count));

    return {
      total: tickets.length,
      resolved,
      open,
      waiting,
      resolvedPct: Math.round((resolved / total) * 100),
      openPct: Math.round((open / total) * 100),
      waitingPct: Math.round((waiting / total) * 100),
      issueBreakdown,
      maxIssueCount,
      priorityBars,
      maxPriorityCount
    };
  }, [tickets]);

  // Donut ring math (radius = 44, circumference = 2 * pi * 44 = 276.46)
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const totalSafe = stats.total || 1;

  const resolvedLen = (stats.resolved / totalSafe) * circumference;
  const openLen = (stats.open / totalSafe) * circumference;
  const waitingLen = (stats.waiting / totalSafe) * circumference;

  return (
    <section className="charts-grid" aria-label="Ticket visual summary">
      {/* 1. Support Status Donut */}
      <div className="chart-card">
        <div className="chart-header">
          <h2 className="chart-title">Support Status</h2>
          <span className="chart-sub">Live breakdown of all {stats.total} tickets</span>
        </div>

        <div className="donut-layout">
          <svg width="124" height="124" viewBox="0 0 124 124" role="img" aria-label="Support status donut chart">
            <circle
              cx="62"
              cy="62"
              r={radius}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="16"
            />
            <circle
              cx="62"
              cy="62"
              r={radius}
              fill="none"
              stroke="#15803d"
              strokeWidth="16"
              strokeDasharray={`${resolvedLen} ${circumference}`}
              strokeDashoffset={0}
              transform="rotate(-90 62 62)"
            />
            <circle
              cx="62"
              cy="62"
              r={radius}
              fill="none"
              stroke="#1d4ed8"
              strokeWidth="16"
              strokeDasharray={`${openLen} ${circumference}`}
              strokeDashoffset={-resolvedLen}
              transform="rotate(-90 62 62)"
            />
            <circle
              cx="62"
              cy="62"
              r={radius}
              fill="none"
              stroke="#d97706"
              strokeWidth="16"
              strokeDasharray={`${waitingLen} ${circumference}`}
              strokeDashoffset={-(resolvedLen + openLen)}
              transform="rotate(-90 62 62)"
            />
            <text x="62" y="58" textAnchor="middle" className="donut-center-num">
              {stats.total}
            </text>
            <text x="62" y="74" textAnchor="middle" className="donut-center-label">
              Tickets
            </text>
          </svg>

          <div className="legend-list">
            <div className="legend-row">
              <span className="dot" style={{ background: '#15803d' }} />
              <span>Resolved: <strong>{stats.resolved}</strong> ({stats.resolvedPct}%)</span>
            </div>
            <div className="legend-row">
              <span className="dot" style={{ background: '#1d4ed8' }} />
              <span>Open: <strong>{stats.open}</strong> ({stats.openPct}%)</span>
            </div>
            <div className="legend-row">
              <span className="dot" style={{ background: '#d97706' }} />
              <span>Waiting: <strong>{stats.waiting}</strong> ({stats.waitingPct}%)</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Tickets by Issue Type */}
      <div className="chart-card">
        <div className="chart-header">
          <h2 className="chart-title">Tickets by Issue Type</h2>
          <span className="chart-sub">Grouped by what customers wrote in about</span>
        </div>

        <div className="bar-stack-list">
          {stats.issueBreakdown.map((item) => {
            const widthPct = Math.round((item.total / stats.maxIssueCount) * 100);
            return (
              <div key={item.category} className="bar-row">
                <div className="bar-row-top">
                  <span>{item.category}</span>
                  <strong>{item.total}</strong>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${widthPct}%`, background: '#334155' }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Tickets by Action Priority */}
      <div className="chart-card">
        <div className="chart-header">
          <h2 className="chart-title">Action Priority</h2>
          <span className="chart-sub">How urgent each ticket is today</span>
        </div>

        <div className="bar-stack-list">
          {stats.priorityBars.map((p) => {
            const widthPct = Math.round((p.count / stats.maxPriorityCount) * 100);
            return (
              <div key={p.label} className="bar-row">
                <div className="bar-row-top">
                  <span>{p.label}</span>
                  <strong>{p.count}</strong>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${widthPct}%`, background: p.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}