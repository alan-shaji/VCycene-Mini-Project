import React, { useState, useEffect, useMemo } from 'react';
import { STORAGE_KEY, parseTicketsCSV } from './ticketsData';
import { analyzeTicket, TODAY_STR } from './utils/triageEngine';
import { FILTER_TAGS } from './utils/tagFilters';
import { exportTicketsToCSV, parseUploadedCSV, mergeImportedTickets } from './utils/dataIO';
import HeaderBar from './components/HeaderBar';
import ClusterBanner from './components/ClusterBanner';
import StatsStrip from './components/StatsStrip';
import VisualCharts from './components/VisualCharts';
import FilterBar from './components/FilterBar';
import TicketList from './components/TicketList';
import TicketDetail from './components/TicketDetail';

const PRIORITY_META = {
  P1: { tier: 'P1', tierLabel: 'Urgent (Manual)', score: 1000 },
  P2: { tier: 'P2', tierLabel: 'High (Manual)', score: 500 },
  P3: { tier: 'P3', tierLabel: 'Standard (Manual)', score: 100 }
};

function normalizeTickets(list) {
  return (list || []).map((t) => ({
    ...t,
    ackStatus: t.ackStatus || 'not_sent',
    managerApproval: Boolean(t.managerApproval),
    manualPriority: t.manualPriority || null,
    noteHistory: Array.isArray(t.noteHistory) ? t.noteHistory : []
  }));
}

function loadInitialTickets() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return normalizeTickets(parsed);
      }
    }
  } catch (err) {
    console.error('Could not read saved tickets from localStorage:', err);
  }
  return normalizeTickets(parseTicketsCSV());
}

