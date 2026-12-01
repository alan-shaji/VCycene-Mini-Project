import React from 'react';
import { Search } from 'lucide-react';

export default function FilterBar({
  filterMode,
  onFilterChange,
  searchQuery,
  onSearchChange,
  totalCount,
  urgentCount,
  openCount
}) {
  const buttons = [
    { id: 'ALL', label: `All Tickets (${totalCount})` },
    { id: 'P1', label: `Urgent First (${urgentCount})` },
    { id: 'OPEN_ONLY', label: `Still Open (${openCount})` }
  ];

  return (
    <div className="filter-bar">
      {buttons.map((btn) => {
        const active = filterMode === btn.id;
        return (
          <button
            key={btn.id}
            className={`btn ${active ? 'btn-active' : ''}`}
            onClick={() => onFilterChange(btn.id)}
          >
            {btn.label}
          </button>
        );
      })}

      <div className="search-box">
        <Search size={15} className="search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder="Search name, ticket ID, or issue..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>
    </div>
  );
}