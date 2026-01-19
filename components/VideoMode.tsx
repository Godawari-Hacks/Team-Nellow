
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { getTimeOfDay } from '../gemini';
import { saveVideoChat, getRecentActivities, getScans, getMetrics, getRecentVideoChats } from '../db';
import { UserProfile, UserActivity, VideoChat, VideoChatMessage, InteractiveScan, HealthMetric } from '../types';
import { speakText, stopSpeech } from '../speechService';
import { generateChatSummary } from '../summaryService';
import { useLanguage } from '../LanguageContext';
import { Mic, Square, Volume2, Sparkles, X, SwitchCamera, AlertCircle, ArrowLeft, MessageCircle, CheckCircle } from 'lucide-react';

interface VideoModeProps {
  onBack?: () => void;
  user?: UserProfile | null;
  language: 'en' | 'ne';
  onModeChange?: (mode: 'photo' | 'video') => void;
}

interface ConversationTurn {
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
}

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

const VideoMode: React.FC<VideoModeProps> = ({ onBack, user, language, onModeChange }) => {
  const { t } = useLanguage();
  // Conversation state
  const [isActive, setIsActive] = useState(false);  // Is conversation session active
  const [isListening, setIsListening] = useState(false);  // Is currently listening for speech
  const [isProcessing, setIsProcessing] = useState(false);  // Is AI processing
  const [isSpeaking, setIsSpeaking] = useState(false);  // Is TTS speaking

  // Display state
  const [currentTranscript, setCurrentTranscript] = useState('');  // What user is saying
  const [aiSubtitle, setAiSubtitle] = useState('');  // AI response subtitle
  const [conversationHistory, setConversationHistory] = useState<ConversationTurn[]>([]);

  // Camera state
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [capturedImages, setCapturedImages] = useState<string[]>([]);

  // Error state
  const [error, setError] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(true);

  // Activity context
  const [recentActivities, setRecentActivities] = useState<UserActivity[]>([]);
  const [recentScans, setRecentScans] = useState<InteractiveScan[]>([]);
  const [healthMetrics, setHealthMetrics] = useState<HealthMetric[]>([]);
  const [pastVideoSummaries, setPastVideoSummaries] = useState<string[]>([]);

  // Summary state
  const [showSummary, setShowSummary] = useState(false);
  const [conversationSummary, setConversationSummary] = useState('');

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<any>(null);
  const sessionIdRef = useRef<string>('');
  const sessionStartRef = useRef<number>(0);
  const listenTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isActiveRef = useRef(false);  // Ref to track active state in callbacks
  const isProcessingRef = useRef(false);

  // Load context data on mount
  useEffect(() => {
    const loadContextData = async () => {
      const [activities, scans, metrics, videoChats] = await Promise.all([
        getRecentActivities(10),
        getScans(),
        getMetrics(),
        getRecentVideoChats(3)
      ]);
      setRecentActivities(activities);
      setRecentScans(scans.sort((a, b) => b.timestamp - a.timestamp).slice(0, 5));
      setHealthMetrics(metrics.slice(-7)); // Last 7 days
      setPastVideoSummaries(videoChats.map(c => c.summary).filter(s => s));
    };
    loadContextData();
  }, []);

  // Check speech support
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
    }
  }, []);

  // Initialize camera
  useEffect(() => {
    startCamera();
    return () => stopEverything();
  }, []);

  // Restart recognition when language changes during active conversation
  useEffect(() => {
    if (isActive && isListening) {
      stopListening();
      // Small delay before restarting with new language
      setTimeout(() => {
        if (isActiveRef.current && !isProcessingRef.current) {
          startListening();
        }
      }, 100);
    }
  }, [language]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
      }
    } catch (err: any) {
      console.error('Camera error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError('Camera and microphone access was denied. Please enable them in your browser settings to use this feature.');
      } else {
        setError('Could not access camera or microphone. Please check your device and try again.');
      }
    }  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const flipCamera = async () => {
    if (isActive) return; // Don't flip during active conversation

    const newFacingMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(newFacingMode);
    stopCamera();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: newFacingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
      }
    } catch (err: any) {
      console.error('Failed to flip camera:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError('Camera and microphone access was denied. Please enable them in your browser settings to switch cameras.');
      } else {
        setError('Failed to flip camera. Please check your device and try again.');
      }
    }  };

  const captureImage = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return null;

    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL('image/jpeg', 0.6);
  }, []);

  const getApiKey = () => {
    return (import.meta as any).env?.VITE_API_KEY || '';
  };

  // Start the conversation session
  const startConversation = () => {
    sessionIdRef.current = `video-${Date.now()}`;
    sessionStartRef.current = Date.now();
    setIsActive(true);
    isActiveRef.current = true;
    setConversationHistory([]);
    setCapturedImages([]);
    setError(null);
    setAiSubtitle('');

    // Start listening immediately
    startListening();
  };

  // End the conversation session
  const endConversation = async () => {
    setIsActive(false);
    isActiveRef.current = false;
    stopListening();
    stopSpeaking();

    if (listenTimeoutRef.current) {
      clearTimeout(listenTimeoutRef.current);
    }

    // Save to IndexedDB if we have conversation
    if (conversationHistory.length > 0) {
      // Generate AI summary for storage
      const aiSummary = await generateChatSummary(conversationHistory.map(turn => ({
        role: turn.role,
        text: turn.text,
        timestamp: turn.timestamp
      })));

      const chat: VideoChat = {
        id: sessionIdRef.current,
        messages: conversationHistory.map(turn => ({
          role: turn.role,
          text: turn.text,
          timestamp: turn.timestamp
        })),
        startTime: sessionStartRef.current,
        endTime: Date.now(),
        language,
        imageCount: capturedImages.length,
        summary: aiSummary
      };

      await saveVideoChat(chat);

      // Show local summary for UI
      setConversationSummary(aiSummary || generateConversationSummary(conversationHistory));
      setShowSummary(true);
    }

    // Reset state
    setCurrentTranscript('');
    setAiSubtitle('');
  };

  // Generate a quick summary of the conversation
  const generateConversationSummary = (history: ConversationTurn[]): string => {
    const userMessages = history.filter(h => h.role === 'user').map(h => h.text);
    const assistantMessages = history.filter(h => h.role === 'assistant').map(h => h.text);

    const topics = userMessages.join(' ').slice(0, 100);
    const advice = assistantMessages.slice(-1)[0] || '';

    return `You discussed: ${topics}${topics.length >= 100 ? '...' : ''}\n\nLast advice: ${advice}`;
  };

  // Close summary and reset
  const closeSummary = () => {
    setShowSummary(false);
    setConversationSummary('');
    setConversationHistory([]);
    setCapturedImages([]);
  };

  // Start listening for speech
  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    // Capture an image when we start listening
    const image = captureImage();
    if (image) {
      setCapturedImages(prev => {
        const updated = [...prev, image];
        return updated.slice(-5); // Keep last 5 images
      });
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;  // Stop after user stops speaking
    recognition.interimResults = true;
    recognition.lang = language === 'ne' ? 'ne-NP' : 'en-US';

    let finalTranscript = '';

    recognition.onresult = (event: any) => {
      let interim = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript + ' ';
        } else {
          interim += result[0].transcript;
        }
      }

      setCurrentTranscript(finalTranscript + interim);
    };

    recognition.onend = () => {
      setIsListening(false);

      // If we got speech, process it
      if (finalTranscript.trim()) {
        processUserInput(finalTranscript.trim());
      } else if (isActiveRef.current) {
        // No speech detected, restart listening after short delay
        listenTimeoutRef.current = setTimeout(() => {
          if (isActiveRef.current && !isProcessingRef.current) {
            startListening();
          }
        }, 500);
      }
    };

    recognition.onerror = (event: any) => {
      console.error('Speech error:', event.error);
      setIsListening(false);

      if (event.error === 'no-speech' && isActiveRef.current) {
        // No speech, restart listening
        listenTimeoutRef.current = setTimeout(() => {
          if (isActiveRef.current && !isProcessingRef.current) {
            startListening();
          }
        }, 500);
      } else if (event.error === 'language-not-supported') {
        setError('Nepali speech recognition may not be supported on your browser. Please use Google Chrome for this feature.');
        // Stop the active session to show the error
        setIsActive(false);
        isActiveRef.current = false;
      }
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
      setIsListening(true);
      setCurrentTranscript('');
    } catch (err) {
      console.error('Recognition start error:', err);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  // Process user input and get AI response
  const processUserInput = async (userText: string) => {
    setIsProcessing(true);
    isProcessingRef.current = true;
    setCurrentTranscript('');

    // Add user message to history
    const userTurn: ConversationTurn = {
      role: 'user',
      text: userText,
      timestamp: Date.now()
    };
    setConversationHistory(prev => [...prev, userTurn]);

    try {
      const apiKey = getApiKey();
      if (!apiKey) throw new Error('API key not found');

      const currentTimeOfDay = getTimeOfDay();

      // Build comprehensive context
      let userContext = '';
      if (user) {
        userContext = `USER PROFILE:
- Name: ${user.name}, Age: ${user.age}
- Sleep: ${user.habits.avgSleep}h/day, Water: ${user.habits.avgWater}L/day
- Activity level: ${user.habits.activityLevel}
- Current time: ${currentTimeOfDay}`;
      }

      // Recent activities context
      let activityContext = '';
      if (recentActivities.length > 0) {
        const activityList = recentActivities.slice(0, 5).map(a => {
          const daysAgo = Math.floor((Date.now() - a.timestamp) / 86400000);
          const when = daysAgo === 0 ? 'Today' : daysAgo === 1 ? 'Yesterday' : `${daysAgo}d ago`;
          return `${when}: ${a.activity} in ${a.location}`;
        }).join(', ');
        activityContext = `\n\nRECENT USER ACTIVITIES: ${activityList}`;
      }

      // Recent scans context (health observations)
      let scanContext = '';
      if (recentScans.length > 0) {
        const scanList = recentScans.slice(0, 3).map(s => s.summary || 'Environment scan').join(', ');
        scanContext = `\n\nRECENT SCANS: ${scanList}`;
      }

      // Health metrics context
      let healthContext = '';
      if (healthMetrics.length > 0) {
        const avgSleep = healthMetrics.reduce((sum, m) => sum + m.sleep, 0) / healthMetrics.length;
        const avgWater = healthMetrics.reduce((sum, m) => sum + m.water, 0) / healthMetrics.length;
        healthContext = `\n\nHEALTH TRENDS (last ${healthMetrics.length} days): Avg sleep ${avgSleep.toFixed(1)}h, Avg water ${avgWater.toFixed(1)}L`;
      }

      // Build conversation context (last 6 turns for better context)
      const recentTurns = [...conversationHistory, userTurn].slice(-6);
      const conversationContext = recentTurns
        .map(t => `${t.role === 'user' ? 'User' : 'Assistant'}: ${t.text}`)
        .join('\n');

      const langInstruction = language === 'ne'
        ? `IMPORTANT: You MUST respond ONLY in Nepali (नेपाली). Use Devanagari script. Do NOT use English at all. Example: "नमस्ते, म साथी हुँ।"`
        : `Respond in English.`;

      const imageContext = capturedImages.length > 0
        ? `\n\nYou are seeing ${capturedImages.length} image(s) from this conversation showing what the user is doing/looking at.`
        : '';

      const pastSummariesContext = pastVideoSummaries.length > 0
        ? `\n\nSUMMARIES OF PAST VIDEO CONVERSATIONS (most recent first):
- ${pastVideoSummaries.join('\n- ')}`
        : '';

      const systemPrompt = `You are Swasthya Sathi (साथी), a friendly health assistant in a live video conversation.
${userContext}${activityContext}${scanContext}${healthContext}${imageContext}${pastSummariesContext}

CRITICAL RULES:
- ${langInstruction}
- NEVER reintroduce yourself or say "Hi I'm Swasthya Sathi" - just respond naturally like a friend
- Keep responses SHORT to MEDIUM (1-2 sentences, max 3 if important)
- Be direct and conversational - no filler phrases
- Use the context above to give PERSONALIZED advice
- If user is about to do something unhealthy based on their history, WARN them kindly
- NO markdown, bullet points, or formatting - plain conversational text only
- Look at ALL the images to understand what the user is doing/showing you

CONVERSATION SO FAR:
${conversationContext}`;

      // Build message with all captured images for full context
      const userContent: any[] = [
        { type: 'text', text: userText }
      ];

      // Add all captured images (up to 5) so AI has full visual context
      if (capturedImages.length > 0) {
        capturedImages.forEach((img, idx) => {
          userContent.push({
            type: 'image_url',
            image_url: { url: img }
          });
        });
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
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userContent }
          ],
          temperature: 0.7,
          max_tokens: 150
        })
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      const aiText = data.choices[0]?.message?.content || 'Sorry, I could not understand that.';

      // Add AI response to history
      const aiTurn: ConversationTurn = {
        role: 'assistant',
        text: aiText,
        timestamp: Date.now()
      };
      setConversationHistory(prev => [...prev, aiTurn]);

      // Speak the response (subtitle shown during speech only)
      await speakResponse(aiText);

    } catch (err) {
      console.error('AI error:', err);
      const errorText = language === 'ne'
        ? 'माफ गर्नुहोस्, मैले बुझिनँ। फेरि भन्नुहोस्?'
        : 'Sorry, I had trouble understanding. Could you repeat that?';
      await speakResponse(errorText);
    } finally {
      setIsProcessing(false);
      isProcessingRef.current = false;
    }
  };

  // Speak AI response using TTS (Gemini for English, Web Speech for Nepali)
  const speakResponse = async (text: string): Promise<void> => {
    // Show subtitle when speech starts
    setAiSubtitle(text);
    setIsSpeaking(true);

    try {
      await speakText(
        text,
        language,
        undefined,
        undefined
      );
    } catch (error) {
      console.error('TTS error:', error);
    } finally {
      // Clear subtitle and speaking state when done
      setAiSubtitle('');
      setIsSpeaking(false);

      // Wait 1.5 seconds then start listening again
      if (isActiveRef.current) {
        listenTimeoutRef.current = setTimeout(() => {
          if (isActiveRef.current && !isProcessingRef.current) {
            startListening();
          }
        }, 1500);
      }
    }
  };

  const stopSpeaking = () => {
    stopSpeech();
    setIsSpeaking(false);
  };

  const stopEverything = () => {
    stopCamera();
    stopListening();
    stopSpeaking();
    if (listenTimeoutRef.current) {
      clearTimeout(listenTimeoutRef.current);
    }
  };

  // Get status text
  const getStatusText = () => {
    if (isProcessing) return t('video.thinking');
    if (isSpeaking) return t('video.speaking');
    if (isListening) return t('video.listening');
    return t('video.ready');
  };

  const getStatusColor = () => {
    if (isProcessing) return 'bg-apple-blue';
    if (isSpeaking) return 'bg-apple-green';
    if (isListening) return 'bg-apple-red';
    return 'bg-apple-gray-500';
  };

  if (!speechSupported) {
    return (
      <div className="h-full flex flex-col bg-apple-gray-900 items-center justify-center p-8">
        <AlertCircle size={48} className="text-apple-orange mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Error</h2>
        <p className="text-white/60 text-center mb-6">
          {error}        </p>
        <button
          onClick={onBack}
          className="bg-white text-apple-gray-900 font-semibold py-3 px-8 rounded-xl"
        >
          {t('video.goBack')}
        </button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-apple-gray-900 overflow-hidden">
      <div className="flex-1 relative">
        {/* Camera feed */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
        />

        {/* Back button */}
        {onBack && !isActive && (
          <div className="absolute top-0 left-0 p-5 pt-14 safe-area-top z-10">
            <button
              onClick={() => {
                stopEverything();
                onBack();
              }}
              className="flex items-center gap-2 text-white/80 hover:text-white transition-colors"
            >
              <ArrowLeft size={20} />
              <span className="text-sm font-medium">{t('common.back')}</span>
            </button>
          </div>
        )}

        {/* Status indicator when active */}
        {isActive && (
          <div className="absolute top-6 left-1/2 -translate-x-1/2 safe-area-top z-10">
            <div className={`${getStatusColor()} backdrop-blur-md px-4 py-2 rounded-full flex items-center gap-2`}>
              <div className="w-2.5 h-2.5 bg-white rounded-full animate-pulse" />
              <span className="text-white text-sm font-medium">{getStatusText()}</span>
            </div>
          </div>
        )}

        {/* Conversation counter */}
        {isActive && conversationHistory.length > 0 && (
          <div className="absolute top-6 right-6 safe-area-top z-10">
            <div className="bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-full flex items-center gap-1.5">
              <MessageCircle size={14} className="text-white/70" />
              <span className="text-white text-xs">{conversationHistory.length}</span>
            </div>
          </div>
        )}

        {/* User transcript (what they're saying) */}
        {isActive && currentTranscript && (
          <div className="absolute top-20 left-4 right-4 safe-area-top z-10">
            <div className="bg-white/90 backdrop-blur-md p-3 rounded-2xl">
              <p className="text-apple-gray-900 text-sm">
                <span className="text-apple-gray-500 text-xs mr-2">You:</span>
                {currentTranscript}
              </p>
            </div>
          </div>
        )}

        {/* Summary view after conversation ends */}
        {showSummary && (
          <div className="absolute inset-0 bg-black/95 flex flex-col z-30 animate-fadeIn">
            <div className="flex-1 flex flex-col items-center justify-center p-8">
              <div className="w-16 h-16 bg-apple-green/20 rounded-full flex items-center justify-center mb-6">
                <CheckCircle size={32} className="text-apple-green" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">{t('video.conversationSaved')}</h2>
              <p className="text-white/60 text-sm text-center mb-6">
                {conversationHistory.length} {t('video.messagesExchanged')}
              </p>

              <div className="w-full max-w-sm bg-white/10 backdrop-blur-md rounded-2xl p-4 mb-8">
                <p className="text-white/80 text-sm leading-relaxed whitespace-pre-line">
                  {conversationSummary}
                </p>
              </div>

              <button
                onClick={closeSummary}
                className="w-full max-w-xs bg-white text-apple-gray-900 font-semibold py-4 rounded-2xl"
              >
                {t('common.done')}
              </button>
            </div>
          </div>
        )}

        {/* Generic Error Overlay */}
        {error && (
          <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center p-8 z-40 animate-fadeIn">
            <AlertCircle size={48} className="text-apple-orange mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">An Error Occurred</h2>
            <p className="text-white/60 text-center mb-6 max-w-sm">
              {error}
            </p>
            <button
              onClick={() => setError(null)}
              className="w-full max-w-xs bg-white text-apple-gray-900 font-semibold py-4 rounded-2xl"
            >
              OK
            </button>
          </div>
        )}

        {/* AI Subtitle at bottom */}
        {aiSubtitle && (
          <div className="absolute bottom-40 left-4 right-4 z-10">
            <div className="bg-black/80 backdrop-blur-md p-4 rounded-2xl">
              <div className="flex items-start gap-2">
                {isSpeaking && (
                  <Volume2 size={18} className="text-apple-green mt-0.5 flex-shrink-0 animate-pulse" />
                )}
                <p className="text-white text-base leading-relaxed">{aiSubtitle}</p>
              </div>
            </div>
          </div>
        )}

        {/* Bottom controls */}
        <div className="absolute bottom-0 left-0 right-0 pb-6 pt-6 px-8 bg-gradient-to-t from-black/80 to-transparent safe-area-bottom z-10">
          {/* Mode Selector */}
          {!isActive && onModeChange && (
            <div className="flex items-center justify-center mb-6">
              <div className="bg-black/30 backdrop-blur-md rounded-full p-1 flex items-center">
                <button
                  onClick={() => onModeChange('photo')}
                  className="px-5 py-2 rounded-full text-sm font-semibold text-white/70 hover:text-white transition-all"
                >
                  {t('scan.photo')}
                </button>
                <button
                  className="px-5 py-2 rounded-full text-sm font-semibold bg-white text-black transition-all"
                >
                  {t('scan.video')}
                </button>
              </div>
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center justify-center gap-8">
            {!isActive ? (
              <>
                <button
                  onClick={() => {
                    stopEverything();
                    if (onBack) onBack();
                  }}
                  className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white"
                >
                  <X size={24} />
                </button>

                <button
                  onClick={startConversation}
                  className="w-20 h-20 bg-apple-red rounded-full flex items-center justify-center shadow-apple-lg active:scale-95 transition-transform"
                >
                  <Mic size={32} className="text-white" />
                </button>

                <button
                  onClick={flipCamera}
                  className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white"
                >
                  <SwitchCamera size={22} />
                </button>
              </>
            ) : (
              <>
                <div className="w-12" /> {/* Spacer */}

                <button
                  onClick={endConversation}
                  className="w-20 h-20 bg-apple-red rounded-full flex items-center justify-center shadow-apple-lg active:scale-95 transition-transform"
                >
                  <Square size={28} className="text-white" fill="white" />
                </button>

                <div className="w-12" /> {/* Spacer */}
              </>
            )}
          </div>

          <p className="text-center text-white/50 text-xs mt-4">
            {isActive
              ? t('video.tapSquareToEnd')
              : t('video.tapMicToStart')}
          </p>
        </div>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

export default VideoMode;
