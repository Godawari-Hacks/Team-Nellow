
export interface UserProfile {
  name: string;
  age: number;
  weight: number;
  gender: string;
  location: string;
  onboarded: boolean;
  habits: {
    avgSleep: number;
    avgWater: number;
    activityLevel: 'low' | 'medium' | 'high';
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface InteractiveScan {
  id: string;
  analysis: string;
  summary: string;  // Short summary of what user was doing/scanning
  timestamp: number;
  imageUrl: string;
  timeOfDay: string;  // morning, afternoon, evening, night
}

export interface HealthMetric {
  date: string;
  sleep: number;
  water: number;
  activity: number;
  // Added nutrition property for trends tracking
  nutrition: number;
}

// Added MedicalReport interface
export interface MedicalReport {
  id: string;
  fileName: string;
  summary: string;
  date: string;
}

// Added HygieneAssessment interface
export interface HygieneAssessment {
  id: string;
  type: string;
  result: string;
  score: number;
  date: string;
  imageUrl: string;
}

export enum AppScreen {
  DASHBOARD = 'DASHBOARD',
  INTERACTIVE_MODE = 'INTERACTIVE_MODE',
  HISTORY = 'HISTORY',
  ONBOARDING = 'ONBOARDING'
}

// Tracks what the user has been doing based on scans
export interface UserActivity {
  id: string;
  activity: string;       // What the user was doing (e.g., "preparing food", "studying", "cleaning")
  location: string;       // Where (e.g., "kitchen", "bedroom", "desk")
  timestamp: number;
  timeOfDay: string;      // morning, afternoon, evening, night
  scanId: string;         // Reference to the scan that generated this
}

// Video chat conversation message
export interface VideoChatMessage {
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
}

// Video chat session
export interface VideoChat {
  id: string;
  messages: VideoChatMessage[];
  startTime: number;
  endTime: number;
  language: 'en' | 'ne';
  imageCount: number;     // How many frames were captured
  summary?: string;       // AI-generated summary of the conversation
}

// Daily insight generated from all user data
export interface DailyInsight {
  id: string;
  date: string;           // YYYY-MM-DD format
  summary: string;        // AI-generated daily summary
  tips: string[];         // Health tips for the day
  mood: 'great' | 'good' | 'okay' | 'low';  // Inferred mood
  score: number;          // Overall health score 0-100
  generatedAt: number;
}

// Tracking metric card data
export interface TrackingMetric {
  id: string;
  type: 'sleep' | 'activity' | 'nutrition' | 'hydration' | 'hygiene' | 'mental';
  label: string;
  value: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  trendPercent: number;
  icon: string;
  color: string;
  date: string;
}

// Weekly analytics summary
export interface WeeklyAnalytics {
  id: string;
  weekStart: string;      // YYYY-MM-DD
  weekEnd: string;
  totalScans: number;
  totalChats: number;
  avgHealthScore: number;
  topActivities: string[];
  improvements: string[];
  concerns: string[];
  generatedAt: number;
}

// Activity pattern detected from scans
export interface ActivityPattern {
  id: string;
  activity: string;
  frequency: number;      // Times per week
  timeOfDay: string[];    // When they usually do it
  healthImpact: 'positive' | 'neutral' | 'negative';
  lastSeen: number;
}
