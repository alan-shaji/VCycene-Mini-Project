import React, { useState, useEffect, useMemo } from 'react';
import { STORAGE_KEY, parseTicketsCSV } from './ticketsData';
import { analyzeTicket } from './utils/triageEngine';
import HeaderBar from './components/HeaderBar';
import ClusterBanner from './components/ClusterBanner';
import StatsStrip from './components/StatsStrip';
import VisualCharts from './components/VisualCharts';
import FilterBar from './components/FilterBar';
import TicketList from './components/TicketList';
import TicketDetail from './components/TicketDetail';

function loadInitialTickets() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Could not read saved tickets from localStorage:', err);
  }
  return parseTicketsCSV();
}

export default function App() {
  const [tickets, setTickets] = useState(loadInitialTickets);
  const [selectedId, setSelectedId] = useState('T-104');
  const [filterMode, setFilterMode] = useState('ALL');
  const [clusterOnly, setClusterOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
    } catch (err) {
      console.error('Could not save tickets to localStorage:', err);
    }
  }, [tickets]);

  const analyzedTickets = useMemo(() => {
    return tickets
      .map((t) => ({
        ...t,
        analysis: analyzeTicket(t, tickets)
      }))
      .sort((a, b) => b.analysis.score - a.analysis.score);
  }, [tickets]);

  const clusterTickets = useMemo(
    () => analyzedTickets.filter((t) => t.analysis.isFirmwareBugCluster && t.status !== 'resolved'),
    [analyzedTickets]
  );

  const urgentCount = analyzedTickets.filter((t) => t.analysis.tier === 'P1').length;
  const openCount = analyzedTickets.filter((t) => t.status !== 'resolved').length;
  const resolvedCount = analyzedTickets.filter((t) => t.status === 'resolved').length;
  const lateReplyCount = analyzedTickets.filter(
    (t) => t.status !== 'resolved' && t.analysis.ruleBadges.some((b) => b.includes('Overdue'))
  ).length;

  const visibleTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return analyzedTickets.filter((t) => {
      if (clusterOnly && !t.analysis.isFirmwareBugCluster) return false;
      if (filterMode === 'P1' && t.analysis.tier !== 'P1') return false;
      if (filterMode === 'OPEN_ONLY' && t.status === 'resolved') return false;

      if (q) {
        const hay = `${t.ticket_id} ${t.customer} ${t.issue} ${t.firmware} ${t.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [analyzedTickets, clusterOnly, filterMode, searchQuery]);

  const selectedTicket =
    analyzedTickets.find((t) => t.ticket_id === selectedId) || visibleTickets[0] || null;

  const handleStatusChange = (ticketId, newStatus) => {
    setTickets((prev) =>
      prev.map((t) => (t.ticket_id === ticketId ? { ...t, status: newStatus } : t))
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

  const handleReset = () => {
    localStorage.removeItem(STORAGE_KEY);
    const fresh = parseTicketsCSV();
    setTickets(fresh);
    setSelectedId('T-104');
    setFilterMode('ALL');
    setClusterOnly(false);
    setSearchQuery('');
  };

  return (
    <div className="container">
      <HeaderBar onReset={handleReset} onExportPdf={() => window.print()} />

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
        filterMode={filterMode}
        onFilterChange={setFilterMode}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        totalCount={analyzedTickets.length}
        urgentCount={urgentCount}
        openCount={openCount}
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
          onAddNote={handleAddNote}
        />
      </div>
    </div>
  );
}