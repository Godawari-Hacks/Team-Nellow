
import {
  DailyInsight,
  TrackingMetric,
  WeeklyAnalytics,
  ActivityPattern,
  UserProfile,
  InteractiveScan,
  VideoChat,
  HealthMetric,
  UserActivity
} from './types';

import {
  getProfile,
  getScans,
  getVideoChats,
  getMetrics,
  getActivities,
  getHygieneAssessments,
  saveDailyInsight,
  saveTrackingMetrics,
  saveWeeklyAnalytics,
  saveActivityPatterns,
  getTodayInsight,
  getTodayMetrics,
  getLatestWeeklyAnalytics,
  getActivityPatterns
} from './db';

import { getChatsDigest, getScansDigest } from './summaryService';

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

const getApiKey = () => {
  return (import.meta as any).env?.VITE_API_KEY || '';
};

// Get today's date in YYYY-MM-DD format
const getToday = () => new Date().toISOString().split('T')[0];

// Get date N days ago
const getDaysAgo = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().split('T')[0];
};

// Check if insight needs regeneration (older than 6 hours)
const needsRegeneration = (generatedAt: number): boolean => {
  const sixHours = 6 * 60 * 60 * 1000;
  return Date.now() - generatedAt > sixHours;
};

/**
 * Check if there's enough data to generate insights
 */
const hasEnoughData = (
  scans: InteractiveScan[],
  chats: VideoChat[],
  activities: UserActivity[],
  metrics: HealthMetric[]
): boolean => {
  // Need at least 1 scan/chat OR some metrics to generate insights
  const hasActivity = scans.length >= 1 || chats.length >= 1 || activities.length >= 1;
  const hasMetrics = metrics.length >= 1;
  return hasActivity || hasMetrics;
};

/**
 * Generate daily insight using AI based on all user data
 */
export const generateDailyInsight = async (forceRegenerate = false): Promise<DailyInsight | null> => {
  // Check if we already have today's insight
  const existing = await getTodayInsight();
  if (existing && !forceRegenerate && !needsRegeneration(existing.generatedAt)) {
    return existing;
  }

  try {
    const [profile, scans, chats, metrics, activities, hygiene] = await Promise.all([
      getProfile(),
      getScans(),
      getVideoChats(),
      getMetrics(),
      getActivities(),
      getHygieneAssessments()
    ]);

    // Get data from last 7 days
    const weekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    const recentScans = scans.filter(s => s.timestamp > weekAgo);
    const recentChats = chats.filter(c => c.startTime > weekAgo);
    const recentActivities = activities.filter(a => a.timestamp > weekAgo);

    // Check if there's enough data to generate insights
    if (!hasEnoughData(recentScans, recentChats, recentActivities, metrics)) {
      console.log('Not enough data to generate daily insight');
      return null;
    }

    // Build context for AI
    const context = buildInsightContext(profile, recentScans, recentChats, metrics, recentActivities, hygiene);

    const apiKey = getApiKey();
    if (!apiKey) return null;

    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': window.location.origin,
        'X-Title': 'Swasthya Sathi Analytics'
      },
      body: JSON.stringify({
        model: 'google/gemini-2.0-flash-001',
        messages: [
          {
            role: 'user',
            content: `Based on this health data, return ONLY a JSON object (no markdown):
{"summary":"1-2 sentences about health status","tips":["tip1","tip2"],"mood":"great|good|okay|low","score":0-100}

Data: ${context}`
          }
        ],
        temperature: 0.7,
        max_tokens: 250
      })
    });

    if (!response.ok) throw new Error('API error');

    const data = await response.json();
    const content = data.choices[0]?.message?.content || '';

    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Invalid JSON response');

    const parsed = JSON.parse(jsonMatch[0]);

    const insight: DailyInsight = {
      id: `insight-${getToday()}`,
      date: getToday(),
      summary: parsed.summary || 'Keep tracking your health for better insights!',
      tips: parsed.tips || ['Stay hydrated', 'Get enough sleep', 'Stay active'],
      mood: parsed.mood || 'okay',
      score: parsed.score || 50,
      generatedAt: Date.now()
    };

    await saveDailyInsight(insight);
    return insight;

  } catch (error) {
    console.error('Error generating daily insight:', error);
    return null;
  }
};

/**
 * Generate tracking metrics from existing data
 */
