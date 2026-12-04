/**
 * Unified Voice (TTS) & Audio Transcription (STT) service supporting:
 * - OpenRouter Free Speech (fish-audio/s3-pro:free, fish-audio/s2.1-pro-free:free, heygen/heygen-voice-1-turbo:free)
 * - OpenRouter Free Transcribe (fish-audio/transcribe-2-pro:free)
 * - Groq Free Speech (canopylabs/orpheus-v1-english) & Free Whisper (whisper-large-v3-turbo, whisper-large-v3)
 * - ElevenLabs Voice Studio + live voice list fetch
 * - Browser built-in SpeechSynthesis & SpeechRecognition
 */

export const TTS_PROVIDERS = [
  {
    id: 'openrouter',
    name: 'OpenRouter Free Speech',
    badge: 'Free API',
    description: 'Uses OpenRouter free speech models (Fish Audio S3 Pro & HeyGen Voice Turbo).',
  },
  {
    id: 'elevenlabs',
    name: 'ElevenLabs Studio',
    badge: 'Premium Voice',
    description: 'Studio-grade lifelike voices via your ElevenLabs API key.',
  },
  {
    id: 'groq',
    name: 'Groq Orpheus Speech',
    badge: 'Free Fast',
    description: 'Fast English TTS via Groq free tier (canopylabs/orpheus-v1-english).',
  },
  {
    id: 'browser',
    name: 'Browser Voice (Offline)',
    badge: 'Built-in Free',
    description: 'Zero-key native OS voices via Web Speech API.',
  },
];

export const OPENROUTER_VOICE_CATALOG = [
  {
    id: 'fish-audio/s3-pro:free::default',
    model: 'fish-audio/s3-pro:free',
    voice: 'default',
    name: 'Fish S3 Pro',
    tag: 'Natural • Free',
    description: 'Expressive low-latency flagship voice from Fish Audio (free tier).',
  },
  {
    id: 'fish-audio/s2.1-pro-free:free::default',
    model: 'fish-audio/s2.1-pro-free:free',
    voice: 'default',
    name: 'Fish S2.1 Pro',
    tag: 'Warm • Free',
    description: 'Smooth storytelling voice optimized for conversational narration.',
  },
  {
    id: 'heygen/heygen-voice-1-turbo:free::gareth',
    model: 'heygen/heygen-voice-1-turbo:free',
    voice: 'gareth',
    name: 'Gareth',
    tag: 'Santa Warm • Free',
    description: 'Rich, composed storyteller tone — great for Santa greetings.',
  },
  {
    id: 'heygen/heygen-voice-1-turbo:free::noelle',
    model: 'heygen/heygen-voice-1-turbo:free',
    voice: 'noelle',
    name: 'Noelle',
    tag: 'Festive Bright • Free',
    description: 'Bright, friendly, and clear holiday narrator voice.',
  },
  {
    id: 'heygen/heygen-voice-1-turbo:free::weston',
    model: 'heygen/heygen-voice-1-turbo:free',
    voice: 'weston',
    name: 'Weston',
    tag: 'Steady Baritone • Free',
    description: 'Grounded, reassuring baritone for study plans & logic walkthroughs.',
  },
  {
    id: 'heygen/heygen-voice-1-turbo:free::sabrina',
    model: 'heygen/heygen-voice-1-turbo:free',
    voice: 'sabrina',
    name: 'Sabrina',
    tag: 'Gentle • Free',
    description: 'Soft, articulate voice ideal for poems and bedtime stories.',
  },
  {
    id: 'heygen/heygen-voice-1-turbo:free::lucian',
    model: 'heygen/heygen-voice-1-turbo:free',
    voice: 'lucian',
    name: 'Lucian',
    tag: 'Crisp Studio • Free',
    description: 'Sharp, energetic delivery for quick answers and tech help.',
  },
  {
    id: 'heygen/heygen-voice-1-turbo:free::nadine',
    model: 'heygen/heygen-voice-1-turbo:free',
    voice: 'nadine',
    name: 'Nadine',
    tag: 'Clear Modern • Free',
    description: 'Balanced conversational tone for everyday chat.',
  },
];

