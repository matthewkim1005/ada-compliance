import React, { useState, useEffect } from 'react';

function ConfigPanel({ onStart, onStop, isRunning }) {
  const [url, setUrl] = useState('');
  const [anthropicKey, setAnthropicKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [aiProvider, setAiProvider] = useState('anthropic');
  const [crawlDepth, setCrawlDepth] = useState(2);
  const [maxPages, setMaxPages] = useState(10);

  useEffect(() => {
    const savedAnthropicKey = localStorage.getItem('anthropic-api-key');
    const savedOpenaiKey = localStorage.getItem('openai-api-key');
    const savedProvider = localStorage.getItem('ai-provider');
    if (savedAnthropicKey) setAnthropicKey(savedAnthropicKey);
    if (savedOpenaiKey) setOpenaiKey(savedOpenaiKey);
    if (savedProvider) setAiProvider(savedProvider);
  }, []);

  const handleKeyChange = (provider, value) => {
    const storageKey = `${provider}-api-key`;
    if (provider === 'anthropic') {
      setAnthropicKey(value);
    } else {
      setOpenaiKey(value);
    }
    if (value) {
      localStorage.setItem(storageKey, value);
    } else {
      localStorage.removeItem(storageKey);
    }
  };

  const handleProviderChange = (value) => {
    setAiProvider(value);
    localStorage.setItem('ai-provider', value);
  };

  const handleStart = () => {
    if (!url.trim()) return;

    let targetUrl = url.trim();
    if (!/^https?:\/\//i.test(targetUrl)) {
      targetUrl = 'https://' + targetUrl;
    }

    const activeKey = aiProvider === 'anthropic' ? anthropicKey.trim() : openaiKey.trim();

    onStart({
      url: targetUrl,
      apiKey: activeKey,
      aiProvider,
      crawlDepth: parseInt(crawlDepth, 10) || 2,
      maxPages: parseInt(maxPages, 10) || 10,
    });
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !isRunning && url.trim()) {
      handleStart();
    }
  };

  return (
    <div className="config-panel">
      <h2>Audit Configuration</h2>

      <div className="form-group">
        <label>Target URL</label>
        <input
          type="url"
          placeholder="https://example.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isRunning}
        />
      </div>

      <div className="form-group">
        <label>AI Provider</label>
        <div className="provider-toggle">
          <button
            type="button"
            className={`toggle-btn ${aiProvider === 'anthropic' ? 'active' : ''}`}
            onClick={() => handleProviderChange('anthropic')}
            disabled={isRunning}
          >
            Anthropic (Claude)
          </button>
          <button
            type="button"
            className={`toggle-btn ${aiProvider === 'openai' ? 'active' : ''}`}
            onClick={() => handleProviderChange('openai')}
            disabled={isRunning}
          >
            OpenAI (GPT-5.5)
          </button>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Anthropic API Key</label>
          <input
            type="password"
            placeholder="sk-ant-..."
            value={anthropicKey}
            onChange={(e) => handleKeyChange('anthropic', e.target.value)}
            disabled={isRunning}
          />
        </div>
        <div className="form-group">
          <label>OpenAI API Key</label>
          <input
            type="password"
            placeholder="sk-..."
            value={openaiKey}
            onChange={(e) => handleKeyChange('openai', e.target.value)}
            disabled={isRunning}
          />
        </div>
      </div>
      <div className="form-hint" style={{ marginTop: '-0.75rem', marginBottom: '1.25rem' }}>
        Keys saved to local storage. The selected provider is used for AI-powered checks. Leave both empty for axe-core only.
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Crawl Depth</label>
          <input
            type="number"
            min="0"
            max="5"
            value={crawlDepth}
            onChange={(e) => setCrawlDepth(e.target.value)}
            disabled={isRunning}
          />
          <div className="form-hint">0 = single page, 1 = page + direct links, etc.</div>
        </div>

        <div className="form-group">
          <label>Max Pages</label>
          <input
            type="number"
            min="1"
            max="100"
            value={maxPages}
            onChange={(e) => setMaxPages(e.target.value)}
            disabled={isRunning}
          />
          <div className="form-hint">Maximum number of pages to audit</div>
        </div>
      </div>

      <div className="btn-group">
        {!isRunning ? (
          <button
            className="btn btn-primary"
            onClick={handleStart}
            disabled={!url.trim()}
          >
            Start Audit
          </button>
        ) : (
          <button className="btn btn-danger" onClick={onStop}>
            Stop Audit
          </button>
        )}
      </div>
    </div>
  );
}

export default ConfigPanel;
