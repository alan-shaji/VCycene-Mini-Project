import React, { useState } from 'react';
import { Wrench, Copy, Check } from 'lucide-react';

export default function ClusterBanner({
  clusterTickets,
  isFiltered,
  onToggleFilter
}) {
  const [copied, setCopied] = useState(false);

  if (!clusterTickets || clusterTickets.length === 0) return null;

  const handleCopySummary = () => {
    const text =
      `Firmware 2.4.1 Mid-Cycle Stop Issue (Oct 5, 2026)\n` +
      `Tickets: ${clusterTickets
        .map((t) => `${t.ticket_id} (${t.customer}, ${t.country}, delivered ${t.delivered})`)
        .join(', ')}\n` +
      `What customers report: Unit starts, then pauses or stops mid-cycle (~1 hour in) after the 2.4.1 update.`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="cluster-banner">
      <div className="cluster-content">
        <Wrench size={20} color="#b45309" style={{ flexShrink: 0, marginTop: '2px' }} />
        <div>
          <strong className="cluster-title">
            Same Problem Found on {clusterTickets.length} Tickets (Firmware 2.4.1)
          </strong>
          <p className="cluster-desc">
            Tickets {clusterTickets.map((t) => t.ticket_id).join(', ')} all report the unit pausing or stopping mid-cycle after updating to 2.4.1. Hold basic "restart" replies and check with engineering.
          </p>
        </div>
      </div>

      <div className="cluster-actions">
        <button className="btn" onClick={onToggleFilter}>
          {isFiltered ? 'Show All 12 Tickets' : 'Show Only These Tickets'}
        </button>
        <button className="btn" onClick={handleCopySummary}>
          {copied ? <Check size={15} /> : <Copy size={15} />}
          {copied ? 'Copied' : 'Copy Note for Engineer'}
        </button>
      </div>
    </div>
  );
}