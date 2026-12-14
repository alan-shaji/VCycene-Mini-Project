import React, { useState, useEffect } from 'react';
import {
  MessageSquarePlus,
  CheckCircle2,
  Copy,
  Check,
  MailCheck,
  ShieldAlert,
  Send,
  LogIn,
  LogOut
} from 'lucide-react';
import { TODAY_STR } from '../utils/triageEngine';
import { buildActionGuidance } from '../utils/actionHelper';
import {
  hasGoogleClientId,
  initGmailAuth,
  signInWithGoogle,
  signOutGmail,
  getGmailSession,
  sendDirectGmail
} from '../utils/gmailPlugin';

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

function buildFallbackEmail(customerName) {
  if (!customerName) return '';
  const slug = customerName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '');
  return `${slug}@example.com`;
}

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

  // In-tool email plugin state
  const [gmailSession, setGmailSession] = useState(() => getGmailSession());
  const [demoMode, setDemoMode] = useState(() => !hasGoogleClientId());
  const [recipientEmail, setRecipientEmail] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendFeedback, setSendFeedback] = useState(null);

  const guidance = ticket ? buildActionGuidance(ticket) : null;

  // Initialize Google Identity Services when available
  useEffect(() => {
    const setupAuth = () =>
      initGmailAuth(
        (email) => {
          setGmailSession({ connected: true, email });
          setDemoMode(false);
          setSendFeedback(null);
        },
        (errMsg) => {
          setSendFeedback({ type: 'error', text: `Sign-in error: ${errMsg}` });
        }
      );

    if (!setupAuth()) {
      const timer = setTimeout(setupAuth, 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  // Sync composer fields whenever the selected ticket changes
  useEffect(() => {
    if (!ticket) return;
    const nextGuidance = buildActionGuidance(ticket);
    setRecipientEmail(
      ticket.email || ticket.customer_email || buildFallbackEmail(ticket.customer)
    );
    setEmailSubject(`Re: [${ticket.ticket_id}] ${ticket.issue}`);
    setDraftBody(nextGuidance?.draftReply || '');
    setSendFeedback(null);
  }, [ticket?.ticket_id]);

  if (!ticket) {
    return (
      <div className="empty-state">
        Select a ticket on the left to inspect its priority reasons, acknowledgment status, and notes.
      </div>
    );
  }

  const { analysis } = ticket;
  const currentAck = ticket.ackStatus || 'not_sent';
  const needsApproval = Boolean(ticket.managerApproval);
  const canSendEmail = Boolean(
    recipientEmail.trim() && draftBody.trim() && (gmailSession.connected || demoMode)
  );

  const handleCopyDraft = () => {
    if (!draftBody) return;
    navigator.clipboard.writeText(draftBody);
    setCopiedDraft(true);
    setTimeout(() => setCopiedDraft(false), 2000);
  };

  const handleGoogleConnect = () => {
    try {
      signInWithGoogle();
    } catch (err) {
      setSendFeedback({ type: 'error', text: err.message });
    }
  };

  const handleGoogleDisconnect = () => {
    signOutGmail();
    setGmailSession({ connected: false, email: null });
  };

  const handleSendInToolEmail = async (e) => {
    e.preventDefault();
    if (!canSendEmail || isSending) return;

    setIsSending(true);
    setSendFeedback(null);

    try {
      if (gmailSession.connected && !demoMode) {
        await sendDirectGmail({
          to: recipientEmail.trim(),
          subject: emailSubject.trim(),
          body: draftBody.trim()
        });
      } else {
        // Simulated send delay for Demo Mode
        await new Promise((resolve) => setTimeout(resolve, 450));
      }

      // Mark ticket acknowledged & log internal note automatically
      onSendAck?.(ticket.ticket_id, draftBody.trim());
      onAckChange?.(ticket.ticket_id, 'sent');
      onAddNote?.(ticket.ticket_id, {
        timestamp: TODAY_STR,
        author: gmailSession.connected && !demoMode
          ? `Email (${gmailSession.email || 'Gmail'})`
          : 'Email (Demo Mode)',
        text: `Sent reply to ${recipientEmail.trim()} — "${emailSubject.trim()}"`
      });

      setSendFeedback({
        type: 'success',
        text:
          gmailSession.connected && !demoMode
            ? `Sent via Gmail to ${recipientEmail.trim()}`
            : `Simulated send logged to ${recipientEmail.trim()} (Demo Mode)`
      });
    } catch (err) {
      setSendFeedback({ type: 'error', text: err.message });
    } finally {
      setIsSending(false);
    }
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
            onClick={() => onSendAck(ticket.ticket_id, draftBody)}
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

      {/* In-Tool Email Composer & Sign-In Plugin */}
      <div className="guidance-box">
        <div className="guidance-header" style={{ flexWrap: 'wrap', gap: '8px' }}>
          <h3 className="detail-section-title" style={{ marginBottom: 0 }}>
            In-Tool Email Composer
          </h3>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {hasGoogleClientId() && !gmailSession.connected && (
              <button type="button" className="btn btn-active" onClick={handleGoogleConnect}>
                <LogIn size={14} /> Sign in with Google
              </button>
            )}

            {gmailSession.connected && (
              <button type="button" className="btn" onClick={handleGoogleDisconnect}>
                <LogOut size={14} /> {gmailSession.email || 'Connected'}
              </button>
            )}

            <button
              type="button"
              className={`btn ${demoMode && !gmailSession.connected ? 'btn-active' : ''}`}
              onClick={() => {
                setDemoMode((prev) => !prev);
                setSendFeedback(null);
              }}
              title="Simulate sending email without OAuth sign-in"
            >
              {demoMode && !gmailSession.connected ? 'Demo Mode: On' : 'Demo Mode'}
            </button>

            <button type="button" className="btn" onClick={handleCopyDraft}>
              {copiedDraft ? <Check size={14} /> : <Copy size={14} />}
              {copiedDraft ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        {guidance?.nextStep && (
          <p className="guidance-next-step">{guidance.nextStep}</p>
        )}

        <form onSubmit={handleSendInToolEmail} className="note-form" style={{ marginTop: '8px' }}>
          <input
            type="email"
            aria-label="Recipient email"
            className="select-input"
            placeholder="Customer email..."
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
          />

          <input
            type="text"
            aria-label="Email subject"
            className="select-input"
            placeholder="Subject..."
            value={emailSubject}
            onChange={(e) => setEmailSubject(e.target.value)}
          />

          <textarea
            rows={6}
            aria-label="Draft reply body"
            className="note-textarea"
            placeholder="Edit or write customer reply..."
            value={draftBody}
            onChange={(e) => {
              setDraftBody(e.target.value);
              if (currentAck === 'not_sent') {
                onAckChange?.(ticket.ticket_id, 'draft_ready');
              }
            }}
          />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="submit"
              className="btn btn-active"
              disabled={!canSendEmail || isSending}
            >
              <Send size={14} />
              {isSending
                ? 'Sending...'
                : gmailSession.connected && !demoMode
                ? 'Send via Gmail'
                : 'Send Reply (Demo)'}
            </button>

            {!gmailSession.connected && !demoMode && (
              <span className="ticket-meta">
                Sign in with Google or enable Demo Mode to send.
              </span>
            )}
          </div>

          {sendFeedback && (
            <p
              className="ticket-meta"
              style={{
                color: sendFeedback.type === 'error' ? '#b91c1c' : '#15803d',
                fontWeight: 500,
                marginTop: '4px'
              }}
            >
              {sendFeedback.text}
            </p>
          )}
        </form>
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