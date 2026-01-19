
import { UserProfile, InteractiveScan, HealthMetric, ChatMessage, MedicalReport, HygieneAssessment, UserActivity, VideoChat, DailyInsight, TrackingMetric, WeeklyAnalytics, ActivityPattern } from './types';

const DB_NAME = 'swasthya_sathi_db';
const DB_VERSION = 5;  // Bumped version for analytics stores

export const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject('Error opening database');
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event: any) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('profile')) {
        db.createObjectStore('profile', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('scans')) {
        db.createObjectStore('scans', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('metrics')) {
        db.createObjectStore('metrics', { keyPath: 'date' });
      }
      if (!db.objectStoreNames.contains('messages')) {
        db.createObjectStore('messages', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('reports')) {
        db.createObjectStore('reports', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('hygiene')) {
        db.createObjectStore('hygiene', { keyPath: 'id' });
      }
      // New store for user activities
      if (!db.objectStoreNames.contains('activities')) {
        db.createObjectStore('activities', { keyPath: 'id' });
      }
      // New store for video chats
      if (!db.objectStoreNames.contains('videochats')) {
        db.createObjectStore('videochats', { keyPath: 'id' });
      }
      // Analytics stores
      if (!db.objectStoreNames.contains('dailyinsights')) {
        db.createObjectStore('dailyinsights', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('trackingmetrics')) {
        db.createObjectStore('trackingmetrics', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('weeklyanalytics')) {
        db.createObjectStore('weeklyanalytics', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('activitypatterns')) {
        db.createObjectStore('activitypatterns', { keyPath: 'id' });
      }
    };
  });
};

export const saveProfile = async (profile: UserProfile) => {
  const db = await initDB();
  const tx = db.transaction('profile', 'readwrite');
  tx.objectStore('profile').put({ ...profile, id: 'user' });
  return new Promise((res) => (tx.oncomplete = res));
};

export const getProfile = async (): Promise<UserProfile | null> => {
  const db = await initDB();
  return new Promise((resolve) => {
    const request = db.transaction('profile').objectStore('profile').get('user');
    request.onsuccess = () => resolve(request.result || null);
  });
};

export const saveScan = async (scan: InteractiveScan) => {
  const db = await initDB();
  const tx = db.transaction('scans', 'readwrite');
  tx.objectStore('scans').add(scan);
};

export const getScans = async (): Promise<InteractiveScan[]> => {
  const db = await initDB();
  return new Promise((resolve) => {
    const request = db.transaction('scans').objectStore('scans').getAll();
    request.onsuccess = () => resolve(request.result || []);
  });
};

export const saveMetric = async (metric: HealthMetric) => {
  const db = await initDB();
  const tx = db.transaction('metrics', 'readwrite');
  tx.objectStore('metrics').put(metric);
};

export const getMetrics = async (): Promise<HealthMetric[]> => {
  const db = await initDB();
  return new Promise((resolve) => {
    const request = db.transaction('metrics').objectStore('metrics').getAll();
    request.onsuccess = () => resolve(request.result || []);
  });
};

export const saveMessage = async (message: ChatMessage) => {
  const db = await initDB();
  const tx = db.transaction('messages', 'readwrite');
  tx.objectStore('messages').add(message);
};

export const getMessages = async (): Promise<ChatMessage[]> => {
  const db = await initDB();
  return new Promise((resolve) => {
    const request = db.transaction('messages').objectStore('messages').getAll();
    request.onsuccess = () => resolve(request.result || []);
  });
};

export const saveReport = async (report: MedicalReport) => {
  const db = await initDB();
  const tx = db.transaction('reports', 'readwrite');
  tx.objectStore('reports').add(report);
};

export const getReports = async (): Promise<MedicalReport[]> => {
  const db = await initDB();
  return new Promise((resolve) => {
    const request = db.transaction('reports').objectStore('reports').getAll();
    request.onsuccess = () => resolve(request.result || []);
  });
};

export const saveHygiene = async (assessment: HygieneAssessment) => {
  const db = await initDB();
  const tx = db.transaction('hygiene', 'readwrite');
  tx.objectStore('hygiene').add(assessment);
};

export const getHygieneAssessments = async (): Promise<HygieneAssessment[]> => {
  const db = await initDB();
  return new Promise((resolve) => {
    const request = db.transaction('hygiene').objectStore('hygiene').getAll();
    request.onsuccess = () => resolve(request.result || []);
  });
};

// User Activities CRUD
export const saveActivity = async (activity: UserActivity) => {
  const db = await initDB();
  const tx = db.transaction('activities', 'readwrite');
  tx.objectStore('activities').add(activity);
};

export const getActivities = async (): Promise<UserActivity[]> => {
  const db = await initDB();
  return new Promise((resolve) => {
    const request = db.transaction('activities').objectStore('activities').getAll();
    request.onsuccess = () => resolve(request.result || []);
  });
};

export const getRecentActivities = async (limit: number = 10): Promise<UserActivity[]> => {
  const activities = await getActivities();
  return activities
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, limit);
};

// Video Chats CRUD
export const saveVideoChat = async (chat: VideoChat) => {
  const db = await initDB();
  const tx = db.transaction('videochats', 'readwrite');
  tx.objectStore('videochats').put(chat);
  return new Promise((res) => (tx.oncomplete = res));
};

export const getVideoChats = async (): Promise<VideoChat[]> => {
  const db = await initDB();
  return new Promise((resolve) => {
    const request = db.transaction('videochats').objectStore('videochats').getAll();
    request.onsuccess = () => resolve(request.result || []);
  });
};

export const getRecentVideoChats = async (limit: number = 10): Promise<VideoChat[]> => {
  const chats = await getVideoChats();
  return chats
    .sort((a, b) => b.startTime - a.startTime)
    .slice(0, limit);
};

// Daily Insights CRUD
export const saveDailyInsight = async (insight: DailyInsight) => {
  const db = await initDB();
  const tx = db.transaction('dailyinsights', 'readwrite');
  tx.objectStore('dailyinsights').put(insight);
  return new Promise((res) => (tx.oncomplete = res));
};

export const getDailyInsights = async (): Promise<DailyInsight[]> => {
  const db = await initDB();
  return new Promise((resolve) => {
    const request = db.transaction('dailyinsights').objectStore('dailyinsights').getAll();
    request.onsuccess = () => resolve(request.result || []);
  });
};

export const getDailyInsightByDate = async (date: string): Promise<DailyInsight | null> => {
  const insights = await getDailyInsights();
  return insights.find(i => i.date === date) || null;
};

export const getTodayInsight = async (): Promise<DailyInsight | null> => {
  const today = new Date().toISOString().split('T')[0];
  return getDailyInsightByDate(today);
};

// Tracking Metrics CRUD
export const saveTrackingMetric = async (metric: TrackingMetric) => {
  const db = await initDB();
  const tx = db.transaction('trackingmetrics', 'readwrite');
  tx.objectStore('trackingmetrics').put(metric);
  return new Promise((res) => (tx.oncomplete = res));
};

export const saveTrackingMetrics = async (metrics: TrackingMetric[]) => {
  const db = await initDB();
  const tx = db.transaction('trackingmetrics', 'readwrite');
  const store = tx.objectStore('trackingmetrics');
  metrics.forEach(m => store.put(m));
  return new Promise((res) => (tx.oncomplete = res));
};

export const getTrackingMetrics = async (): Promise<TrackingMetric[]> => {
  const db = await initDB();
  return new Promise((resolve) => {
    const request = db.transaction('trackingmetrics').objectStore('trackingmetrics').getAll();
    request.onsuccess = () => resolve(request.result || []);
  });
};

export const getTrackingMetricsByDate = async (date: string): Promise<TrackingMetric[]> => {
  const metrics = await getTrackingMetrics();
  return metrics.filter(m => m.date === date);
};

export const getTodayMetrics = async (): Promise<TrackingMetric[]> => {
  const today = new Date().toISOString().split('T')[0];
  return getTrackingMetricsByDate(today);
};

// Weekly Analytics CRUD
export const saveWeeklyAnalytics = async (analytics: WeeklyAnalytics) => {
  const db = await initDB();
  const tx = db.transaction('weeklyanalytics', 'readwrite');
  tx.objectStore('weeklyanalytics').put(analytics);
  return new Promise((res) => (tx.oncomplete = res));
};

export const getWeeklyAnalytics = async (): Promise<WeeklyAnalytics[]> => {
  const db = await initDB();
  return new Promise((resolve) => {
    const request = db.transaction('weeklyanalytics').objectStore('weeklyanalytics').getAll();
    request.onsuccess = () => resolve(request.result || []);
  });
};

export const getLatestWeeklyAnalytics = async (): Promise<WeeklyAnalytics | null> => {
  const analytics = await getWeeklyAnalytics();
  if (analytics.length === 0) return null;
  return analytics.sort((a, b) => b.generatedAt - a.generatedAt)[0];
};

// Activity Patterns CRUD
export const saveActivityPattern = async (pattern: ActivityPattern) => {
  const db = await initDB();
  const tx = db.transaction('activitypatterns', 'readwrite');
  tx.objectStore('activitypatterns').put(pattern);
  return new Promise((res) => (tx.oncomplete = res));
};

export const saveActivityPatterns = async (patterns: ActivityPattern[]) => {
  const db = await initDB();
  const tx = db.transaction('activitypatterns', 'readwrite');
  const store = tx.objectStore('activitypatterns');
  patterns.forEach(p => store.put(p));
  return new Promise((res) => (tx.oncomplete = res));
};

export const getActivityPatterns = async (): Promise<ActivityPattern[]> => {
  const db = await initDB();
  return new Promise((resolve) => {
    const request = db.transaction('activitypatterns').objectStore('activitypatterns').getAll();
    request.onsuccess = () => resolve(request.result || []);
  });
};

// Clear old data (for maintenance)
export const clearOldInsights = async (daysToKeep: number = 30) => {
  const db = await initDB();
  const cutoff = Date.now() - (daysToKeep * 24 * 60 * 60 * 1000);

  const insights = await getDailyInsights();
  const toDelete = insights.filter(i => i.generatedAt < cutoff);

  const tx = db.transaction('dailyinsights', 'readwrite');
  const store = tx.objectStore('dailyinsights');
  toDelete.forEach(i => store.delete(i.id));

  return new Promise((res) => (tx.oncomplete = res));
};
