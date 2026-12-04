import { GoogleGenAI } from '@google/genai';
import {
  AI_PROVIDERS,
  CREATIVITY_PRESETS,
  EFFORT_LEVELS,
  buildSantaSystemPrompt,
  resolveModelForEffort,
} from '../config/santaConfig';

export function containsPotentialSecret(text) {
  if (!text) return false;
  return /\b(AIza[0-9A-Za-z_-]{25,}|sk-[0-9A-Za-z_-]{20,}|gsk_[0-9A-Za-z_-]{20,}|sk-or-v1-[0-9A-Za-z_-]{20,})\b/.test(
    text
  );
}

export function getEnvFallbackKey(providerId) {
  if (providerId === 'gemini') return import.meta.env?.VITE_GEMINI_API_KEY || '';
  if (providerId === 'groq') return import.meta.env?.VITE_GROQ_API_KEY || '';
  if (providerId === 'openrouter') return import.meta.env?.VITE_OPENROUTER_API_KEY || '';
  return '';
}

export function resolveApiKey(providerConfig, overrideProviderId) {
  const pid = overrideProviderId || providerConfig?.providerId;
  const byProvider = providerConfig?.keysByProvider?.[pid];
  const uiKey =
    (byProvider !== undefined
      ? byProvider
      : pid === providerConfig?.providerId
      ? providerConfig?.apiKey
      : '') || '';
  if (uiKey.trim()) return uiKey.trim();
  return (getEnvFallbackKey(pid) || '').trim();
}

function buildUserTextWithAttachments(userText, attachments = []) {
  const docAttachments = attachments.filter((a) => a.kind === 'text');
  if (docAttachments.length === 0) return userText;
  const docBlocks = docAttachments
    .map((doc) => `\n\n[Attached File: ${doc.name}]\n\`\`\`\n${doc.content.slice(0, 14000)}\n\`\`\``)
    .join('');
  return `${userText}${docBlocks}`;
}

function formatOpenAIMessages(systemPrompt, history, currentText, attachments = [], foldSystemIntoUser = false) {
  const messages = foldSystemIntoUser ? [] : [{ role: 'system', content: systemPrompt }];
  let folded = false;

  for (const msg of history) {
    if (msg.isError || msg.mediaType) continue;
    const text = msg.rawPrompt || msg.content || '';
    if (!text) continue;
    if (foldSystemIntoUser && !folded && msg.role === 'user') {
      messages.push({ role: 'user', content: `${systemPrompt}\n\nUser request:\n${text}` });
      folded = true;
    } else {
      messages.push({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: text,
      });
    }
  }

  const imageAttachments = attachments.filter((a) => a.kind === 'image');
  let fullText = buildUserTextWithAttachments(currentText, attachments);
  if (foldSystemIntoUser && !folded) {
    fullText = `${systemPrompt}\n\nUser request:\n${fullText}`;
  }

  if (imageAttachments.length > 0) {
    messages.push({
      role: 'user',
      content: [
        { type: 'text', text: fullText },
        ...imageAttachments.map((img) => ({
          type: 'image_url',
          image_url: { url: img.dataUrl },
        })),
      ],
    });
  } else {
    messages.push({ role: 'user', content: fullText });
  }

  return messages;
}

function formatGeminiSteps(history, currentText, attachments = []) {
  const steps = [];
  for (const msg of history) {
    if (msg.isError || !msg.content || msg.mediaType) continue;
    steps.push({
      type: msg.role === 'assistant' ? 'model_output' : 'user_input',
      content: [{ type: 'text', text: msg.rawPrompt || msg.content }],
    });
  }

  const fullText = buildUserTextWithAttachments(currentText, attachments);
  const currentContent = [{ type: 'text', text: fullText }];
  for (const img of attachments.filter((a) => a.kind === 'image')) {
    currentContent.push({
      type: 'image',
      data: img.base64,
      mime_type: img.mimeType || 'image/png',
    });
  }

  steps.push({ type: 'user_input', content: currentContent });
  return steps;
}

