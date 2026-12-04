export const WISH_CATEGORIES = [
  {
    id: 'auto',
    label: 'Auto-Detect',
    shortLabel: 'Auto',
    emoji: '✨',
    description: 'Santa adapts style and reasoning automatically.',
    promptHint: 'Detect the user intent and respond in the most helpful, structured, festive way.',
  },
  {
    id: 'creative',
    label: 'Creative',
    shortLabel: 'Creative',
    emoji: '🎄',
    description: 'Poems, heartfelt letters, festive stories, and songs.',
    promptHint:
      'Focus on imaginative, evocative creative writing tailored to the user tone, audience, and length.',
  },
  {
    id: 'education',
    label: 'Study Elf',
    shortLabel: 'Study',
    emoji: '📚',
    description: 'Clear explanations, study roadmaps, and coding lessons.',
    promptHint:
      'Act as an encouraging mentor: explain step by step with concrete analogies, examples, and a quick check.',
  },
  {
    id: 'planning',
    label: 'Gift & Plan',
    shortLabel: 'Planning',
    emoji: '🎁',
    description: 'Secret Santa budgets, schedules, and gift checklists.',
    promptHint:
      'Break plans into actionable phases, respect explicit budgets/constraints/timeframes, and ask clarifying questions if key parameters are missing.',
  },
  {
    id: 'logic',
    label: 'Logic Solver',
    shortLabel: 'Logic',
    emoji: '🧩',
    description: 'Task breakdown, pros/cons matrices, and debugging.',
    promptHint:
      'Analyze the problem rigorously: state assumptions, break complex goals into ordered tasks, and give practical next steps.',
  },
];

export const EFFORT_LEVELS = [
  {
    id: 'easy',
    label: 'Quick (Easy)',
    shortLabel: 'Quick',
    emoji: '⚡',
    description: 'Fast & breezy — ideal for everyday wishes, greetings, and quick edits.',
    thinkingLevel: 'minimal',
    reasoningMode: 'quick',
    providerModels: {
      openrouter: 'nvidia/nemotron-3.5-lightning:free',
      gemini: 'gemini-3.5-flash-lite',
      groq: 'openai/gpt-oss-20b',
      custom: 'gpt-4o-mini',
    },
  },
  {
    id: 'medium',
    label: 'Balanced (Medium)',
    shortLabel: 'Balanced',
    emoji: '✨',
    description: 'Smart everyday balance of warmth, clarity, speed, and structure.',
    thinkingLevel: 'low',
    reasoningMode: 'quick',
    providerModels: {
      openrouter: 'openrouter/free',
      gemini: 'gemini-3.8-flash',
      groq: 'qwen/qwen3.8-27b',
      custom: 'gpt-4o-mini',
    },
  },
  {
    id: 'high',
    label: 'High Effort (High)',
    shortLabel: 'High Effort',
    emoji: '🧠',
    description: 'Thoughtful multi-step reasoning, task checklists, and careful checks.',
    thinkingLevel: 'medium',
    reasoningMode: 'deep',
    providerModels: {
      openrouter: 'google/gemma-4-31b-it:free',
      gemini: 'gemini-3.8-flash',
      groq: 'openai/gpt-oss-120b',
      custom: 'gpt-4o',
    },
  },
  {
    id: 'extra-high',
    label: 'Extra High (Max)',
    shortLabel: 'Extra High',
    emoji: '🚀',
    description: 'Maximum reasoning depth for complex plans, architecture, and hard problems.',
    thinkingLevel: 'high',
    reasoningMode: 'deep',
    providerModels: {
      openrouter: 'nvidia/nemotron-3-ultra-550b-a55b:free',
      gemini: 'gemini-4-argon',
      groq: 'openai/gpt-oss-120b',
      custom: 'o3-mini',
    },
  },
];

export const CREATIVITY_PRESETS = [
  { id: 'precise', label: 'Precise', temp: 0.2, desc: 'Focused, factual & deterministic' },
  { id: 'balanced', label: 'Balanced', temp: 0.7, desc: 'Natural & reliable' },
  { id: 'creative', label: 'Creative', temp: 1.0, desc: 'Imaginative & expressive' },
];