export const ELEVENLABS_VOICE_CATALOG = [
  {
    id: 'JBFqnCBsd6RMkjVDRZzb',
    name: 'George',
    tag: 'Warm British • Classic',
    description: 'Rich, grandfatherly storyteller warmth — classic AI Santa voice.',
  },
  {
    id: 'pNInz6obpgDQGcFmaJgB',
    name: 'Adam',
    tag: 'Deep Resonant • Narrator',
    description: 'Deep, confident, cinematic voice for festive announcements.',
  },
  {
    id: 'EXAVITQu4vr4xnSDxMaL',
    name: 'Sarah',
    tag: 'Soft & Kind • Cheerful',
    description: 'Gentle, reassuring tone suited for heartfelt letters and study guidance.',
  },
  {
    id: '21m00Tcm4TlvDq8ikWAM',
    name: 'Rachel',
    tag: 'Crisp • Conversational',
    description: 'Clean, articulate American English for clear everyday responses.',
  },
  {
    id: 'IKne3meq5aSn9XLyUdCD',
    name: 'Charlie',
    tag: 'Upbeat • Friendly',
    description: 'Casual, warm, upbeat conversational delivery.',
  },
  {
    id: 'pFZP5JQG7iQjIQuC4Bku',
    name: 'Lily',
    tag: 'Velvety • Storyteller',
    description: 'Expressive British narration ideal for holiday tales and poetry.',
  },
];

export const ELEVENLABS_MODELS = [
  { id: 'eleven_flash_v2_5', label: 'Eleven Flash v2.5 (Fastest & Low Latency)' },
  { id: 'eleven_multilingual_v2', label: 'Eleven Multilingual v2 (Rich Expressive)' },
];

export const GROQ_VOICE_CATALOG = [
  {
    id: 'canopylabs/orpheus-v1-english::troy',
    model: 'canopylabs/orpheus-v1-english',
    voice: 'troy',
    name: 'Troy (Orpheus)',
    tag: 'Warm • Groq Free',
    description: 'Fast, warm male English voice on Groq Orpheus.',
  },
  {
    id: 'canopylabs/orpheus-v1-english::autumn',
    model: 'canopylabs/orpheus-v1-english',
    voice: 'autumn',
    name: 'Autumn (Orpheus)',
    tag: 'Bright • Groq Free',
    description: 'Warm, expressive female English voice on Groq Orpheus.',
  },
  {
    id: 'canopylabs/orpheus-v1-english::daniel',
    model: 'canopylabs/orpheus-v1-english',
    voice: 'daniel',
    name: 'Daniel (Orpheus)',
    tag: 'Crisp • Groq Free',
    description: 'Measured, crisp English delivery via Groq.',
  },
];

export const STT_PROVIDERS = [
  {
    id: 'browser',
    name: 'Browser Mic (Live Dictation)',
    badge: 'Instant Free',
    description: 'Uses your browser Web Speech API while speaking (no key required).',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter Free Transcribe',
    badge: 'fish-audio/transcribe-2-pro:free',
    description: 'Records audio & transcribes free via OpenRouter Fish Audio Transcribe 2 Pro.',
  },
  {
    id: 'groq',
    name: 'Groq Free Whisper',
    badge: 'whisper-large-v3-turbo',
    description: 'Ultra-fast multilingual Whisper transcription using your Groq free API key.',
  },
];

export async function fetchElevenLabsVoices(apiKey) {
  const cleanKey = (apiKey || '').trim();
  if (!cleanKey) throw new Error('Enter your ElevenLabs API key first.');
  const res = await fetch('https://api.elevenlabs.io/v1/voices', {
    headers: { 'xi-api-key': cleanKey },
  });
  if (!res.ok) {
    throw new Error(`Could not fetch ElevenLabs voices (HTTP ${res.status}).`);
  }
  const json = await res.json();
  const list = Array.isArray(json?.voices) ? json.voices : [];
  return list.map((v) => ({
    id: v.voice_id,
    name: v.name,
    tag: v.labels?.accent || v.category || 'Custom',
    description: v.description || `${v.labels?.description || 'ElevenLabs voice'}`,
  }));
}

