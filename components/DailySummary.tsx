
import React from 'react';
import { DailyInsight } from '../types';
import { useLanguage } from '../LanguageContext';
import { Sparkles, Zap, RefreshCw } from 'lucide-react';

interface DailySummaryProps {
  dailyInsight: DailyInsight | null;
  onRefresh: () => void;
  isLoading: boolean;
}

const DailySummary: React.FC<DailySummaryProps> = ({ dailyInsight, onRefresh, isLoading }) => {
  const { t } = useLanguage();

  return (
    <div className="bg-gradient-to-br from-apple-gray-900 to-apple-gray-800 rounded-2xl p-5 text-white">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-apple-orange" />
          <h3 className="font-semibold text-sm">{t('dashboard.aiInsight')}</h3>
        </div>
        <button onClick={onRefresh} disabled={isLoading} className="text-white/60 hover:text-white disabled:opacity-50">
          <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
        </button>
      </div>

      {dailyInsight ? (
        <>
          <div>
            <h4 className="font-semibold text-white mb-2">{t('dashboard.currentState')}</h4>
            <p className="text-sm text-apple-gray-300 leading-relaxed mb-4">
              {dailyInsight.summary}
            </p>
          </div>

          {dailyInsight.tips.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-white/10">
              <h4 className="font-semibold text-white mb-2">{t('dashboard.suggestions')}</h4>
              {dailyInsight.tips.slice(0, 3).map((tip, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-apple-gray-400">
                  <Zap size={12} className="text-apple-orange mt-0.5 flex-shrink-0" />
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <p className="text-sm text-apple-gray-500">
          {t('dashboard.startUsingApp')}
        </p>
      )}
    </div>
  );
};

export default DailySummary;
