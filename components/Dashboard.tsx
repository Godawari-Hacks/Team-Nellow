
import React, { useState, useEffect } from 'react';
import { UserProfile, InteractiveScan, DailyInsight, TrackingMetric, VideoChat } from '../types';
import { getScans, getVideoChats } from '../db';
import { generateDailyInsight, generateTrackingMetrics } from '../analyticsService';
import { useLanguage } from '../LanguageContext';
import {
  Droplets,
  Moon,
  Activity,
  Sparkles,
  Camera,
  ChevronRight,
  Clock,
  X,
  Heart,
  Zap,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  AlertCircle,
  Sun,
  CloudRain,
  Video,
  Target,
  Flame
} from 'lucide-react';
import MarkdownRenderer from './MarkdownRenderer';
import DailySummary from './DailySummary';

interface DashboardProps {
  user: UserProfile | null;
}

const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const { t } = useLanguage();
  const [recentScan, setRecentScan] = useState<InteractiveScan | null>(null);
  const [recentChat, setRecentChat] = useState<VideoChat | null>(null);
  const [showScanDetail, setShowScanDetail] = useState(false);
  const [dailyInsight, setDailyInsight] = useState<DailyInsight | null>(null);
  const [trackingMetrics, setTrackingMetrics] = useState<TrackingMetric[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalScans, setTotalScans] = useState(0);
  const [totalChats, setTotalChats] = useState(0);

  useEffect(() => {
    loadData(false);
  }, []);

  const loadData = async (force = false) => {
    setIsLoading(true);
    try {
      const [scans, chats, insight, metrics] = await Promise.all([
        getScans(),
        getVideoChats(),
        generateDailyInsight(force),
        generateTrackingMetrics(force)
      ]);

      if (scans.length > 0) {
        const sorted = scans.sort((a, b) => b.timestamp - a.timestamp);
        setRecentScan(sorted[0]);
        setTotalScans(scans.length);
      }

      if (chats.length > 0) {
        const sorted = chats.sort((a, b) => b.startTime - a.startTime);
        setRecentChat(sorted[0]);
        setTotalChats(chats.length);
      }

      setDailyInsight(insight);
      setTrackingMetrics(metrics);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    }
    setIsLoading(false);
  };

  if (!user) return null;

  // Calculate health metrics
  const getSleepTarget = (age: number) => {
    if (age < 13) return 10;
    if (age < 18) return 9;
    return 8;
  };

  const getWaterTarget = (weight: number) => Math.max(2, parseFloat((weight * 0.033).toFixed(1)));

  const sleepTarget = getSleepTarget(user.age);
  const waterTarget = getWaterTarget(user.weight);

  const sleepProgress = Math.min((user.habits.avgSleep / sleepTarget) * 100, 100);
  const waterProgress = Math.min((user.habits.avgWater / waterTarget) * 100, 100);

  // Calculate overall health score based on habits
  const calculateHealthScore = () => {
    let score = 50; // Base score

    // Sleep contribution (30 points max)
    score += Math.min((user.habits.avgSleep / sleepTarget) * 30, 30);

    // Water contribution (20 points max)
    score += Math.min((user.habits.avgWater / waterTarget) * 20, 20);

    // Activity level (20 points max)
    if (user.habits.activityLevel === 'high') score += 20;
    else if (user.habits.activityLevel === 'medium') score += 12;
    else score += 5;

    return Math.round(Math.min(score, 100));
  };

  const healthScore = dailyInsight?.score || calculateHealthScore();

  const getHealthStatus = (score: number) => {
    if (score >= 80) return { label: t('health.excellent'), color: 'text-apple-green', bg: 'bg-apple-green/10', icon: Sun };
    if (score >= 60) return { label: t('health.good'), color: 'text-apple-blue', bg: 'bg-apple-blue/10', icon: Heart };
    if (score >= 40) return { label: t('health.fair'), color: 'text-apple-orange', bg: 'bg-apple-orange/10', icon: AlertCircle };
    return { label: t('health.needsAttention'), color: 'text-apple-red', bg: 'bg-apple-red/10', icon: CloudRain };
  };

  const healthStatus = getHealthStatus(healthScore);

  const getTimeAgo = (timestamp: number) => {
    const diff = Date.now() - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (days > 0) return t('time.daysAgo', { n: days });
    if (hours > 0) return t('time.hoursAgo', { n: hours });
    if (minutes > 0) return t('time.minutesAgo', { n: minutes });
    return t('time.justNow');
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('greetings.morning');
    if (hour < 18) return t('greetings.afternoon');
    return t('greetings.evening');
  };

  const getMoodEmoji = (mood: string) => {
    switch (mood) {
      case 'great': return '😊';
      case 'good': return '🙂';
      case 'okay': return '😐';
      case 'low': return '😔';
      default: return '🙂';
    }
  };

  // Generate action items based on user data
  const getActionItems = () => {
    const items: { icon: any; text: string; priority: 'high' | 'medium' | 'low'; color: string }[] = [];

    if (user.habits.avgWater < waterTarget * 0.7) {
      items.push({
        icon: Droplets,
        text: t('actions.drinkMoreWater', { amount: (waterTarget - user.habits.avgWater).toFixed(1) }),
        priority: 'high',
        color: 'text-apple-blue'
      });
    }

    if (user.habits.avgSleep < sleepTarget - 1) {
      items.push({
        icon: Moon,
        text: t('actions.getMoreSleep', { hours: sleepTarget - user.habits.avgSleep }),
        priority: 'high',
        color: 'text-apple-purple'
      });
    }

    if (user.habits.activityLevel === 'low') {
      items.push({
        icon: Activity,
        text: t('actions.takeWalk'),
        priority: 'medium',
        color: 'text-apple-green'
      });
    }

    if (totalScans === 0) {
      items.push({
        icon: Camera,
        text: t('actions.firstScan'),
        priority: 'medium',
        color: 'text-apple-orange'
      });
    }

    if (items.length === 0) {
      items.push({
        icon: CheckCircle,
        text: t('actions.keepItUp'),
        priority: 'low',
        color: 'text-apple-green'
      });
    }

    return items.slice(0, 3);
  };

  const actionItems = getActionItems();

  // Full scan detail modal
  if (showScanDetail && recentScan) {
    return (
      <div className="fixed inset-0 bg-white z-50 flex flex-col animate-slideUp">
        <div className="px-5 pt-14 pb-4 bg-white border-b border-apple-gray-100 flex items-center justify-between safe-area-top">
          <div>
            <h2 className="text-xl font-bold text-apple-gray-900">{t('scan.scanDetails')}</h2>
            <p className="text-xs text-apple-gray-500 mt-0.5">{getTimeAgo(recentScan.timestamp)}</p>
          </div>
          <button
            onClick={() => setShowScanDetail(false)}
            className="w-10 h-10 bg-apple-gray-100 rounded-full flex items-center justify-center text-apple-gray-500 hover:bg-apple-gray-200 transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto hide-scrollbar">
          <div className="p-5">
            {recentScan.imageUrl && (
              <img
                src={recentScan.imageUrl}
                alt="Scan"
                className="w-full h-48 object-cover rounded-2xl mb-5"
              />
            )}
            <div className="bg-apple-gray-50 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles size={16} className="text-apple-blue" />
                <span className="text-xs font-semibold text-apple-blue uppercase tracking-wide">{t('scan.aiAnalysis')}</span>
              </div>
              <MarkdownRenderer content={recentScan.analysis} />
            </div>
          </div>
        </div>
        <div className="p-5 border-t border-apple-gray-100 bg-white safe-area-bottom">
          <button
            onClick={() => setShowScanDetail(false)}
            className="w-full bg-apple-gray-900 text-white font-semibold py-4 rounded-2xl active:scale-[0.98] transition-transform"
          >
            {t('common.close')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-5 py-6 space-y-5 animate-fadeIn">
      {/* Greeting Section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-apple-gray-900 tracking-tight">
            {getGreeting()}, {user.name.split(' ')[0]}
          </h2>
          <p className="text-apple-gray-500 text-sm mt-0.5">
            {t('greetings.healthCheck')}
          </p>
        </div>
        <div className="text-3xl">
          {dailyInsight ? getMoodEmoji(dailyInsight.mood) : '👋'}
        </div>
      </div>

      {/* Health Score Card */}
      <div className={`${healthStatus.bg} p-5 rounded-2xl relative overflow-hidden`}>
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <healthStatus.icon size={18} className={healthStatus.color} />
              <span className={`text-sm font-semibold ${healthStatus.color}`}>{healthStatus.label}</span>
            </div>
            <div className="text-4xl font-bold text-apple-gray-900">{healthScore}</div>
            <div className="text-xs text-apple-gray-500 mt-1">{t('health.healthScore')}</div>
          </div>
          <div className="w-20 h-20 relative">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="40"
                cy="40"
                r="35"
                stroke="#E5E5EA"
                strokeWidth="6"
                fill="none"
              />
              <circle
                cx="40"
                cy="40"
                r="35"
                stroke={healthScore >= 80 ? '#34C759' : healthScore >= 60 ? '#007AFF' : healthScore >= 40 ? '#FF9500' : '#FF3B30'}
                strokeWidth="6"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${(healthScore / 100) * 220} 220`}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <Flame size={24} className={healthStatus.color} />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats - Horizontal Scroll */}
      <div className="flex gap-3 overflow-x-auto hide-scrollbar -mx-5 px-5 pb-1">
        {/* Water */}
        <div className="flex-shrink-0 w-32 bg-gradient-to-br from-blue-50 to-cyan-50 p-4 rounded-2xl">
          <Droplets size={18} className="text-apple-blue mb-2" />
          <div className="text-[10px] text-apple-gray-500 mb-1">{t('dashboard.waterGoal')}</div>
          <div className="text-2xl font-bold text-apple-gray-900">{waterTarget}L</div>
          <div className="text-[10px] text-apple-blue mt-1">{t('dashboard.dailyTarget')}</div>
        </div>

        {/* Sleep */}
        <div className="flex-shrink-0 w-32 bg-gradient-to-br from-indigo-50 to-purple-50 p-4 rounded-2xl">
          <Moon size={18} className="text-apple-purple mb-2" />
          <div className="text-[10px] text-apple-gray-500 mb-1">{t('dashboard.sleepGoal')}</div>
          <div className="text-2xl font-bold text-apple-gray-900">{sleepTarget}h</div>
          <div className="text-[10px] text-apple-purple mt-1">{t('dashboard.perNight')}</div>
        </div>

        {/* Activity */}
        <div className="flex-shrink-0 w-32 bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-2xl">
          <Activity size={18} className="text-apple-green mb-2" />
          <div className="text-[10px] text-apple-gray-500 mb-1">{t('dashboard.activityLevel')}</div>
          <div className="text-2xl font-bold text-apple-gray-900 capitalize">{t(`onboarding.${user.habits.activityLevel}`)}</div>
          <div className="text-[10px] text-apple-green mt-1">{t('dashboard.current')}</div>
        </div>

        {/* Scans */}
        <div className="flex-shrink-0 w-32 bg-gradient-to-br from-orange-50 to-amber-50 p-4 rounded-2xl">
          <Camera size={18} className="text-apple-orange mb-2" />
          <div className="text-[10px] text-apple-gray-500 mb-1">{t('dashboard.healthScans')}</div>
          <div className="text-2xl font-bold text-apple-gray-900">{totalScans}</div>
          <div className="text-[10px] text-apple-orange mt-1">{t('dashboard.completed')}</div>
        </div>

        {/* Chats */}
        <div className="flex-shrink-0 w-32 bg-gradient-to-br from-red-50 to-pink-50 p-4 rounded-2xl">
          <Video size={18} className="text-apple-red mb-2" />
          <div className="text-[10px] text-apple-gray-500 mb-1">{t('dashboard.videoChats')}</div>
          <div className="text-2xl font-bold text-apple-gray-900">{totalChats}</div>
          <div className="text-[10px] text-apple-red mt-1">{t('dashboard.sessions')}</div>
        </div>
      </div>

      {/* Action Items */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Target size={16} className="text-apple-gray-600" />
          <h3 className="font-semibold text-apple-gray-900">{t('dashboard.todaysActions')}</h3>
        </div>
        <div className="space-y-2">
          {actionItems.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 bg-white p-4 rounded-xl border border-apple-gray-100 shadow-apple"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                item.priority === 'high' ? 'bg-apple-red/10' :
                item.priority === 'medium' ? 'bg-apple-orange/10' : 'bg-apple-green/10'
              }`}>
                <item.icon size={20} className={item.color} />
              </div>
              <span className="text-sm text-apple-gray-900 flex-1">{item.text}</span>
              {item.priority === 'high' && (
                <span className="text-[10px] font-semibold text-apple-red bg-apple-red/10 px-2 py-1 rounded-full">
                  {t('dashboard.priority')}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Daily Insight from AI */}
      <DailySummary dailyInsight={dailyInsight} onRefresh={() => loadData(true)} isLoading={isLoading} />

      {/* Recent Activity */}
      <div className="space-y-3">
        <h3 className="font-semibold text-apple-gray-900">{t('dashboard.recentActivity')}</h3>

        {recentScan ? (
          <button
            onClick={() => setShowScanDetail(true)}
            className="w-full bg-white rounded-2xl border border-apple-gray-100 overflow-hidden shadow-apple text-left hover:bg-apple-gray-50 transition-colors"
          >
            <div className="p-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-apple-blue/10 rounded-xl flex items-center justify-center">
                  <Camera size={18} className="text-apple-blue" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-apple-gray-900">
                    {recentScan.summary || t('scan.healthScan')}
                  </p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Clock size={10} className="text-apple-gray-400" />
                    <span className="text-[10px] text-apple-gray-500">{getTimeAgo(recentScan.timestamp)}</span>
                  </div>
                </div>
                <ChevronRight size={18} className="text-apple-gray-300" />
              </div>
              <div className="text-xs text-apple-gray-500 line-clamp-2 leading-relaxed pl-[52px]">
                <MarkdownRenderer content={recentScan.analysis.split('\n').slice(0, 2).join('\n')} />
              </div>
            </div>
          </button>
        ) : (
          <div className="bg-apple-gray-50 rounded-2xl p-6 text-center border-2 border-dashed border-apple-gray-200">
            <div className="w-12 h-12 bg-apple-gray-100 rounded-xl flex items-center justify-center mx-auto mb-3">
              <Camera size={24} className="text-apple-gray-400" />
            </div>
            <p className="text-sm text-apple-gray-500 mb-1">{t('dashboard.noScansYet')}</p>
            <p className="text-xs text-apple-gray-400">
              {t('dashboard.useScanTab')}
            </p>
          </div>
        )}

        {recentChat && (
          <div className="bg-white rounded-2xl border border-apple-gray-100 p-4 shadow-apple">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-apple-red/10 rounded-xl flex items-center justify-center">
                <Video size={18} className="text-apple-red" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-apple-gray-900">
                  {t('videoChat.title')} • {recentChat.messages.length} {t('videoChat.messages')}
                </p>
                <div className="flex items-center gap-1 mt-0.5">
                  <Clock size={10} className="text-apple-gray-400" />
                  <span className="text-[10px] text-apple-gray-500">{getTimeAgo(recentChat.startTime)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