export const generateTrackingMetrics = async (forceRegenerate = false): Promise<TrackingMetric[]> => {
  // Check if we have today's metrics
  const existing = await getTodayMetrics();
  if (existing.length > 0 && !forceRegenerate) {
    return existing;
  }

  try {
    const [metrics, scans, activities, hygiene] = await Promise.all([
      getMetrics(),
      getScans(),
      getActivities(),
      getHygieneAssessments()
    ]);

    const today = getToday();
    const weekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);

    // Check if there's any data at all
    const hasAnyData = metrics.length > 0 || scans.length > 0 || activities.length > 0 || hygiene.length > 0;
    if (!hasAnyData) {
      console.log('Not enough data to generate tracking metrics');
      return [];
    }

    // Calculate metrics from data
    const trackingMetrics: TrackingMetric[] = [];

    // Sleep metric
    const recentMetrics = metrics.slice(-7);
    if (recentMetrics.length > 0) {
      const avgSleep = recentMetrics.reduce((sum, m) => sum + m.sleep, 0) / recentMetrics.length;
      const prevAvg = recentMetrics.length > 1
        ? recentMetrics.slice(0, -1).reduce((sum, m) => sum + m.sleep, 0) / (recentMetrics.length - 1)
        : avgSleep;
      const trendPercent = prevAvg > 0 ? ((avgSleep - prevAvg) / prevAvg) * 100 : 0;

      trackingMetrics.push({
        id: `sleep-${today}`,
        type: 'sleep',
        label: 'Sleep',
        value: Math.round(avgSleep * 10) / 10,
        unit: 'hrs',
        trend: trendPercent > 5 ? 'up' : trendPercent < -5 ? 'down' : 'stable',
        trendPercent: Math.round(Math.abs(trendPercent)),
        icon: 'Moon',
        color: '#5856D6',
        date: today
      });

      // Hydration metric
      const avgWater = recentMetrics.reduce((sum, m) => sum + m.water, 0) / recentMetrics.length;
      const prevWater = recentMetrics.length > 1
        ? recentMetrics.slice(0, -1).reduce((sum, m) => sum + m.water, 0) / (recentMetrics.length - 1)
        : avgWater;
      const waterTrend = prevWater > 0 ? ((avgWater - prevWater) / prevWater) * 100 : 0;

      trackingMetrics.push({
        id: `hydration-${today}`,
        type: 'hydration',
        label: 'Hydration',
        value: Math.round(avgWater * 10) / 10,
        unit: 'L',
        trend: waterTrend > 5 ? 'up' : waterTrend < -5 ? 'down' : 'stable',
        trendPercent: Math.round(Math.abs(waterTrend)),
        icon: 'Droplets',
        color: '#007AFF',
        date: today
      });
    }

    // Activity metric from scans
    const recentScans = scans.filter(s => s.timestamp > weekAgo);
    const scanCount = recentScans.length;
    const prevWeekScans = scans.filter(s =>
      s.timestamp > weekAgo - (7 * 24 * 60 * 60 * 1000) && s.timestamp <= weekAgo
    ).length;
    const activityTrend = prevWeekScans > 0 ? ((scanCount - prevWeekScans) / prevWeekScans) * 100 : 0;

    trackingMetrics.push({
      id: `activity-${today}`,
      type: 'activity',
      label: 'Check-ins',
      value: scanCount,
      unit: 'scans',
      trend: activityTrend > 10 ? 'up' : activityTrend < -10 ? 'down' : 'stable',
      trendPercent: Math.round(Math.abs(activityTrend)),
      icon: 'Activity',
      color: '#34C759',
      date: today
    });

    // Hygiene metric
    const recentHygiene = hygiene.slice(-5);
    if (recentHygiene.length > 0) {
      const avgHygiene = recentHygiene.reduce((sum, h) => sum + h.score, 0) / recentHygiene.length;

      trackingMetrics.push({
        id: `hygiene-${today}`,
        type: 'hygiene',
        label: 'Hygiene',
        value: Math.round(avgHygiene),
        unit: 'score',
        trend: avgHygiene > 70 ? 'up' : avgHygiene < 50 ? 'down' : 'stable',
        trendPercent: 0,
        icon: 'Shield',
        color: '#FF9500',
        date: today
      });
    }

    // Mental/engagement metric based on chat frequency
    const recentChats = (await getVideoChats()).filter(c => c.startTime > weekAgo);
    const chatCount = recentChats.length;

    trackingMetrics.push({
      id: `mental-${today}`,
      type: 'mental',
      label: 'Engagement',
      value: chatCount,
      unit: 'chats',
      trend: chatCount > 3 ? 'up' : chatCount < 1 ? 'down' : 'stable',
      trendPercent: 0,
      icon: 'MessageCircle',
      color: '#FF2D55',
      date: today
    });

    await saveTrackingMetrics(trackingMetrics);
    return trackingMetrics;

  } catch (error) {
    console.error('Error generating tracking metrics:', error);
    return [];
  }
};

/**
 * Generate weekly analytics summary
 */
