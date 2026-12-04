import { useEffect, useMemo, useRef, useState } from 'react';
import {
  PanelLeftOpen,
  Snowflake,
  Volume2,
  VolumeX,
  ChevronDown,
  Sparkles,
  Settings,
  Music,
  Palette,
  Gift,
  Image as ImageIcon,
  Sun,
  Moon,
  Code2,
  Check,
  LayoutPanelLeft,
  Gem,
  SlidersHorizontal,
} from 'lucide-react';
import IceSnowCanvas from './components/IceSnowCanvas';
import CuteSantaAvatar from './components/CuteSantaAvatar';
import Sidebar from './components/Sidebar';
import MessageList from './components/MessageList';
import PromptComposer from './components/PromptComposer';
import SettingsModal from './components/SettingsModal';
import AboutModal from './components/AboutModal';
import WishCardStudioModal from './components/WishCardStudioModal';
import WorkshopTrackerDrawer from './components/WorkshopTrackerDrawer';
import CanvasPanel from './components/CanvasPanel';
import GemModal from './components/GemModal';
import ProjectModal from './components/ProjectModal';
import {
  AI_PROVIDERS,
  CREATIVITY_PRESETS,
  DEFAULT_PROJECTS,
  DEFAULT_WORKSHOP_GEMS,
  EFFORT_LEVELS,
  WINTER_THEMES,
  WISH_CATEGORIES,
  resolveModelForEffort,
} from './config/santaConfig';
import {
  containsPotentialSecret,
  generateDevMedia,
  generateLiveSantaReply,
  resolveApiKey,
} from './services/aiClient';
import {
  ELEVENLABS_VOICE_CATALOG,
  GROQ_VOICE_CATALOG,
  OPENROUTER_VOICE_CATALOG,
  synthesizeSpeechUrl,
} from './services/audioService';
import {
  playSantaReplyChime,
  playWishSendChime,
  startAmbientSound,
  stopAmbientSound,
} from './utils/soundFx';

const THREADS_KEY = 'santamind_deluxe_threads_v3';
const CONFIG_META_KEY = 'santamind_deluxe_provider_meta_v3';
const VOICE_META_KEY = 'santamind_deluxe_voice_meta_v2';
const DEV_META_KEY = 'santamind_deluxe_dev_meta_v2';
const TRACKER_KEY = 'santamind_deluxe_tracker_v1';
const APPEARANCE_KEY = 'santamind_deluxe_appearance_v1';
const GEMS_KEY = 'santamind_deluxe_gems_v1';
const PROJECTS_KEY = 'santamind_deluxe_projects_v1';

const KEY_SESSION_MAP = 'santamind_deluxe_keys_session_v2';
const KEY_LOCAL_MAP = 'santamind_deluxe_keys_local_v2';

const DEFAULT_CONFIG = {
  providerId: 'openrouter',
  model: 'openrouter/free',
  baseUrl: 'https://openrouter.ai/api/v1',
  selectionMode: 'auto',
  manualModelOverride: false,
  creativityId: 'balanced',
  effortModels: {},
  customInstructions: '',
  ollamaModels: [],
  apiKey: '',
  keysByProvider: {},
  modelsByProvider: {
    openrouter: 'openrouter/free',
    gemini: 'gemini-3.8-flash',
    groq: 'openai/gpt-oss-20b',
    ollama: '',
    custom: 'gpt-4o-mini',
  },
  rememberInLocalStorage: false,
};

const DEFAULT_VOICE = {
  ttsProvider: 'browser',
  sttProvider: 'browser',
  openRouterVoiceId: OPENROUTER_VOICE_CATALOG[0].id,
  groqVoiceId: GROQ_VOICE_CATALOG[0].id,
  groqWhisperModel: 'whisper-large-v3-turbo',
  elevenLabsApiKey: '',
  elevenLabsVoiceId: ELEVENLABS_VOICE_CATALOG[0].id,
  elevenLabsModelId: 'eleven_flash_v2_5',
  browserVoiceName: '',
};

const DEFAULT_DEV = {
  enabled: false,
  imageModel: 'gemini-nano-banana-2.1',
  videoModel: 'gemini-omni-1.2-flash',
  mediaGeminiKey: '',
  showInspector: true,
};

function loadSecrets(rememberDefault) {
  try {
    const localRaw = localStorage.getItem(KEY_LOCAL_MAP);
    if (localRaw) return { data: JSON.parse(localRaw), remembered: true };
    const sessRaw = sessionStorage.getItem(KEY_SESSION_MAP);
    if (sessRaw) return { data: JSON.parse(sessRaw), remembered: false };
  } catch {
    // ignore
  }
  return { data: {}, remembered: rememberDefault };
}

function loadInitialState() {
  let meta = {};
  let voiceMeta = {};
  let devMeta = {};
  let appearance = { colorMode: 'dark', winterTheme: 'midnight' };

  try {
    meta = JSON.parse(localStorage.getItem(CONFIG_META_KEY) || '{}');
    voiceMeta = JSON.parse(localStorage.getItem(VOICE_META_KEY) || '{}');
    devMeta = JSON.parse(localStorage.getItem(DEV_META_KEY) || '{}');
    appearance = { ...appearance, ...JSON.parse(localStorage.getItem(APPEARANCE_KEY) || '{}') };
  } catch {
    // ignore
  }

  const { data: secrets, remembered } = loadSecrets(Boolean(meta.rememberInLocalStorage));
  const keysByProvider = secrets.keysByProvider || {};
  const pid = meta.providerId || DEFAULT_CONFIG.providerId;

  const selectionMode =
    meta.selectionMode || (meta.manualModelOverride ? 'fixed' : 'auto');

  return {
    providerConfig: {
      ...DEFAULT_CONFIG,
      ...meta,
      selectionMode,
      effortModels: meta.effortModels || {},
      modelsByProvider: { ...DEFAULT_CONFIG.modelsByProvider, ...(meta.modelsByProvider || {}) },
      keysByProvider,
      apiKey: keysByProvider[pid] || '',
      rememberInLocalStorage: remembered,
    },
    voiceConfig: {
      ...DEFAULT_VOICE,
      ...voiceMeta,
      elevenLabsApiKey: secrets.elevenLabsApiKey || '',
    },
    devConfig: {
      ...DEFAULT_DEV,
      ...devMeta,
      mediaGeminiKey: secrets.mediaGeminiKey || '',
    },
    appearance,
  };
}

