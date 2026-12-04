import { useEffect, useRef, useState } from 'react';
import {
  Plus,
  Send,
  Square,
  Mic,
  MicOff,
  SlidersHorizontal,
  X,
  FileText,
  ChevronUp,
  Wand2,
  MessageSquare,
  Image as ImageIcon,
  Film,
  LayoutPanelLeft,
  Gem,
  Loader2,
} from 'lucide-react';
import {
  WISH_CATEGORIES,
  DEV_IMAGE_MODELS,
  DEV_VIDEO_MODELS,
} from '../config/santaConfig';
import { transcribeAudioBlob } from '../services/audioService';

export default function PromptComposer({
  inputText,
  onChangeInput,
  onSend,
  onStop,
  isGenerating,
  selectedCategory,
  onSelectCategory,
  activeGem,
  onOpenGemsModal,
  canvasMode,
  onToggleCanvasMode,
  responseLength,
  onChangeResponseLength,
  responseFormat,
  onChangeResponseFormat,
  attachments,
  onAddAttachments,
  onRemoveAttachment,
  validationNote,
  onClearValidation,
  devConfig,
  onUpdateDevConfig,
  mediaMode,
  onChangeMediaMode,
  aspectRatio,
  onChangeAspectRatio,
  videoDuration,
  onChangeVideoDuration,
  voiceConfig,
  openRouterKey,
  groqKey,
}) {
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const toolsPopoverRef = useRef(null);
  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const [showTools, setShowTools] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceError, setVoiceError] = useState('');

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [inputText]);

  useEffect(() => {
    if (!showTools) return;
    const handleOutside = (e) => {
      if (toolsPopoverRef.current && !toolsPopoverRef.current.contains(e.target)) {
        setShowTools(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showTools]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
        mediaRecorderRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const activeCategory =
    WISH_CATEGORIES.find((c) => c.id === selectedCategory) || WISH_CATEGORIES[0];

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const processed = [];
    for (const file of files.slice(0, 4)) {
      if (file.size > 8 * 1024 * 1024) {
        setVoiceError(`"${file.name}" exceeds 8 MB limit.`);
        continue;
      }

      if (file.type.startsWith('audio/')) {
        const sttProvider =
          voiceConfig?.sttProvider === 'groq' ? 'groq' : 'openrouter';
        setIsTranscribing(true);
        setVoiceError('');
        try {
          const text = await transcribeAudioBlob({
            sttProvider,
            audioBlob: file,
            fileName: file.name,
            openRouterKey,
            groqKey,
            groqWhisperModel: voiceConfig?.groqWhisperModel,
          });
          if (text) {
            onChangeInput(inputText ? `${inputText.trim()} ${text}` : text);
          }
        } catch (err) {
          setVoiceError(err.message || 'Audio transcription failed.');
        } finally {
          setIsTranscribing(false);
        }
        continue;
      }

      if (file.type.startsWith('image/')) {
        const dataUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.readAsDataURL(file);
        });
        const base64 = dataUrl.split(',')[1] || '';
        processed.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          kind: 'image',
          name: file.name,
          mimeType: file.type,
          dataUrl,
          base64,
        });
      } else {
        const content = await file.text();
        processed.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          kind: 'text',
          name: file.name,
          content,
        });
      }
    }

    if (processed.length > 0) {
      setVoiceError('');
      onAddAttachments(processed);
    }
  };

  const toggleVoiceInput = async () => {
    setVoiceError('');
    const sttProvider = voiceConfig?.sttProvider || 'browser';

    // Stop active recording / dictation
    if (isListening) {
      if (sttProvider === 'browser') {
        try {
          recognitionRef.current?.stop();
        } catch {
          // ignore
        }
        setIsListening(false);
      } else if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
        setIsListening(false);
      }
      return;
    }

    // Cloud API transcription via OpenRouter Free Transcribe or Groq Whisper
    if (sttProvider === 'openrouter' || sttProvider === 'groq') {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        setVoiceError('Microphone recording is unavailable in this browser.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        audioChunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          if (blob.size < 200) return;
          setIsTranscribing(true);
          try {
            const transcript = await transcribeAudioBlob({
              sttProvider,
              audioBlob: blob,
              fileName: 'wish-recording.webm',
              openRouterKey,
              groqKey,
              groqWhisperModel: voiceConfig?.groqWhisperModel,
            });
            if (transcript) {
              onChangeInput(inputText ? `${inputText.trim()} ${transcript}` : transcript);
              onClearValidation?.();
            } else {
              setVoiceError('No speech detected in recording.');
            }
          } catch (err) {
            setVoiceError(err.message || 'Transcription failed.');
          } finally {
            setIsTranscribing(false);
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
        setIsListening(true);
      } catch {
        setVoiceError('Could not access microphone for recording.');
        setIsListening(false);
      }
      return;
    }

    // Built-in Browser Web Speech API
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError('Live browser speech is unsupported here. Switch to OpenRouter or Groq Transcribe under Settings → Voice.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          onChangeInput(inputText ? `${inputText.trim()} ${transcript}` : transcript);
          onClearValidation?.();
        }
      };
      rec.onerror = (event) => {
        setVoiceError(`Voice input error: ${event.error || 'microphone permission denied'}.`);
        setIsListening(false);
      };
      rec.onend = () => setIsListening(false);

      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setVoiceError('Could not access microphone.');
      setIsListening(false);
    }
  };

  const handleMagicPolish = () => {
    const base = inputText.trim();
    if (!base) {
      onChangeInput(
        'Help me plan a meaningful goal with clear step-by-step tasks, budget/time considerations, and ask me clarifying questions if details are missing.'
      );
      return;
    }
    if (!base.includes('Constraints:')) {
      onChangeInput(
        `${base}\n\nConstraints:\n- Audience: \n- Budget / Time: \n- Format: Step-by-step plan`
      );
    }
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isGenerating) onSend();
    }
  };

  const placeholderText = isTranscribing
    ? 'Transcribing audio...'
    : isListening
    ? 'Listening... Click the microphone again when finished'
    : devConfig?.enabled && mediaMode === 'image'
    ? 'Describe the Christmas image you want to generate...'
    : devConfig?.enabled && mediaMode === 'video'
    ? 'Describe the video clip you want to generate...'
    : canvasMode
    ? 'Describe an interactive HTML webpage, game, or SVG card for Live Canvas...'
    : 'Ask AI Santa anything — a wish, gift budget, study topic, or HTML Canvas app...';

  return (
    <div className="composer-zone">
      {(validationNote || voiceError) && (
        <div className="composer-alert" role="status">
          <span>{validationNote || voiceError}</span>
          <button
            type="button"
            className="composer-alert__close"
            onClick={() => {
              setVoiceError('');
              onClearValidation?.();
            }}
            aria-label="Dismiss notice"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className={`composer-pill ${isGenerating ? 'is-busy' : ''}`}>
        {devConfig?.enabled && (
          <div className="dev-media-bar">
            <div className="dev-media-bar__modes">
              <button
                type="button"
                className={`dev-mode-chip ${mediaMode === 'chat' ? 'is-active' : ''}`}
                onClick={() => onChangeMediaMode('chat')}
              >
                <MessageSquare size={13} />
                <span>Chat</span>
              </button>
              <button
                type="button"
                className={`dev-mode-chip ${mediaMode === 'image' ? 'is-active' : ''}`}
                onClick={() => onChangeMediaMode('image')}
              >
                <ImageIcon size={13} />
                <span>Image</span>
              </button>
              <button
                type="button"
                className={`dev-mode-chip ${mediaMode === 'video' ? 'is-active' : ''}`}
                onClick={() => onChangeMediaMode('video')}
              >
                <Film size={13} />
                <span>Video</span>
              </button>
            </div>

            {mediaMode === 'image' && (
              <div className="dev-media-bar__opts">
                <select
                  className="dev-mini-select"
                  value={devConfig.imageModel}
                  onChange={(e) => onUpdateDevConfig({ ...devConfig, imageModel: e.target.value })}
                  aria-label="Image model"
                >
                  {DEV_IMAGE_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>{m.label}</option>
                  ))}
                </select>
                <select
                  className="dev-mini-select"
                  value={aspectRatio}
                  onChange={(e) => onChangeAspectRatio(e.target.value)}
                  aria-label="Image aspect ratio"
                >
                  {['1:1', '16:9', '9:16', '4:3'].map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            )}

            {mediaMode === 'video' && (
              <div className="dev-media-bar__opts">
                <select
                  className="dev-mini-select"
                  value={devConfig.videoModel}
                  onChange={(e) => onUpdateDevConfig({ ...devConfig, videoModel: e.target.value })}
                  aria-label="Video model"
                >
                  {DEV_VIDEO_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>{m.label}</option>
                  ))}
                </select>
                <select
                  className="dev-mini-select"
                  value={videoDuration}
                  onChange={(e) => onChangeVideoDuration(e.target.value)}
                  aria-label="Video duration"
                >
                  {['5s', '8s', '10s'].map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <select
                  className="dev-mini-select"
                  value={aspectRatio === '9:16' ? '9:16' : '16:9'}
                  onChange={(e) => onChangeAspectRatio(e.target.value)}
                  aria-label="Video aspect ratio"
                >
                  <option value="16:9">16:9</option>
                  <option value="9:16">9:16</option>
                </select>
              </div>
            )}
          </div>
        )}

        {attachments.length > 0 && (
          <div className="composer-attachments">
            {attachments.map((att) => (
              <div key={att.id} className="attachment-chip">
                {att.kind === 'image' ? (
                  <img src={att.dataUrl} alt={att.name} className="attachment-chip__thumb" />
                ) : (
                  <FileText size={14} />
                )}
                <span className="attachment-chip__name">{att.name}</span>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(att.id)}
                  className="attachment-chip__remove"
                  aria-label={`Remove ${att.name}`}
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        <textarea
          ref={textareaRef}
          rows={1}
          value={inputText}
          onChange={(e) => {
            onChangeInput(e.target.value);
            if (validationNote) onClearValidation?.();
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholderText}
          className="composer-textarea"
          aria-label="Enter your wish or prompt"
        />

        <div className="composer-controls">
          <div className="composer-controls__left">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,audio/*,.txt,.md,.json,.csv,.js,.jsx,.ts,.tsx,.py,.html,.css"
              className="sr-only"
              onChange={handleFileChange}
            />
            <button
              type="button"
              className="composer-icon-pill"
              onClick={() => fileInputRef.current?.click()}
              title="Attach image, document, or audio file to transcribe"
              aria-label="Attach file"
            >
              <Plus size={18} />
              <span className="hide-xs">Attach</span>
            </button>

            <div className="tools-popover-anchor" ref={toolsPopoverRef}>
              <button
                type="button"
                className={`composer-option-pill ${showTools || selectedCategory !== 'auto' ? 'is-active' : ''}`}
                onClick={() => setShowTools((prev) => !prev)}
                aria-expanded={showTools}
                title="Wish category, response format, and length options"
              >
                <SlidersHorizontal size={15} />
                <span>
                  {activeCategory.emoji} {activeCategory.shortLabel}
                </span>
                <ChevronUp size={13} className={`chev ${showTools ? 'is-open' : ''}`} />
              </button>

              {showTools && (
                <div className="tools-popover" role="dialog" aria-label="Santa Tools and Options">
                  <div className="tools-popover__group">
                    <div className="tools-popover__title">Wish Category</div>
                    <div className="tools-popover__grid">
                      {WISH_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          className={`tools-choice ${selectedCategory === cat.id ? 'is-selected' : ''}`}
                          onClick={() => onSelectCategory(cat.id)}
                        >
                          <span>{cat.emoji}</span>
                          <span>{cat.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="tools-popover__row">
                    <div className="tools-popover__group">
                      <div className="tools-popover__title">Length</div>
                      <div className="segmented">
                        {['concise', 'balanced', 'detailed'].map((len) => (
                          <button
                            key={len}
                            type="button"
                            className={`segmented__btn ${responseLength === len ? 'is-selected' : ''}`}
                            onClick={() => onChangeResponseLength(len)}
                          >
                            {len[0].toUpperCase() + len.slice(1)}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="tools-popover__group">
                      <div className="tools-popover__title">Format</div>
                      <div className="segmented">
                        {[
                          { id: 'adaptive', label: 'Adaptive' },
                          { id: 'checklist', label: 'Checklist' },
                          { id: 'table', label: 'Table' },
                        ].map((fmt) => (
                          <button
                            key={fmt.id}
                            type="button"
                            className={`segmented__btn ${responseFormat === fmt.id ? 'is-selected' : ''}`}
                            onClick={() => onChangeResponseFormat(fmt.id)}
                          >
                            {fmt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className={`composer-option-pill ${canvasMode ? 'is-active' : ''}`}
              onClick={onToggleCanvasMode}
              title="Canvas Mode: build interactive HTML/CSS/JS or SVG live"
            >
              <LayoutPanelLeft size={14} />
              <span>Canvas</span>
            </button>

            <button
              type="button"
              className="composer-icon-pill"
              onClick={onOpenGemsModal}
              title={`Active Gem: ${activeGem?.name || 'Cozy AI Santa'}`}
            >
              <Gem size={14} className="accent-ice" />
              <span className="hide-xs">{activeGem?.emoji} {activeGem?.name?.split(' ')[0]}</span>
            </button>

            <button
              type="button"
              className="composer-icon-pill hide-sm"
              onClick={handleMagicPolish}
              title="Add structured constraint template"
            >
              <Wand2 size={14} />
              <span>Polish</span>
            </button>
          </div>

          <div className="composer-controls__right">
            <button
              type="button"
              className={`composer-icon-btn ${isListening ? 'is-recording' : ''}`}
              onClick={toggleVoiceInput}
              disabled={isTranscribing}
              title={
                isTranscribing
                  ? 'Transcribing...'
                  : isListening
                  ? 'Stop & Transcribe'
                  : `Voice / Transcribe (${voiceConfig?.sttProvider || 'browser'})`
              }
              aria-label={isListening ? 'Stop voice recording' : 'Start voice input'}
            >
              {isTranscribing ? (
                <Loader2 size={18} className="spin-slow" />
              ) : isListening ? (
                <MicOff size={18} />
              ) : (
                <Mic size={18} />
              )}
            </button>

            {isGenerating ? (
              <button
                type="button"
                className="composer-send-btn is-stop"
                onClick={onStop}
                title="Stop generating"
                aria-label="Stop generating"
              >
                <Square size={16} fill="currentColor" />
              </button>
            ) : (
              <button
                type="button"
                className={`composer-send-btn ${inputText.trim() || attachments.length > 0 ? 'is-ready' : ''}`}
                onClick={onSend}
                title="Send wish to AI Santa (Enter)"
                aria-label="Send wish"
              >
                <Send size={17} />
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="composer-disclaimer">
        SantaMind Deluxe can make mistakes, so double-check important responses. Never share passwords or API keys.
      </p>
    </div>
  );
}
