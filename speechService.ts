
import { GoogleGenAI, Modality } from '@google/genai';

// Available voices for Gemini TTS
// Voices: Aoede, Charon, Fenrir, Kore, Puck, Orbit, Orus, Zephyr, etc.
// Aoede works better for multilingual/non-English content
const VOICES = {
  en: 'Kore',      // Clear, friendly English voice
  ne: 'Aoede'      // Aoede handles multilingual content better
};

let genAIClient: GoogleGenAI | null = null;
let currentAudio: HTMLAudioElement | null = null;

const getClient = (): GoogleGenAI => {
  if (!genAIClient) {
    const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY || '';
    if (!apiKey) {
      throw new Error('VITE_GEMINI_API_KEY not found');
    }
    genAIClient = new GoogleGenAI({ apiKey });
  }
  return genAIClient;
};

export interface TTSResult {
  audioData: string;  // Base64 encoded audio
  mimeType: string;
}

/**
 * Generate speech from text using Gemini TTS
 * Returns base64 audio data that can be played in browser
 */
export const generateSpeech = async (
  text: string,
  language: 'en' | 'ne' = 'en'
): Promise<TTSResult | null> => {
  try {
    const client = getClient();
    const voice = VOICES[language];

    // Format the prompt for TTS - be explicit about language for Nepali
    const prompt = language === 'ne'
      ? `Speak this Nepali text naturally with proper Nepali pronunciation: ${text}`
      : `Say naturally: ${text}`;

    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash-preview-tts',
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice },
          },
        },
      },
    });

    // Extract audio data from response
    const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    const mimeType = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.mimeType || 'audio/mp3';

    if (!audioData) {
      console.error('No audio data received from Gemini TTS');
      return null;
    }

    return { audioData, mimeType };
  } catch (error) {
    console.error('Gemini TTS error:', error);
    return null;
  }
};

/**
 * Play audio from base64 data
 * Returns a promise that resolves when audio finishes playing
 */
export const playAudio = (result: TTSResult): Promise<void> => {
  return new Promise((resolve, reject) => {
    try {
      // Stop any currently playing audio
      if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
      }

      // Create audio element from base64 data
      const audioSrc = `data:${result.mimeType};base64,${result.audioData}`;
      const audio = new Audio(audioSrc);
      currentAudio = audio;

      audio.onended = () => {
        currentAudio = null;
        resolve();
      };
      audio.onerror = (err) => {
        console.error('Audio playback error:', err);
        currentAudio = null;
        reject(err);
      };

      audio.play().catch((err) => {
        currentAudio = null;
        reject(err);
      });
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * High-level function: Generate and play speech
 * Uses Gemini TTS for English, Web Speech API for Nepali (better support)
 */
export const speakText = async (
  text: string,
  language: 'en' | 'ne' = 'en',
  onStart?: () => void,
  onEnd?: () => void
): Promise<void> => {
  onStart?.();

  // Use Web Speech API for Nepali (Gemini TTS doesn't support it well)
  if (language === 'ne') {
    return fallbackSpeak(text, language, onEnd);
  }

  // Use Gemini TTS for English
  try {
    const result = await generateSpeech(text, language);

    if (result) {
      await playAudio(result);
      onEnd?.();
      return;
    }
  } catch (error) {
    console.warn('Gemini TTS failed, falling back to Web Speech API:', error);
  }

  // Fallback to Web Speech API
  return fallbackSpeak(text, language, onEnd);
};

/**
 * Get voices with retry (voices may not be loaded immediately)
 */
const getVoices = (): Promise<SpeechSynthesisVoice[]> => {
  return new Promise((resolve) => {
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      resolve(voices);
      return;
    }

    // Wait for voices to load
    const handler = () => {
      const loadedVoices = window.speechSynthesis.getVoices();
      resolve(loadedVoices);
    };

    window.speechSynthesis.onvoiceschanged = handler;

    // Timeout fallback
    setTimeout(() => {
      resolve(window.speechSynthesis.getVoices());
    }, 100);
  });
};

/**
 * Fallback to browser's Web Speech API
 */
const fallbackSpeak = async (
  text: string,
  language: 'en' | 'ne',
  onEnd?: () => void
): Promise<void> => {
  if (!('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.95;
  utterance.pitch = 1;

  // Get available voices (with retry for loading)
  const voices = await getVoices();

  if (language === 'ne') {
    // For Nepali: try Nepali first, then Hindi (similar)
    utterance.lang = 'ne-NP';
    let voice = voices.find(v => v.lang.startsWith('ne'));
    if (!voice) {
      // Fallback to Hindi which is very similar to Nepali
      voice = voices.find(v => v.lang.startsWith('hi'));
      if (voice) utterance.lang = 'hi-IN';
    }
    if (voice) utterance.voice = voice;
  } else {
    // For English
    utterance.lang = 'en-US';
    const voice = voices.find(v => v.lang.startsWith('en'));
    if (voice) utterance.voice = voice;
  }

  return new Promise((resolve) => {
    utterance.onend = () => {
      onEnd?.();
      resolve();
    };

    utterance.onerror = () => {
      onEnd?.();
      resolve();
    };

    window.speechSynthesis.speak(utterance);
  });
};

/**
 * Stop any currently playing audio
 */
export const stopSpeech = () => {
  // Stop Gemini TTS audio element
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }

  // Stop Web Speech API (fallback)
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
};
