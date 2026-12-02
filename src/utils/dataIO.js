const CSV_HEADERS = [
  'ticket_id',
  'customer',
  'country',
  'opened',
  'delivered',
  'firmware',
  'issue',
  'status',
  'last_reply_date',
  'last_reply_from',
  'ack_status',
  'notes'
];

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTicketsToCSV(tickets, filename = 'lila-support-queue.csv') {
  const rows = tickets.map((t) =>
    [
      t.ticket_id,
      t.customer,
      t.country,
      t.opened,
      t.delivered,
      t.firmware,
      t.issue,
      t.status,
      t.last_reply_date,
      t.last_reply_from,
      t.ackStatus || 'not_sent',
      t.notes || ''
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const csvContent = [CSV_HEADERS.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function splitCsvLine(line) {
  const values = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  values.push(current.trim());
  return values;
}

export function parseUploadedCSV(rawText, fallbackOpenedDate = '2026-10-05') {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error('CSV must include a header row and at least one ticket row.');
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const colIndex = (name, altNames = []) => {
    const all = [name, ...altNames];
    for (const key of all) {
      const idx = headers.indexOf(key);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const idxId = colIndex('ticket_id', ['id', 'ticket']);
  const idxCustomer = colIndex('customer', ['name', 'user']);
  const idxCountry = colIndex('country', ['region']);
  const idxOpened = colIndex('opened', ['opened_date', 'created_at']);
  const idxDelivered = colIndex('delivered', ['delivered_date', 'delivery_date']);
  const idxFirmware = colIndex('firmware', ['fw', 'version']);
  const idxIssue = colIndex('issue', ['description', 'message', 'summary']);
  const idxStatus = colIndex('status', ['state']);
  const idxLastReplyDate = colIndex('last_reply_date', ['last_reply', 'updated_at']);
  const idxLastReplyFrom = colIndex('last_reply_from', ['reply_from', 'last_sender']);
  const idxAckStatus = colIndex('ack_status', ['ack', 'acknowledgment']);
  const idxNotes = colIndex('notes', ['note']);

  const parsed = lines.slice(1).map((line, i) => {
    const cols = splitCsvLine(line);
    const get = (idx, def = '') => (idx >= 0 && cols[idx] !== undefined ? cols[idx] : def);

    const id = get(idxId) || `T-${200 + i + 1}`;
    const rawAck = get(idxAckStatus, 'not_sent').toLowerCase();
    const ackStatus =
      rawAck === 'sent' || rawAck === 'acknowledged' || rawAck === 'true'
        ? 'sent'
        : rawAck === 'draft_ready'
        ? 'draft_ready'
        : 'not_sent';

    return {
      ticket_id: id,
      customer: get(idxCustomer, 'Customer'),
      country: get(idxCountry, 'CA'),
      opened: get(idxOpened, fallbackOpenedDate),
      delivered: get(idxDelivered, fallbackOpenedDate),
      firmware: get(idxFirmware, '2.4.1'),
      issue: get(idxIssue, 'Support inquiry'),
      status: (get(idxStatus, 'open') || 'open').toLowerCase(),
      last_reply_date: get(idxLastReplyDate, get(idxOpened, fallbackOpenedDate)),
      last_reply_from: get(idxLastReplyFrom, 'customer').toLowerCase(),
      ackStatus,
      notes: get(idxNotes, ''),
      noteHistory: []
    };
  });

  if (parsed.length === 0) {
    throw new Error('No valid ticket rows found in CSV.');
  }

  return parsed;
}

export function mergeImportedTickets(existingTickets, importedTickets, mode = 'replace') {
  if (mode === 'replace') {
    return importedTickets;
  }

  const byId = new Map(existingTickets.map((t) => [t.ticket_id, t]));
  for (const incoming of importedTickets) {
    const prev = byId.get(incoming.ticket_id);
    if (prev) {
      byId.set(incoming.ticket_id, {
        ...prev,
        ...incoming,
        noteHistory: incoming.noteHistory?.length ? incoming.noteHistory : prev.noteHistory || []
      });
    } else {
      byId.set(incoming.ticket_id, incoming);
    }
  }
  return Array.from(byId.values());
}