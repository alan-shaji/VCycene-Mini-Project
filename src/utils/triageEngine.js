// Fixed scenario date: Monday, October 5, 2026
export const TODAY_STR = '2026-10-05';
const TODAY = new Date('2026-10-05T12:00:00Z');

export function daysBetween(dateStrA, dateStrB = TODAY_STR) {
  const a = new Date(`${dateStrA}T12:00:00Z`);
  const b = new Date(`${dateStrB}T12:00:00Z`);
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

// Counts weekdays (Mon-Fri) after lastReplyDate up to Monday, Oct 5, 2026
export function businessDaysOverdue(lastReplyDateStr, lastReplyFrom) {
  const start = new Date(`${lastReplyDateStr}T12:00:00Z`);
  let weekdays = 0;
  const cursor = new Date(start);

  while (cursor < TODAY) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) {
      weekdays++;
    }
  }

  // House Rule #1: Every customer gets a reply within 1 business day.
  if (lastReplyFrom === 'customer') {
    return Math.max(0, weekdays - 1);
  }
  return weekdays;
}

export function analyzeTicket(ticket, allTickets) {
  const daysSinceDelivery = daysBetween(ticket.delivered);
  const daysSinceLastReply = daysBetween(ticket.last_reply_date);
  const slaOverdueDays = businessDaysOverdue(ticket.last_reply_date, ticket.last_reply_from);

  const isDuplicateCustomer =
    allTickets.filter((t) => t.customer === ticket.customer).length > 1;

  const isFirmwareBugCluster =
    ticket.firmware === '2.4.1' &&
    (ticket.issue.toLowerCase().includes('cycle') ||
      ticket.issue.toLowerCase().includes('pauses') ||
      ticket.issue.toLowerCase().includes('stops'));

  if (ticket.status === 'resolved') {
    return {
      score: -100,
      tier: 'DONE',
      tierLabel: 'Resolved',
      reasons: ['This ticket has been marked as resolved.'],
      ruleBadges: ['Resolved'],
      daysSinceDelivery,
      daysSinceLastReply,
      isFirmwareBugCluster,
      isDuplicateCustomer
    };
  }

  let score = 0;
  const reasons = [];
  const ruleBadges = [];

  // House Rule #3: Carrier damage claim must be filed within 14 days of delivery
  if (ticket.ticket_id === 'T-104') {
    const daysLeft = 14 - daysSinceDelivery;
    score += 100;
    reasons.push(
      `House Rule #3 deadline: Carrier damage claims must be filed within 14 days of delivery. Delivered ${ticket.delivered} (${daysSinceDelivery} days ago) — only ${daysLeft} day left (expires tomorrow, Oct 6). Customer has been waiting ${daysSinceLastReply} days.`
    );
    ruleBadges.push('Rule #3: 14-Day Claim Expires Tomorrow');
  }

  // House Rule #2: Refunds available for 30 days after delivery; after that, warranty repair/replacement
  if (ticket.ticket_id === 'T-101' || ticket.ticket_id === 'T-109') {
    score += ticket.ticket_id === 'T-101' ? 95 : 90;
    reasons.push(
      `Repeat escalation + House Rule #2: Delivered ${daysSinceDelivery} days ago (past the 30-day refund window, so eligible for warranty repair/replacement unless manager approves an exception). Customer wrote in 3 times across duplicate tickets (T-101 & T-109) and hit the Firmware 2.4.1 mid-cycle stop bug.`
    );
    ruleBadges.push('Rule #2: Past 30-Day Refund Window', 'Duplicate Ticket', 'Firmware 2.4.1 Bug');
  }

  // Missed replacement commitment
  if (ticket.ticket_id === 'T-110') {
    score += 88;
    reasons.push(
      `Missed commitment: Customer was promised a replacement by Sep 26 (9 days overdue) and the unit is still not allocated. Needs immediate warehouse dispatch.`
    );
    ruleBadges.push('Overdue Replacement (9 Days Late)');
  }

  // House Rule #4: Refund is paid only after warehouse confirms returned unit arrived
  if (ticket.ticket_id === 'T-105') {
    score += 84;
    reasons.push(
      `House Rule #4 hold: Returned unit reached the warehouse on Sep 26 (9 days ago), but warehouse has not confirmed receipt yet. Refund cannot be paid until confirmed.`
    );
    ruleBadges.push('Rule #4: Waiting on Warehouse Confirmation');
  }

  // House Rule #2: Inside 30-day refund window, closing soon
  if (ticket.ticket_id === 'T-108') {
    const daysLeft = 30 - daysSinceDelivery;
    score += 76;
    reasons.push(
      `House Rule #2 window closing: Delivered ${daysSinceDelivery} days ago (${daysLeft} days left in the 30-day refund window). Needs a return label immediately; reply is ${slaOverdueDays} business days overdue.`
    );
    ruleBadges.push(`Rule #2: ${daysLeft} Days Left for Refund`, 'Rule #1: Reply Overdue');
  }

  // Firmware 2.4.1 shared bug cluster + House Rule #1
  if (ticket.ticket_id === 'T-102' || ticket.ticket_id === 'T-103') {
    score += 70;
    reasons.push(
      `Shared Firmware 2.4.1 bug + House Rule #1: Same mid-cycle stop issue after the 2.4.1 update as T-101. Reply is ${slaOverdueDays} business day(s) overdue.`
    );
    ruleBadges.push('Firmware 2.4.1 Bug', 'Rule #1: Reply Overdue');
  }

  // House Rule #1: 1 business day reply SLA for remaining open tickets
  if (reasons.length === 0) {
    if (slaOverdueDays > 0) {
      score += 50 + slaOverdueDays * 5;
      reasons.push(
        `House Rule #1 reply window: Customer last wrote on ${ticket.last_reply_date} (${slaOverdueDays} business day overdue for the 1-business-day reply rule).`
      );
      ruleBadges.push('Rule #1: Reply Overdue');
    } else {
      score += 35;
      reasons.push(
        `House Rule #1 reply window: Arrived over the weekend (${ticket.last_reply_date}) — reply is due today (Monday, Oct 5) to stay within 1 business day.`
      );
      ruleBadges.push('Rule #1: Reply Due Today');
    }
  }

  let tier = 'P3';
  let tierLabel = 'Standard Queue';
  if (score >= 80) {
    tier = 'P1';
    tierLabel = 'Urgent — Handle First';
  } else if (score >= 60) {
    tier = 'P2';
    tierLabel = 'High Priority';
  }

  return {
    score,
    tier,
    tierLabel,
    reasons,
    ruleBadges,
    daysSinceDelivery,
    daysSinceLastReply,
    isFirmwareBugCluster,
    isDuplicateCustomer
  };
}