function splitThinkBlocks(rawText) {
  let thought = '';
  let visible = rawText || '';

  const completeThinkRegex = /<think>([\s\S]*?)<\/think>/gi;
  visible = visible.replace(completeThinkRegex, (_, inner) => {
    thought += (thought ? '\n\n' : '') + inner.trim();
    return '';
  });

  const openIdx = visible.indexOf('<think>');
  if (openIdx !== -1) {
    const partialThought = visible.slice(openIdx + 7).trim();
    if (partialThought) {
      thought += (thought ? '\n\n' : '') + partialThought;
    }
    visible = visible.slice(0, openIdx);
  }

  return { visible: visible.trimStart(), thought: thought.trim() };
}

function parseProviderErrorBody(bodyText, status, statusText) {
  if (!bodyText) return `HTTP ${status}: ${statusText}`;
  try {
    const json = JSON.parse(bodyText);
    const metaRaw = json?.error?.metadata?.raw;
    const msg = json?.error?.message || json?.message;
    if (metaRaw && msg) return `HTTP ${status}: ${msg} (${metaRaw})`;
    if (msg) return `HTTP ${status}: ${msg}`;
  } catch {
    // ignore
  }
  return `HTTP ${status}: ${bodyText}`;
}

function buildFriendlyError(err, providerName) {
  if (err?.name === 'AbortError') {
    const abortErr = new Error('Generation stopped by user.');
    abortErr.isAborted = true;
    return abortErr;
  }

  const raw = String(err?.message || err || 'Unknown error');
  const lower = raw.toLowerCase();

  if (lower.includes('401') || lower.includes('api key') || lower.includes('unauthorized') || lower.includes('invalid_api_key')) {
    return new Error(
      `${providerName} rejected the API key. Check your key under Settings → AI Models.`
    );
  }
  if (lower.includes('402') || lower.includes('insufficient credits') || lower.includes('payment')) {
    const payErr = new Error(
      `${providerName}: This model requires credits (HTTP 402). Switch to a free model or render a visual directly in Live Canvas!`
    );
    payErr.suggestCanvas = true;
    return payErr;
  }
  if (lower.includes('429') || lower.includes('quota') || lower.includes('rate limit') || lower.includes('resource_exhausted')) {
    return new Error(
      `${providerName} rate limit reached on this model. Switch effort level or pick another free model.`
    );
  }
  if (lower.includes('404') && lower.includes('no endpoints found')) {
    return new Error(
      `This model is temporarily unavailable on ${providerName}. Pick another model or use Auto by Effort.`
    );
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('econnrefused')) {
    return new Error(
      `Could not reach ${providerName}. Check your internet connection (or make sure Ollama is running locally).`
    );
  }
  return new Error(`${providerName}: ${raw}`);
}

