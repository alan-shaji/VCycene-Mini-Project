import React, { useState } from 'react';
import {
  MessageSquarePlus,
  CheckCircle2,
  Copy,
  Check,
  MailCheck,
  ShieldAlert
} from 'lucide-react';
import { TODAY_STR } from '../utils/triageEngine';
import { buildActionGuidance } from '../utils/actionHelper';

const STATUS_OPTIONS = [
  'open',
  'waiting on us',
  'waiting on warehouse',
  'waiting on manager',
  'resolved'
];

const ACK_OPTIONS = [
  { value: 'not_sent', label: 'Not Sent (Needs Acknowledgment)' },
  { value: 'draft_ready', label: 'Draft Ready' },
  { value: 'sent', label: 'Acknowledged / Email Logged' }
];

const PRIORITY_OPTIONS = [
  { id: 'P1', label: 'P1 · Urgent' },
  { id: 'P2', label: 'P2 · High' },
  { id: 'P3', label: 'P3 · Standard' }
];

export default function TicketDetail({
  ticket,
  onStatusChange,
  onAckChange,
  onSendAck,
  onRequestManagerApproval,
  onPriorityChange,
  onAddNote
}) {
  const [noteText, setNoteText] = useState('');
  const [copiedDraft, setCopiedDraft] = useState(false);

  if (!ticket) {
    return (
      <div className="empty-state">
        Select a ticket on the left to inspect its priority reasons, acknowledgment status, and notes.
      </div>
    );
  }

  const { analysis } = ticket;
  const guidance = buildActionGuidance(ticket);
  const currentAck = ticket.ackStatus || 'not_sent';
  const needsApproval = Boolean(ticket.managerApproval);

  const handleCopyDraft = () => {
    if (!guidance?.draftReply) return;
    navigator.clipboard.writeText(guidance.draftReply);
    setCopiedDraft(true);
    setTimeout(() => setCopiedDraft(false), 2000);
  };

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
          {(analysis.reasons || []).map((reason, idx) => (
            <li key={idx}>{reason}</li>
          ))}
        </ul>
      </div>

      <div className="ack-box">
        <div className="guidance-header">
          <h3 className="detail-section-title" style={{ marginBottom: 0 }}>
            Priority Override
          </h3>
          {ticket.manualPriority && (
            <button
              type="button"
              className="btn"
              onClick={() => onPriorityChange(ticket.ticket_id, 'AUTO')}
            >
              Reset to Rule Priority
            </button>
          )}
        </div>

        <div className="filter-tags-row">
          {PRIORITY_OPTIONS.map((opt) => {
            const isCurrent = analysis.tier === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`btn ${isCurrent ? 'btn-active' : ''}`}
                onClick={() => onPriorityChange(ticket.ticket_id, opt.id)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="ack-box">
        <div className="guidance-header">
          <h3 className="detail-section-title" style={{ marginBottom: 0 }}>
            Manager Override & Approval
          </h3>
          <button
            type="button"
            className="btn"
            onClick={() => onRequestManagerApproval(ticket.ticket_id)}
          >
            <ShieldAlert size={14} />
            {needsApproval ? 'Sent to Manager for Approval' : 'Send to Manager for Approval'}
          </button>
        </div>
        <p className="guidance-next-step">
          {needsApproval
            ? 'Flagged for manager approval/override before taking an exception to standard house rules.'
            : 'Use this when a case needs a manager override outside standard refund, damage, or SLA rules.'}
        </p>
      </div>

      <div className="ack-box">
        <div className="guidance-header">
          <h3 className="detail-section-title" style={{ marginBottom: 0 }}>
            Acknowledgment / Email Status
          </h3>
          <button
            type="button"
            className="btn"
            onClick={() => onSendAck(ticket.ticket_id, guidance?.draftReply)}
          >
            <MailCheck size={14} />
            {currentAck === 'sent' ? 'Log Follow-Up Sent' : 'Send / Log Acknowledgment'}
          </button>
        </div>

        <select
          aria-label="Acknowledgment status"
          className="select-input"
          value={currentAck}
          onChange={(e) => onAckChange(ticket.ticket_id, e.target.value)}
        >
          {ACK_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {guidance && (
        <div className="guidance-box">
          <div className="guidance-header">
            <h3 className="detail-section-title" style={{ marginBottom: 0 }}>
              Suggested Next Step & Draft Reply
            </h3>
            <button type="button" className="btn" onClick={handleCopyDraft}>
              {copiedDraft ? <Check size={14} /> : <Copy size={14} />}
              {copiedDraft ? 'Copied' : 'Copy Draft'}
            </button>
          </div>
          <p className="guidance-next-step">{guidance.nextStep}</p>
          <pre className="guidance-draft">{guidance.draftReply}</pre>
        </div>
      )}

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
          {(!ticket.noteHistory || ticket.noteHistory.length === 0) ? (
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