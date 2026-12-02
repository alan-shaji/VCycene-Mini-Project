import React, { useRef, useState } from 'react';
import { RotateCcw, FileSpreadsheet, Upload } from 'lucide-react';
import { TODAY_STR } from '../utils/triageEngine';

export default function HeaderBar({ onReset, onExportCsv, onImportCsv }) {
  const fileInputRef = useRef(null);
  const [importMode, setImportMode] = useState('replace');

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportCsv(reader.result, importMode);
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <header className="header">
      <div>
        <h1 className="header-title">LILA Customer Support Queue</h1>
        <p className="header-subtitle">
          Prioritizes tickets by reply SLA, 30-day refund window, 14-day damage claim window, and warehouse confirmation.
        </p>
      </div>

      <div className="header-actions no-print">
        <span className="badge-date">Scenario Date: {TODAY_STR} (Mon)</span>

        <select
          aria-label="CSV import mode"
          className="select-inline"
          value={importMode}
          onChange={(e) => setImportMode(e.target.value)}
          title="Choose whether an uploaded CSV replaces the queue or appends/updates by ticket_id"
        >
          <option value="replace">Import: Replace Queue</option>
          <option value="merge">Import: Append / Update</option>
        </select>

        <button
          type="button"
          className="btn"
          onClick={() => fileInputRef.current?.click()}
          title="Upload a CSV file to load or update tickets"
        >
          <Upload size={15} /> Import CSV
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />

        <button
          type="button"
          className="btn"
          onClick={onExportCsv}
          title="Download current tickets, statuses, and notes as CSV"
        >
          <FileSpreadsheet size={15} /> Export CSV
        </button>

        <button
          type="button"
          className="btn"
          onClick={onReset}
          title="Restore the original 12 sample tickets"
        >
          <RotateCcw size={15} /> Reset 12 Tickets
        </button>
      </div>
    </header>
  );
}