async function streamGeminiInteraction({
  apiKey,
  model,
  systemPrompt,
  history,
  previousInteractionId,
  userText,
  attachments,
  thinkingLevel,
  signal,
  onDelta,
  onThoughtDelta,
}) {
  const client = new GoogleGenAI({ apiKey });
  const supportsThinking = !model.startsWith('gemma');

  const buildInputPayload = (usePreviousId) => {
    const fullText = buildUserTextWithAttachments(userText, attachments);
    const images = attachments.filter((a) => a.kind === 'image');

    if (usePreviousId && previousInteractionId) {
      if (images.length > 0) {
        return [
          { type: 'text', text: fullText },
          ...images.map((img) => ({
            type: 'image',
            data: img.base64,
            mime_type: img.mimeType || 'image/png',
          })),
        ];
      }
      return fullText;
    }

    if (history.length > 0) {
      return formatGeminiSteps(history, userText, attachments);
    }

    if (images.length > 0) {
      return [
        { type: 'text', text: fullText },
        ...images.map((img) => ({
          type: 'image',
          data: img.base64,
          mime_type: img.mimeType || 'image/png',
        })),
      ];
    }

    return fullText;
  };

  const runAttempt = async (usePreviousId, includeThinkingConfig) => {
    const params = {
      model,
      system_instruction: systemPrompt,
      input: buildInputPayload(usePreviousId),
      stream: true,
      ...(usePreviousId && previousInteractionId
        ? { previous_interaction_id: previousInteractionId }
        : {}),
      ...(includeThinkingConfig && supportsThinking
        ? {
            generation_config: {
              thinking_level: thinkingLevel || 'medium',
              thinking_summaries: thinkingLevel === 'minimal' ? 'none' : 'auto',
            },
          }
        : {}),
    };

    const stream = await client.interactions.create(params, { signal });
    let text = '';
    let thoughtSummary = '';
    let interactionId = null;

    for await (const event of stream) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

      if (event.event_type === 'interaction.created' && event.interaction?.id) {
        interactionId = event.interaction.id;
      } else if (event.event_type === 'step.delta') {
        if (event.delta?.type === 'text' && event.delta.text) {
          text += event.delta.text;
          onDelta?.(text);
        } else if (event.delta?.type === 'thought_summary' && event.delta.content?.text) {
          thoughtSummary += event.delta.content.text;
          onThoughtDelta?.(thoughtSummary);
        }
      } else if (event.event_type === 'interaction.completed' && event.interaction?.id) {
        interactionId = event.interaction.id;
      } else if (event.event_type === 'error') {
        throw new Error(event.error?.message || 'Gemini stream returned an error event.');
      }
    }

    return { text, thoughtSummary, interactionId };
  };

  try {
    return await runAttempt(Boolean(previousInteractionId), true);
  } catch (err) {
    if (err?.name === 'AbortError' || signal?.aborted) throw err;
    const msg = String(err?.message || '').toLowerCase();
    if (previousInteractionId && (msg.includes('previous_interaction') || msg.includes('not found'))) {
      return await runAttempt(false, true);
    }
    if (msg.includes('thinking') || msg.includes('unsupported')) {
      return await runAttempt(false, false);
    }
    throw err;
  }
}

async function streamOpenAICompatible({
  baseUrl,
  apiKey,
  model,
  providerId,
  systemPrompt,
  history,
  userText,
  attachments,
  temperature,
  signal,
  onDelta,
  onThoughtDelta,
}) {
  const endpoint = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  if (providerId === 'openrouter') {
    headers['HTTP-Referer'] = window.location.origin;
    headers['X-Title'] = 'SantaMind Deluxe';
  }

  const executeFetch = async (foldSystemIntoUser, includeTemp = true) => {
    const messages = formatOpenAIMessages(
      systemPrompt,
      history,
      userText,
      attachments,
      foldSystemIntoUser
    );
    const body = {
      model,
      messages,
      stream: true,
      ...(includeTemp && typeof temperature === 'number' ? { temperature } : {}),
    };
    return fetch(endpoint, {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify(body),
    });
  };

  let res = await executeFetch(false, true);
  if (!res.ok && res.status === 400) {
    const errText = await res.text().catch(() => '');
    const lower = errText.toLowerCase();
    if (lower.includes('temperature')) {
      res = await executeFetch(false, false);
    } else if (lower.includes('developer instruction') || lower.includes('system') || lower.includes('role')) {
      res = await executeFetch(true, false);
    } else {
      throw new Error(parseProviderErrorBody(errText, res.status, res.statusText));
    }
  }

  if (!res.ok) {
    const bodyText = await res.text().catch(() => '');
    throw new Error(parseProviderErrorBody(bodyText, res.status, res.statusText));
  }

  if (!res.body) {
    const json = await res.json();
    const rawContent = json.choices?.[0]?.message?.content || '';
    const { visible, thought } = splitThinkBlocks(rawContent);
    if (thought) onThoughtDelta?.(thought);
    onDelta?.(visible);
    return { text: visible, thoughtSummary: thought, interactionId: null };
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let rawAccumulated = '';
  let explicitReasoning = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || !line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (payload === '[DONE]') continue;
      try {
        const parsed = JSON.parse(payload);
        if (parsed.error) {
          throw new Error(parsed.error.message || 'Upstream streaming error');
        }
        const delta = parsed.choices?.[0]?.delta;
        const reasoningToken = delta?.reasoning || delta?.reasoning_content || '';
        if (reasoningToken) {
          explicitReasoning += reasoningToken;
          onThoughtDelta?.(explicitReasoning);
        }
        if (delta?.content) {
          rawAccumulated += delta.content;
          const { visible, thought } = splitThinkBlocks(rawAccumulated);
          const combinedThought = [explicitReasoning, thought].filter(Boolean).join('\n\n');
          if (combinedThought) onThoughtDelta?.(combinedThought);
          onDelta?.(visible);
        }
      } catch (innerErr) {
        if (innerErr?.message && innerErr.message.includes('Upstream')) throw innerErr;
      }
    }
  }

  const { visible, thought } = splitThinkBlocks(rawAccumulated);
  const combinedThought = [explicitReasoning, thought].filter(Boolean).join('\n\n');
  return { text: visible, thoughtSummary: combinedThought, interactionId: null };
}

