import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  X,
  KeyRound,
  Eye,
  EyeOff,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Shield,
  Sparkles,
  Volume2,
  Code2,
  RefreshCw,
  Search,
  Mic,
  Check,
  Sliders,
  Cpu,
} from 'lucide-react';
import {
  AI_PROVIDERS,
  CREATIVITY_PRESETS,
  DEV_IMAGE_MODELS,
  DEV_VIDEO_MODELS,
  EFFORT_LEVELS,
} from '../config/santaConfig';
import { fetchProviderModels, testProviderConnection } from '../services/aiClient';
import {
  ELEVENLABS_MODELS,
  ELEVENLABS_VOICE_CATALOG,
  GROQ_VOICE_CATALOG,
  OPENROUTER_VOICE_CATALOG,
  STT_PROVIDERS,
  TTS_PROVIDERS,
  fetchElevenLabsVoices,
  synthesizeSpeechUrl,
} from '../services/audioService';

export default function SettingsModal({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  effortId = 'medium',
  onChangeEffortId,
  voiceConfig,
  onSaveVoiceConfig,
  devConfig,
  onSaveDevConfig,
  initialTab = 'models',
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [draft, setDraft] = useState(config);
  const [effortDraft, setEffortDraft] = useState(effortId || 'medium');
  const [voiceDraft, setVoiceDraft] = useState(voiceConfig);
  const [devDraft, setDevDraft] = useState(devConfig);

  const [showKey, setShowKey] = useState(false);
  const [showOrVoiceKey, setShowOrVoiceKey] = useState(false);
  const [showGroqVoiceKey, setShowGroqVoiceKey] = useState(false);
  const [showElevenKey, setShowElevenKey] = useState(false);
  const [showDevKey, setShowDevKey] = useState(false);
  const [showCustomModelInput, setShowCustomModelInput] = useState(false);

  const [testStatus, setTestStatus] = useState({ state: 'idle', message: '' });
  const [voiceTestStatus, setVoiceTestStatus] = useState({ state: 'idle', message: '' });

  // Unified live model catalog per provider
  const [catalogByProvider, setCatalogByProvider] = useState({});
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState('');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [freeOnly, setFreeOnly] = useState(true);

  const [customElevenVoices, setCustomElevenVoices] = useState([]);
  const [fetchingVoices, setFetchingVoices] = useState(false);
  const [browserVoices, setBrowserVoices] = useState([]);

  const selectedProvider =
    AI_PROVIDERS.find((p) => p.id === draft.providerId) || AI_PROVIDERS[0];

  const loadProviderCatalog = useCallback(async (targetConfig) => {
    setCatalogLoading(true);
    setCatalogError('');
    try {
      const models = await fetchProviderModels(targetConfig);
      setCatalogByProvider((prev) => ({
        ...prev,
        [targetConfig.providerId]: models,
      }));
      if (targetConfig.providerId === 'ollama') {
        const ids = models.map((m) => m.id);
        setDraft((prev) => ({
          ...prev,
          ollamaModels: ids,
          model: ids.length > 0 && !ids.includes(prev.model) ? ids[0] : prev.model,
          modelsByProvider: {
            ...(prev.modelsByProvider || {}),
            ollama: ids.length > 0 && !ids.includes(prev.modelsByProvider?.ollama)
              ? ids[0]
              : prev.modelsByProvider?.ollama || prev.model,
          },
        }));
      }
      return models;
    } catch (err) {
      setCatalogError(err.message || 'Could not load models for this provider.');
      return [];
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      const normalizedSelectionMode =
        config.selectionMode || (config.manualModelOverride ? 'fixed' : 'auto');
      const normalizedDraft = {
        ...config,
        selectionMode: normalizedSelectionMode,
        creativityId: config.creativityId || 'balanced',
        effortModels: config.effortModels || {},
        customInstructions: config.customInstructions || '',
      };
      setActiveTab(initialTab || 'models');
      setDraft(normalizedDraft);
      setEffortDraft(effortId || 'medium');
      setVoiceDraft(voiceConfig);
      setDevDraft(devConfig);
      setShowCustomModelInput(false);
      setCatalogError('');
      setCatalogSearch('');
      setTestStatus({ state: 'idle', message: '' });
      setVoiceTestStatus({ state: 'idle', message: '' });

      if (window.speechSynthesis) {
        const loadVoices = () => {
          const v = window.speechSynthesis.getVoices() || [];
          setBrowserVoices(v.slice(0, 20));
        };
        loadVoices();
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }

      if (normalizedDraft.providerId === 'ollama') {
        loadProviderCatalog(normalizedDraft);
      }
    }
  }, [isOpen, initialTab, config, effortId, voiceConfig, devConfig, loadProviderCatalog]);

  const liveCatalog = useMemo(
    () => catalogByProvider[draft.providerId] || [],
    [catalogByProvider, draft.providerId]
  );

  // Merge curated static models + live fetched models (or Ollama detected models)
  const combinedModelOptions = useMemo(() => {
    const seen = new Set();
    const list = [];
    const addItem = (id, label, isFree = false, tag = '') => {
      if (!id || seen.has(id)) return;
      seen.add(id);
      list.push({ id, label: label || id, isFree, tag });
    };

    for (const m of selectedProvider.models || []) {
      addItem(m.id, m.label, Boolean(m.isFree), m.tag || '');
    }
    for (const lm of liveCatalog) {
      addItem(lm.id, lm.isFree ? `${lm.name} (Free)` : lm.name, lm.isFree, lm.tag || '');
    }
    if (draft.providerId === 'ollama') {
      for (const oid of draft.ollamaModels || []) {
        addItem(oid, `${oid} (Installed Local)`, true, 'Local');
      }
    }
    return list;
  }, [selectedProvider, liveCatalog, draft.providerId, draft.ollamaModels]);

  const filteredCatalogModels = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return liveCatalog
      .filter((m) => (draft.providerId === 'openrouter' ? !freeOnly || m.isFree : true))
      .filter((m) => !q || m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q))
      .slice(0, 60);
  }, [liveCatalog, catalogSearch, freeOnly, draft.providerId]);

  if (!isOpen) return null;

  const currentKeyForProvider =
    draft.keysByProvider?.[draft.providerId] ?? draft.apiKey ?? '';

  const getProviderKey = (pid) =>
    draft.keysByProvider?.[pid] ?? (draft.providerId === pid ? draft.apiKey : '') ?? '';

  const setProviderKey = (pid, nextKey) => {
    setDraft((prev) => ({
      ...prev,
      apiKey: prev.providerId === pid ? nextKey : prev.apiKey,
      keysByProvider: {
        ...(prev.keysByProvider || {}),
        [pid]: nextKey,
      },
    }));
  };

  const handleProviderSelect = (providerId) => {
    const nextMeta = AI_PROVIDERS.find((p) => p.id === providerId) || AI_PROVIDERS[0];
    const savedModel = draft.modelsByProvider?.[providerId] || nextMeta.defaultModel || '';
    const savedKey = draft.keysByProvider?.[providerId] || '';
    const nextDraft = {
      ...draft,
      providerId,
      model: savedModel,
      baseUrl: nextMeta.baseUrl || '',
      apiKey: savedKey,
      selectionMode: nextMeta.supportsAutoEffort ? draft.selectionMode || 'auto' : 'fixed',
    };
    setDraft(nextDraft);
    setShowCustomModelInput(false);
    setCatalogError('');
    setCatalogSearch('');
    setTestStatus({ state: 'idle', message: '' });

    if (providerId === 'ollama') {
      loadProviderCatalog(nextDraft);
    }
  };

  const handleModelChange = (nextModel, switchToFixed = true) => {
    setDraft((prev) => ({
      ...prev,
      model: nextModel,
      selectionMode: switchToFixed ? 'fixed' : prev.selectionMode,
      manualModelOverride: switchToFixed ? true : prev.manualModelOverride,
      modelsByProvider: {
        ...(prev.modelsByProvider || {}),
        [prev.providerId]: nextModel,
      },
    }));
  };

  const handleEffortModelChange = (lvlId, modelId) => {
    setDraft((prev) => {
      const pid = prev.providerId;
      const existingProviderMap = { ...(prev.effortModels?.[pid] || {}) };
      if (!modelId) {
        delete existingProviderMap[lvlId];
      } else {
        existingProviderMap[lvlId] = modelId;
      }
      return {
        ...prev,
        effortModels: {
          ...(prev.effortModels || {}),
          [pid]: existingProviderMap,
        },
      };
    });
  };

  const handleKeyChange = (nextKey) => {
    setProviderKey(draft.providerId, nextKey);
  };

  const handleLoadElevenVoices = async () => {
    setFetchingVoices(true);
    setVoiceTestStatus({ state: 'idle', message: '' });
    try {
      const list = await fetchElevenLabsVoices(voiceDraft.elevenLabsApiKey);
      setCustomElevenVoices(list);
      setVoiceTestStatus({
        state: 'success',
        message: `Loaded ${list.length} voices from your ElevenLabs account.`,
      });
    } catch (err) {
      setVoiceTestStatus({ state: 'error', message: err.message });
    } finally {
      setFetchingVoices(false);
    }
  };

  const handleTestChat = async () => {
    setTestStatus({ state: 'testing', message: 'Testing live connection...' });
    try {
      const { text, usedModel } = await testProviderConnection(draft, effortDraft);
      setTestStatus({
        state: 'success',
        message: `Connected via ${usedModel}: "${text}"`,
      });
    } catch (err) {
      setTestStatus({ state: 'error', message: err.message || 'Connection failed.' });
    }
  };

  const handleTestVoice = async () => {
    const sample = 'Ho ho ho! Your SantaMind voice is ready for Christmas wishes.';
    if (voiceDraft.ttsProvider === 'browser') {
      if (!window.speechSynthesis) {
        setVoiceTestStatus({ state: 'error', message: 'Web Speech API unavailable in this browser.' });
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(sample);
      const found = browserVoices.find((v) => v.name === voiceDraft.browserVoiceName);
      if (found) utter.voice = found;
      window.speechSynthesis.speak(utter);
      setVoiceTestStatus({ state: 'success', message: 'Playing browser voice sample!' });
      return;
    }

    setVoiceTestStatus({ state: 'testing', message: 'Synthesizing voice sample...' });
    try {
      const orKey = getProviderKey('openrouter');
      const grqKey = getProviderKey('groq');
      const url = await synthesizeSpeechUrl({
        voiceConfig: voiceDraft,
        openRouterKey: orKey,
        groqKey: grqKey,
        text: sample,
      });
      if (url) {
        const audio = new Audio(url);
        audio.onended = () => URL.revokeObjectURL(url);
        await audio.play();
        setVoiceTestStatus({ state: 'success', message: 'Playing live synthesized voice sample!' });
      }
    } catch (err) {
      setVoiceTestStatus({ state: 'error', message: err.message || 'Voice preview failed.' });
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    const cleaned = {
      ...draft,
      manualModelOverride: draft.selectionMode === 'fixed',
    };
    onSaveConfig(cleaned);
    onChangeEffortId?.(effortDraft);
    onSaveVoiceConfig(voiceDraft);
    onSaveDevConfig(devDraft);
    onClose();
  };

  const elevenVoices = customElevenVoices.length > 0 ? customElevenVoices : ELEVENLABS_VOICE_CATALOG;
  const isFixedOrLocal =
    !selectedProvider.supportsAutoEffort || draft.selectionMode === 'fixed';
  const needsOpenRouterVoiceKey =
    voiceDraft.ttsProvider === 'openrouter' || voiceDraft.sttProvider === 'openrouter';
  const needsGroqVoiceKey =
    voiceDraft.ttsProvider === 'groq' || voiceDraft.sttProvider === 'groq';

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div className="modal-card modal-card--wide">
        <div className="modal-card__head">
          <div className="modal-card__title-wrap">
            <Sparkles size={18} className="accent-ice" />
            <h2 id="settings-title">AI Models, Voice &amp; Developer Settings</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings">
            <X size={18} />
          </button>
        </div>

        <div className="settings-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'models'}
            className={`settings-tab ${activeTab === 'models' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('models')}
          >
            <Sparkles size={14} />
            <span>AI Models &amp; Style</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'voice'}
            className={`settings-tab ${activeTab === 'voice' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('voice')}
          >
            <Volume2 size={14} />
            <span>Voice &amp; Transcribe</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'developer'}
            className={`settings-tab ${activeTab === 'developer' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('developer')}
          >
            <Code2 size={14} />
            <span>Developer Studio</span>
          </button>
        </div>

        <form onSubmit={handleSave} className="modal-card__body">
          <div className="privacy-banner">
            <Shield size={16} />
            <span>
              <strong>Privacy Safe:</strong> API keys stay in your browser session only and are never saved into code.
            </span>
          </div>

          {activeTab === 'models' && (
            <>
              <div className="field-group">
                <label className="field-label">1. Choose AI Provider</label>
                <div className="provider-grid">
                  {AI_PROVIDERS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`provider-card ${draft.providerId === p.id ? 'is-selected' : ''}`}
                      onClick={() => handleProviderSelect(p.id)}
                    >
                      <div className="provider-card__top">
                        <span className="provider-card__name">{p.name}</span>
                        <span className="provider-card__badge">{p.badge}</span>
                      </div>
                      <p className="provider-card__desc">{p.helpText}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Logical Model Selection Card */}
              <div className="effort-map-card">
                <div className="effort-map-card__head">
                  <div className="routing-title-wrap">
                    <Cpu size={15} className="accent-ice" />
                    <strong>2. Model Selection</strong>
                  </div>

                  {selectedProvider.supportsAutoEffort ? (
                    <div className="routing-segmented" role="group" aria-label="Model routing mode">
                      <button
                        type="button"
                        className={`routing-seg-btn ${draft.selectionMode !== 'fixed' ? 'is-active' : ''}`}
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            selectionMode: 'auto',
                            manualModelOverride: false,
                          }))
                        }
                      >
                        Auto by Effort
                      </button>
                      <button
                        type="button"
                        className={`routing-seg-btn ${draft.selectionMode === 'fixed' ? 'is-active' : ''}`}
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            selectionMode: 'fixed',
                            manualModelOverride: true,
                          }))
                        }
                      >
                        Use Selected Model
                      </button>
                    </div>
                  ) : (
                    <span className="provider-card__badge">
                      {selectedProvider.id === 'ollama' ? 'Auto-Detected Local' : 'Direct Model'}
                    </span>
                  )}
                </div>

                {/* Mode A: Auto Effort Mapping (with editable dropdowns per Effort Level!) */}
                {selectedProvider.supportsAutoEffort && draft.selectionMode !== 'fixed' && (
                  <div className="effort-routing-wrap">
                    <div className="effort-routing-sub">
                      <span>
                        Each Effort Level picks an optimized model automatically, or you can customize any tier below:
                      </span>
                      <button
                        type="button"
                        className="inline-link-btn"
                        onClick={() => loadProviderCatalog(draft)}
                        disabled={catalogLoading}
                      >
                        <RefreshCw size={12} className={catalogLoading ? 'spin-slow' : ''} />
                        <span>{catalogLoading ? 'Fetching...' : `Fetch Live ${selectedProvider.name} Models`}</span>
                      </button>
                    </div>

                    <div className="effort-map-edit-grid">
                      {EFFORT_LEVELS.map((lvl) => {
                        const defaultId = lvl.providerModels[draft.providerId] || selectedProvider.defaultModel;
                        const customAssigned = draft.effortModels?.[draft.providerId]?.[lvl.id];
                        const activeId = customAssigned || defaultId;
                        return (
                          <div key={lvl.id} className="effort-edit-row">
                            <div className="effort-edit-row__label">
                              <span>{lvl.emoji} {lvl.shortLabel}</span>
                              <small>{lvl.description}</small>
                            </div>
                            <select
                              aria-label={`Model for ${lvl.shortLabel} effort`}
                              className="field-input field-input--compact"
                              value={activeId}
                              onChange={(e) => handleEffortModelChange(lvl.id, e.target.value)}
                            >
                              {!combinedModelOptions.some((o) => o.id === defaultId) && defaultId && (
                                <option value={defaultId}>{defaultId} (Recommended)</option>
                              )}
                              {combinedModelOptions.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.id === defaultId ? `★ ${opt.label}` : opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Mode B: Use Selected Model OR Ollama / Custom */}
                {isFixedOrLocal && (
                  <div className="selected-model-panel">
                    <div className="field-label-row">
                      <label htmlFor="model-select" className="field-label">
                        {selectedProvider.id === 'ollama'
                          ? 'Installed Local Ollama Models (No Port or Key Needed)'
                          : `Selected ${selectedProvider.name} Model`}
                      </label>
                      <button
                        type="button"
                        className="inline-link-btn"
                        onClick={() => loadProviderCatalog(draft)}
                        disabled={catalogLoading}
                      >
                        <RefreshCw size={12} className={catalogLoading ? 'spin-slow' : ''} />
                        <span>
                          {catalogLoading
                            ? 'Checking...'
                            : selectedProvider.id === 'ollama'
                              ? 'Detect Local Models'
                              : `Fetch Live ${selectedProvider.name} Models`}
                        </span>
                      </button>
                    </div>

                    {selectedProvider.id === 'ollama' ? (
                      <>
                        {combinedModelOptions.length > 0 ? (
                          <div className="ollama-model-chips">
                            {combinedModelOptions.map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                className={`ollama-chip ${draft.model === m.id ? 'is-selected' : ''}`}
                                onClick={() => handleModelChange(m.id, false)}
                              >
                                <span>{m.id}</span>
                                {draft.model === m.id && <Check size={13} />}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="field-hint">
                            Ollama is not connected on this computer yet. Start Ollama locally (with <code>OLLAMA_ORIGINS=*</code>) and click <strong>Detect Local Models</strong> — no port or model ID typing needed.
                          </p>
                        )}
                      </>
                    ) : (
                      <>
                        {combinedModelOptions.length > 0 && (
                          <select
                            id="model-select"
                            className="field-input"
                            value={
                              showCustomModelInput || !combinedModelOptions.some((m) => m.id === draft.model)
                                ? '__custom__'
                                : draft.model
                            }
                            onChange={(e) => {
                              if (e.target.value === '__custom__') {
                                setShowCustomModelInput(true);
                              } else {
                                setShowCustomModelInput(false);
                                handleModelChange(e.target.value, true);
                              }
                            }}
                          >
                            {combinedModelOptions.map((m) => (
                              <option key={m.id} value={m.id}>{m.label}</option>
                            ))}
                            <option value="__custom__">Enter Custom Model ID...</option>
                          </select>
                        )}

                        {(selectedProvider.needsBaseUrl ||
                          showCustomModelInput ||
                          combinedModelOptions.length === 0 ||
                          !combinedModelOptions.some((m) => m.id === draft.model)) && (
                          <input
                            type="text"
                            className="field-input field-input--mt"
                            value={draft.model || ''}
                            onChange={(e) => handleModelChange(e.target.value, true)}
                            placeholder="Enter exact model ID (e.g. openai/gpt-oss-120b:free)"
                            aria-label="Selected model identifier"
                          />
                        )}

                        {selectedProvider.needsBaseUrl && (
                          <div className="field-group field-input--mt">
                            <label htmlFor="base-url" className="field-label">Endpoint Base URL (OpenAI Compatible)</label>
                            <input
                              id="base-url"
                              type="url"
                              className="field-input"
                              value={draft.baseUrl || ''}
                              onChange={(e) => setDraft((prev) => ({ ...prev, baseUrl: e.target.value }))}
                              placeholder="https://api.openai.com/v1"
                            />
                          </div>
                        )}
                      </>
                    )}

                    {/* Searchable Live Catalog */}
                    {liveCatalog.length > 0 && selectedProvider.id !== 'ollama' && (
                      <div className="or-catalog-box field-input--mt">
                        <div className="or-catalog-box__controls">
                          <div className="or-search-wrap">
                            <Search size={14} />
                            <input
                              type="text"
                              value={catalogSearch}
                              onChange={(e) => setCatalogSearch(e.target.value)}
                              placeholder={`Search ${liveCatalog.length} live ${selectedProvider.name} models...`}
                            />
                          </div>
                          {selectedProvider.id === 'openrouter' && (
                            <label className="checkbox-label">
                              <input
                                type="checkbox"
                                checked={freeOnly}
                                onChange={(e) => setFreeOnly(e.target.checked)}
                              />
                              <span>Free only</span>
                            </label>
                          )}
                        </div>
                        <div className="or-catalog-list">
                          {filteredCatalogModels.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              className={`or-model-item ${draft.model === m.id ? 'is-selected' : ''}`}
                              onClick={() => handleModelChange(m.id, true)}
                            >
                              <span className="or-model-item__id">{m.id}</span>
                              <span className="or-model-item__tags">
                                {m.isFree && <span className="tag-free">FREE</span>}
                                {m.supportsImageOut && <span className="tag-img">IMG</span>}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {catalogError && (
                  <div className="test-result test-result--error">{catalogError}</div>
                )}
              </div>

              {/* 3. Answer Customization from Selected Model */}
              <div className="effort-map-card">
                <div className="effort-map-card__head">
                  <div className="routing-title-wrap">
                    <Sliders size={15} className="accent-ice" />
                    <strong>3. Customize Answers from Selected Model</strong>
                  </div>
                </div>

                <div className="custom-answer-grid">
                  <div className="field-group">
                    <label className="field-label">Creativity / Temperature</label>
                    <div className="pill-choice-row">
                      {CREATIVITY_PRESETS.map((cp) => (
                        <button
                          key={cp.id}
                          type="button"
                          className={`choice-pill ${draft.creativityId === cp.id ? 'is-active' : ''}`}
                          onClick={() => setDraft((prev) => ({ ...prev, creativityId: cp.id }))}
                          title={cp.desc}
                        >
                          {cp.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field-group">
                    <label className="field-label">Thinking Depth / Effort Level</label>
                    <div className="pill-choice-row">
                      {EFFORT_LEVELS.map((lvl) => (
                        <button
                          key={lvl.id}
                          type="button"
                          className={`choice-pill ${effortDraft === lvl.id ? 'is-active' : ''}`}
                          onClick={() => setEffortDraft(lvl.id)}
                          title={lvl.description}
                        >
                          {lvl.emoji} {lvl.shortLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="field-group">
                  <label htmlFor="custom-answer-instructions" className="field-label">
                    Custom Answer Instructions (Optional)
                  </label>
                  <textarea
                    id="custom-answer-instructions"
                    rows={2}
                    className="field-input field-textarea"
                    value={draft.customInstructions || ''}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, customInstructions: e.target.value }))
                    }
                    placeholder="e.g. Always start with TL;DR, use bullet points, show code examples cleanly, or reply in friendly Hinglish..."
                  />
                </div>
              </div>

              {/* 4. API Key (hidden automatically for local Ollama!) */}
              {selectedProvider.requiresKey && (
                <div className="field-group">
                  <div className="field-label-row">
                    <label htmlFor="api-key-input" className="field-label">
                      <KeyRound size={14} /> {selectedProvider.name} API Key
                    </label>
                    {selectedProvider.keyUrl && (
                      <a href={selectedProvider.keyUrl} target="_blank" rel="noreferrer" className="field-link">
                        <span>Get Key</span>
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>

                  <div className="key-input-wrap">
                    <input
                      id="api-key-input"
                      type={showKey ? 'text' : 'password'}
                      className="field-input"
                      value={currentKeyForProvider}
                      onChange={(e) => handleKeyChange(e.target.value)}
                      placeholder={selectedProvider.keyPlaceholder}
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      className="key-eye-btn"
                      onClick={() => setShowKey((s) => !s)}
                      aria-label={showKey ? 'Hide API key' : 'Show API key'}
                    >
                      {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={Boolean(draft.rememberInLocalStorage)}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, rememberInLocalStorage: e.target.checked }))
                      }
                    />
                    <span>Remember keys in this browser across restarts</span>
                  </label>
                </div>
              )}

              {testStatus.state !== 'idle' && (
                <div className={`test-result test-result--${testStatus.state}`}>
                  {testStatus.state === 'testing' && <Loader2 size={16} className="spin-slow" />}
                  {testStatus.state === 'success' && <CheckCircle2 size={16} />}
                  {testStatus.state === 'error' && <AlertCircle size={16} />}
                  <span>{testStatus.message}</span>
                </div>
              )}
            </>
          )}

          {activeTab === 'voice' && (
            <>
              <div className="field-group">
                <label className="field-label">Speech Output Engine (Text-to-Speech)</label>
                <div className="provider-grid">
                  {TTS_PROVIDERS.map((tp) => (
                    <button
                      key={tp.id}
                      type="button"
                      className={`provider-card ${voiceDraft.ttsProvider === tp.id ? 'is-selected' : ''}`}
                      onClick={() => setVoiceDraft((v) => ({ ...v, ttsProvider: tp.id }))}
                    >
                      <div className="provider-card__top">
                        <span className="provider-card__name">{tp.name}</span>
                        <span className="provider-card__badge">{tp.badge}</span>
                      </div>
                      <p className="provider-card__desc">{tp.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              {voiceDraft.ttsProvider === 'openrouter' && (
                <div className="field-group">
                  <label className="field-label">Select OpenRouter Free Voice (Fish Audio &amp; HeyGen)</label>
                  <div className="voice-card-grid">
                    {OPENROUTER_VOICE_CATALOG.map((vc) => {
                      const active = voiceDraft.openRouterVoiceId === vc.id;
                      return (
                        <button
                          key={vc.id}
                          type="button"
                          className={`voice-card ${active ? 'is-selected' : ''}`}
                          onClick={() => setVoiceDraft((v) => ({ ...v, openRouterVoiceId: vc.id }))}
                        >
                          <div className="voice-card__top">
                            <strong>{vc.name}</strong>
                            <span className="voice-card__tag">{vc.tag}</span>
                            {active && <Check size={14} className="accent-ice" />}
                          </div>
                          <p>{vc.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {voiceDraft.ttsProvider === 'groq' && (
                <div className="field-group">
                  <label className="field-label">Select Groq Orpheus Free Voice</label>
                  <div className="voice-card-grid">
                    {GROQ_VOICE_CATALOG.map((vc) => {
                      const active = voiceDraft.groqVoiceId === vc.id;
                      return (
                        <button
                          key={vc.id}
                          type="button"
                          className={`voice-card ${active ? 'is-selected' : ''}`}
                          onClick={() => setVoiceDraft((v) => ({ ...v, groqVoiceId: vc.id }))}
                        >
                          <div className="voice-card__top">
                            <strong>{vc.name}</strong>
                            <span className="voice-card__tag">{vc.tag}</span>
                            {active && <Check size={14} className="accent-ice" />}
                          </div>
                          <p>{vc.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {voiceDraft.ttsProvider === 'elevenlabs' && (
                <>
                  <div className="field-row">
                    <div className="field-group">
                      <div className="field-label-row">
                        <label htmlFor="eleven-key" className="field-label">
                          <KeyRound size={14} /> ElevenLabs API Key
                        </label>
                        <button
                          type="button"
                          className="inline-link-btn"
                          onClick={handleLoadElevenVoices}
                          disabled={fetchingVoices}
                        >
                          <RefreshCw size={12} className={fetchingVoices ? 'spin-slow' : ''} />
                          <span>Load My Voices</span>
                        </button>
                      </div>
                      <div className="key-input-wrap">
                        <input
                          id="eleven-key"
                          type={showElevenKey ? 'text' : 'password'}
                          className="field-input"
                          value={voiceDraft.elevenLabsApiKey || ''}
                          onChange={(e) =>
                            setVoiceDraft((v) => ({ ...v, elevenLabsApiKey: e.target.value }))
                          }
                          placeholder="sk_..."
                          autoComplete="off"
                        />
                        <button
                          type="button"
                          className="key-eye-btn"
                          onClick={() => setShowElevenKey((s) => !s)}
                          aria-label="Toggle ElevenLabs key visibility"
                        >
                          {showElevenKey ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    <div className="field-group">
                      <label htmlFor="eleven-model" className="field-label">ElevenLabs Model</label>
                      <select
                        id="eleven-model"
                        className="field-input"
                        value={voiceDraft.elevenLabsModelId || 'eleven_flash_v2_5'}
                        onChange={(e) =>
                          setVoiceDraft((v) => ({ ...v, elevenLabsModelId: e.target.value }))
                        }
                      >
                        {ELEVENLABS_MODELS.map((m) => (
                          <option key={m.id} value={m.id}>{m.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="field-group">
                    <label className="field-label">Choose ElevenLabs Voice</label>
                    <div className="voice-card-grid">
                      {elevenVoices.map((vc) => {
                        const active = voiceDraft.elevenLabsVoiceId === vc.id;
                        return (
                          <button
                            key={vc.id}
                            type="button"
                            className={`voice-card ${active ? 'is-selected' : ''}`}
                            onClick={() => setVoiceDraft((v) => ({ ...v, elevenLabsVoiceId: vc.id }))}
                          >
                            <div className="voice-card__top">
                              <strong>{vc.name}</strong>
                              <span className="voice-card__tag">{vc.tag}</span>
                              {active && <Check size={14} className="accent-ice" />}
                            </div>
                            <p>{vc.description}</p>
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="text"
                      className="field-input field-input--mt"
                      value={voiceDraft.elevenLabsVoiceId || ''}
                      onChange={(e) =>
                        setVoiceDraft((v) => ({ ...v, elevenLabsVoiceId: e.target.value }))
                      }
                      placeholder="Or paste custom ElevenLabs Voice ID..."
                    />
                  </div>
                </>
              )}

              {voiceDraft.ttsProvider === 'browser' && browserVoices.length > 0 && (
                <div className="field-group">
                  <label htmlFor="browser-voice-select" className="field-label">OS / Browser Voice</label>
                  <select
                    id="browser-voice-select"
                    className="field-input"
                    value={voiceDraft.browserVoiceName || ''}
                    onChange={(e) =>
                      setVoiceDraft((v) => ({ ...v, browserVoiceName: e.target.value }))
                    }
                  >
                    <option value="">System Default Voice</option>
                    {browserVoices.map((bv) => (
                      <option key={bv.name} value={bv.name}>
                        {bv.name} ({bv.lang})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="field-group">
                <label className="field-label">
                  <Mic size={14} /> Microphone Transcription Engine (Speech-to-Text)
                </label>
                <div className="provider-grid">
                  {STT_PROVIDERS.map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      className={`provider-card ${voiceDraft.sttProvider === sp.id ? 'is-selected' : ''}`}
                      onClick={() => setVoiceDraft((v) => ({ ...v, sttProvider: sp.id }))}
                    >
                      <div className="provider-card__top">
                        <span className="provider-card__name">{sp.name}</span>
                        <span className="provider-card__badge">{sp.badge}</span>
                      </div>
                      <p className="provider-card__desc">{sp.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              {voiceDraft.sttProvider === 'groq' && (
                <div className="field-group">
                  <label htmlFor="groq-whisper-select" className="field-label">Groq Free Whisper Model</label>
                  <select
                    id="groq-whisper-select"
                    className="field-input"
                    value={voiceDraft.groqWhisperModel || 'whisper-large-v3-turbo'}
                    onChange={(e) =>
                      setVoiceDraft((v) => ({ ...v, groqWhisperModel: e.target.value }))
                    }
                  >
                    <option value="whisper-large-v3-turbo">whisper-large-v3-turbo (Fastest Free)</option>
                    <option value="whisper-large-v3">whisper-large-v3 (Maximum Accuracy Free)</option>
                  </select>
                </div>
              )}

              {/* Inline Shared Keys for Voice/Transcribe */}
              {(needsOpenRouterVoiceKey || needsGroqVoiceKey) && (
                <div className="effort-map-card">
                  <div className="effort-map-card__head">
                    <strong>Shared Voice &amp; Transcribe API Keys</strong>
                    <span className="provider-card__badge">Synced with AI Models tab</span>
                  </div>

                  {needsOpenRouterVoiceKey && (
                    <div className="field-group">
                      <label htmlFor="voice-or-key" className="field-label">
                        <KeyRound size={14} /> OpenRouter API Key (for OpenRouter Speech / Audio)
                      </label>
                      <div className="key-input-wrap">
                        <input
                          id="voice-or-key"
                          type={showOrVoiceKey ? 'text' : 'password'}
                          className="field-input"
                          value={getProviderKey('openrouter')}
                          onChange={(e) => setProviderKey('openrouter', e.target.value)}
                          placeholder="sk-or-v1-..."
                          autoComplete="off"
                        />
                        <button
                          type="button"
                          className="key-eye-btn"
                          onClick={() => setShowOrVoiceKey((s) => !s)}
                          aria-label="Toggle OpenRouter voice key visibility"
                        >
                          {showOrVoiceKey ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  )}

                  {needsGroqVoiceKey && (
                    <div className="field-group">
                      <label htmlFor="voice-groq-key" className="field-label">
                        <KeyRound size={14} /> Groq API Key (for Orpheus TTS / Whisper STT)
                      </label>
                      <div className="key-input-wrap">
                        <input
                          id="voice-groq-key"
                          type={showGroqVoiceKey ? 'text' : 'password'}
                          className="field-input"
                          value={getProviderKey('groq')}
                          onChange={(e) => setProviderKey('groq', e.target.value)}
                          placeholder="gsk_..."
                          autoComplete="off"
                        />
                        <button
                          type="button"
                          className="key-eye-btn"
                          onClick={() => setShowGroqVoiceKey((s) => !s)}
                          aria-label="Toggle Groq voice key visibility"
                        >
                          {showGroqVoiceKey ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {voiceTestStatus.state !== 'idle' && (
                <div className={`test-result test-result--${voiceTestStatus.state}`}>
                  {voiceTestStatus.state === 'testing' && <Loader2 size={16} className="spin-slow" />}
                  {voiceTestStatus.state === 'success' && <CheckCircle2 size={16} />}
                  {voiceTestStatus.state === 'error' && <AlertCircle size={16} />}
                  <span>{voiceTestStatus.message}</span>
                </div>
              )}
            </>
          )}

          {activeTab === 'developer' && (
            <>
              <div className="dev-toggle-card">
                <div>
                  <strong>Enable Developer Mode</strong>
                  <p>
                    Unlocks Image &amp; Video generation modes in the composer plus latency &amp; model inspection badges.
                  </p>
                </div>
                <label className="switch-control">
                  <input
                    type="checkbox"
                    checked={Boolean(devDraft.enabled)}
                    onChange={(e) =>
                      setDevDraft((d) => ({ ...d, enabled: e.target.checked }))
                    }
                  />
                  <span className="switch-slider" />
                </label>
              </div>

              <div className="field-row">
                <div className="field-group">
                  <label htmlFor="dev-img-model" className="field-label">Image Generation Model</label>
                  <select
                    id="dev-img-model"
                    className="field-input"
                    value={
                      DEV_IMAGE_MODELS.some((m) => m.id === devDraft.imageModel)
                        ? devDraft.imageModel
                        : '__custom__'
                    }
                    onChange={(e) => {
                      if (e.target.value !== '__custom__') {
                        setDevDraft((d) => ({ ...d, imageModel: e.target.value }));
                      }
                    }}
                  >
                    {DEV_IMAGE_MODELS.map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                    <option value="__custom__">Custom Image Model ID...</option>
                  </select>
                  <input
                    type="text"
                    className="field-input field-input--mt"
                    value={devDraft.imageModel || ''}
                    onChange={(e) => setDevDraft((d) => ({ ...d, imageModel: e.target.value }))}
                    placeholder="Custom image model ID"
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="dev-vid-model" className="field-label">Video Generation Model</label>
                  <select
                    id="dev-vid-model"
                    className="field-input"
                    value={
                      DEV_VIDEO_MODELS.some((m) => m.id === devDraft.videoModel)
                        ? devDraft.videoModel
                        : '__custom__'
                    }
                    onChange={(e) => {
                      if (e.target.value !== '__custom__') {
                        setDevDraft((d) => ({ ...d, videoModel: e.target.value }));
                      }
                    }}
                  >
                    {DEV_VIDEO_MODELS.map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                    <option value="__custom__">Custom Video Model ID...</option>
                  </select>
                  <input
                    type="text"
                    className="field-input field-input--mt"
                    value={devDraft.videoModel || ''}
                    onChange={(e) => setDevDraft((d) => ({ ...d, videoModel: e.target.value }))}
                    placeholder="Custom video model ID"
                  />
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="dev-gemini-key" className="field-label">
                  <KeyRound size={14} /> Optional Gemini Media Key (for Nano Banana / Omni Video when Chat uses OpenRouter)
                </label>
                <div className="key-input-wrap">
                  <input
                    id="dev-gemini-key"
                    type={showDevKey ? 'text' : 'password'}
                    className="field-input"
                    value={devDraft.mediaGeminiKey || ''}
                    onChange={(e) => setDevDraft((d) => ({ ...d, mediaGeminiKey: e.target.value }))}
                    placeholder="AIza... (leave empty to reuse Gemini chat key)"
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    className="key-eye-btn"
                    onClick={() => setShowDevKey((s) => !s)}
                    aria-label="Toggle Gemini media key visibility"
                  >
                    {showDevKey ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={Boolean(devDraft.showInspector)}
                  onChange={(e) => setDevDraft((d) => ({ ...d, showInspector: e.target.checked }))}
                />
                <span>Show Dev Inspector metadata badge on replies when Developer Mode is active</span>
              </label>
            </>
          )}

          <div className="modal-card__foot">
            {activeTab === 'models' ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={handleTestChat}
                disabled={testStatus.state === 'testing'}
              >
                Test Live Connection
              </button>
            ) : activeTab === 'voice' ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={handleTestVoice}
                disabled={voiceTestStatus.state === 'testing'}
              >
                Test Selected Voice
              </button>
            ) : (
              <span className="santa-output-note">Applied immediately on save</span>
            )}

            <div className="modal-card__foot-right">
              {activeTab === 'models' && selectedProvider.requiresKey && (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => handleKeyChange('')}
                >
                  Clear Key
                </button>
              )}
              <button type="submit" className="btn-primary">
                Save &amp; Apply
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
