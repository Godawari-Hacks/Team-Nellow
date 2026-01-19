
import { VideoChat, VideoChatMessage, InteractiveScan } from './types';

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

const getApiKey = () => {
  return (import.meta as any).env?.VITE_API_KEY || '';
};

/**
 * Generate a short summary of a video chat conversation
 */
export const generateChatSummary = async (messages: VideoChatMessage[]): Promise<string> => {
  if (messages.length === 0) return '';
  if (messages.length < 3) {
    // For very short chats, just return a basic summary
    const topics = messages.filter(m => m.role === 'user').map(m => m.text).join(' ');
    return topics.slice(0, 100) || 'Brief health chat';
  }

  try {
    const apiKey = getApiKey();
    if (!apiKey) return 'Health conversation';

    // Build a condensed version of the chat
    const chatText = messages
      .slice(-6) // Only last 6 messages
      .map(m => `${m.role === 'user' ? 'U' : 'A'}: ${m.text.slice(0, 80)}`)
      .join('\n');

    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': window.location.origin,
        'X-Title': 'Swasthya Sathi'
      },
      body: JSON.stringify({
        model: 'google/gemini-2.0-flash-001',
        messages: [
          {
            role: 'user',
            content: `Summarize this health chat in 10-15 words. What was discussed and any advice given?\n\n${chatText}`
          }
        ],
        temperature: 0.5,
        max_tokens: 50
      })
    });

    if (!response.ok) throw new Error('API error');

    const data = await response.json();
    const summary = data.choices[0]?.message?.content || '';

    // Clean up the summary
    return summary.trim().slice(0, 150) || 'Health conversation';

  } catch (error) {
    console.error('Error generating chat summary:', error);
    // Fallback: create a simple summary from user messages
    const userTopics = messages
      .filter(m => m.role === 'user')
      .map(m => m.text)
      .join(' ')
      .slice(0, 100);
    return userTopics || 'Health conversation';
  }
};

/**
 * Get a condensed summary for analytics from multiple chats
 */
export const getChatsDigest = (chats: VideoChat[]): string => {
  if (chats.length === 0) return '';

  const summaries = chats
    .slice(-5) // Last 5 chats only
    .map(c => c.summary || 'chat')
    .filter(s => s && s !== 'chat');

  if (summaries.length === 0) return `${chats.length} conversations`;

  return summaries.slice(0, 3).join('; ');
};

/**
 * Get a condensed summary for analytics from multiple scans
 */
export const getScansDigest = (scans: InteractiveScan[]): string => {
  if (scans.length === 0) return '';

  const summaries = scans
    .slice(-5) // Last 5 scans only
    .map(s => s.summary || 'scan')
    .filter(s => s && s !== 'scan');

  if (summaries.length === 0) return `${scans.length} scans`;

  return summaries.slice(0, 3).join('; ');
};