export async function synthesizeSpeechUrl({
  voiceConfig,
  openRouterKey,
  groqKey,
  text,
  signal,
}) {
  const trimmedText = (text || '').trim().slice(0, 2200);
  if (!trimmedText) throw new Error('No text available to speak.');

  const provider = voiceConfig?.ttsProvider || 'browser';

  if (provider === 'openrouter') {
    const key = (openRouterKey || '').trim();
    if (!key) {
      throw new Error('OpenRouter API key is needed for OpenRouter Free Speech. Add it in AI Models.');
    }
    const sel = voiceConfig?.openRouterVoiceId || OPENROUTER_VOICE_CATALOG[0].id;
    const [model, voice] = sel.includes('::')
      ? sel.split('::')
      : ['fish-audio/s3-pro:free', 'default'];

    const res = await fetch('https://openrouter.ai/api/v1/audio/speech', {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
        'HTTP-Referer': window.location.origin,
        'X-Title': 'SantaMind Deluxe',
      },
      body: JSON.stringify({
        model,
        input: trimmedText,
        voice: voice || 'default',
      }),
    });

    if (!res.ok) {
      const raw = await res.text().catch(() => '');
      throw new Error(`OpenRouter Speech (${res.status}): ${raw || res.statusText}`);
    }
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  }

  if (provider === 'groq') {
    const key = (groqKey || '').trim();
    if (!key) {
      throw new Error('Groq API key is needed for Groq Orpheus Speech. Add it in AI Models.');
    }
    const sel = voiceConfig?.groqVoiceId || GROQ_VOICE_CATALOG[0].id;
    const [model, voice] = sel.includes('::')
      ? sel.split('::')
      : ['canopylabs/orpheus-v1-english', 'troy'];

    const res = await fetch('https://api.groq.com/openai/v1/audio/speech', {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        input: trimmedText,
        voice: voice || 'troy',
        response_format: 'wav',
      }),
    });

    if (!res.ok) {
      const raw = await res.text().catch(() => '');
      throw new Error(`Groq Speech (${res.status}): ${raw || res.statusText}`);
    }
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  }

  if (provider === 'elevenlabs') {
    const cleanKey = (voiceConfig?.elevenLabsApiKey || '').trim();
    if (!cleanKey) {
      throw new Error('ElevenLabs API key is missing. Add it under Settings → Voice & Audio.');
    }
    const cleanVoice = (voiceConfig?.elevenLabsVoiceId || 'JBFqnCBsd6RMkjVDRZzb').trim();
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(cleanVoice)}`,
      {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': cleanKey,
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text: trimmedText,
          model_id: voiceConfig?.elevenLabsModelId || 'eleven_flash_v2_5',
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
      }
    );

    if (!res.ok) {
      const raw = await res.text().catch(() => '');
      let msg = raw || res.statusText;
      try {
        const parsed = JSON.parse(raw);
        msg = parsed?.detail?.message || parsed?.detail || msg;
      } catch {
        // ignore
      }
      throw new Error(`ElevenLabs (${res.status}): ${msg}`);
    }
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  }

  return null;
}

/**
 * Transcribes a recorded or uploaded audio Blob using OpenRouter Free Transcribe or Groq Whisper.
 */
export async function transcribeAudioBlob({
  sttProvider,
  audioBlob,
  fileName = 'wish-recording.webm',
  openRouterKey,
  groqKey,
  groqWhisperModel = 'whisper-large-v3-turbo',
}) {
  if (sttProvider === 'openrouter') {
    const key = (openRouterKey || '').trim();
    if (!key) {
      throw new Error('OpenRouter API key is needed for fish-audio/transcribe-2-pro:free.');
    }
    const form = new FormData();
    form.append('file', audioBlob, fileName);
    form.append('model', 'fish-audio/transcribe-2-pro:free');

    const res = await fetch('https://openrouter.ai/api/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'HTTP-Referer': window.location.origin,
        'X-Title': 'SantaMind Deluxe',
      },
      body: form,
    });
    if (!res.ok) {
      const raw = await res.text().catch(() => '');
      throw new Error(`OpenRouter Transcribe (${res.status}): ${raw || res.statusText}`);
    }
    const json = await res.json();
    return (json?.text || '').trim();
  }

  if (sttProvider === 'groq') {
    const key = (groqKey || '').trim();
    if (!key) {
      throw new Error('Groq API key is needed for Groq Whisper transcription.');
    }
    const form = new FormData();
    form.append('file', audioBlob, fileName);
    form.append('model', groqWhisperModel || 'whisper-large-v3-turbo');

    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}` },
      body: form,
    });
    if (!res.ok) {
      const raw = await res.text().catch(() => '');
      throw new Error(`Groq Whisper (${res.status}): ${raw || res.statusText}`);
    }
    const json = await res.json();
    return (json?.text || '').trim();
  }

  throw new Error('Unsupported transcription provider.');
}
