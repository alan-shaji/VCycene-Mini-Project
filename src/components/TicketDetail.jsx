import React, { useState } from 'react';
import { MessageSquarePlus, CheckCircle2 } from 'lucide-react';
import { TODAY_STR } from '../utils/triageEngine';

const STATUS_OPTIONS = ['open', 'waiting on us', 'waiting on warehouse', 'resolved'];

export default function TicketDetail({ ticket, onStatusChange, onAddNote }) {
  const [noteText, setNoteText] = useState('');

  if (!ticket) {
    return (
      <div className="empty-state">
        Select any ticket on the left to see why it is ranked there, update its status, or add internal notes.
      </div>
    );
  }

  const { analysis } = ticket;

  const handleSubmitNote = (e) => {
    e.preventDefault();
    const trimmed = noteText.trim();
    if (!trimmed) return;
    onAddNote(ticket.ticket_id, {
      timestamp: TODAY_STR,
      author: 'Support Ops',
      text: trimmed
    });
    setNoteText('');
  };

  return (
    <div className="detail-panel">
      <div className="detail-header">
        <div className="detail-kicker">
          {ticket.ticket_id} · {analysis.tierLabel}
        </div>
        <h2 className="detail-title">
          {ticket.customer} ({ticket.country})
        </h2>
        <p className="detail-issue">{ticket.issue}</p>
      </div>

      <div className="detail-facts">
        <div><strong>Opened:</strong> {ticket.opened}</div>
        <div><strong>Delivered:</strong> {ticket.delivered} ({analysis.daysSinceDelivery}d ago)</div>
        <div><strong>Firmware:</strong> {ticket.firmware}</div>
        <div><strong>Last reply:</strong> {ticket.last_reply_date} ({ticket.last_reply_from})</div>
      </div>

      <div>
        <h3 className="detail-section-title">Why This Ticket Is Here</h3>
        <ul className="detail-reasons">
          {analysis.reasons.map((reason, idx) => (
            <li key={idx}>{reason}</li>
          ))}
        </ul>
      </div>

      <div>
        <label htmlFor="ticket-status" className="detail-section-title" style={{ display: 'block' }}>
          Ticket Status
        </label>
        <select
          id="ticket-status"
          className="select-input"
          value={ticket.status}
          onChange={(e) => onStatusChange(ticket.ticket_id, e.target.value)}
        >
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <div>
        <h3 className="detail-section-title">Internal Notes & History</h3>

        <div className="note-list">
          {ticket.noteHistory.length === 0 ? (
            <p className="ticket-meta">No internal notes yet.</p>
          ) : (
            ticket.noteHistory.map((n, idx) => (
              <div key={idx} className="note-item">
                <div className="note-meta">
                  <strong>{n.author}</strong> · {n.timestamp}
                </div>
                <div>{n.text}</div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSubmitNote} className="note-form">
          <textarea
            rows={2}
            className="note-textarea"
            placeholder="Add a clear next step or check-in note..."
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
          />
          <button type="submit" className="btn" style={{ justifyContent: 'center' }}>
            <MessageSquarePlus size={15} /> Save Note
          </button>
        </form>
      </div>

      {ticket.status === 'resolved' && (
        <div className="resolved-banner">
          <CheckCircle2 size={16} /> Marked resolved
        </div>
      )}
    </div>
  );
}