function loadJsonList(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function loadInitialTracker() {
  try {
    const raw = localStorage.getItem(TRACKER_KEY);
    if (!raw) {
      return {
        budgetLimit: 4000,
        items: [
          { id: 'seed-1', title: 'Secret Santa mystery book gift', cost: 650, done: false },
          { id: 'seed-2', title: 'Festive hot chocolate & snacks', cost: 900, done: false },
        ],
      };
    }
    return JSON.parse(raw);
  } catch {
    return { budgetLimit: 4000, items: [] };
  }
}

function sanitizeThreadsForStorage(threads) {
  return threads.slice(0, 35).map((t) => ({
    ...t,
    messages: t.messages.map((m) => ({
      ...m,
      mediaUrl: m.mediaUrl?.startsWith('data:') && m.mediaUrl.length > 150000 ? '' : m.mediaUrl,
      attachments: m.attachments?.map((a) =>
        a.kind === 'image' ? { id: a.id, kind: 'image', name: a.name, dataUrl: '' } : a
      ),
    })),
  }));
}

function stripMarkdownForSpeech(md) {
  return md
    .replace(/```[\s\S]*?```/g, ' Code block omitted. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~|-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractRunnableHtmlBlock(text) {
  if (!text) return null;
  const match = /```(html|htm|svg|xml)\n([\s\S]*?)```/i.exec(text);
  if (!match) return null;
  const lang = match[1].toLowerCase();
  const body = match[2].trim();
  if (lang === 'xml' && !/<svg[\s>]/i.test(body)) return null;
  return {
    code: body,
    title: lang === 'svg' ? 'SVG Visual Canvas' : 'Live HTML Canvas',
  };
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [providerConfig, setProviderConfig] = useState(initial.providerConfig);
  const [voiceConfig, setVoiceConfig] = useState(initial.voiceConfig);
  const [devConfig, setDevConfig] = useState(initial.devConfig);

  const [colorMode, setColorMode] = useState(initial.appearance.colorMode);
  const [winterTheme, setWinterTheme] = useState(initial.appearance.winterTheme);

  const [threads, setThreads] = useState(() => loadJsonList(THREADS_KEY, []));
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [tracker, setTracker] = useState(loadInitialTracker);

  const [gems, setGems] = useState(() => loadJsonList(GEMS_KEY, DEFAULT_WORKSHOP_GEMS));
  const [activeGemId, setActiveGemId] = useState(DEFAULT_WORKSHOP_GEMS[0].id);

  const [projects, setProjects] = useState(() => loadJsonList(PROJECTS_KEY, DEFAULT_PROJECTS));
  const [activeProjectId, setActiveProjectId] = useState(DEFAULT_PROJECTS[0].id);

  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 1024);
  const [selectedCategory, setSelectedCategory] = useState('auto');
  const [effortId, setEffortId] = useState('medium');
  const [responseLength, setResponseLength] = useState('balanced');
  const [responseFormat, setResponseFormat] = useState('adaptive');

  const [canvasMode, setCanvasMode] = useState(false);
  const [canvasOpen, setCanvasOpen] = useState(false);
  const [canvasCode, setCanvasCode] = useState('');
  const [canvasTitle, setCanvasTitle] = useState('Live HTML Canvas');

  const [mediaMode, setMediaMode] = useState('chat');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [videoDuration, setVideoDuration] = useState('5s');

  const [snowMode, setSnowMode] = useState('medium');
  const [chimesEnabled, setChimesEnabled] = useState(true);
  const [ambientOn, setAmbientOn] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState(null);

  const [inputText, setInputText] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [validationNote, setValidationNote] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState('models');
  const [aboutOpen, setAboutOpen] = useState(false);
  const [cardStudioOpen, setCardStudioOpen] = useState(false);
  const [cardInitialMsg, setCardInitialMsg] = useState('');
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [gemsOpen, setGemsOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [effortDropdownOpen, setEffortDropdownOpen] = useState(false);
  const [fxMenuOpen, setFxMenuOpen] = useState(false);

  const abortRef = useRef(null);
  const effortMenuRef = useRef(null);
  const fxMenuRef = useRef(null);
  const activeAudioRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(THREADS_KEY, JSON.stringify(sanitizeThreadsForStorage(threads)));
    } catch {
      // ignore
    }
  }, [threads]);

  useEffect(() => {
    try {
      localStorage.setItem(TRACKER_KEY, JSON.stringify(tracker));
      localStorage.setItem(GEMS_KEY, JSON.stringify(gems));
      localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
      localStorage.setItem(APPEARANCE_KEY, JSON.stringify({ colorMode, winterTheme }));
    } catch {
      // ignore
    }
  }, [tracker, gems, projects, colorMode, winterTheme]);

  useEffect(() => {
    if (!effortDropdownOpen && !fxMenuOpen) return;
    const close = (e) => {
      if (effortMenuRef.current && !effortMenuRef.current.contains(e.target)) {
        setEffortDropdownOpen(false);
      }
      if (fxMenuRef.current && !fxMenuRef.current.contains(e.target)) {
        setFxMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [effortDropdownOpen, fxMenuOpen]);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }
      abortRef.current?.abort();
      stopAmbientSound();
    };
  }, []);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) || null,
    [threads, activeThreadId]
  );

  const activeProviderMeta = useMemo(
    () => AI_PROVIDERS.find((p) => p.id === providerConfig.providerId) || AI_PROVIDERS[0],
    [providerConfig.providerId]
  );

  const activeEffort = useMemo(
    () => EFFORT_LEVELS.find((e) => e.id === effortId) || EFFORT_LEVELS[1],
    [effortId]
  );

  const activeGem = useMemo(
    () => gems.find((g) => g.id === activeGemId) || gems[0],
    [gems, activeGemId]
  );

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0],
    [projects, activeProjectId]
  );

  const hasValidConnection = useMemo(() => {
    if (!activeProviderMeta.requiresKey) return true;
    return Boolean(resolveApiKey(providerConfig));
  }, [activeProviderMeta, providerConfig]);

  const persistAllSettings = (nextProvider, nextVoice, nextDev) => {
    try {
      const { apiKey: _ak, keysByProvider, ...providerMetaOnly } = nextProvider;
      localStorage.setItem(CONFIG_META_KEY, JSON.stringify(providerMetaOnly));

      const { elevenLabsApiKey, ...voiceMetaOnly } = nextVoice;
      localStorage.setItem(VOICE_META_KEY, JSON.stringify(voiceMetaOnly));

      const { mediaGeminiKey, ...devMetaOnly } = nextDev;
      localStorage.setItem(DEV_META_KEY, JSON.stringify(devMetaOnly));

      const secretBundle = JSON.stringify({
        keysByProvider: keysByProvider || {},
        elevenLabsApiKey: elevenLabsApiKey || '',
        mediaGeminiKey: mediaGeminiKey || '',
      });

      if (nextProvider.rememberInLocalStorage) {
        localStorage.setItem(KEY_LOCAL_MAP, secretBundle);
        sessionStorage.removeItem(KEY_SESSION_MAP);
      } else {
        sessionStorage.setItem(KEY_SESSION_MAP, secretBundle);
        localStorage.removeItem(KEY_LOCAL_MAP);
      }
    } catch {
      // ignore
    }
  };

  const handleSaveConfig = (nextConfig) => {
    setProviderConfig(nextConfig);
    persistAllSettings(nextConfig, voiceConfig, devConfig);
  };

  const handleSaveVoiceConfig = (nextVoice) => {
    setVoiceConfig(nextVoice);
    persistAllSettings(providerConfig, nextVoice, devConfig);
  };

  const handleSaveDevConfig = (nextDev) => {
    setDevConfig(nextDev);
    if (!nextDev.enabled) setMediaMode('chat');
    persistAllSettings(providerConfig, voiceConfig, nextDev);
  };

  const stopAllSpeech = () => {
    window.speechSynthesis?.cancel();
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    setSpeakingMsgId(null);
  };

  const speakText = async (msgId, content) => {
    const wasSame = speakingMsgId === msgId;
    stopAllSpeech();
    if (wasSame) return;

    const clean = stripMarkdownForSpeech(content);
    if (!clean) return;

    if (voiceConfig.ttsProvider !== 'browser') {
      try {
        setSpeakingMsgId(msgId);
        const url = await synthesizeSpeechUrl({
          voiceConfig,
          openRouterKey: resolveApiKey(providerConfig, 'openrouter'),
          groqKey: resolveApiKey(providerConfig, 'groq'),
          text: clean,
        });
        if (url) {
          const audio = new Audio(url);
          activeAudioRef.current = audio;
          audio.onended = () => {
            URL.revokeObjectURL(url);
            activeAudioRef.current = null;
            setSpeakingMsgId(null);
          };
          audio.onerror = () => {
            URL.revokeObjectURL(url);
            activeAudioRef.current = null;
            setSpeakingMsgId(null);
          };
          await audio.play();
          return;
        }
      } catch (err) {
        setSpeakingMsgId(null);
        setValidationNote(err.message || 'Voice playback failed.');
        return;
      }
    }

    if (!window.speechSynthesis) return;
    const utter = new SpeechSynthesisUtterance(clean);
    if (voiceConfig.browserVoiceName) {
      const match = (window.speechSynthesis.getVoices() || []).find(
        (v) => v.name === voiceConfig.browserVoiceName
      );
      if (match) utter.voice = match;
    }
    utter.rate = 1.02;
    utter.pitch = 0.96;
    utter.onend = () => setSpeakingMsgId(null);
    utter.onerror = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utter);
  };

  const toggleAmbient = () => {
    if (ambientOn) {
      stopAmbientSound();
      setAmbientOn(false);
    } else {
      startAmbientSound();
      setAmbientOn(true);
    }
  };

  const cycleTheme = () => {
    const idx = WINTER_THEMES.findIndex((t) => t.id === winterTheme);
    setWinterTheme(WINTER_THEMES[(idx + 1) % WINTER_THEMES.length].id);
  };

  const cycleSnowMode = () => {
    const order = ['medium', 'blizzard', 'light', 'off'];
    setSnowMode(order[(order.indexOf(snowMode) + 1) % order.length]);
  };

  const openSettingsTab = (tab = 'models') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  };

  const handleOpenInCanvas = (code, title = 'Live HTML Canvas') => {
    setCanvasCode(code);
    setCanvasTitle(title);
    setCanvasOpen(true);
    if (window.innerWidth < 1400) {
      setSidebarOpen(false);
    }
  };

  const handleNewWish = () => {
    if (isGenerating) abortRef.current?.abort();
    stopAllSpeech();
    setActiveThreadId(null);
    setInputText('');
    setAttachments([]);
    setValidationNote('');
  };

  const handleDeleteThread = (threadId) => {
    setThreads((prev) => prev.filter((t) => t.id !== threadId));
    if (activeThreadId === threadId) setActiveThreadId(null);
  };

  const handleTogglePinThread = (threadId) => {
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, pinned: !t.pinned } : t))
    );
  };

  const handleExportActiveThread = () => {
    if (!activeThread) return;
    const mdLines = [
      `# ${activeThread.title || 'SantaMind Deluxe Wish Chat'}`,
      ...activeThread.messages.map((m) =>
        m.role === 'user' ? `## You\n${m.content}\n` : `## SantaMind AI\n${m.content}\n`
      ),
      `\n---\n_AI can make mistakes — please double-check important details._`,
    ].join('\n');

    const blob = new Blob([mdLines], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `santamind-chat-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const runLiveGeneration = async ({
    targetThreadId,
    historyBeforeTurn,
    previousInteractionId,
    promptText,
    promptAttachments,
    categoryOverride,
    explicitMediaMode,
    forceCanvasMode = false,
  }) => {
    const categoryId = categoryOverride || selectedCategory;
    const activeMediaMode = explicitMediaMode || (devConfig.enabled ? mediaMode : 'chat');
    const useCanvas = forceCanvasMode || canvasMode || Boolean(activeGem?.autoCanvas);
    const assistantMsgId = `msg-ai-${Date.now()}`;
    const startMs = performance.now();

    setThreads((prev) =>
      prev.map((t) =>
        t.id === targetThreadId
          ? {
              ...t,
              messages: [
                ...t.messages,
                {
                  id: assistantMsgId,
                  role: 'assistant',
                  content: '',
                  thoughtSummary: '',
                  statusText:
                    activeMediaMode === 'image'
                      ? 'Generating image...'
                      : activeMediaMode === 'video'
                      ? 'Starting video generation...'
                      : '',
                  isError: false,
                },
              ],
            }
          : t
      )
    );

    const controller = new AbortController();
    abortRef.current = controller;
    setIsGenerating(true);

    try {
      if (activeMediaMode === 'image' || activeMediaMode === 'video') {
        const mediaRes = await generateDevMedia({
          mode: activeMediaMode,
          prompt: promptText,
          imageModel: devConfig.imageModel,
          videoModel: devConfig.videoModel,
          aspectRatio,
          videoDuration,
          providerConfig,
          devMediaGeminiKey: devConfig.mediaGeminiKey,
          signal: controller.signal,
          onStatus: (statusText) => {
            setThreads((prev) =>
              prev.map((t) =>
                t.id === targetThreadId
                  ? {
                      ...t,
                      messages: t.messages.map((m) =>
                        m.id === assistantMsgId ? { ...m, statusText } : m
                      ),
                    }
                  : t
              )
            );
          },
        });

        const latencyMs = Math.round(performance.now() - startMs);
        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? {
                  ...t,
                  updatedAt: Date.now(),
                  messages: t.messages.map((m) =>
                    m.id === assistantMsgId
                      ? {
                          ...m,
                          mediaType: mediaRes.mediaType,
                          mediaUrl: mediaRes.mediaUrl,
                          content: mediaRes.text,
                          devMeta: {
                            mode: activeMediaMode,
                            providerId: mediaRes.usedProvider,
                            model: mediaRes.usedModel,
                            latencyMs,
                          },
                        }
                      : m
                  ),
                }
              : t
          )
        );
        playSantaReplyChime(chimesEnabled);
        return;
      }

      const hasImages = (promptAttachments || []).some((a) => a.kind === 'image');
      const resolvedModel = resolveModelForEffort({ providerConfig, effortId, hasImages });
      const result = await generateLiveSantaReply({
        providerConfig,
        categoryId,
        gem: activeGem,
        project: activeProject,
        effortId,
        canvasMode: useCanvas,
        responseLength,
        responseFormat,
        history: historyBeforeTurn,
        previousInteractionId,
        userText: promptText,
        attachments: promptAttachments,
        signal: controller.signal,
        onDelta: (partialText) => {
          setThreads((prev) =>
            prev.map((t) =>
              t.id === targetThreadId
                ? {
                    ...t,
                    messages: t.messages.map((m) =>
                      m.id === assistantMsgId ? { ...m, content: partialText } : m
                    ),
                  }
                : t
            )
          );
        },
        onThoughtDelta: (partialThought) => {
          setThreads((prev) =>
            prev.map((t) =>
              t.id === targetThreadId
                ? {
                    ...t,
                    messages: t.messages.map((m) =>
                      m.id === assistantMsgId ? { ...m, thoughtSummary: partialThought } : m
                    ),
                  }
                : t
            )
          );
        },
      });

      const latencyMs = Math.round(performance.now() - startMs);
      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThreadId
            ? {
                ...t,
                lastInteractionId: result.interactionId || t.lastInteractionId || null,
                updatedAt: Date.now(),
                messages: t.messages.map((m) =>
                  m.id === assistantMsgId
                    ? {
                        ...m,
                        content: result.text,
                        thoughtSummary: result.thoughtSummary || m.thoughtSummary,
                        devMeta: {
                          mode: 'chat',
                          providerId: providerConfig.providerId,
                          model: result.usedModel || resolvedModel,
                          latencyMs,
                        },
                      }
                    : m
                ),
              }
            : t
        )
      );

      // Auto-launch Live Canvas if Canvas Mode / Canvas Gem produced runnable HTML/SVG
      const runnable = extractRunnableHtmlBlock(result.text);
      if (runnable && (useCanvas || !canvasCode)) {
        if (useCanvas) {
          handleOpenInCanvas(runnable.code, runnable.title);
        }
      }

      playSantaReplyChime(chimesEnabled);

      if (autoSpeak && result.text) {
        speakText(assistantMsgId, result.text);
      }
    } catch (err) {
      if (err?.isAborted) {
        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? {
                  ...t,
                  messages: t.messages.map((m) =>
                    m.id === assistantMsgId
                      ? {
                          ...m,
                          content:
                            m.content || '*Generation paused by you. Send a follow-up anytime!*',
                        }
                      : m
                  ),
                }
              : t
          )
        );
      } else {
        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? {
                  ...t,
                  messages: t.messages.map((m) =>
                    m.id === assistantMsgId
                      ? {
                          ...m,
                          isError: true,
                          content: err.message || 'Unable to generate live AI output right now.',
                        }
                      : m
                  ),
                }
              : t
          )
        );
      }
    } finally {
      setIsGenerating(false);
      abortRef.current = null;
    }
  };

  const sendWish = async ({
    overrideText,
    overrideCategory,
    overrideAttachments,
    forceCanvasMode = false,
  } = {}) => {
    if (isGenerating) return;

    const rawText = (overrideText !== undefined ? overrideText : inputText).trim();
    const activeAttachments = overrideAttachments || attachments;

    if (!rawText && activeAttachments.length === 0) {
      setValidationNote('Please enter a wish or attach a note first — even Santa needs to hear your wish!');
      return;
    }

    if (containsPotentialSecret(rawText)) {
      setValidationNote(
        'Security guard: That looks like an API key or secret token. Never paste secrets into chat — add them under Settings instead.'
      );
      return;
    }

    setValidationNote('');
    playWishSendChime(chimesEnabled);

    const promptToSend = rawText || 'Please review the attached file and help me with it.';
    const catId = overrideCategory || selectedCategory;
    const catMeta = WISH_CATEGORIES.find((c) => c.id === catId) || WISH_CATEGORIES[0];

    const userMsg = {
      id: `msg-user-${Date.now()}`,
      role: 'user',
      content: promptToSend,
      rawPrompt: promptToSend,
      attachments: activeAttachments,
      categoryLabel: catId !== 'auto' ? `${catMeta.emoji} ${catMeta.shortLabel}` : '',
    };

    let targetThreadId = activeThreadId;
    let historyBeforeTurn = [];
    let previousInteractionId = null;

    if (!targetThreadId) {
      targetThreadId = `thread-${Date.now()}`;
      const newThread = {
        id: targetThreadId,
        projectId: activeProjectId,
        title: promptToSend.slice(0, 46) + (promptToSend.length > 46 ? '...' : ''),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        pinned: false,
        lastInteractionId: null,
        messages: [userMsg],
      };
      setThreads((prev) => [newThread, ...prev]);
      setActiveThreadId(targetThreadId);
    } else {
      const existing = threads.find((t) => t.id === targetThreadId);
      historyBeforeTurn = existing?.messages || [];
      previousInteractionId = existing?.lastInteractionId || null;
      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThreadId
            ? {
                ...t,
                updatedAt: Date.now(),
                messages: [...t.messages, userMsg],
              }
            : t
        )
      );
    }

    if (overrideText === undefined) {
      setInputText('');
      setAttachments([]);
    }

    await runLiveGeneration({
      targetThreadId,
      historyBeforeTurn,
      previousInteractionId,
      promptText: promptToSend,
      promptAttachments: activeAttachments,
      categoryOverride: catId,
      forceCanvasMode,
    });
  };

  const handleRegenerate = async (assistantMsgId, forceCanvasMode = false) => {
    if (isGenerating || !activeThread) return;
    const idx = activeThread.messages.findIndex((m) => m.id === assistantMsgId);
    if (idx <= 0) return;

    const prevUserMsg = activeThread.messages[idx - 1];
    if (!prevUserMsg || prevUserMsg.role !== 'user') return;

    const historyBeforeTurn = activeThread.messages.slice(0, idx - 1);
    const trimmedMessages = activeThread.messages.slice(0, idx);

    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id ? { ...t, messages: trimmedMessages } : t
      )
    );

    if (forceCanvasMode) setCanvasMode(true);

    await runLiveGeneration({
      targetThreadId: activeThread.id,
      historyBeforeTurn,
      previousInteractionId: null,
      promptText: prevUserMsg.rawPrompt || prevUserMsg.content,
      promptAttachments: prevUserMsg.attachments || [],
      explicitMediaMode: 'chat',
      forceCanvasMode,
    });
  };

  const handlePickStarter = (starter) => {
    setSelectedCategory(starter.category);
    if (starter.autoCanvas) setCanvasMode(true);
    sendWish({
      overrideText: starter.prompt,
      overrideCategory: starter.category,
      overrideAttachments: [],
      forceCanvasMode: Boolean(starter.autoCanvas),
    });
  };

  const handleDeleteProject = (pid) => {
    setProjects((prev) => prev.filter((p) => p.id !== pid));
    setThreads((prev) =>
      prev.map((t) => (t.projectId === pid ? { ...t, projectId: DEFAULT_PROJECTS[0].id } : t))
    );
    if (activeProjectId === pid) {
      setActiveProjectId(DEFAULT_PROJECTS[0].id);
      setActiveThreadId(null);
    }
  };

  const activeThemeMeta = WINTER_THEMES.find((t) => t.id === winterTheme) || WINTER_THEMES[0];

  return (
    <div className="app-shell" data-theme={winterTheme} data-mode={colorMode}>
      <div className="festive-top-glow" aria-hidden="true" />
      <IceSnowCanvas
        enabled={snowMode !== 'off'}
        intensity={snowMode === 'off' ? 'medium' : snowMode}
        colorMode={colorMode}
      />

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        threads={threads}
        activeThreadId={activeThreadId}
        onSelectThread={(id) => {
          if (isGenerating) abortRef.current?.abort();
          setActiveThreadId(id);
        }}
        onNewWish={handleNewWish}
        onDeleteThread={handleDeleteThread}
        onTogglePinThread={handleTogglePinThread}
        onExportActiveThread={handleExportActiveThread}
        projects={projects}
        activeProjectId={activeProjectId}
        onSelectProject={(pid) => {
          setActiveProjectId(pid);
          setActiveThreadId(null);
        }}
        onOpenNewProject={() => setProjectModalOpen(true)}
        onDeleteProject={handleDeleteProject}
        gems={gems}
        activeGemId={activeGemId}
        onSelectGem={(gid) => setActiveGemId(gid)}
        onOpenGemsModal={() => setGemsOpen(true)}
        onOpenSettings={openSettingsTab}
        onOpenAbout={() => setAboutOpen(true)}
        providerConfig={providerConfig}
        hasValidConnection={hasValidConnection}
      />

      <div className="main-workspace">
        <header className="topbar">
          <div className="topbar__left">
            {!sidebarOpen && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open wish sidebar"
                title="Open sidebar"
              >
                <PanelLeftOpen size={19} />
              </button>
            )}

            <div className="brand-mark">
              <button
                type="button"
                className="santa-avatar-btn"
                onClick={() => setAboutOpen(true)}
                title="Click Santa for Creator & Atharva Tribute"
                aria-label="Click Santa for Creator and Atharva Tribute"
              >
                <CuteSantaAvatar state={isGenerating ? 'thinking' : 'idle'} size="xs" showBadge={false} />
              </button>
              <span
                className="brand-mark__text"
                onClick={handleNewWish}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleNewWish()}
              >
                SantaMind Deluxe
              </span>
            </div>

            <div className="model-switcher" ref={effortMenuRef}>
              <button
                type="button"
                className="model-switcher__btn"
                onClick={() => setEffortDropdownOpen((o) => !o)}
                aria-expanded={effortDropdownOpen}
                title="Choose Effort Level, Model Selection & Answer Creativity"
              >
                <span>{activeEffort.emoji}</span>
                <span className="model-switcher__label">
                  {activeProviderMeta.supportsAutoEffort && providerConfig.selectionMode !== 'fixed'
                    ? activeEffort.shortLabel
                    : providerConfig.model
                      ? providerConfig.model.split('/').pop().replace(/:free$/i, '')
                      : activeEffort.shortLabel}
                </span>
                <ChevronDown size={14} />
              </button>

              {effortDropdownOpen && (
                <div className="model-dropdown model-dropdown--wide" role="menu">
                  <div className="model-dropdown__head">Effort Depth</div>
                  {EFFORT_LEVELS.map((lvl) => {
                    const isSel = effortId === lvl.id;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        className={`model-dropdown__item ${isSel ? 'is-selected' : ''}`}
                        onClick={() => {
                          setEffortId(lvl.id);
                          setEffortDropdownOpen(false);
                        }}
                      >
                        <span className="effort-emoji">{lvl.emoji}</span>
                        <div className="effort-item__body">
                          <strong>{lvl.label}</strong>
                          <small>{lvl.description}</small>
                        </div>
                        {isSel && <Check size={14} className="accent-ice" />}
                      </button>
                    );
                  })}

                  <div className="model-dropdown__divider" />

                  <div className="model-dropdown__head-row">
                    <span className="model-dropdown__head">
                      Model ({activeProviderMeta.name})
                    </span>
                    {activeProviderMeta.supportsAutoEffort && (
                      <div className="routing-mini-pills">
                        <button
                          type="button"
                          className={`routing-mini-btn ${providerConfig.selectionMode !== 'fixed' ? 'is-active' : ''}`}
                          onClick={() =>
                            handleSaveConfig({
                              ...providerConfig,
                              selectionMode: 'auto',
                              manualModelOverride: false,
                            })
                          }
                        >
                          Auto
                        </button>
                        <button
                          type="button"
                          className={`routing-mini-btn ${providerConfig.selectionMode === 'fixed' ? 'is-active' : ''}`}
                          onClick={() =>
                            handleSaveConfig({
                              ...providerConfig,
                              selectionMode: 'fixed',
                              manualModelOverride: true,
                            })
                          }
                        >
                          Selected
                        </button>
                      </div>
                    )}
                  </div>

                  {(() => {
                    const baseList =
                      providerConfig.providerId === 'ollama'
                        ? (providerConfig.ollamaModels || []).map((id) => ({ id, label: id }))
                        : activeProviderMeta.models || [];
                    const hasCurrentInList = baseList.some((m) => m.id === providerConfig.model);
                    const quickList =
                      providerConfig.model && !hasCurrentInList
                        ? [{ id: providerConfig.model, label: providerConfig.model }, ...baseList]
                        : baseList;

                    if (quickList.length === 0) {
                      return (
                        <div className="model-dropdown__empty">
                          {providerConfig.providerId === 'ollama'
                            ? 'No local Ollama models detected yet. Open Settings to detect when Ollama is running.'
                            : 'Select a custom model in Settings.'}
                        </div>
                      );
                    }

                    return (
                      <div className="model-dropdown__quick-list">
                        {quickList.slice(0, 6).map((m) => {
                          const isCurrentModel =
                            (providerConfig.selectionMode === 'fixed' ||
                              !activeProviderMeta.supportsAutoEffort) &&
                            providerConfig.model === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              className={`model-dropdown__chip ${isCurrentModel ? 'is-selected' : ''}`}
                              onClick={() => {
                                handleSaveConfig({
                                  ...providerConfig,
                                  model: m.id,
                                  selectionMode: activeProviderMeta.supportsAutoEffort
                                    ? 'fixed'
                                    : providerConfig.selectionMode,
                                  manualModelOverride: activeProviderMeta.supportsAutoEffort,
                                  modelsByProvider: {
                                    ...(providerConfig.modelsByProvider || {}),
                                    [providerConfig.providerId]: m.id,
                                  },
                                });
                                setEffortDropdownOpen(false);
                              }}
                              title={m.id}
                            >
                              <span>{m.label}</span>
                              {isCurrentModel && <Check size={12} />}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })()}

                  <div className="model-dropdown__divider" />

                  <div className="model-dropdown__head">Answer Style / Creativity</div>
                  <div className="routing-mini-pills routing-mini-pills--full">
                    {CREATIVITY_PRESETS.map((cp) => (
                      <button
                        key={cp.id}
                        type="button"
                        className={`routing-mini-btn ${(providerConfig.creativityId || 'balanced') === cp.id ? 'is-active' : ''}`}
                        onClick={() =>
                          handleSaveConfig({
                            ...providerConfig,
                            creativityId: cp.id,
                          })
                        }
                        title={cp.desc}
                      >
                        {cp.label}
                      </button>
                    ))}
                  </div>

                  <div className="model-dropdown__divider" />

                  <button
                    type="button"
                    className="model-dropdown__item"
                    onClick={() => {
                      setEffortDropdownOpen(false);
                      openSettingsTab('models');
                    }}
                  >
                    <Sparkles size={16} />
                    <div>
                      <strong>Full Model &amp; Answer Customization</strong>
                      <small>{activeProviderMeta.name} • Effort map, instructions, keys &amp; voice</small>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="topbar__right">
            <button
              type="button"
              className="topbar-chip"
              onClick={() => setColorMode((m) => (m === 'dark' ? 'light' : 'dark'))}
              title={colorMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={colorMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {colorMode === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            <button
              type="button"
              className={`topbar-chip ${canvasOpen ? 'is-active' : ''}`}
              onClick={() => {
                const next = !canvasOpen;
                setCanvasOpen(next);
                if (next && window.innerWidth < 1400) setSidebarOpen(false);
              }}
              title="Toggle Live HTML Canvas Preview"
            >
              <LayoutPanelLeft size={15} />
              <span className="hide-sm">Canvas</span>
            </button>

            <button
              type="button"
              className="topbar-chip"
              onClick={() => setGemsOpen(true)}
              title={`Workshop Gems (${activeGem?.name})`}
            >
              <Gem size={15} className="accent-ice" />
              <span className="hide-sm">Gems</span>
            </button>

            <button
              type="button"
              className="topbar-chip"
              onClick={() => {
                setCardInitialMsg('');
                setCardStudioOpen(true);
              }}
              title="PNG Greeting Card Studio"
              aria-label="PNG Greeting Card Studio"
            >
              <ImageIcon size={15} />
            </button>

            <button
              type="button"
              className="topbar-chip"
              onClick={() => setTrackerOpen(true)}
              title="Workshop Gift & Budget List"
              aria-label="Workshop Gift and Budget List"
            >
              <Gift size={15} />
            </button>

            <div className="fx-popover-wrap" ref={fxMenuRef}>
              <button
                type="button"
                className={`topbar-chip ${fxMenuOpen || snowMode !== 'off' || ambientOn || autoSpeak ? 'is-active' : ''}`}
                onClick={() => setFxMenuOpen((o) => !o)}
                title="Theme, Ice FX, Ambient & Voice Toggles"
                aria-label="Theme, Ice FX, Ambient and Voice Toggles"
              >
                <SlidersHorizontal size={15} />
              </button>

              {fxMenuOpen && (
                <div className="model-dropdown fx-dropdown" role="menu">
                  <div className="model-dropdown__head">Winter Atmosphere &amp; Audio</div>

                  <button type="button" className="model-dropdown__item" onClick={cycleTheme}>
                    <Palette size={16} style={{ color: activeThemeMeta.dot }} />
                    <div>
                      <strong>Winter Palette: {activeThemeMeta.label}</strong>
                      <small>Click to cycle Crimson / Ice / Emerald</small>
                    </div>
                  </button>

                  <button type="button" className="model-dropdown__item" onClick={cycleSnowMode}>
                    <Snowflake size={16} className="accent-ice" />
                    <div>
                      <strong>Ice &amp; Snow FX: {snowMode[0].toUpperCase() + snowMode.slice(1)}</strong>
                      <small>Cycle Medium / Blizzard / Light / Off</small>
                    </div>
                  </button>

                  <button type="button" className="model-dropdown__item" onClick={toggleAmbient}>
                    <Music size={16} />
                    <div>
                      <strong>Ambient Winter Sound: {ambientOn ? 'On' : 'Off'}</strong>
                      <small>Soft cozy holiday synth pad</small>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="model-dropdown__item"
                    onClick={() => {
                      if (autoSpeak) stopAllSpeech();
                      setAutoSpeak((v) => !v);
                    }}
                  >
                    {autoSpeak ? <Volume2 size={16} /> : <VolumeX size={16} />}
                    <div>
                      <strong>Auto Read-Aloud: {autoSpeak ? 'On' : 'Off'}</strong>
                      <small>Uses your selected Voice engine</small>
                    </div>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className={`topbar-chip ${devConfig.enabled ? 'is-dev-active' : ''}`}
              onClick={() =>
                handleSaveDevConfig({ ...devConfig, enabled: !devConfig.enabled })
              }
              title={devConfig.enabled ? 'Developer Mode ON (Image/Video enabled)' : 'Developer Mode (Image & Video)'}
            >
              <Code2 size={15} />
              <span className="hide-lg">Dev</span>
            </button>

            <button
              type="button"
              className={`topbar-setup-btn ${hasValidConnection ? 'is-ready' : 'is-needed'}`}
              onClick={() => openSettingsTab('models')}
            >
              <Settings size={15} />
              <span>{hasValidConnection ? 'AI Ready' : 'Setup API'}</span>
            </button>
          </div>
        </header>

        <div className={`workspace-split ${canvasOpen ? 'has-canvas' : ''}`}>
          <main className="chat-stage">
            <div className="chat-scroll-container">
              <MessageList
                messages={activeThread?.messages || []}
                isGenerating={isGenerating}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                onPickStarter={handlePickStarter}
                onQuickFollowUp={(prompt) => sendWish({ overrideText: prompt })}
                onRegenerate={(msgId) => handleRegenerate(msgId, false)}
                onRenderPromptInCanvas={(msgId) => handleRegenerate(msgId, true)}
                onOpenSettings={openSettingsTab}
                onOpenAbout={() => setAboutOpen(true)}
                onOpenCardFromMessage={(msgText) => {
                  setCardInitialMsg(msgText);
                  setCardStudioOpen(true);
                }}
                onOpenInCanvas={handleOpenInCanvas}
                speakingMsgId={speakingMsgId}
                onToggleSpeak={speakText}
                developerMode={devConfig.enabled}
                showDevInspector={devConfig.showInspector}
              />
            </div>

            <PromptComposer
              inputText={inputText}
              onChangeInput={setInputText}
              onSend={() => sendWish()}
              onStop={() => abortRef.current?.abort()}
              isGenerating={isGenerating}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              activeGem={activeGem}
              onOpenGemsModal={() => setGemsOpen(true)}
              canvasMode={canvasMode}
              onToggleCanvasMode={() => setCanvasMode((c) => !c)}
              responseLength={responseLength}
              onChangeResponseLength={setResponseLength}
              responseFormat={responseFormat}
              onChangeResponseFormat={setResponseFormat}
              attachments={attachments}
              onAddAttachments={(newFiles) => setAttachments((prev) => [...prev, ...newFiles].slice(0, 4))}
              onRemoveAttachment={(id) =>
                setAttachments((prev) => prev.filter((item) => item.id !== id))
              }
              validationNote={validationNote}
              onClearValidation={() => setValidationNote('')}
              devConfig={devConfig}
              onUpdateDevConfig={handleSaveDevConfig}
              mediaMode={mediaMode}
              onChangeMediaMode={setMediaMode}
              aspectRatio={aspectRatio}
              onChangeAspectRatio={setAspectRatio}
              videoDuration={videoDuration}
              onChangeVideoDuration={setVideoDuration}
              voiceConfig={voiceConfig}
              openRouterKey={resolveApiKey(providerConfig, 'openrouter')}
              groqKey={resolveApiKey(providerConfig, 'groq')}
            />
          </main>

          <CanvasPanel
            isOpen={canvasOpen}
            title={canvasTitle}
            code={canvasCode}
            onChangeCode={setCanvasCode}
            onClose={() => setCanvasOpen(false)}
          />
        </div>
      </div>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        initialTab={settingsTab}
        config={providerConfig}
        onSaveConfig={handleSaveConfig}
        effortId={effortId}
        onChangeEffortId={setEffortId}
        voiceConfig={voiceConfig}
        onSaveVoiceConfig={handleSaveVoiceConfig}
        devConfig={devConfig}
        onSaveDevConfig={handleSaveDevConfig}
      />

      <AboutModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />

      <GemModal
        isOpen={gemsOpen}
        onClose={() => setGemsOpen(false)}
        gems={gems}
        activeGemId={activeGemId}
        onSelectGem={(gid) => setActiveGemId(gid)}
        onCreateGem={(newGem) => setGems((prev) => [...prev, newGem])}
        onDeleteGem={(gid) => {
          setGems((prev) => prev.filter((g) => g.id !== gid));
          if (activeGemId === gid) setActiveGemId(DEFAULT_WORKSHOP_GEMS[0].id);
        }}
      />

      <ProjectModal
        isOpen={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        onCreateProject={(newProj) => {
          setProjects((prev) => [...prev, newProj]);
          setActiveProjectId(newProj.id);
          setActiveThreadId(null);
        }}
      />

      <WishCardStudioModal
        isOpen={cardStudioOpen}
        onClose={() => setCardStudioOpen(false)}
        initialMessage={cardInitialMsg}
      />

      <WorkshopTrackerDrawer
        isOpen={trackerOpen}
        onClose={() => setTrackerOpen(false)}
        items={tracker.items}
        budgetLimit={tracker.budgetLimit}
        onChangeBudgetLimit={(val) => setTracker((prev) => ({ ...prev, budgetLimit: val }))}
        onAddItem={(item) => setTracker((prev) => ({ ...prev, items: [...prev.items, item] }))}
        onToggleItem={(id) =>
          setTracker((prev) => ({
            ...prev,
            items: prev.items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)),
          }))
        }
        onRemoveItem={(id) =>
          setTracker((prev) => ({
            ...prev,
            items: prev.items.filter((i) => i.id !== id),
          }))
        }
        onAskSantaOptimize={(items, cap) => {
          const listStr = items
            .map((i) => `- ${i.title}${i.cost ? ` (₹${i.cost})` : ''}${i.done ? ' [done]' : ''}`)
            .join('\n');
          setSelectedCategory('planning');
          sendWish({
            overrideCategory: 'planning',
            overrideText: `Please review my Workshop Gift & Task list below with a budget cap of ₹${cap}. Suggest smart priorities, budget optimizations, and any missing steps:\n\n${listStr}`,
          });
        }}
      />
    </div>
  );
}
