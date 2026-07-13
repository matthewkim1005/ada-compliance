import React, { useState, useRef, useEffect } from 'react';

function ExportButton({ results }) {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleExport = async (format) => {
    setShowMenu(false);
    const response = await window.electronAPI.exportReport({ results, format });
    if (response.error) {
      console.error('Export failed:', response.error);
    }
  };

  return (
    <div className="export-dropdown" ref={menuRef}>
      <button
        className="btn btn-secondary"
        onClick={() => setShowMenu(!showMenu)}
        disabled={results.length === 0}
      >
        Export Report
      </button>

      {showMenu && (
        <div className="export-menu">
          <button onClick={() => handleExport('html')}>
            Export as HTML
          </button>
          <button onClick={() => handleExport('json')}>
            Export as JSON
          </button>
        </div>
      )}
    </div>
  );
}

export default ExportButton;