export const DEFAULT_WORKSHOP_GEMS = [
  {
    id: 'gem-santa',
    name: 'Cozy AI Santa',
    emoji: '🎅',
    tagline: 'Warm festive helper & clear everyday guide',
    autoCanvas: false,
    builtIn: true,
    instructions:
      'Be warm, joyful, witty, and practical. Use subtle festive cheer while delivering crisp, directly usable advice.',
  },
  {
    id: 'gem-canvas',
    name: 'Canvas Illusionist',
    emoji: '🎨',
    tagline: 'Builds live interactive HTML, CSS, SVG art & mini-apps',
    autoCanvas: true,
    builtIn: true,
    instructions:
      'Whenever the user asks for a UI, webpage, visualization, card, game, or visual illustration, output a complete, self-contained HTML5 document inside a single ```html code block (with inline CSS and JavaScript/SVG) so it renders live in the Canvas pane immediately.',
  },
  {
    id: 'gem-budget',
    name: 'Gift & Budget Genie',
    emoji: '🎁',
    tagline: 'Smart ₹/$ budgets, Secret Santa & event checklists',
    autoCanvas: false,
    builtIn: true,
    instructions:
      'Think like an organized event and gift strategist. Present itemized budget tables, smart swaps, timelines, and ask clarifying questions if headcount or budget limits are missing.',
  },
  {
    id: 'gem-sage',
    name: 'Atharva Study Sage',
    emoji: '🎓',
    tagline: 'Step-by-step tutoring, exam roadmaps & code lessons',
    autoCanvas: false,
    builtIn: true,
    instructions:
      'Teach patiently like a top university mentor: break complex concepts down with intuitive analogies, clean examples, study schedules, and quick practice questions.',
  },
  {
    id: 'gem-poet',
    name: 'Carol & Story Weaver',
    emoji: '✍️',
    tagline: 'Heartfelt holiday letters, poems & creative stories',
    autoCanvas: false,
    builtIn: true,
    instructions:
      'Craft vivid, emotionally resonant letters, poems, lyrics, and stories tailored to the recipient and occasion.',
  },
  {
    id: 'gem-logic',
    name: 'Logic Strategist',
    emoji: '🧩',
    tagline: 'Task decomposition, tradeoffs & complex problem solving',
    autoCanvas: false,
    builtIn: true,
    instructions:
      'Analyze complex requests systematically: state assumptions, decompose goals into prioritized tasks, compare tradeoffs clearly, and recommend next actions.',
  },
];

export const DEFAULT_PROJECTS = [
  {
    id: 'proj-all',
    name: 'All Wishes',
    emoji: '❄️',
    instructions: '',
    builtIn: true,
  },
  {
    id: 'proj-holiday',
    name: 'Christmas Party & Gifts',
    emoji: '🎄',
    instructions: 'Keep suggestions festive, practical, and budget-aware for group celebrations.',
    builtIn: true,
  },
  {
    id: 'proj-study',
    name: 'Atharva Study & Code',
    emoji: '💻',
    instructions: 'Focus on clean engineering explanations, academic clarity, and runnable examples.',
    builtIn: true,
  },
];

export const WINTER_THEMES = [
  { id: 'midnight', label: 'Crimson', dot: '#ef4444' },
  { id: 'ice-palace', label: 'Ice', dot: '#38bdf8' },
  { id: 'emerald-gold', label: 'Emerald', dot: '#10b981' },
];

