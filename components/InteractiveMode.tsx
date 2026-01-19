
import React, { useState, useRef, useEffect } from 'react';
import { analyzeSurroundings, getTimeOfDay } from '../gemini';
import { saveScan, saveActivity, getRecentActivities } from '../db';
import { InteractiveScan, UserProfile, UserActivity } from '../types';
import { Camera, Video, RotateCcw, Sparkles, X, Check, ArrowLeft, SwitchCamera, AlertCircle } from 'lucide-react';
import MarkdownRenderer from './MarkdownRenderer';
import VideoMode from './VideoMode';
import { useLanguage } from '../LanguageContext';

interface InteractiveModeProps {
  onBack?: () => void;
  user?: UserProfile | null;
  language?: 'en' | 'ne';
}

type CaptureMode = 'photo' | 'video';

const InteractiveMode: React.FC<InteractiveModeProps> = ({ onBack, user, language = 'en' }) => {
  const { t } = useLanguage();
  const [mode, setMode] = useState<CaptureMode>('photo');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [savedNotification, setSavedNotification] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [previewActive, setPreviewActive] = useState(false);
  const [cameraPermission, setCameraPermission] = useState<'granted' | 'denied' | 'prompt'>('prompt');
  const [recentActivities, setRecentActivities] = useState<UserActivity[]>([]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Load recent activities on mount
  useEffect(() => {
    const loadRecentActivities = async () => {
      const activities = await getRecentActivities(10);
      setRecentActivities(activities);
    };
    loadRecentActivities();
  }, []);

  // Start preview camera on mount (only for photo mode landing)
  useEffect(() => {
    const startPreview = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } }
        });
        if (previewVideoRef.current) {
          previewVideoRef.current.srcObject = stream;
          streamRef.current = stream;
          setPreviewActive(true);
          setCameraPermission('granted');
        }
      } catch (err) {
        console.log('Preview camera not available');
        setCameraPermission('denied');
      }
    };

    if (mode === 'photo' && !cameraOpen && !result && !analyzing && !error) {
      startPreview();
    }

    return () => {
      if (streamRef.current && !cameraOpen && mode === 'photo') {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraOpen, result, analyzing, error, mode]);

  const stopAllStreams = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const startCamera = async () => {
    // Stop preview stream first
    stopAllStreams();

    setCameraOpen(true);
    setResult(null);
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
      }
      setCameraPermission('granted');
    } catch (err) {
      alert("Please allow camera access to scan your surroundings.");
      setCameraOpen(false);
      setCameraPermission('denied');
    }
  };

  const stopCamera = () => {
    stopAllStreams();
    setCameraOpen(false);
  };

  const flipCamera = async () => {
    const newFacingMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(newFacingMode);

    if (cameraOpen && streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: newFacingMode, width: { ideal: 1280 }, height: { ideal: 720 } }
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          streamRef.current = stream;
        }
      } catch (err) {
        console.error('Failed to flip camera:', err);
      }
    }
  };

  const captureAndAnalyze = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);

    const base64Image = canvas.toDataURL('image/jpeg', 0.8);

    // Stop camera
    stopCamera();

    setAnalyzing(true);
    setError(null);

    try {
      // Build context for the AI
      const currentTimeOfDay = getTimeOfDay();
      const context = user ? {
        user,
        recentActivities,
        currentTimeOfDay
      } : undefined;

      // Call AI with context
      const analysisResult = await analyzeSurroundings(base64Image, context);

      // Create scan ID
      const scanId = Date.now().toString();

      // Only save if we got a valid response
      const scan: InteractiveScan = {
        id: scanId,
        analysis: analysisResult.analysis,
        summary: analysisResult.summary,
        timestamp: Date.now(),
        imageUrl: base64Image,
        timeOfDay: currentTimeOfDay
      };

      // Save scan to IndexedDB
      await saveScan(scan);

      // Save activity to IndexedDB (what the user was doing)
      if (analysisResult.activity && analysisResult.activity !== 'unknown') {
        const activity: UserActivity = {
          id: `activity-${scanId}`,
          activity: analysisResult.activity,
          location: analysisResult.location || 'unknown',
          timestamp: Date.now(),
          timeOfDay: currentTimeOfDay,
          scanId: scanId
        };
        await saveActivity(activity);

        // Update local state with new activity
        setRecentActivities(prev => [activity, ...prev.slice(0, 9)]);
      }

      // Show saved notification
      setSavedNotification(true);
      setTimeout(() => setSavedNotification(false), 2000);

      setResult(analysisResult.analysis);
    } catch (err) {
      console.error('Analysis error:', err);
      // Don't save on error - just show error message
      setError("Failed to analyze the image. Please check your connection and try again.");
      setResult(null);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRetry = () => {
    setError(null);
    setResult(null);
  };

  const handleModeChange = (newMode: CaptureMode) => {
    if (newMode !== mode) {
      stopAllStreams();
      setCameraOpen(false);
      setResult(null);
      setError(null);
      setMode(newMode);
    }
  };

  // Mode Selector Component (iOS-style)
  const ModeSelector = ({ floating = false }: { floating?: boolean }) => (
    <div className={`flex items-center justify-center gap-1 ${floating ? '' : 'py-4'}`}>
      <div className="bg-black/30 backdrop-blur-md rounded-full p-1 flex items-center">
        <button
          onClick={() => handleModeChange('photo')}
          className={`px-5 py-2 rounded-full text-sm font-semibold transition-all ${
            mode === 'photo'
              ? 'bg-white text-black'
              : 'text-white/70 hover:text-white'
          }`}
        >
          {t('scan.photo')}
        </button>
        <button
          onClick={() => handleModeChange('video')}
          className={`px-5 py-2 rounded-full text-sm font-semibold transition-all ${
            mode === 'video'
              ? 'bg-white text-black'
              : 'text-white/70 hover:text-white'
          }`}
        >
          {t('scan.video')}
        </button>
      </div>
    </div>
  );

  // If in video mode, render VideoMode component
  if (mode === 'video') {
    return (
      <VideoMode
        onBack={onBack}
        user={user}
        language={language}
        onModeChange={handleModeChange}
      />
    );
  }

  return (
    <div className="h-full flex flex-col bg-apple-gray-900 overflow-hidden">
      {/* Landing State with Preview */}
      {!cameraOpen && !result && !analyzing && !error && (
        <div className="flex-1 flex flex-col animate-fadeIn relative">
          {/* Background Preview */}
          {previewActive && (
            <div className="absolute inset-0 overflow-hidden">
              <video
                ref={previewVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-110"
              />
              <div className="absolute inset-0 backdrop-blur-xl bg-apple-gray-900/70" />
            </div>
          )}

          {/* Content */}
          <div className="relative z-10 flex-1 flex flex-col overflow-y-auto">
            {onBack && (
              <div className="p-5 pt-14 safe-area-top">
                <button
                  onClick={() => {
                    stopAllStreams();
                    onBack();
                  }}
                  className="flex items-center gap-2 text-white/80 hover:text-white transition-colors"
                >
                  <ArrowLeft size={20} />
                  <span className="text-sm font-medium">{t('common.back')}</span>
                </button>
              </div>
            )}

            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="relative mb-8">
                <div className="absolute inset-0 bg-apple-blue/30 rounded-full blur-2xl scale-150" />
                <div className="relative w-28 h-28 bg-apple-blue/20 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/10">
                  <Camera size={56} className="text-white" />
                </div>
              </div>

              <h2 className="text-2xl font-bold text-white mb-3 tracking-tight">
                {t('scan.scanEnvironment')}
              </h2>
              <p className="text-white/60 text-sm leading-relaxed max-w-xs mb-6">
                {t('scan.scanDescription')}
              </p>

              {/* Show recent activity info */}
              {recentActivities.length > 0 && (
                <p className="text-apple-blue text-xs mb-6">
                  {t('scan.trackingActivities')}
                </p>
              )}

              <button
                onClick={startCamera}
                className="w-full max-w-xs bg-white text-apple-gray-900 font-semibold py-4 rounded-2xl shadow-apple-lg hover:bg-apple-gray-100 active:scale-[0.98] transition-all"
              >
                {cameraPermission === 'granted' ? t('scan.startScanning') : t('scan.openCamera')}
              </button>

              {cameraPermission === 'denied' && (
                <p className="text-apple-orange text-xs mt-4 max-w-xs">
                  {t('scan.cameraDenied')}
                </p>
              )}
            </div>

            {/* Mode Selector at bottom */}
            <div className="pb-8 safe-area-bottom">
              <ModeSelector />
            </div>
          </div>
        </div>
      )}

      {/* Camera View */}
      {cameraOpen && (
        <div className="flex-1 relative bg-black">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
          />

          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-20 left-8 w-16 h-16 border-t-2 border-l-2 border-white/40 rounded-tl-2xl" />
            <div className="absolute top-20 right-8 w-16 h-16 border-t-2 border-r-2 border-white/40 rounded-tr-2xl" />
            <div className="absolute bottom-44 left-8 w-16 h-16 border-b-2 border-l-2 border-white/40 rounded-bl-2xl" />
            <div className="absolute bottom-44 right-8 w-16 h-16 border-b-2 border-r-2 border-white/40 rounded-br-2xl" />

            <div className="absolute top-8 left-1/2 -translate-x-1/2 bg-black/50 backdrop-blur-md px-4 py-2 rounded-full safe-area-top">
              <span className="text-white text-xs font-medium">{t('scan.pointSurroundings')}</span>
            </div>
          </div>

          <div className="absolute bottom-0 left-0 right-0 pb-6 pt-6 px-8 bg-gradient-to-t from-black/80 to-transparent safe-area-bottom">
            {/* Mode Selector */}
            <div className="mb-6">
              <ModeSelector floating />
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-8">
              <button
                onClick={() => {
                  stopCamera();
                  if (onBack) onBack();
                }}
                className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white"
              >
                <X size={24} />
              </button>
              <button
                onClick={captureAndAnalyze}
                className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-apple-lg active:scale-95 transition-transform"
              >
                <div className="w-16 h-16 rounded-full border-4 border-apple-gray-200" />
              </button>
              <button
                onClick={flipCamera}
                className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white"
              >
                <SwitchCamera size={22} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Analyzing State */}
      {analyzing && (
        <div className="flex-1 flex flex-col items-center justify-center p-8 animate-fadeIn">
          <div className="relative mb-8">
            <div className="w-20 h-20 border-4 border-apple-blue/20 border-t-apple-blue rounded-full animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Sparkles size={28} className="text-apple-blue" />
            </div>
          </div>
          <h3 className="text-xl font-bold text-white mb-2">{t('scan.analyzing')}</h3>
          <p className="text-apple-gray-500 text-sm text-center">
            {user ? `${t('scan.personalizingFor')} ${user.name}` : t('scan.examiningEnvironment')}
          </p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="flex-1 flex flex-col items-center justify-center p-8 animate-fadeIn">
          <div className="w-20 h-20 bg-apple-red/20 rounded-full flex items-center justify-center mb-6">
            <AlertCircle size={40} className="text-apple-red" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">{t('scan.somethingWrong')}</h3>
          <p className="text-apple-gray-400 text-sm text-center mb-8 max-w-xs">
            {error}
          </p>
          <div className="flex gap-3 w-full max-w-xs">
            <button
              onClick={handleRetry}
              className="flex-1 bg-white text-apple-gray-900 font-semibold py-3 rounded-xl active:scale-[0.98] transition-transform"
            >
              {t('scan.tryAgain')}
            </button>
            <button
              onClick={onBack}
              className="flex-1 bg-white/10 text-white font-semibold py-3 rounded-xl active:scale-[0.98] transition-transform"
            >
              {t('video.goBack')}
            </button>
          </div>
        </div>
      )}

      {/* Results View */}
      {result && (
        <div className="flex-1 flex flex-col bg-white animate-slideUp overflow-hidden">
          <div className="px-5 pt-14 pb-4 bg-white border-b border-apple-gray-100 flex items-center justify-between safe-area-top">
            <div>
              <h2 className="text-xl font-bold text-apple-gray-900">{t('scan.analysisComplete')}</h2>
              <p className="text-xs text-apple-gray-500 mt-0.5">{t('scan.scanResults')}</p>
            </div>
            <button
              onClick={() => setResult(null)}
              className="w-10 h-10 bg-apple-gray-100 rounded-full flex items-center justify-center text-apple-gray-500 hover:bg-apple-gray-200 transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {savedNotification && (
            <div className="mx-5 mt-4 p-3 bg-apple-green/10 rounded-xl flex items-center gap-2 animate-fadeIn">
              <Check size={18} className="text-apple-green" />
              <span className="text-sm font-medium text-apple-green">{t('scan.savedToHistory')}</span>
            </div>
          )}

          <div className="flex-1 overflow-y-auto hide-scrollbar">
            <div className="p-5">
              <div className="bg-apple-gray-50 rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles size={16} className="text-apple-blue" />
                  <span className="text-xs font-semibold text-apple-blue uppercase tracking-wide">{t('scan.aiInsights')}</span>
                </div>
                <MarkdownRenderer content={result} />
              </div>
            </div>
          </div>

          <div className="p-5 border-t border-apple-gray-100 bg-white safe-area-bottom">
            <button
              onClick={startCamera}
              className="w-full bg-apple-gray-900 text-white font-semibold py-4 rounded-2xl flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              <RotateCcw size={20} />
              {t('scan.scanAgain')}
            </button>
            <p className="text-center text-[10px] text-apple-gray-400 mt-3 uppercase tracking-wide">
              {t('scan.educationalPurposes')}
            </p>
          </div>
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

export default InteractiveMode;
