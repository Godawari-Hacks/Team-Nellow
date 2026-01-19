
import React, { useState, useEffect } from 'react';
import { AppScreen, UserProfile } from './types';
import { getProfile, saveMetric, getMetrics } from './db';
import { INITIAL_METRICS, NAV_ITEMS } from './constants';
import { LanguageProvider, useLanguage } from './LanguageContext';

// Sub-screens
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import InteractiveMode from './components/InteractiveMode';
import Trends from './components/Trends';

const AppContent: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<AppScreen>(AppScreen.ONBOARDING);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const { language, toggleLanguage, t } = useLanguage();

  useEffect(() => {
    const checkUser = async () => {
      const profile = await getProfile();
      if (profile && profile.onboarded) {
        setUser(profile);
        setCurrentScreen(AppScreen.DASHBOARD);
      } else {
        setCurrentScreen(AppScreen.ONBOARDING);
      }

      const existingMetrics = await getMetrics();
      if (existingMetrics.length === 0 && INITIAL_METRICS.length > 0) {
        for (const m of INITIAL_METRICS) {
          await saveMetric(m);
        }
      }

      setLoading(false);
    };
    checkUser();
  }, []);

  const handleOnboardComplete = (profile: UserProfile) => {
    setUser(profile);
    setCurrentScreen(AppScreen.DASHBOARD);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-apple-gray-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-apple-gray-200 border-t-apple-blue rounded-full animate-spin" />
          <p className="text-apple-gray-500 text-sm font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  const renderScreen = () => {
    switch (currentScreen) {
      case AppScreen.ONBOARDING:
        return <Onboarding onComplete={handleOnboardComplete} />;
      case AppScreen.DASHBOARD:
        return <Dashboard user={user} />;
      case AppScreen.INTERACTIVE_MODE:
        return <InteractiveMode onBack={() => setCurrentScreen(AppScreen.DASHBOARD)} user={user} language={language} />;
      case AppScreen.HISTORY:
        return <Trends />;
      default:
        return <Dashboard user={user} />;
    }
  };

  const showNavAndHeader = currentScreen !== AppScreen.ONBOARDING && currentScreen !== AppScreen.INTERACTIVE_MODE;

  return (
    <div className="flex flex-col h-full max-w-lg mx-auto bg-white relative overflow-hidden shadow-apple-lg">
      {/* Header */}
      {showNavAndHeader && (
        <header className="px-5 pt-14 pb-4 bg-white/80 backdrop-blur-xl sticky top-0 z-10 safe-area-top">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-apple-gray-900 rounded-2xl flex items-center justify-center shadow-apple">
                <span className="text-white font-bold text-lg">S</span>
              </div>
              <div>
                <h1 className="font-bold text-lg text-apple-gray-900 tracking-tight">Swasthya Sathi</h1>
                <p className="text-xs text-apple-gray-500">Your health companion</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {/* Language Toggle */}
              <button
                onClick={toggleLanguage}
                className="px-3 py-1.5 bg-apple-gray-100 rounded-full flex items-center gap-1.5 hover:bg-apple-gray-200 transition-colors"
              >
                <span className="text-xs font-semibold text-apple-gray-600">
                  {language === 'en' ? 'EN' : 'ने'}
                </span>
                <span className="text-[10px] text-apple-gray-400">
                  {language === 'en' ? '→ नेपाली' : '→ English'}
                </span>
              </button>
              {/* User Avatar */}
              <div className="w-10 h-10 bg-apple-gray-100 rounded-full flex items-center justify-center">
                <span className="text-sm font-semibold text-apple-gray-600">
                  {user?.name?.charAt(0).toUpperCase()}
                </span>
              </div>
            </div>
          </div>
        </header>
      )}

      {/* Main Content Area */}
      <main className={`flex-1 hide-scrollbar scroll-container ${showNavAndHeader ? 'overflow-y-auto pb-24' : 'overflow-hidden'}`}>
        <div className={showNavAndHeader ? 'min-h-full pb-8' : 'h-full'}>
          {renderScreen()}
        </div>
      </main>

      {/* Bottom Navigation - Apple Tab Bar Style */}
      {currentScreen !== AppScreen.ONBOARDING && currentScreen !== AppScreen.INTERACTIVE_MODE && (
        <nav className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-white/90 backdrop-blur-xl border-t border-apple-gray-100 z-20 safe-area-bottom">
          <div className="flex justify-around items-center px-4 py-2">
            {NAV_ITEMS.map((item) => {
              const isActive = currentScreen === item.screen;
              return (
                <button
                  key={item.label}
                  onClick={() => setCurrentScreen(item.screen)}
                  className={`flex flex-col items-center gap-1 py-2 px-6 rounded-2xl transition-all duration-200 ${
                    isActive
                      ? 'text-apple-blue'
                      : 'text-apple-gray-400 hover:text-apple-gray-600'
                  }`}
                >
                  <div className={`transition-transform duration-200 ${isActive ? 'scale-110' : ''}`}>
                    {item.icon}
                  </div>
                  <span className={`text-[10px] font-semibold tracking-wide ${isActive ? 'text-apple-blue' : ''}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
};

const App: React.FC = () => {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
};

export default App;
