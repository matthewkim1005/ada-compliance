import React, { useState, useEffect, useRef } from 'react';
import ConfigPanel from './components/ConfigPanel';
import ProgressLog from './components/ProgressLog';
import ResultsView from './components/ResultsView';
import ExportButton from './components/ExportButton';

function App() {
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState([]);
  const [results, setResults] = useState([]);
  const [activeTab, setActiveTab] = useState('config');

  const cleanupRefs = useRef([]);

  useEffect(() => {
    const removeProgress = window.electronAPI.onProgress((message) => {
      setLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), message }]);
    });

    const removeResult = window.electronAPI.onResult((result) => {
      setResults(prev => [...prev, result]);
    });

    const removeComplete = window.electronAPI.onComplete(() => {
      setIsRunning(false);
      setActiveTab('results');
    });

    cleanupRefs.current = [removeProgress, removeResult, removeComplete];

    return () => {
      cleanupRefs.current.forEach(fn => fn());
    };
  }, []);

  const handleStartAudit = async (config) => {
    setIsRunning(true);
    setLogs([]);
    setResults([]);
    setActiveTab('progress');

    const response = await window.electronAPI.startAudit(config);
    if (response.error) {
      setLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), message: `Error: ${response.error}` }]);
      setIsRunning(false);
    }
  };

  const handleStopAudit = async () => {
    await window.electronAPI.stopAudit();
    setIsRunning(false);
  };

  const totalViolations = results.reduce((sum, r) => sum + r.summary.totalViolations, 0);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <h1>Compliance Checker</h1>
          <span className="subtitle">ADA/WCAG 2.1 AA Audit Tool</span>
        </div>
        {results.length > 0 && (
          <div className="header-stats">
            <span className="stat">{results.length} page(s)</span>
            <span className="stat violations">{totalViolations} violation(s)</span>
          </div>
        )}
      </header>

      <nav className="tab-nav">
        <button
          className={`tab-btn ${activeTab === 'config' ? 'active' : ''}`}
          onClick={() => setActiveTab('config')}
        >
          Configuration
        </button>
        <button
          className={`tab-btn ${activeTab === 'progress' ? 'active' : ''}`}
          onClick={() => setActiveTab('progress')}
        >
          Progress {isRunning && <span className="pulse" />}
        </button>
        <button
          className={`tab-btn ${activeTab === 'results' ? 'active' : ''}`}
          onClick={() => setActiveTab('results')}
          disabled={results.length === 0}
        >
          Results {results.length > 0 && `(${results.length})`}
        </button>
      </nav>

      <main className="app-main">
        {activeTab === 'config' && (
          <ConfigPanel
            onStart={handleStartAudit}
            onStop={handleStopAudit}
            isRunning={isRunning}
          />
        )}
        {activeTab === 'progress' && (
          <ProgressLog logs={logs} isRunning={isRunning} />
        )}
        {activeTab === 'results' && (
          <div className="results-container">
            <div className="results-toolbar">
              <ExportButton results={results} />
            </div>
            <ResultsView results={results} />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
