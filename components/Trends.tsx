
import React, { useState, useEffect } from 'react';
import { getMetrics, getHygieneAssessments, getScans, getVideoChats } from '../db';
import { getAllAnalytics } from '../analyticsService';
import { HealthMetric, HygieneAssessment, InteractiveScan, VideoChat, DailyInsight, TrackingMetric, ActivityPattern } from '../types';
import { useLanguage } from '../LanguageContext';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Shield,
  Camera,
  Clock,
  ChevronRight,
  Video,
  MessageCircle,
  Moon,
  Droplets,
  Activity,
  Sparkles,
  RefreshCw,
  Heart,
  Zap
} from 'lucide-react';
import MarkdownRenderer from './MarkdownRenderer';

// Icon map for tracking metrics
const IconMap: Record<string, React.FC<any>> = {
  Moon,
  Droplets,
  Activity,
  Shield,
  MessageCircle,
  Heart
};

// Union type for history items
type HistoryItem =
  | { type: 'scan'; data: InteractiveScan; timestamp: number }
  | { type: 'video'; data: VideoChat; timestamp: number };

const Trends: React.FC = () => {
  const { t } = useLanguage();
  const [metrics, setMetrics] = useState<HealthMetric[]>([]);
  const [assessments, setAssessments] = useState<HygieneAssessment[]>([]);
  const [scans, setScans] = useState<InteractiveScan[]>([]);
  const [videoChats, setVideoChats] = useState<VideoChat[]>([]);
  const [selectedScan, setSelectedScan] = useState<InteractiveScan | null>(null);
  const [selectedVideoChat, setSelectedVideoChat] = useState<VideoChat | null>(null);

  // Analytics state
  const [dailyInsight, setDailyInsight] = useState<DailyInsight | null>(null);
  const [trackingMetrics, setTrackingMetrics] = useState<TrackingMetric[]>([]);
  const [activityPatterns, setActivityPatterns] = useState<ActivityPattern[]>([]);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoadingAnalytics(true);

    // Load base data
    const [m, a, s, v] = await Promise.all([
      getMetrics(),
      getHygieneAssessments(),
      getScans(),
      getVideoChats()
    ]);
    setMetrics(m);
    setAssessments(a);
    setScans(s.sort((a, b) => b.timestamp - a.timestamp));
    setVideoChats(v.sort((a, b) => b.startTime - a.startTime));

    // Load/generate analytics
    try {
      const analytics = await getAllAnalytics();
      setDailyInsight(analytics.insight);
      setTrackingMetrics(analytics.metrics);
      setActivityPatterns(analytics.patterns);
    } catch (err) {
      console.error('Error loading analytics:', err);
    }

    setIsLoadingAnalytics(false);
  };

  const refreshAnalytics = async () => {
    setIsLoadingAnalytics(true);
    try {
      // Pass true to force regeneration of all analytics
      const analytics = await getAllAnalytics(true);
      setDailyInsight(analytics.insight);
      setTrackingMetrics(analytics.metrics);
      setActivityPatterns(analytics.patterns);
    } catch (err) {
      console.error('Error refreshing analytics:', err);
    }
    setIsLoadingAnalytics(false);
  };

  // Combine scans and video chats into a unified history
  const historyItems: HistoryItem[] = [
    ...scans.map(s => ({ type: 'scan' as const, data: s, timestamp: s.timestamp })),
    ...videoChats.map(v => ({ type: 'video' as const, data: v, timestamp: v.startTime }))
  ].sort((a, b) => b.timestamp - a.timestamp);

  const chartData = metrics.map(m => ({
    ...m,
    displayDate: new Date(m.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
  }));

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

  const getMoodEmoji = (mood: string) => {
    switch (mood) {
      case 'great': return '😊';
      case 'good': return '🙂';
      case 'okay': return '😐';
      case 'low': return '😔';
      default: return '🙂';
    }
  };

  const getMoodColor = (mood: string) => {
    switch (mood) {
      case 'great': return 'text-apple-green';
      case 'good': return 'text-apple-blue';
      case 'okay': return 'text-apple-orange';
      case 'low': return 'text-apple-red';
      default: return 'text-apple-gray-500';
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return <TrendingUp size={14} className="text-apple-green" />;
      case 'down': return <TrendingDown size={14} className="text-apple-red" />;
      default: return <Minus size={14} className="text-apple-gray-400" />;
    }
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 rounded-xl shadow-apple border border-apple-gray-100">
          <p className="text-xs font-semibold text-apple-gray-900 mb-1">{label}</p>
          <p className="text-sm text-apple-blue font-bold">{payload[0].value}h sleep</p>
        </div>
      );
    }
    return null;
  };

  // Video chat detail modal
  if (selectedVideoChat) {
    const duration = Math.floor((selectedVideoChat.endTime - selectedVideoChat.startTime) / 1000);
    const durationText = duration < 60 ? `${duration}s` : `${Math.floor(duration / 60)}m ${duration % 60}s`;

    return (
      <div className="h-full flex flex-col bg-white animate-fadeIn">
        <div className="px-5 pt-6 pb-4 border-b border-apple-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-apple-gray-900">{t('videoChat.title')}</h2>
            <p className="text-xs text-apple-gray-500">
              {getTimeAgo(selectedVideoChat.startTime)} • {durationText} • {selectedVideoChat.language === 'ne' ? 'नेपाली' : 'English'}
            </p>
          </div>
          <button
            onClick={() => setSelectedVideoChat(null)}
            className="text-apple-blue font-semibold text-sm"
          >
            {t('common.done')}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto hide-scrollbar p-5 space-y-3">
          {selectedVideoChat.messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] p-3 rounded-2xl ${
                  msg.role === 'user'
                    ? 'bg-apple-blue text-white rounded-br-md'
                    : 'bg-apple-gray-100 text-apple-gray-900 rounded-bl-md'
                }`}
              >
                <p className="text-sm">{msg.text}</p>
                <p className={`text-[10px] mt-1 ${msg.role === 'user' ? 'text-white/60' : 'text-apple-gray-400'}`}>
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Scan detail modal
  if (selectedScan) {
    return (
      <div className="h-full flex flex-col bg-white animate-fadeIn">
        <div className="px-5 pt-6 pb-4 border-b border-apple-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-apple-gray-900">{t('scan.scanDetails')}</h2>
            <p className="text-xs text-apple-gray-500">{getTimeAgo(selectedScan.timestamp)}</p>
          </div>
          <button
            onClick={() => setSelectedScan(null)}
            className="text-apple-blue font-semibold text-sm"
          >
            {t('common.done')}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto hide-scrollbar p-5">
          {selectedScan.imageUrl && (
            <img
              src={selectedScan.imageUrl}
              alt="Scan"
              className="w-full h-48 object-cover rounded-2xl mb-5"
            />
          )}
          <div className="bg-apple-gray-50 rounded-2xl p-5">
            <MarkdownRenderer content={selectedScan.analysis} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-5 py-6 space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-apple-gray-900 tracking-tight">{t('insights.title')}</h2>
          <p className="text-apple-gray-500 text-sm mt-0.5">{t('insights.subtitle')}</p>
        </div>
        <button
          onClick={refreshAnalytics}
          disabled={isLoadingAnalytics}
          className="w-10 h-10 bg-apple-gray-100 rounded-full flex items-center justify-center"
        >
          <RefreshCw size={18} className={`text-apple-gray-600 ${isLoadingAnalytics ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Daily Insight Card */}
      {dailyInsight ? (
        <div className="bg-gradient-to-br from-apple-blue to-apple-purple p-5 rounded-2xl text-white">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Sparkles size={18} />
              <span className="font-semibold text-sm">{t('insights.todaysInsight')}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">{getMoodEmoji(dailyInsight.mood)}</span>
              <span className="text-xl font-bold">{dailyInsight.score}</span>
            </div>
          </div>
          <p className="text-sm text-white/90 leading-relaxed mb-4">{dailyInsight.summary}</p>
          {dailyInsight.tips.length > 0 && (
            <div className="space-y-2">
              {dailyInsight.tips.slice(0, 2).map((tip, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-white/80">
                  <Zap size={12} className="mt-0.5 flex-shrink-0" />
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-apple-gray-100 p-5 rounded-2xl">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles size={18} className="text-apple-gray-400" />
            <span className="font-semibold text-sm text-apple-gray-600">{t('insights.todaysInsight')}</span>
          </div>
          <p className="text-sm text-apple-gray-500">
            {t('insights.unlockInsights')}
          </p>
        </div>
      )}

      {/* Tracking Metrics - Horizontal Scroll */}
      {trackingMetrics.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-semibold text-apple-gray-900">{t('insights.healthMetrics')}</h3>
          <div className="flex gap-3 overflow-x-auto hide-scrollbar -mx-5 px-5 pb-2">
            {trackingMetrics.map((metric) => {
              const IconComponent = IconMap[metric.icon] || Activity;
              return (
                <div
                  key={metric.id}
                  className="flex-shrink-0 w-32 bg-white p-4 rounded-2xl border border-apple-gray-100 shadow-apple"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                    style={{ backgroundColor: `${metric.color}15` }}
                  >
                    <IconComponent size={20} style={{ color: metric.color }} />
                  </div>
                  <div className="text-2xl font-bold text-apple-gray-900">
                    {metric.value}
                    <span className="text-xs font-normal text-apple-gray-500 ml-1">{metric.unit}</span>
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-xs text-apple-gray-500">{metric.label}</span>
                    {getTrendIcon(metric.trend)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Sleep Chart */}
      {chartData.length > 0 ? (
        <div className="bg-white p-5 rounded-2xl border border-apple-gray-100 shadow-apple">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-apple-purple/10 rounded-lg flex items-center justify-center">
              <TrendingUp size={16} className="text-apple-purple" />
            </div>
            <div>
              <h3 className="font-semibold text-apple-gray-900 text-sm">{t('insights.sleepPatterns')}</h3>
              <p className="text-[10px] text-apple-gray-500">{t('insights.last7Days')}</p>
            </div>
          </div>
          <div className="h-[180px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="sleepGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#5856D6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#5856D6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F2F2F7" />
                <XAxis
                  dataKey="displayDate"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#8E8E93' }}
                  dy={10}
                />
                <YAxis hide domain={[0, 12]} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="sleep"
                  stroke="#5856D6"
                  strokeWidth={2}
                  fill="url(#sleepGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="bg-apple-gray-50 rounded-2xl p-6 text-center border-2 border-dashed border-apple-gray-200">
          <TrendingUp size={24} className="text-apple-gray-400 mx-auto mb-2" />
          <p className="text-sm text-apple-gray-500">{t('insights.noTrackingData')}</p>
        </div>
      )}

      {/* Activity Patterns - Horizontal Scroll */}
      {activityPatterns.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-semibold text-apple-gray-900">{t('insights.activityPatterns')}</h3>
          <div className="flex gap-3 overflow-x-auto hide-scrollbar -mx-5 px-5 pb-2">
            {activityPatterns.map((pattern) => (
              <div
                key={pattern.id}
                className="flex-shrink-0 w-40 bg-white p-4 rounded-2xl border border-apple-gray-100 shadow-apple"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-2 h-2 rounded-full ${
                    pattern.healthImpact === 'positive' ? 'bg-apple-green' :
                    pattern.healthImpact === 'negative' ? 'bg-apple-red' : 'bg-apple-gray-400'
                  }`} />
                  <span className="text-sm font-medium text-apple-gray-900 truncate">{pattern.activity}</span>
                </div>
                <div className="text-xs text-apple-gray-500">
                  {pattern.frequency}x this week
                </div>
                <div className="text-[10px] text-apple-gray-400 mt-1">
                  {pattern.timeOfDay.join(', ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Activity History - Combined scans and video chats */}
      <div className="space-y-3">
        <h3 className="font-semibold text-apple-gray-900">{t('insights.activityHistory')}</h3>
        {historyItems.length > 0 ? (
          <div className="space-y-2">
            {historyItems.slice(0, 8).map((item) => {
              if (item.type === 'scan') {
                const scan = item.data;
                return (
                  <button
                    key={`scan-${scan.id}`}
                    onClick={() => setSelectedScan(scan)}
                    className="w-full bg-white p-4 rounded-xl border border-apple-gray-100 shadow-apple text-left flex items-center gap-4 hover:bg-apple-gray-50 transition-colors"
                  >
                    {scan.imageUrl ? (
                      <img
                        src={scan.imageUrl}
                        alt="Scan thumbnail"
                        className="w-14 h-14 rounded-xl object-cover bg-apple-gray-100"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-apple-gray-100 flex items-center justify-center">
                        <Camera size={20} className="text-apple-gray-400" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Camera size={12} className="text-apple-blue" />
                        <p className="text-sm font-medium text-apple-gray-900 line-clamp-1">
                          {scan.summary || t('scan.environmentScan')}
                        </p>
                      </div>
                      <div className="text-xs text-apple-gray-500 line-clamp-2 mt-0.5">
                        <MarkdownRenderer content={scan.analysis.split('\n').slice(0, 2).join('\n')} />
                      </div>
                      <div className="flex items-center gap-2 mt-1.5">
                        <Clock size={12} className="text-apple-gray-400" />
                        <span className="text-[10px] text-apple-gray-500">{getTimeAgo(scan.timestamp)}</span>
                        {scan.timeOfDay && (
                          <span className="text-[10px] text-apple-gray-400 capitalize">• {scan.timeOfDay}</span>
                        )}
                      </div>
                    </div>
                    <ChevronRight size={18} className="text-apple-gray-300 flex-shrink-0" />
                  </button>
                );
              } else {
                const chat = item.data;
                const messageCount = chat.messages.length;
                const lastMessage = chat.messages[chat.messages.length - 1];
                const duration = Math.floor((chat.endTime - chat.startTime) / 1000);
                const durationText = duration < 60 ? `${duration}s` : `${Math.floor(duration / 60)}m`;

                return (
                  <button
                    key={`video-${chat.id}`}
                    onClick={() => setSelectedVideoChat(chat)}
                    className="w-full bg-white p-4 rounded-xl border border-apple-gray-100 shadow-apple text-left flex items-center gap-4 hover:bg-apple-gray-50 transition-colors"
                  >
                    <div className="w-14 h-14 rounded-xl bg-apple-red/10 flex items-center justify-center">
                      <Video size={22} className="text-apple-red" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <MessageCircle size={12} className="text-apple-red" />
                        <p className="text-sm font-medium text-apple-gray-900">
                          {t('videoChat.title')} • {messageCount} {t('videoChat.messages')}
                        </p>
                      </div>
                      {lastMessage && (
                        <p className="text-xs text-apple-gray-500 line-clamp-1 mt-0.5">
                          {lastMessage.role === 'assistant' ? 'Swasthya Sathi: ' : 'You: '}
                          {lastMessage.text}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-1.5">
                        <Clock size={12} className="text-apple-gray-400" />
                        <span className="text-[10px] text-apple-gray-500">{getTimeAgo(chat.startTime)}</span>
                        <span className="text-[10px] text-apple-gray-400">• {durationText}</span>
                        <span className="text-[10px] text-apple-gray-400">• {chat.language === 'ne' ? 'नेपाली' : 'EN'}</span>
                      </div>
                    </div>
                    <ChevronRight size={18} className="text-apple-gray-300 flex-shrink-0" />
                  </button>
                );
              }
            })}
          </div>
        ) : (
          <div className="bg-apple-gray-50 rounded-2xl p-6 text-center border-2 border-dashed border-apple-gray-200">
            <Camera size={24} className="text-apple-gray-400 mx-auto mb-2" />
            <p className="text-sm text-apple-gray-500 mb-1">{t('insights.noActivityYet')}</p>
            <p className="text-xs text-apple-gray-400">{t('insights.usePhotoVideo')}</p>
          </div>
        )}
      </div>

      {/* Hygiene Scores */}
      {assessments.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-semibold text-apple-gray-900">{t('insights.hygieneChecks')}</h3>
          <div className="grid grid-cols-2 gap-2">
            {assessments.slice(-4).reverse().map((a) => (
              <div key={a.id} className="bg-white p-4 rounded-xl border border-apple-gray-100 shadow-apple">
                <div className="flex justify-between items-start mb-2">
                  <Shield
                    size={18}
                    className={a.score > 70 ? 'text-apple-green' : a.score > 40 ? 'text-apple-orange' : 'text-apple-red'}
                  />
                  <span className="text-[10px] text-apple-gray-500">{a.date}</span>
                </div>
                <div className="text-2xl font-bold text-apple-gray-900">{a.score}</div>
                <div className="text-[10px] text-apple-gray-500 uppercase tracking-wide">
                  {a.type || 'Hygiene'} Score
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Summary Card */}
      <div className="bg-apple-gray-900 rounded-2xl p-5 text-white">
        <h4 className="font-semibold mb-2">{t('insights.keepGoing')}</h4>
        <p className="text-sm text-apple-gray-400 leading-relaxed">
          {scans.length > 0
            ? `${scans.length} ${t('units.scans')}${videoChats.length > 0 ? `, ${videoChats.length} ${t('units.chats')}` : ''} ${t('insights.thisWeek')}`
            : t('insights.unlockInsights')}
        </p>
        <div className="mt-4 bg-apple-gray-800 rounded-xl h-2 overflow-hidden">
          <div
            className="bg-apple-green h-full rounded-xl transition-all duration-500"
            style={{ width: `${Math.min((scans.length + videoChats.length) * 10, 100)}%` }}
          />
        </div>
        <p className="text-[10px] text-apple-gray-500 mt-2">
          {Math.min((scans.length + videoChats.length) * 10, 100)}% {t('insights.weeklyGoal')}
        </p>
      </div>
    </div>
  );
};

export default Trends;
