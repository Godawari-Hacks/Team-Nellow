
import { UserProfile, UserActivity } from "./types";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

interface AnalysisContext {
  user: UserProfile;
  recentActivities: UserActivity[];
  currentTimeOfDay: string;
}

interface AnalysisResult {
  analysis: string;
  summary: string;
  activity: string;   // What the user is doing
  location: string;   // Where they are
}

const getTimeOfDay = (): string => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
};

const formatRecentActivities = (activities: UserActivity[]): string => {
  if (activities.length === 0) return 'No recent activities tracked.';

  return activities.slice(0, 5).map(act => {
    const daysAgo = Math.floor((Date.now() - act.timestamp) / (1000 * 60 * 60 * 24));
    const timeLabel = daysAgo === 0 ? 'Today' : daysAgo === 1 ? 'Yesterday' : `${daysAgo} days ago`;
    return `- ${timeLabel} (${act.timeOfDay}): ${act.activity} in ${act.location}`;
  }).join('\n');
};

const getApiKey = () => {
  return (import.meta as any).env?.VITE_API_KEY || '';
};

const callOpenRouter = async (messages: any[], jsonMode: boolean = false) => {
  const apiKey = getApiKey();

  if (!apiKey) {
    throw new Error('API key not found. Please add VITE_API_KEY to your .env.local file');
  }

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
      messages,
      temperature: 0.4,
      ...(jsonMode && { response_format: { type: 'json_object' } })
    })
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('OpenRouter error:', error);
    throw new Error(`API request failed: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || '';
};

export const analyzeSurroundings = async (
  base64Image: string,
  context?: AnalysisContext
): Promise<AnalysisResult> => {
  let contextPrompt = '';
  let activityContext = '';

  if (context) {
    const { user, recentActivities, currentTimeOfDay } = context;

    // Build activity patterns
    if (recentActivities.length > 0) {
      const locationCounts: Record<string, number> = {};
      const activityCounts: Record<string, number> = {};

      recentActivities.forEach(act => {
        locationCounts[act.location] = (locationCounts[act.location] || 0) + 1;
        activityCounts[act.activity] = (activityCounts[act.activity] || 0) + 1;
      });

      const topLocations = Object.entries(locationCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([loc]) => loc);

      const topActivities = Object.entries(activityCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([act]) => act);

      activityContext = `
USER'S RECENT ACTIVITIES:
${formatRecentActivities(recentActivities)}

Common locations: ${topLocations.join(', ') || 'Not enough data'}
Common activities: ${topActivities.join(', ') || 'Not enough data'}
`;
    }

    contextPrompt = `
USER PROFILE:
- Name: ${user.name}
- Age: ${user.age} years old
- Sleep: ${user.habits.avgSleep} hours/day
- Water: ${user.habits.avgWater}L/day
- Activity level: ${user.habits.activityLevel}
- Current time: ${currentTimeOfDay}
${activityContext}`;
  }

  const systemPrompt = `You are a health assistant analyzing an environment image.

RULES:
- Get straight to the point - NO greetings or introductions
- Be concise and actionable
- Focus on health/hygiene observations relevant to what you see
- If you recognize a pattern from their recent activities, mention it naturally
- Use markdown: **bold** for key points, bullet lists for tips
- Keep under 150 words
${contextPrompt}

RESPOND WITH JSON:
{
  "analysis": "Your health observations and tips in markdown",
  "summary": "5-10 word summary of the scan",
  "activity": "What the user is doing (e.g., 'cooking', 'studying', 'eating', 'cleaning')",
  "location": "Where they are (e.g., 'kitchen', 'bedroom', 'desk', 'bathroom')"
}`;

  const userPrompt = `Analyze this image and provide health insights. Identify what the user is doing and where. Be direct and helpful.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    {
      role: 'user',
      content: [
        { type: 'text', text: userPrompt },
        { type: 'image_url', image_url: { url: base64Image } }
      ]
    }
  ];

  const response = await callOpenRouter(messages, true);

  try {
    let jsonStr = response;
    const jsonMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1].trim();
    }

    const parsed = JSON.parse(jsonStr);
    return {
      analysis: parsed.analysis || "Could not analyze the image.",
      summary: parsed.summary || "Environment scan",
      activity: parsed.activity || "unknown",
      location: parsed.location || "unknown"
    };
  } catch (e) {
    console.error('Failed to parse response:', response);
    return {
      analysis: response || "Could not analyze the image.",
      summary: "Environment scan",
      activity: "unknown",
      location: "unknown"
    };
  }
};

export const getChatResponse = async (history: { role: string; text: string }[], input: string) => {
  const messages = [
    {
      role: 'system',
      content: `You are a helpful health assistant. Be concise, friendly, and actionable.
Do not introduce yourself repeatedly. Focus on providing useful health guidance.`
    },
    ...history.map(h => ({
      role: h.role === 'model' ? 'assistant' : 'user',
      content: h.text
    })),
    { role: 'user', content: input }
  ];

  return await callOpenRouter(messages);
};

export const summarizeReport = async (fileName: string, content: string) => {
  const messages = [
    {
      role: 'system',
      content: "You are a helpful medical assistant. Summarize reports accurately but simply. Focus on key values and recommendations."
    },
    {
      role: 'user',
      content: `Please summarize this medical report named "${fileName}":\n\n${content}`
    }
  ];

  return await callOpenRouter(messages);
};

export const analyzeHygienePhoto = async (base64Image: string, type: string) => {
  const messages = [
    {
      role: 'system',
      content: `Analyze images for hygiene and provide feedback. You MUST respond with valid JSON in this exact format:
{
  "advice": "Actionable advice based on hygiene analysis",
  "score": 75
}
The score should be a number from 0 to 100.`
    },
    {
      role: 'user',
      content: [
        { type: 'text', text: `Analyze this image for ${type} hygiene. Provide feedback and a score from 0-100. Respond with JSON only.` },
        { type: 'image_url', image_url: { url: base64Image } }
      ]
    }
  ];

  const response = await callOpenRouter(messages, true);

  try {
    let jsonStr = response;
    const jsonMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1].trim();
    }
    return JSON.parse(jsonStr);
  } catch (e) {
    return { advice: "Could not analyze image properly.", score: 0 };
  }
};

export { getTimeOfDay };
