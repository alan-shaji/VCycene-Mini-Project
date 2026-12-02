import React, { useMemo } from 'react';

export default function VisualCharts({ tickets }) {
  const stats = useMemo(() => {
    const total = tickets.length;
    const totalSafe = total || 1;

    const resolved = tickets.filter((t) => t.status === 'resolved').length;
    const open = tickets.filter((t) => t.status === 'open').length;
    const waiting = tickets.filter((t) => t.status.startsWith('waiting')).length;
    const active = total - resolved;

    const ackSent = tickets.filter((t) => t.ackStatus === 'sent').length;
    const ackDraft = tickets.filter((t) => t.ackStatus === 'draft_ready').length;
    const ackNeeded = total - ackSent - ackDraft;

    const completionBars = [
      { label: 'Completed (Resolved)', count: resolved, color: '#15803d' },
      { label: 'Active (Open / Waiting)', count: active, color: '#1d4ed8' }
    ];

    const ackBars = [
      { label: 'Acknowledgment / Email Logged', count: ackSent, color: '#15803d' },
      { label: 'Draft Ready', count: ackDraft, color: '#d97706' },
      { label: 'Needs Acknowledgment', count: ackNeeded, color: '#b91c1c' }
    ];

    return {
      total,
      totalSafe,
      resolved,
      open,
      waiting,
      resolvedPct: Math.round((resolved / totalSafe) * 100),
      openPct: Math.round((open / totalSafe) * 100),
      waitingPct: Math.round((waiting / totalSafe) * 100),
      completionBars,
      maxCompletion: Math.max(1, ...completionBars.map((b) => b.count)),
      ackBars,
      maxAck: Math.max(1, ...ackBars.map((b) => b.count))
    };
  }, [tickets]);

  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  const resolvedLen = (stats.resolved / stats.totalSafe) * circumference;
  const openLen = (stats.open / stats.totalSafe) * circumference;
  const waitingLen = (stats.waiting / stats.totalSafe) * circumference;

  return (
    <section className="charts-grid" aria-label="Operational visual summary">
      {/* 1. Support Status Donut */}
      <div className="chart-card">
        <div className="chart-header">
          <h2 className="chart-title">Support Status</h2>
          <span className="chart-sub">Live breakdown across {stats.total} tickets</span>
        </div>

        <div className="donut-layout">
          <svg width="124" height="124" viewBox="0 0 124 124" role="img" aria-label="Support status donut chart">
            <circle cx="62" cy="62" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="16" />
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

      {/* 2. Tasks Completed */}
      <div className="chart-card">
        <div className="chart-header">
          <h2 className="chart-title">Tasks Completed</h2>
          <span className="chart-sub">Resolved vs. active tickets in queue</span>
        </div>

        <div className="bar-stack-list">
          {stats.completionBars.map((item) => {
            const widthPct = Math.round((item.count / stats.maxCompletion) * 100);
            return (
              <div key={item.label} className="bar-row">
                <div className="bar-row-top">
                  <span>{item.label}</span>
                  <strong>{item.count}</strong>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${widthPct}%`, background: item.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Acknowledgments / Emails Sent */}
      <div className="chart-card">
        <div className="chart-header">
          <h2 className="chart-title">Acknowledgments & Emails Sent</h2>
          <span className="chart-sub">Outreach status across tickets</span>
        </div>

        <div className="bar-stack-list">
          {stats.ackBars.map((item) => {
            const widthPct = Math.round((item.count / stats.maxAck) * 100);
            return (
              <div key={item.label} className="bar-row">
                <div className="bar-row-top">
                  <span>{item.label}</span>
                  <strong>{item.count}</strong>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${widthPct}%`, background: item.color }}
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