async function streamOllama({ baseUrl, model, messages, temperature, signal, onDelta, onThoughtDelta }) {
  const endpoint = `${baseUrl.replace(/\/+$/, '')}/api/chat`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      model,
      messages,
      stream: true,
      ...(typeof temperature === 'number' ? { options: { temperature } } : {}),
    }),
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => '');
    throw new Error(parseProviderErrorBody(bodyText, res.status, res.statusText));
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let rawAccumulated = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      try {
        const parsed = JSON.parse(line);
        const token = parsed.message?.content;
        if (token) {
          rawAccumulated += token;
          const { visible, thought } = splitThinkBlocks(rawAccumulated);
          if (thought) onThoughtDelta?.(thought);
          onDelta?.(visible);
        }
      } catch {
        // ignore
      }
    }
  }

  const { visible, thought } = splitThinkBlocks(rawAccumulated);
  return { text: visible, thoughtSummary: thought, interactionId: null };
}

export async function generateLiveSantaReply({
  providerConfig,
  categoryId,
  gem,
  project,
  effortId = 'medium',
  canvasMode = false,
  responseLength,
  responseFormat,
  history,
  previousInteractionId,
  userText,
  attachments = [],
  signal,
  onDelta,
  onThoughtDelta,
}) {
  const hasImages = attachments.some((a) => a.kind === 'image');
  const providerMeta =
    AI_PROVIDERS.find((p) => p.id === providerConfig.providerId) || AI_PROVIDERS[0];
  const apiKey = resolveApiKey(providerConfig);
  const model = resolveModelForEffort({ providerConfig, effortId, hasImages });
  const baseUrl = (providerConfig.baseUrl || providerMeta.baseUrl || '').trim();
  const effort = EFFORT_LEVELS.find((e) => e.id === effortId) || EFFORT_LEVELS[1];
  const creativity =
    CREATIVITY_PRESETS.find((c) => c.id === providerConfig.creativityId) || CREATIVITY_PRESETS[1];

  if (!model) {
    throw new Error(
      providerMeta.id === 'ollama'
        ? 'No local Ollama model selected. Open Settings → AI Models and pick an installed model.'
        : `No model selected for ${providerMeta.name}. Pick a model in Settings → AI Models.`
    );
  }

  if (providerMeta.requiresKey && !apiKey) {
    const err = new Error(
      `No API key configured for ${providerMeta.name}. Add a key in Settings or switch to Local Ollama.`
    );
    err.needsSetup = true;
    throw err;
  }

  const systemPrompt = buildSantaSystemPrompt({
    categoryId,
    gem,
    project,
    effortId,
    canvasMode,
    responseLength,
    responseFormat,
    customInstructions: providerConfig.customInstructions,
  });

  const lastAssistant = [...history].reverse().find((m) => m.role === 'assistant' && !m.isError);
  const sameGeminiModel =
    providerMeta.id === 'gemini' &&
    lastAssistant?.devMeta?.providerId === 'gemini' &&
    lastAssistant?.devMeta?.model === model;

  try {
    if (providerMeta.id === 'gemini') {
      const result = await streamGeminiInteraction({
        apiKey,
        model,
        systemPrompt,
        history,
        previousInteractionId: sameGeminiModel ? previousInteractionId : null,
        userText,
        attachments,
        thinkingLevel: effort.thinkingLevel,
        signal,
        onDelta,
        onThoughtDelta,
      });

      if (!result.text.trim()) {
        throw new Error('The model returned an empty response. Try rephrasing your wish.');
      }
      return { ...result, usedModel: model };
    }

    if (providerMeta.id === 'ollama') {
      const messages = formatOpenAIMessages(systemPrompt, history, userText, attachments);
      const result = await streamOllama({
        baseUrl: baseUrl || 'http://localhost:11434',
        model,
        messages,
        temperature: creativity.temp,
        signal,
        onDelta,
        onThoughtDelta,
      });
      if (!result.text.trim()) throw new Error('Ollama returned an empty response.');
      return { ...result, usedModel: model };
    }

    const result = await streamOpenAICompatible({
      baseUrl,
      apiKey,
      model,
      providerId: providerMeta.id,
      systemPrompt,
      history,
      userText,
      attachments,
      temperature: creativity.temp,
      signal,
      onDelta,
      onThoughtDelta,
    });

    if (!result.text.trim()) {
      throw new Error('The model returned an empty response. Try switching models or effort level.');
    }
    return { ...result, usedModel: model };
  } catch (err) {
    throw buildFriendlyError(err, providerMeta.name);
  }
}