export const generateWeeklyAnalytics = async (forceRegenerate = false): Promise<WeeklyAnalytics | null> => {
  const existing = await getLatestWeeklyAnalytics();
  const weekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);

  // Only regenerate if older than a week or forced
  if (existing && !forceRegenerate && existing.generatedAt > weekAgo) {
    return existing;
  }

  try {
    const [scans, chats, activities] = await Promise.all([
      getScans(),
      getVideoChats(),
      getActivities()
    ]);

    const recentScans = scans.filter(s => s.timestamp > weekAgo);
    const recentChats = chats.filter(c => c.startTime > weekAgo);
    const recentActivities = activities.filter(a => a.timestamp > weekAgo);

    // Check if there's enough data for weekly analytics
    if (recentScans.length === 0 && recentChats.length === 0 && recentActivities.length === 0) {
      console.log('Not enough data to generate weekly analytics');
      return null;
    }

    // Extract top activities
    const activityCounts: Record<string, number> = {};
    recentActivities.forEach(a => {
      activityCounts[a.activity] = (activityCounts[a.activity] || 0) + 1;
    });
    const topActivities = Object.entries(activityCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([activity]) => activity);

    const analytics: WeeklyAnalytics = {
      id: `weekly-${getToday()}`,
      weekStart: getDaysAgo(7),
      weekEnd: getToday(),
      totalScans: recentScans.length,
      totalChats: recentChats.length,
      avgHealthScore: 70, // Would be calculated from insights
      topActivities,
      improvements: [],
      concerns: [],
      generatedAt: Date.now()
    };

    await saveWeeklyAnalytics(analytics);
    return analytics;

  } catch (error) {
    console.error('Error generating weekly analytics:', error);
    return null;
  }
};

/**
 * Detect activity patterns from user data
 */
export const detectActivityPatterns = async (): Promise<ActivityPattern[]> => {
  try {
    const activities = await getActivities();
    const weekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    const recentActivities = activities.filter(a => a.timestamp > weekAgo);

    // Check if there's enough data
    if (recentActivities.length === 0) {
      console.log('Not enough data to detect activity patterns');
      return [];
    }

    // Group by activity
    const activityGroups: Record<string, UserActivity[]> = {};
    recentActivities.forEach(a => {
      if (!activityGroups[a.activity]) {
        activityGroups[a.activity] = [];
      }
      activityGroups[a.activity].push(a);
    });

    const patterns: ActivityPattern[] = [];

    for (const [activity, instances] of Object.entries(activityGroups)) {
      const timeOfDays = [...new Set(instances.map(i => i.timeOfDay))];
      const frequency = instances.length;

      // Simple health impact heuristic
      const healthImpact = getHealthImpact(activity);

      patterns.push({
        id: `pattern-${activity.toLowerCase().replace(/\s+/g, '-')}`,
        activity,
        frequency,
        timeOfDay: timeOfDays,
        healthImpact,
        lastSeen: Math.max(...instances.map(i => i.timestamp))
      });
    }

    await saveActivityPatterns(patterns);
    return patterns;

  } catch (error) {
    console.error('Error detecting activity patterns:', error);
    return [];
  }
};

/**
 * Get all analytics data (for dashboard)
 */
export const getAllAnalytics = async (forceRegenerate = false) => {
  const [insight, metrics, weekly, patterns] = await Promise.all([
    generateDailyInsight(forceRegenerate),
    generateTrackingMetrics(forceRegenerate),
    generateWeeklyAnalytics(forceRegenerate),
    detectActivityPatterns()
  ]);

  return { insight, metrics, weekly, patterns };
};

// Helper: Build context string for AI using pre-generated summaries
const buildInsightContext = (
  profile: UserProfile | null,
  scans: InteractiveScan[],
  chats: VideoChat[],
  metrics: HealthMetric[],
  activities: UserActivity[],
  hygiene: any[]
): string => {
  const parts: string[] = [];

  if (profile) {
    parts.push(`User: ${profile.name}, ${profile.age}yo, Sleep ${profile.habits.avgSleep}h, Water ${profile.habits.avgWater}L`);
  }

  // Use pre-generated summaries from chats and scans
  const scansDigest = getScansDigest(scans);
  if (scansDigest) {
    parts.push(`Scans: ${scansDigest}`);
  }

  const chatsDigest = getChatsDigest(chats);
  if (chatsDigest) {
    parts.push(`Chats: ${chatsDigest}`);
  }

  // Only last 3 metrics averages
  if (metrics.length > 0) {
    const recent = metrics.slice(-3);
    const avgSleep = recent.reduce((s, m) => s + m.sleep, 0) / recent.length;
    const avgWater = recent.reduce((s, m) => s + m.water, 0) / recent.length;
    parts.push(`Metrics: Sleep ${avgSleep.toFixed(1)}h, Water ${avgWater.toFixed(1)}L`);
  }

  // Just hygiene score
  if (hygiene.length > 0) {
    const avgScore = hygiene.slice(-3).reduce((s, h) => s + h.score, 0) / Math.min(hygiene.length, 3);
    parts.push(`Hygiene: ${avgScore.toFixed(0)}/100`);
  }

  return parts.join('. ') || 'New user, no data yet.';
};

// Helper: Determine health impact of activity
const getHealthImpact = (activity: string): 'positive' | 'neutral' | 'negative' => {
  const positive = ['exercise', 'cooking', 'walking', 'yoga', 'meditation', 'cleaning', 'gardening'];
  const negative = ['smoking', 'drinking', 'junk food', 'fast food', 'sedentary'];

  const lower = activity.toLowerCase();
  if (positive.some(p => lower.includes(p))) return 'positive';
  if (negative.some(n => lower.includes(n))) return 'negative';
  return 'neutral';
};
