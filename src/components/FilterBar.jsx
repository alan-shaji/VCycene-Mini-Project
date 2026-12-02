import React from 'react';
import { Search } from 'lucide-react';
import { FILTER_TAGS } from '../utils/tagFilters';

export default function FilterBar({
  activeTag,
  onTagChange,
  tagCounts,
  searchQuery,
  onSearchChange
}) {
  return (
    <div className="filter-section no-print">
      <div className="filter-tags-row" role="tablist" aria-label="Queue filter tags">
        {FILTER_TAGS.map((tag) => {
          const isActive = activeTag === tag.id;
          const count = tagCounts[tag.id] ?? 0;

          return (
            <button
              key={tag.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`btn ${isActive ? 'btn-active' : ''}`}
              onClick={() => onTagChange(tag.id)}
            >
              {tag.label} ({count})
            </button>
          );
        })}
      </div>

      <div className="search-box">
        <Search size={15} className="search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder="Search customer, ticket ID, firmware, or issue..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>
    </div>
  );
}