/**
 * Fetches live models for OpenRouter, Ollama (local /api/tags), Groq, Gemini, or Custom OpenAI.
 */
export async function fetchProviderModels(providerConfig) {
  const pid = providerConfig?.providerId || 'openrouter';
  const apiKey = resolveApiKey(providerConfig, pid);
  const meta = AI_PROVIDERS.find((p) => p.id === pid) || AI_PROVIDERS[0];

  if (pid === 'openrouter') {
    const res = await fetch('https://openrouter.ai/api/v1/models?output_modalities=all');
    if (!res.ok) throw new Error(`OpenRouter catalog failed (HTTP ${res.status}).`);
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];
    return list
      .map((m) => {
        const promptPrice = Number(m.pricing?.prompt ?? 1);
        const completionPrice = Number(m.pricing?.completion ?? 1);
        const isFree =
          m.id.endsWith(':free') ||
          m.id === 'openrouter/free' ||
          (promptPrice === 0 && completionPrice === 0);
        const outMods = m.architecture?.output_modalities || [];
        return {
          id: m.id,
          name: m.name || m.id,
          isFree,
          supportsImageOut: outMods.includes('image'),
          supportsVideoOut: outMods.includes('video'),
          tag: isFree ? 'FREE' : outMods.includes('image') ? 'IMG' : '',
        };
      })
      .sort((a, b) => Number(b.isFree) - Number(a.isFree) || a.id.localeCompare(b.id));
  }

  if (pid === 'ollama') {
    const base = (providerConfig?.baseUrl || 'http://localhost:11434').replace(/\/+$/, '');
    const res = await fetch(`${base}/api/tags`);
    if (!res.ok) throw new Error(`Ollama returned HTTP ${res.status}.`);
    const json = await res.json();
    const list = Array.isArray(json?.models) ? json.models : [];
    return list.map((m) => {
      const gb = m.size ? `${(m.size / 1e9).toFixed(1)} GB` : '';
      const param = m.details?.parameter_size || '';
      return {
        id: m.name,
        name: m.name,
        isFree: true,
        tag: [param, gb].filter(Boolean).join(' · ') || 'Local',
      };
    });
  }

  if (pid === 'gemini') {
    if (!apiKey) throw new Error('Enter your Gemini API key first to fetch live Gemini models.');
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
    );
    if (!res.ok) throw new Error(`Gemini models fetch failed (HTTP ${res.status}).`);
    const json = await res.json();
    const list = Array.isArray(json?.models) ? json.models : [];
    return list
      .map((m) => m.name?.replace(/^models\//, '') || '')
      .filter((id) => id && !id.includes('embedding') && !id.includes('gemini-1.') && !id.includes('gemini-2.'))
      .map((id) => ({ id, name: id, isFree: true, tag: 'Gemini' }));
  }

  // Groq or Custom OpenAI
  const baseUrl = (providerConfig?.baseUrl || meta.baseUrl || '').replace(/\/+$/, '');
  if (!baseUrl) throw new Error('Provide an endpoint URL first.');
  if (meta.requiresKey && !apiKey) {
    throw new Error(`Enter your ${meta.name} API key first to fetch available models.`);
  }
  const headers = apiKey ? { Authorization: `Bearer ${apiKey}` } : {};
  const res = await fetch(`${baseUrl}/models`, { headers });
  if (!res.ok) throw new Error(`Models fetch failed (HTTP ${res.status}).`);
  const json = await res.json();
  const list = Array.isArray(json?.data) ? json.data : [];
  return list
    .map((m) => ({ id: m.id, name: m.id, isFree: pid === 'groq', tag: m.owned_by || '' }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

export async function generateDevMedia({
  mode,
  prompt,
  imageModel,
  videoModel,
  aspectRatio = '1:1',
  videoDuration = '5s',
  providerConfig,
  devMediaGeminiKey,
  signal,
  onStatus,
}) {
  const isVideo = mode === 'video';
  const targetModel = isVideo ? videoModel : imageModel;
  const usesOpenRouter = targetModel.includes('/');

  if (usesOpenRouter) {
    const orKey = resolveApiKey(providerConfig, 'openrouter');
    if (!orKey) {
      throw new Error('OpenRouter API key is required for OpenRouter image/video models.');
    }

    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${orKey}`,
      'HTTP-Referer': window.location.origin,
      'X-Title': 'SantaMind Deluxe Dev Mode',
    };

    if (isVideo) {
      onStatus?.(`Submitting video job via OpenRouter (${targetModel})...`);
      const seconds = parseInt(String(videoDuration || '5s'), 10) || 5;
      const vidRes = await fetch('https://openrouter.ai/api/v1/videos', {
        method: 'POST',
        headers,
        signal,
        body: JSON.stringify({
          model: targetModel,
          prompt,
          aspect_ratio: aspectRatio === '9:16' ? '9:16' : '16:9',
          duration: seconds,
        }),
      });

      if (!vidRes.ok) {
        const body = await vidRes.text().catch(() => '');
        throw buildFriendlyError(
          new Error(parseProviderErrorBody(body, vidRes.status, vidRes.statusText)),
          'OpenRouter Video'
        );
      }

      let job = await vidRes.json();
      const pollUrl = job.polling_url || `https://openrouter.ai/api/v1/videos/${job.id}`;
      let polls = 0;

      while (
        (job.status === 'pending' || job.status === 'processing' || job.status === 'queued') &&
        polls < 45
      ) {
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
        polls += 1;
        onStatus?.(`Rendering video via OpenRouter (${job.status}, check ${polls})...`);
        await new Promise((r) => setTimeout(r, 5000));
        const pollRes = await fetch(pollUrl, { headers, signal });
        if (pollRes.ok) job = await pollRes.json();
      }

      if (job.status === 'failed' || job.status === 'cancelled' || job.status === 'expired') {
        throw new Error(job.error?.message || `OpenRouter video job ${job.status}.`);
      }

      const videoUrl = job.urls?.[0] || job.unsigned_urls?.[0] || '';
      if (!videoUrl) throw new Error('OpenRouter video finished without a playable URL.');

      return {
        mediaType: 'video',
        mediaUrl: videoUrl,
        text: `Generated ${seconds}s video via OpenRouter (${targetModel}).`,
        usedModel: targetModel,
        usedProvider: 'openrouter',
      };
    }

    onStatus?.(`Generating image via OpenRouter (${targetModel})...`);

    const imgRes = await fetch('https://openrouter.ai/api/v1/images', {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify({ model: targetModel, prompt }),
    });

    if (imgRes.ok) {
      const imgJson = await imgRes.json();
      const first = imgJson?.data?.[0];
      const url = first?.url || (first?.b64_json ? `data:image/png;base64,${first.b64_json}` : '');
      if (url) {
        return {
          mediaType: 'image',
          mediaUrl: url,
          text: 'Generated image via OpenRouter.',
          usedModel: targetModel,
          usedProvider: 'openrouter',
        };
      }
    }

    const chatRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify({
        model: targetModel,
        modalities: ['text', 'image'],
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!chatRes.ok) {
      const body = await chatRes.text().catch(() => '');
      throw buildFriendlyError(
        new Error(parseProviderErrorBody(body, chatRes.status, chatRes.statusText)),
        'OpenRouter Image'
      );
    }

    const chatJson = await chatRes.json();
    const msg = chatJson?.choices?.[0]?.message;
    const imgEntry = msg?.images?.[0]?.image_url?.url;
    if (!imgEntry) {
      const fallbackErr = new Error('OpenRouter returned text without an image payload. Try Live Canvas for instant free visual art!');
      fallbackErr.suggestCanvas = true;
      throw fallbackErr;
    }

    return {
      mediaType: 'image',
      mediaUrl: imgEntry,
      text: msg?.content || 'Generated image output.',
      usedModel: targetModel,
      usedProvider: 'openrouter',
    };
  }

  const geminiKey = (devMediaGeminiKey || '').trim() || resolveApiKey(providerConfig, 'gemini');
  if (!geminiKey) {
    throw new Error(
      `A Google Gemini API key is required for ${targetModel}. Add it in Settings → Developer Studio (or AI Models).`
    );
  }

  const client = new GoogleGenAI({ apiKey: geminiKey });

  if (!isVideo) {
    onStatus?.(`Generating image via ${targetModel}...`);
    const interaction = await client.interactions.create(
      {
        model: targetModel,
        input: prompt,
        response_format: { type: 'image', aspect_ratio: aspectRatio || '1:1' },
      },
      { signal }
    );

    const imgObj =
      interaction.output_image ||
      interaction.steps?.flatMap((s) => s.content || []).find((c) => c.type === 'image');

    const mediaUrl = imgObj?.data
      ? `data:${imgObj.mime_type || 'image/png'};base64,${imgObj.data}`
      : imgObj?.uri || '';

    if (!mediaUrl) throw new Error('Model completed without returning image bytes.');

    return {
      mediaType: 'image',
      mediaUrl,
      text: interaction.output_text || 'Generated image output.',
      usedModel: targetModel,
      usedProvider: 'gemini',
    };
  }

  onStatus?.(`Starting video generation (${videoDuration}) via ${targetModel}...`);
  let interaction = await client.interactions.create(
    {
      model: targetModel,
      input: prompt,
      background: true,
      response_format: {
        type: 'video',
        duration: videoDuration || '5s',
        aspect_ratio: aspectRatio === '9:16' ? '9:16' : '16:9',
      },
    },
    { signal }
  );

  let polls = 0;
  while (
    (interaction.status === 'in_progress' || interaction.status === 'queued') &&
    polls < 45
  ) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    polls += 1;
    onStatus?.(`Rendering video with ${targetModel} (${interaction.status}, check ${polls})...`);
    await new Promise((r) => setTimeout(r, 4000));
    interaction = await client.interactions.get(interaction.id, undefined, { signal });
  }

  if (interaction.status === 'failed' || interaction.status === 'cancelled') {
    throw new Error(`Video generation ${interaction.status}.`);
  }

  const vidObj =
    interaction.output_video ||
    interaction.steps?.flatMap((s) => s.content || []).find((c) => c.type === 'video');

  const mediaUrl = vidObj?.data
    ? `data:${vidObj.mime_type || 'video/mp4'};base64,${vidObj.data}`
    : vidObj?.uri || '';

  if (!mediaUrl) throw new Error('Video generation finished without playable output.');

  return {
    mediaType: 'video',
    mediaUrl,
    text: interaction.output_text || `Generated ${videoDuration} video output.`,
    usedModel: targetModel,
    usedProvider: 'gemini',
  };
}

export async function testProviderConnection(providerConfig, effortId = 'medium') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    const result = await generateLiveSantaReply({
      providerConfig,
      categoryId: 'auto',
      effortId,
      responseLength: 'concise',
      responseFormat: 'adaptive',
      history: [],
      previousInteractionId: null,
      userText: 'Reply in one short festive sentence confirming our live connection is working.',
      attachments: [],
      signal: controller.signal,
    });
    return { text: result.text, usedModel: result.usedModel };
  } finally {
    clearTimeout(timer);
  }
}
