export function buildActionGuidance(ticket) {
  if (!ticket) return null;

  if (ticket.status === 'resolved') {
    return {
      nextStep: 'Ticket is marked resolved. No immediate outbound action needed unless the customer follows up.',
      draftReply: `Hi ${ticket.customer},\n\nThanks for reaching out to LILA. Your request (${ticket.ticket_id}) has been marked as resolved. Please let us know if anything else comes up!\n\nBest,\nLILA Support`
    };
  }

  switch (ticket.ticket_id) {
    case 'T-104':
      return {
        nextStep:
          'File the carrier damage claim today before the 14-day delivery window closes tomorrow (Oct 6), then confirm next steps with Tom.',
        draftReply: `Hi ${ticket.customer},\n\nI'm so sorry your LILA unit arrived with a crushed box and cracked lid. I've reviewed the photos you shared and am filing the carrier damage claim right away while within our 14-day delivery window. I'll update you shortly with next steps for getting this sorted.\n\nBest,\nLILA Support`
      };

    case 'T-101':
    case 'T-109':
      return {
        nextStep:
          'Acknowledge the 3rd contact and Firmware 2.4.1 mid-cycle stop issue, check House Rule #2 (past 30-day refund window—warranty replacement/repair or manager review), and coordinate with engineering/escalation.',
        draftReply: `Hi ${ticket.customer},\n\nI apologize for the frustration after repeated follow-ups and having your unit stop mid-cycle following the 2.4.1 update. I'm escalating your account and firmware details so we can address both the cycle stoppage and your refund/replacement options under our policy.\n\nBest,\nLILA Support`
      };

    case 'T-110':
      return {
        nextStep:
          'Check warehouse allocation immediately for the replacement promised by Sep 26 and share tracking once dispatched.',
        draftReply: `Hi ${ticket.customer},\n\nI'm sorry your replacement unit hasn't shipped with tracking yet after the Sep 26 estimate. I'm following up directly with our fulfillment team to get your replacement allocated and will send tracking details as soon as it leaves.\n\nBest,\nLILA Support`
      };

    case 'T-105':
      return {
        nextStep:
          'Follow up with the warehouse to confirm receipt of the Sep 26 return; release the refund once warehouse receipt is confirmed (House Rule #4).',
        draftReply: `Hi ${ticket.customer},\n\nI see tracking shows your return reached our facility on Sep 26. Per our return policy, we process refunds once the warehouse confirms receipt—I'm checking with the warehouse team now to get that confirmation logged.\n\nBest,\nLILA Support`
      };

    case 'T-108':
      return {
        nextStep:
          'Send a return label right away while still inside the 30-day delivery refund window and clear the overdue reply.',
        draftReply: `Hi ${ticket.customer},\n\nThanks for your patience getting a reply. Since your unit is still within 30 days of delivery, I can help set up your return—let me know if you'd like me to send over the return label details next.\n\nBest,\nLILA Support`
      };

    case 'T-102':
    case 'T-103':
      return {
        nextStep:
          'Log under the shared Firmware 2.4.1 mid-cycle stop cluster, avoid basic "restart" loops, and provide a clear update.',
        draftReply: `Hi ${ticket.customer},\n\nThanks for flagging that your unit is stopping/pausing mid-cycle on firmware 2.4.1. We're tracking this behavior across units on 2.4.1 and looking into the cause—I'll share what we need next rather than asking you to keep restarting.\n\nBest,\nLILA Support`
      };

    default:
      return {
        nextStep:
          'Reply within the 1-business-day rule with a clear, helpful answer tailored to the customer request.',
        draftReply: `Hi ${ticket.customer},\n\nThanks for reaching out to LILA! I'm following up on your message (${ticket.ticket_id}) and will make sure you have clear next steps today.\n\nBest,\nLILA Support`
      };
  }
}