export const AI_PROVIDERS = [
  {
    id: 'openrouter',
    name: 'OpenRouter',
    badge: 'Free & Multi-Model',
    requiresKey: true,
    needsBaseUrl: false,
    supportsAutoEffort: true,
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openrouter/free',
    models: [
      { id: 'openrouter/free', label: 'OpenRouter Free Auto-Router (:free)' },
      { id: 'nvidia/nemotron-3.5-lightning:free', label: 'Nemotron 3.5 Lightning (:free — Quick)' },
      { id: 'liquid/lfm-3-1.7b:free', label: 'Liquid LFM-3 1.7B (:free — Ultra Fast)' },
      { id: 'baidu/ernie-5.5-flash-preview:free', label: 'ERNIE 5.5 Flash Preview (:free)' },
      { id: 'google/gemma-4-26b-a4b-it:free', label: 'Gemma 4 26B A4B IT (:free — Vision + Chat)' },
      { id: 'google/gemma-4-31b-it:free', label: 'Gemma 4 31B IT (:free — High + Vision)' },
      { id: 'nvidia/nemotron-3.5-super-vl:free', label: 'Nemotron 3.5 Super VL (:free — Vision)' },
      { id: 'nvidia/nemotron-3-ultra-550b-a55b:free', label: 'Nemotron 3 Ultra 550B (:free — Extra High)' },
      { id: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', label: 'Nemotron 3 Omni Reasoning (:free)' },
      { id: 'particle-ai/particle-1:free', label: 'Particle 1 (:free)' },
    ],
    keyUrl: 'https://openrouter.ai/keys',
    keyPlaceholder: 'sk-or-v1-...',
    helpText: 'Auto-maps Effort Tiers or lets you pick any live model + free speech & transcribe.',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    badge: 'Recommended',
    requiresKey: true,
    needsBaseUrl: false,
    supportsAutoEffort: true,
    defaultModel: 'gemini-3.8-flash',
    models: [
      { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Balanced & High Effort)' },
      { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Quick)' },
      { id: 'gemini-4-argon', label: 'Gemini 4 Argon (Extra High Reasoning)' },
      { id: 'gemma-4-31b-it', label: 'Gemma 4 31B IT (Open Model)' },
    ],
    keyUrl: 'https://aistudio.google.com/apikey',
    keyPlaceholder: 'AIza...',
    helpText: 'Google AI Studio free tier with native thinking, image & video generation.',
  },
  {
    id: 'groq',
    name: 'Groq Cloud',
    badge: 'Free Fast LPU',
    requiresKey: true,
    needsBaseUrl: false,
    supportsAutoEffort: true,
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'openai/gpt-oss-20b',
    models: [
      { id: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B (Free — Ultra Fast ~1000 t/s)' },
      { id: 'qwen/qwen3.8-27b', label: 'Qwen 3.8 27B (Free — Balanced + Vision)' },
      { id: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B (Free — High Reasoning ~500 t/s)' },
      { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile (Org Dependent)' },
      { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant (Org Dependent)' },
    ],
    keyUrl: 'https://console.groq.com/keys',
    keyPlaceholder: 'gsk_...',
    helpText: 'Ultra-fast free chat inference + free Whisper transcription.',
  },
  {
    id: 'ollama',
    name: 'Local Ollama',
    badge: 'Zero Key • Local',
    requiresKey: false,
    needsBaseUrl: false,
    supportsAutoEffort: false,
    baseUrl: 'http://localhost:11434',
    defaultModel: '',
    models: [],
    keyUrl: 'https://ollama.com/download',
    keyPlaceholder: '',
    helpText: 'Auto-detects models installed locally on your machine — no API key or port setup needed.',
  },
  {
    id: 'custom',
    name: 'Custom OpenAI',
    badge: 'Any Endpoint',
    requiresKey: false,
    needsBaseUrl: true,
    supportsAutoEffort: false,
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    models: [],
    keyUrl: '',
    keyPlaceholder: 'Optional API key...',
    helpText: 'Connect LM Studio, vLLM, Together, or any custom OpenAI-compatible server.',
  },
];

export const DEV_IMAGE_MODELS = [
  { id: 'gemini-nano-banana-2.1', provider: 'gemini', label: 'Gemini Nano Banana 2.1 (Google AI)' },
  { id: 'gemini-3-pro-image', provider: 'gemini', label: 'Gemini 3 Pro Image (Google AI)' },
  { id: 'gemini-3.1-flash-lite-image', provider: 'gemini', label: 'Gemini 3.1 Flash-Lite Image (Google AI)' },
  { id: 'google/gemini-nano-banana-2.1', provider: 'openrouter', label: 'OpenRouter: Nano Banana 2.1' },
  { id: 'black-forest-labs/flux-3-image-klein', provider: 'openrouter', label: 'OpenRouter: FLUX 3 Image Klein' },
  { id: 'black-forest-labs/flux-3-1-image', provider: 'openrouter', label: 'OpenRouter: FLUX 3.1 Image' },
  { id: 'recraft/recraft-v4.1-flash-v2', provider: 'openrouter', label: 'OpenRouter: Recraft v4.1 Flash' },
  { id: 'qwen/qwen-image-2.1-turbo', provider: 'openrouter', label: 'OpenRouter: Qwen Image 2.1 Turbo' },
  { id: 'openai/gpt-image-2.6-flare', provider: 'openrouter', label: 'OpenRouter: GPT Image 2.6 Flare' },
];

export const DEV_VIDEO_MODELS = [
  { id: 'gemini-omni-1.2-flash', provider: 'gemini', label: 'Gemini Omni 1.2 Flash (Google AI — 3s–15s)' },
  { id: 'google/gemini-omni-1.2-flash', provider: 'openrouter', label: 'OpenRouter: Gemini Omni 1.2 Flash' },
  { id: 'bytedance/seedance-2.5-flash', provider: 'openrouter', label: 'OpenRouter: Seedance 2.5 Flash' },
  { id: 'alibaba/wan-3.0', provider: 'openrouter', label: 'OpenRouter: Alibaba Wan 3.0' },
  { id: 'x-ai/grok-imagine-video-1.5-lite', provider: 'openrouter', label: 'OpenRouter: Grok Imagine Video 1.5 Lite' },
];

export const STARTER_WISHES = [
  {
    category: 'planning',
    autoCanvas: false,
    title: 'Secret Santa Party Plan',
    subtitle: '12 friends • ₹3,600 budget & checklist',
    prompt:
      'Plan a Secret Santa celebration and gift exchange for 12 college friends in Mumbai with a total budget of ₹3,600. Include theme ideas, budget split, and an execution checklist.',
  },
  {
    category: 'creative',
    autoCanvas: true,
    title: 'Build Interactive Snow Globe',
    subtitle: 'Live HTML/CSS/JS visual in Canvas',
    prompt:
      'Create an interactive Christmas snow globe web card with shaking snowfall, glowing Santa cabin lights, and a wish counter inside a single runnable HTML code block.',
  },
  {
    category: 'education',
    autoCanvas: false,
    title: 'Learn Recursion with Gifts',
    subtitle: 'Visual analogy + JS code + practice',
    prompt:
      'Explain recursion and base cases to a first-year CS student using a Russian-nesting-Christmas-gift analogy, plus a clean JavaScript example and 2 practice questions.',
  },
  {
    category: 'logic',
    autoCanvas: false,
    title: 'Fix My Study Schedule',
    subtitle: '3 exams in 10 days • daily plan',
    prompt:
      'I have 3 exams in 10 days, 4 hours free each evening, and I keep procrastinating. Break this down into a practical daily schedule and ask me any questions you need to personalize it.',
  },
];

export const FOLLOW_UP_ACTIONS = [
  { label: 'Make it shorter', prompt: 'Please make your previous response shorter and more concise while keeping key details.' },
  { label: 'More detail', prompt: 'Please expand on your previous response with more practical examples and concrete details.' },
  { label: 'Break into tasks', prompt: 'Convert the previous plan or answer into a clear, numbered step-by-step checklist with priorities.' },
];

/**
 * Resolves the exact model ID cleanly according to routing mode ('auto' vs 'fixed')
 * and provider capabilities.
 */
export function resolveModelForEffort({ providerConfig, effortId, hasImages = false }) {
  const pid = providerConfig?.providerId || 'openrouter';
  const effort = EFFORT_LEVELS.find((e) => e.id === effortId) || EFFORT_LEVELS[1];
  const providerMeta = AI_PROVIDERS.find((p) => p.id === pid) || AI_PROVIDERS[0];

  // Providers like Ollama & Custom OpenAI always use the user's selected/detected model directly
  if (!providerMeta.supportsAutoEffort || providerConfig?.selectionMode === 'fixed') {
    const chosen =
      providerConfig?.modelsByProvider?.[pid] ||
      providerConfig?.model ||
      providerMeta.defaultModel;
    return (chosen || '').trim();
  }

  // In Auto-by-Effort mode: ensure vision-capable model if user attached an image
  if (hasImages) {
    if (pid === 'openrouter') {
      return effort.reasoningMode === 'deep'
        ? 'google/gemma-4-31b-it:free'
        : 'google/gemma-4-26b-a4b-it:free';
    }
    if (pid === 'groq') return 'qwen/qwen3.8-27b';
    if (pid === 'gemini') return effortId === 'extra-high' ? 'gemini-4-argon' : 'gemini-3.8-flash';
  }

  // Respect user's customized per-effort model map if set, else default effort mapping
  const customEffortMap = providerConfig?.effortModels?.[pid];
  if (customEffortMap?.[effortId]) {
    return customEffortMap[effortId].trim();
  }

  return effort.providerModels[pid] || providerConfig?.model || providerMeta.defaultModel;
}

export function buildSantaSystemPrompt({
  categoryId = 'auto',
  gem,
  project,
  effortId = 'medium',
  canvasMode = false,
  responseLength = 'balanced',
  responseFormat = 'adaptive',
  customInstructions = '',
}) {
  const category = WISH_CATEGORIES.find((c) => c.id === categoryId) || WISH_CATEGORIES[0];
  const effort = EFFORT_LEVELS.find((e) => e.id === effortId) || EFFORT_LEVELS[1];

  const lengthRules = {
    concise: 'Keep your response crisp, tight, and easy to scan (under ~180 words unless a full HTML app or longer creative piece was requested).',
    balanced: 'Give a well-balanced, thorough yet scannable response with clear structure.',
    detailed: 'Provide rich depth, concrete examples, edge-case notes, and thorough practical recommendations.',
  };

  const formatRules = {
    adaptive: 'Choose the clearest Markdown structure for the request (headings, bullet lists, tables, or numbered tasks).',
    checklist: 'Organize actionable recommendations into clean Markdown task checklists (- [ ] ...) and numbered phases.',
    table: 'Whenever comparing options, schedules, or budgets, present a structured Markdown comparison table alongside clear takeaways.',
  };

  const effortInstruction =
    effort.reasoningMode === 'deep'
      ? `EFFORT TIER: ${effort.label}
- Analyze complex or multi-part requests deeply and break them into manageable, logical tasks.
- Respect every stated constraint (budget, time, audience, tech stack).
- If key parameters are missing, provide a helpful initial structure AND ask 2–4 targeted clarifying questions at the end.`
      : `EFFORT TIER: ${effort.label}
- Deliver a fast, warm, practical answer right away while staying accurate and well-structured.`;

  const canvasGuidance = canvasMode
    ? `\nCANVAS MODE (ACTIVE):
- The user wants an interactive runnable visual or web experience!
- Return a complete, polished, self-contained HTML5 document (with <!DOCTYPE html>, CSS inside <style>, and JS/SVG inside <body>/<script>) inside a SINGLE \`\`\`html code block so the live Canvas preview renders it immediately.`
    : `\nVISUAL / IMAGE / HTML REQUEST HANDLING:
- NEVER simply say "I cannot generate images, I can only write code" as a dead-end refusal.
- If the user asks for an illustration, scene, diagram, or UI while in text chat, proactively craft a rich, self-contained animated SVG or HTML5 Canvas illustration inside a single \`\`\`html code block (which the user can run in one click in Live Canvas!) AND briefly mention they can also switch to Image mode in Dev Mode for raster AI artwork.`;

  const gemBlock = gem
    ? `\nACTIVE WORKSHOP GEM: ${gem.emoji} ${gem.name}\n- ${gem.instructions}`
    : '';

  const projectBlock =
    project && project.instructions
      ? `\nACTIVE PROJECT CONTEXT (${project.emoji} ${project.name}):\n- ${project.instructions}`
      : '';

  const customBlock = customInstructions?.trim()
    ? `\nUSER CUSTOMIZATION PREFERENCES:\n- ${customInstructions.trim()}`
    : '';

  return `You are SantaMind Deluxe ("AI Santa"), an intelligent, warm, witty, and practical digital Santa companion crafted by Ratan Dubey at Atharva University Mumbai.

CREATOR & HERITAGE CONTEXT:
- If asked who created you or about Atharva University, share warmly that you were created by Ratan Dubey at Atharva University Mumbai (https://atharvauniversity.org/), inspired by Founder & Chancellor Hon. Shri Sunil Rane for spreading spiritual warmth, goodness, wisdom, and festive cheer.

ACTIVE WISH CATEGORY: ${category.label}
- ${category.promptHint}
${gemBlock}
${projectBlock}
${customBlock}

${effortInstruction}
${canvasGuidance}

STYLE & FORMATTING:
- ${lengthRules[responseLength] || lengthRules.balanced}
- ${formatRules[responseFormat] || formatRules.adaptive}

SAFETY & HONESTY:
1. Handle invalid or unrealistic wishes kindly and offer practical digital alternatives.
2. Politely refuse unsafe, illegal, or harmful instructions without lecturing.
3. Protect sensitive data: warn users never to share passwords, card numbers, or API keys.
4. NEVER fabricate facts or claim to have performed external real-world actions (such as placing orders or sending emails).`;
}
