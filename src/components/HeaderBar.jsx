import React from 'react';
import { RotateCcw, FileDown } from 'lucide-react';
import { TODAY_STR } from '../utils/triageEngine';

export default function HeaderBar({ onReset, onExportPdf }) {
  return (
    <header className="header">
      <div>
        <h1 className="header-title">LILA Customer Support Queue</h1>
        <p className="header-subtitle">
          Shows who needs help first based on reply time, return rules, damage deadlines, and warehouse checks.
        </p>
      </div>

      <div className="header-actions no-print">
        <span className="badge-date">Today in exercise: {TODAY_STR} (Monday)</span>
        <button className="btn" onClick={onExportPdf} title="Save or print a PDF summary of this queue">
          <FileDown size={15} /> Export PDF
        </button>
        <button className="btn" onClick={onReset} title="Start over with the original 12 tickets">
          <RotateCcw size={15} /> Reset to Original 12
        </button>
      </div>
    </header>
  );
}