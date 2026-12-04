import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Copy,
  Check,
  Volume2,
  VolumeX,
  RotateCcw,
  Sparkles,
  Brain,
  ChevronDown,
  ChevronUp,
  FileText,
  Settings,
  AlertCircle,
  Download,
  Image as ImageIcon,
  CalendarHeart,
  Code2,
  Play,
} from 'lucide-react';
import CuteSantaAvatar from './CuteSantaAvatar';
import { WISH_CATEGORIES, STARTER_WISHES, FOLLOW_UP_ACTIONS } from '../config/santaConfig';

function getChristmasBadgeText() {
  const now = new Date();
  const year =
    now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : now.getFullYear();
  const target = new Date(year, 11, 25);
  const diffDays = Math.ceil(
    (target - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000
  );
  if (diffDays === 0) return 'Merry Christmas!';
  if (diffDays === 1) return '1 day to Christmas';
  return `${diffDays} days to Christmas`;
}

function CodeBlock({ className, children, onOpenInCanvas }) {
  const [copied, setCopied] = useState(false);
  const code = String(children).replace(/\n$/, '');
  const langMatch = /language-(\w+)/.exec(className || '');
  const lang = (langMatch?.[1] || '').toLowerCase();
  const isRunnableVisual =
    lang === 'html' ||
    lang === 'htm' ||
    lang === 'svg' ||
    (lang === 'xml' && /<svg[\s>]/i.test(code)) ||
    /<!doctype\s+html|<html[\s>]|<svg[\s>]/i.test(code);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  if (!className && !code.includes('\n')) {
    return <code className="inline-code">{children}</code>;
  }

  return (
    <div className="md-code-wrap">
      <div className="md-code-head">
        <span>{lang || 'code'}</span>
        <div className="md-code-actions">
          {isRunnableVisual && onOpenInCanvas && (
            <button
              type="button"
              className="md-code-run"
              onClick={() => onOpenInCanvas(code, lang === 'svg' ? 'SVG Visual Canvas' : 'Live HTML Canvas')}
              title="Run this HTML/SVG interactively in Canvas"
            >
              <Play size={12} />
              <span>Run in Canvas</span>
            </button>
          )}
          <button type="button" className="md-code-copy" onClick={handleCopy}>
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
      <pre className="md-code-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default function MessageList({
  messages,
  isGenerating,
  selectedCategory,
  onSelectCategory,
  onPickStarter,
  onQuickFollowUp,
  onRegenerate,
  onOpenSettings,
  onOpenAbout,
  onOpenCardFromMessage,
  onOpenInCanvas,
  onRenderPromptInCanvas,
  speakingMsgId,
  onToggleSpeak,
  developerMode,
  showDevInspector,
}) {
  const bottomRef = useRef(null);
  const [copiedId, setCopiedId] = useState(null);
  const [expandedThoughts, setExpandedThoughts] = useState({});

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isGenerating]);

  const handleCopyMessage = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownloadWish = (text) => {
    const blob = new Blob(
      [
        `SantaMind Deluxe\n================\n\n${text}\n\n---\nNote: AI can make mistakes — please double-check important details.\n`,
      ],
      { type: 'text/plain;charset=utf-8' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `santamind-wish-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (messages.length === 0) {
    return (
      <div className="welcome-stage">
        <div className="welcome-hero">
          <div className="welcome-hero__backdrop" aria-hidden="true">
            <img src="/images/winter-banner.jpg" alt="" />
          </div>
          <div className="welcome-hero__content">
            <span className="christmas-pill welcome-countdown-pill">
              <CalendarHeart size={13} />
              <span>{getChristmasBadgeText()}</span>
            </span>

            <button
              type="button"
              className="santa-hero-trigger"
              onClick={onOpenAbout}
              title="Click Santa for Creator & Atharva University Tribute"
              aria-label="Click Santa for Creator and Atharva University Tribute"
            >
              <CuteSantaAvatar state="idle" size="lg" />
            </button>

            <h1 className="welcome-title">
              <span>Ho Ho Ho!</span> What&apos;s your wish?
            </h1>
            <p className="welcome-subtitle">
              Creative wishes, study help, smart planning &amp; Live HTML Canvas.
            </p>

            <div className="welcome-cat-pills" role="group" aria-label="Wish categories">
              {WISH_CATEGORIES.filter((c) => c.id !== 'auto').map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`welcome-cat-pill ${selectedCategory === cat.id ? 'is-active' : ''}`}
                  onClick={() => onSelectCategory(selectedCategory === cat.id ? 'auto' : cat.id)}
                >
                  <span>{cat.emoji}</span>
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="starter-grid">
          {STARTER_WISHES.map((item) => {
            const cat = WISH_CATEGORIES.find((c) => c.id === item.category);
            return (
              <button
                key={item.title}
                type="button"
                className="starter-card"
                onClick={() => onPickStarter(item)}
              >
                <div className="starter-card__top">
                  <span className="starter-card__badge">
                    {cat?.emoji} {cat?.shortLabel}
                  </span>
                  <Sparkles size={14} className="starter-card__spark" />
                </div>
                <div className="starter-card__title">{item.title}</div>
                <div className="starter-card__sub">{item.subtitle}</div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="message-stream" role="log" aria-live="polite">
      {messages.map((msg, idx) => {
        const isLastAssistant = msg.role === 'assistant' && idx === messages.length - 1;
        const isCurrentlyStreaming = isLastAssistant && isGenerating;

        if (msg.role === 'user') {
          return (
            <div key={msg.id} className="msg-row msg-row--user">
              <div className="user-bubble">
                {msg.attachments?.length > 0 && (
                  <div className="user-bubble__attachments">
                    {msg.attachments.map((att) =>
                      att.kind === 'image' ? (
                        <img
                          key={att.id}
                          src={att.dataUrl}
                          alt={att.name}
                          className="user-bubble__img"
                        />
                      ) : (
                        <span key={att.id} className="user-bubble__file">
                          <FileText size={13} />
                          <span>{att.name}</span>
                        </span>
                      )
                    )}
                  </div>
                )}
                <div className="user-bubble__text">{msg.content}</div>
                {msg.categoryLabel && (
                  <div className="user-bubble__meta">{msg.categoryLabel}</div>
                )}
              </div>
            </div>
          );
        }

        const santaState = msg.isError
          ? 'error'
          : isCurrentlyStreaming
          ? msg.content || msg.mediaUrl
            ? 'speaking'
            : 'thinking'
          : 'idle';

        const showThought = Boolean(msg.thoughtSummary);
        const isThoughtOpen = Boolean(expandedThoughts[msg.id]);

        return (
          <div key={msg.id} className="msg-row msg-row--santa">
            <div className="santa-msg">
              <div className="santa-msg__avatar-col">
                <button
                  type="button"
                  className="santa-avatar-btn"
                  onClick={onOpenAbout}
                  title="About SantaMind AI"
                >
                  <CuteSantaAvatar state={santaState} size="sm" showBadge={true} />
                </button>
              </div>

              <div className="santa-msg__body">
                <div className="santa-msg__header">
                  <span className="santa-msg__name">SantaMind AI</span>
                  {developerMode && showDevInspector && msg.devMeta && (
                    <span className="dev-inspector-pill">
                      <Code2 size={12} />
                      <span>
                        {msg.devMeta.mode || 'chat'} · {msg.devMeta.model} · {msg.devMeta.latencyMs}ms
                      </span>
                    </span>
                  )}
                </div>

                {showThought && (
                  <div className="thought-panel">
                    <button
                      type="button"
                      className="thought-panel__toggle"
                      onClick={() =>
                        setExpandedThoughts((prev) => ({
                          ...prev,
                          [msg.id]: !prev[msg.id],
                        }))
                      }
                    >
                      <Brain size={14} />
                      <span>Santa&apos;s Reasoning Notes</span>
                      {isThoughtOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                    {isThoughtOpen && (
                      <div className="thought-panel__content">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {msg.thoughtSummary}
                        </ReactMarkdown>
                      </div>
                    )}
                  </div>
                )}

                {msg.isError ? (
                  <div className="santa-error-card">
                    <div className="santa-error-card__head">
                      <AlertCircle size={18} />
                      <span>Couldn&apos;t reach the live AI workshop</span>
                    </div>
                    <p>{msg.content}</p>
                    <div className="santa-error-card__actions">
                      <button type="button" className="btn-secondary-sm" onClick={() => onOpenSettings('models')}>
                        <Settings size={14} />
                        <span>Configure AI Provider</span>
                      </button>
                      {isLastAssistant && (
                        <>
                          <button type="button" className="btn-ghost-sm" onClick={() => onRegenerate(msg.id)}>
                            <RotateCcw size={14} />
                            <span>Retry</span>
                          </button>
                          {onRenderPromptInCanvas && (
                            <button
                              type="button"
                              className="btn-secondary-sm"
                              onClick={() => onRenderPromptInCanvas(msg.id)}
                            >
                              <Play size={13} />
                              <span>Render in Live Canvas</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ) : !msg.content && !msg.mediaUrl && isCurrentlyStreaming ? (
                  <div className="santa-thinking-dots" aria-label="Santa is thinking">
                    <span className="dot" />
                    <span className="dot" />
                    <span className="dot" />
                    <span className="thinking-caption">
                      {msg.statusText || 'Checking constraints & crafting your wish...'}
                    </span>
                  </div>
                ) : (
                  <>
                    {msg.mediaType === 'image' && msg.mediaUrl && (
                      <div className="santa-media-card">
                        <img src={msg.mediaUrl} alt="Generated AI Santa output" className="santa-media-img" />
                        <div className="santa-media-card__bar">
                          <a
                            href={msg.mediaUrl}
                            download={`santamind-image-${Date.now()}.png`}
                            className="action-chip"
                          >
                            <Download size={13} />
                            <span>Download Image</span>
                          </a>
                        </div>
                      </div>
                    )}

                    {msg.mediaType === 'video' && msg.mediaUrl && (
                      <div className="santa-media-card">
                        <video src={msg.mediaUrl} controls playsInline className="santa-media-video" />
                        <div className="santa-media-card__bar">
                          <a
                            href={msg.mediaUrl}
                            download={`santamind-video-${Date.now()}.mp4`}
                            className="action-chip"
                          >
                            <Download size={13} />
                            <span>Download Video</span>
                          </a>
                        </div>
                      </div>
                    )}

                    {msg.content && (
                      <div className="santa-markdown">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            code: (props) => (
                              <CodeBlock {...props} onOpenInCanvas={onOpenInCanvas} />
                            ),
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                    )}
                  </>
                )}

                {!isCurrentlyStreaming && !msg.isError && (msg.content || msg.mediaUrl) && (
                  <div className="santa-actions">
                    <div className="santa-actions__utils">
                      {msg.content && (
                        <>
                          <button
                            type="button"
                            className="action-chip"
                            onClick={() => handleCopyMessage(msg.id, msg.content)}
                          >
                            {copiedId === msg.id ? <Check size={13} /> : <Copy size={13} />}
                            <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                          </button>

                          <button
                            type="button"
                            className="action-chip"
                            onClick={() => onOpenCardFromMessage(msg.content)}
                          >
                            <ImageIcon size={13} />
                            <span>Make Card (PNG)</span>
                          </button>

                          <button
                            type="button"
                            className="action-chip"
                            onClick={() => handleDownloadWish(msg.content)}
                          >
                            <Download size={13} />
                            <span>Save Wish</span>
                          </button>

                          <button
                            type="button"
                            className={`action-chip ${speakingMsgId === msg.id ? 'is-active' : ''}`}
                            onClick={() => onToggleSpeak(msg.id, msg.content)}
                          >
                            {speakingMsgId === msg.id ? <VolumeX size={13} /> : <Volume2 size={13} />}
                            <span>{speakingMsgId === msg.id ? 'Stop Audio' : 'Read Aloud'}</span>
                          </button>
                        </>
                      )}

                      {isLastAssistant && !msg.mediaType && (
                        <button
                          type="button"
                          className="action-chip"
                          onClick={() => onRegenerate(msg.id)}
                        >
                          <RotateCcw size={13} />
                          <span>Regenerate</span>
                        </button>
                      )}
                    </div>

                    {isLastAssistant && !msg.mediaType && (
                      <div className="santa-actions__followups">
                        {FOLLOW_UP_ACTIONS.map((act) => (
                          <button
                            key={act.label}
                            type="button"
                            className="followup-pill"
                            onClick={() => onQuickFollowUp(act.prompt)}
                          >
                            {act.label}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="santa-output-note">
                      AI can make mistakes — please double-check important details.
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} className="scroll-anchor" />
    </div>
  );
}