export default function App() {
  const [tickets, setTickets] = useState(loadInitialTickets);
  const [selectedId, setSelectedId] = useState('T-104');
  const [activeTag, setActiveTag] = useState('ALL');
  const [clusterOnly, setClusterOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [bannerMessage, setBannerMessage] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
    } catch (err) {
      console.error('Could not save tickets to localStorage:', err);
    }
  }, [tickets]);

  const analyzedTickets = useMemo(() => {
    return tickets
      .map((t) => {
        const baseAnalysis = analyzeTicket(t, tickets);
        const override = t.manualPriority ? PRIORITY_META[t.manualPriority] : null;
        const analysis = override
          ? {
              ...baseAnalysis,
              tier: override.tier,
              tierLabel: override.tierLabel,
              score: override.score,
              isManualPriority: true,
              reasons: [
                `Manual priority set to ${override.tier} by Support Ops.`,
                ...(baseAnalysis.reasons || [])
              ],
              ruleBadges: ['Manual Priority', ...(baseAnalysis.ruleBadges || [])]
            }
          : baseAnalysis;

        return { ...t, analysis };
      })
      .sort((a, b) => b.analysis.score - a.analysis.score);
  }, [tickets]);

  const tagCounts = useMemo(() => {
    const counts = {};
    for (const tag of FILTER_TAGS) {
      counts[tag.id] = analyzedTickets.filter((t) => tag.matches(t)).length;
    }
    return counts;
  }, [analyzedTickets]);

  const clusterTickets = useMemo(
    () => analyzedTickets.filter((t) => t.analysis.isFirmwareBugCluster && t.status !== 'resolved'),
    [analyzedTickets]
  );

  const urgentCount = tagCounts.URGENT_P1 ?? 0;
  const resolvedCount = analyzedTickets.filter((t) => t.status === 'resolved').length;
  const lateReplyCount = tagCounts.REPLY_SLA ?? 0;

  const visibleTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const currentTagObj = FILTER_TAGS.find((f) => f.id === activeTag) || FILTER_TAGS[0];

    return analyzedTickets.filter((t) => {
      if (clusterOnly && !t.analysis.isFirmwareBugCluster) return false;
      if (!currentTagObj.matches(t)) return false;

      if (q) {
        const hay = `${t.ticket_id} ${t.customer} ${t.issue} ${t.firmware} ${t.status} ${t.ackStatus} ${
          t.manualPriority || ''
        } ${t.managerApproval ? 'manager approval' : ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [analyzedTickets, clusterOnly, activeTag, searchQuery]);

  const selectedTicket =
    analyzedTickets.find((t) => t.ticket_id === selectedId) || visibleTickets[0] || null;

  const handleStatusChange = (ticketId, newStatus) => {
    setTickets((prev) =>
      prev.map((t) => (t.ticket_id === ticketId ? { ...t, status: newStatus } : t))
    );
  };

  const handleAckChange = (ticketId, newAckStatus) => {
    setTickets((prev) =>
      prev.map((t) => (t.ticket_id === ticketId ? { ...t, ackStatus: newAckStatus } : t))
    );
  };

  const handleSendAck = (ticketId, draftReply) => {
    const ackNote = {
      timestamp: TODAY_STR,
      author: 'Support Ops',
      text: draftReply
        ? 'Acknowledgment logged & email prepared for customer.'
        : 'Acknowledgment logged for customer.'
    };

    setTickets((prev) =>
      prev.map((t) =>
        t.ticket_id === ticketId
          ? {
              ...t,
              ackStatus: 'sent',
              notes: ackNote.text,
              noteHistory: [...(t.noteHistory || []), ackNote]
            }
          : t
      )
    );
    setBannerMessage(`Logged acknowledgment for ${ticketId}.`);
  };

  const handleRequestManagerApproval = (ticketId) => {
    const approvalNote = {
      timestamp: TODAY_STR,
      author: 'Support Ops',
      text: 'Sent to manager for approval / rule override review.'
    };

    setTickets((prev) =>
      prev.map((t) =>
        t.ticket_id === ticketId
          ? {
              ...t,
              managerApproval: true,
              status: t.status === 'resolved' ? t.status : 'waiting on manager',
              notes: approvalNote.text,
              noteHistory: [...(t.noteHistory || []), approvalNote]
            }
          : t
      )
    );
    setBannerMessage(`Sent ${ticketId} to manager for approval.`);
  };

  const handlePriorityChange = (ticketId, nextPriority) => {
    const normalized = nextPriority === 'AUTO' ? null : nextPriority;
    const priorityNote = {
      timestamp: TODAY_STR,
      author: 'Support Ops',
      text: normalized
        ? `Priority manually changed to ${normalized}.`
        : 'Priority reset to automatic house-rule triage.'
    };

    setTickets((prev) =>
      prev.map((t) =>
        t.ticket_id === ticketId
          ? {
              ...t,
              manualPriority: normalized,
              notes: priorityNote.text,
              noteHistory: [...(t.noteHistory || []), priorityNote]
            }
          : t
      )
    );
    setBannerMessage(
      normalized
        ? `Updated ${ticketId} priority to ${normalized}.`
        : `Reset ${ticketId} to automatic rule priority.`
    );
  };

  const handleAddNote = (ticketId, noteObj) => {
    setTickets((prev) =>
      prev.map((t) =>
        t.ticket_id === ticketId
          ? {
              ...t,
              notes: noteObj.text,
              noteHistory: [...(t.noteHistory || []), noteObj]
            }
          : t
      )
    );
  };

  const handleImportCsv = (rawCsvText, mode) => {
    try {
      const parsedRows = parseUploadedCSV(rawCsvText, TODAY_STR);
      const nextTickets = normalizeTickets(mergeImportedTickets(tickets, parsedRows, mode));
      setTickets(nextTickets);
      setActiveTag('ALL');
      setClusterOnly(false);
      if (nextTickets[0]?.ticket_id) {
        setSelectedId(nextTickets[0].ticket_id);
      }
      setBannerMessage(
        mode === 'replace'
          ? `Loaded ${parsedRows.length} tickets from CSV (replaced queue).`
          : `Processed ${parsedRows.length} tickets from CSV (merged into queue).`
      );
    } catch (err) {
      setBannerMessage(`CSV import error: ${err.message}`);
    }
  };

  const handleExportCsv = () => {
    exportTicketsToCSV(tickets, `lila-tickets-${TODAY_STR}.csv`);
    setBannerMessage(`Exported ${tickets.length} tickets to CSV.`);
  };

  const handleReset = () => {
    localStorage.removeItem(STORAGE_KEY);
    const fresh = normalizeTickets(parseTicketsCSV());
    setTickets(fresh);
    setSelectedId('T-104');
    setActiveTag('ALL');
    setClusterOnly(false);
    setSearchQuery('');
    setBannerMessage('Restored the original 12 sample tickets.');
  };

  return (
    <div className="container">
      <HeaderBar
        onReset={handleReset}
        onExportCsv={handleExportCsv}
        onImportCsv={handleImportCsv}
      />

      {bannerMessage && (
        <div className="notice-bar">
          <span>{bannerMessage}</span>
          <button
            type="button"
            className="notice-dismiss"
            onClick={() => setBannerMessage('')}
            aria-label="Dismiss notice"
          >
            Dismiss
          </button>
        </div>
      )}

      <ClusterBanner
        clusterTickets={clusterTickets}
        isFiltered={clusterOnly}
        onToggleFilter={() => setClusterOnly((prev) => !prev)}
      />

      <StatsStrip
        urgentCount={urgentCount}
        lateReplyCount={lateReplyCount}
        totalCount={analyzedTickets.length}
        resolvedCount={resolvedCount}
      />

      <VisualCharts tickets={analyzedTickets} />

      <FilterBar
        activeTag={activeTag}
        onTagChange={setActiveTag}
        tagCounts={tagCounts}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <div className="workspace-grid">
        <TicketList
          tickets={visibleTickets}
          selectedId={selectedTicket?.ticket_id}
          onSelect={setSelectedId}
        />

        <TicketDetail
          ticket={selectedTicket}
          onStatusChange={handleStatusChange}
          onAckChange={handleAckChange}
          onSendAck={handleSendAck}
          onRequestManagerApproval={handleRequestManagerApproval}
          onPriorityChange={handlePriorityChange}
          onAddNote={handleAddNote}
        />
      </div>
    </div>
  );
}