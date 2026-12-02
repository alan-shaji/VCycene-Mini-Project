import React from 'react';
import { ChevronRight } from 'lucide-react';

function getTierClass(tier) {
  if (tier === 'P1') return 'tier-p1';
  if (tier === 'P2') return 'tier-p2';
  if (tier === 'DONE') return 'tier-done';
  return 'tier-p3';
}

function getAckBadge(ackStatus) {
  if (ackStatus === 'sent') return { text: 'Ack: Sent', cls: 'ack-sent' };
  if (ackStatus === 'draft_ready') return { text: 'Ack: Draft Ready', cls: 'ack-draft' };
  return { text: 'Ack: Needed', cls: 'ack-needed' };
}

export default function TicketList({ tickets, selectedId, onSelect }) {
  if (tickets.length === 0) {
    return (
      <div className="empty-state">
        No tickets match this tag or search. Click <strong>All Tickets</strong> or clear your search box.
      </div>
    );
  }

  return (
    <div className="ticket-list">
      {tickets.map((ticket, index) => {
        const { analysis } = ticket;
        const isSelected = ticket.ticket_id === selectedId;
        const ack = getAckBadge(ticket.ackStatus);

        return (
          <button
            key={ticket.ticket_id}
            type="button"
            onClick={() => onSelect(ticket.ticket_id)}
            className={`ticket-card ${isSelected ? 'ticket-card-selected' : ''}`}
          >
            <div className="ticket-card-body">
              <div className="ticket-card-top">
                <span className="ticket-rank">#{index + 1}</span>
                <span className="ticket-id">{ticket.ticket_id}</span>
                <span className="ticket-customer">{ticket.customer}</span>
                <span className="ticket-meta">
                  ({ticket.country} · Firmware {ticket.firmware})
                </span>
                <span className={`tier-pill ${getTierClass(analysis.tier)}`}>
                  {analysis.tierLabel}
                </span>
                <span className={`ack-pill ${ack.cls}`}>{ack.text}</span>
              </div>

              <p className="ticket-issue">{ticket.issue}</p>

              <div className="ticket-tags">
                <span className="tag-status">
                  Status: <strong>{ticket.status}</strong>
                </span>

                {ticket.managerApproval && (
                  <span className="tag-rule">Manager Approval Requested</span>
                )}

                {(analysis.ruleBadges || []).map((b) => (
                  <span key={b} className="tag-rule">
                    {b}
                  </span>
                ))}
              </div>
            </div>

            <ChevronRight size={18} color="#64748b" style={{ flexShrink: 0 }} />
          </button>
        );
      })}
    </div>
  );
}