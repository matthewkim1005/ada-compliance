import React, { useEffect, useRef } from 'react';

function ProgressLog({ logs, isRunning }) {
  const logEndRef = useRef(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="progress-panel">
      <h2>
        Audit Progress
        {isRunning && <span className="pulse" />}
      </h2>

      <div className="log-container">
        {logs.length === 0 ? (
          <div className="log-entry">
            <span className="log-message">Waiting to start...</span>
          </div>
        ) : (
          logs.map((log, i) => (
            <div key={i} className="log-entry">
              <span className="log-time">{log.time}</span>
              <span className="log-message">{log.message}</span>
            </div>
          ))
        )}
        <div ref={logEndRef} />
      </div>
    </div>
  );
}

export default ProgressLog;
