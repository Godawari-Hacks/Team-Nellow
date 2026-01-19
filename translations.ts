
export type Language = 'en' | 'ne';

export const translations = {
  // Common
  common: {
    appName: { en: 'Swasthya Sathi', ne: 'स्वास्थ्य साथी' },
    done: { en: 'Done', ne: 'सम्पन्न' },
    close: { en: 'Close', ne: 'बन्द गर्नुहोस्' },
    back: { en: 'Back', ne: 'पछाडि' },
    next: { en: 'Next', ne: 'अर्को' },
    save: { en: 'Save', ne: 'सेभ गर्नुहोस्' },
    cancel: { en: 'Cancel', ne: 'रद्द गर्नुहोस्' },
    loading: { en: 'Loading...', ne: 'लोड हुँदैछ...' },
    error: { en: 'Error', ne: 'त्रुटि' },
  },

  // Navigation
  nav: {
    home: { en: 'Home', ne: 'गृहपृष्ठ' },
    scan: { en: 'Scan', ne: 'स्क्यान' },
    insights: { en: 'Insights', ne: 'अन्तरदृष्टि' },
  },

  // Greetings
  greetings: {
    morning: { en: 'Good morning', ne: 'शुभ प्रभात' },
    afternoon: { en: 'Good afternoon', ne: 'शुभ दिन' },
    evening: { en: 'Good evening', ne: 'शुभ सन्ध्या' },
    healthCheck: { en: "Let's check on your health today", ne: 'आज तपाईंको स्वास्थ्य जाँच गरौं' },
  },

  // Health Status
  health: {
    excellent: { en: 'Excellent', ne: 'उत्कृष्ट' },
    good: { en: 'Good', ne: 'राम्रो' },
    fair: { en: 'Fair', ne: 'ठीकठाक' },
    needsAttention: { en: 'Needs Attention', ne: 'ध्यान चाहिन्छ' },
    healthScore: { en: 'Health Score', ne: 'स्वास्थ्य स्कोर' },
  },

  // Dashboard
  dashboard: {
    waterGoal: { en: 'Your water goal', ne: 'तपाईंको पानी लक्ष्य' },
    sleepGoal: { en: 'Your sleep goal', ne: 'तपाईंको निद्रा लक्ष्य' },
    activityLevel: { en: 'Activity level', ne: 'गतिविधि स्तर' },
    healthScans: { en: 'Health scans', ne: 'स्वास्थ्य स्क्यान' },
    videoChats: { en: 'Video chats', ne: 'भिडियो च्याट' },
    dailyTarget: { en: 'daily target', ne: 'दैनिक लक्ष्य' },
    perNight: { en: 'per night', ne: 'प्रति रात' },
    current: { en: 'current', ne: 'हालको' },
    completed: { en: 'completed', ne: 'सम्पन्न' },
    sessions: { en: 'sessions', ne: 'सत्रहरू' },
    todaysActions: { en: "Today's Actions", ne: 'आजको कार्यहरू' },
    priority: { en: 'Priority', ne: 'प्राथमिकता' },
    aiInsight: { en: 'AI Insight', ne: 'AI अन्तरदृष्टि' },
    currentState: { en: 'Current State', ne: 'हालको अवस्था' },
    suggestions: { en: 'Suggestions', ne: 'सुझावहरू' },
    recentActivity: { en: 'Recent Activity', ne: 'हालको गतिविधि' },
    noScansYet: { en: 'No scans yet', ne: 'अहिलेसम्म स्क्यान छैन' },
    useScanTab: { en: 'Use the Scan tab to analyze your surroundings', ne: 'आफ्नो वातावरण विश्लेषण गर्न स्क्यान ट्याब प्रयोग गर्नुहोस्' },
    startUsingApp: { en: 'Start using the app to get personalized health insights. Try a scan or video chat!', ne: 'व्यक्तिगत स्वास्थ्य अन्तरदृष्टि पाउन एप प्रयोग गर्न थाल्नुहोस्। स्क्यान वा भिडियो च्याट प्रयास गर्नुहोस्!' },
  },

  // Action Items
  actions: {
    drinkMoreWater: { en: 'Drink {amount}L more water today', ne: 'आज {amount}L थप पानी पिउनुहोस्' },
    getMoreSleep: { en: 'Try to get {hours}h more sleep', ne: '{hours} घण्टा थप सुत्न प्रयास गर्नुहोस्' },
    takeWalk: { en: 'Take a 15-minute walk today', ne: 'आज १५ मिनेट हिँड्नुहोस्' },
    firstScan: { en: 'Do your first health scan', ne: 'आफ्नो पहिलो स्वास्थ्य स्क्यान गर्नुहोस्' },
    keepItUp: { en: 'Keep up your healthy habits!', ne: 'आफ्नो स्वस्थ बानी जारी राख्नुहोस्!' },
  },

  // Insights/Trends
  insights: {
    title: { en: 'Insights', ne: 'अन्तरदृष्टि' },
    subtitle: { en: 'Your health trends and analytics', ne: 'तपाईंको स्वास्थ्य प्रवृत्ति र विश्लेषण' },
    todaysInsight: { en: "Today's Insight", ne: 'आजको अन्तरदृष्टि' },
    healthMetrics: { en: 'Health Metrics', ne: 'स्वास्थ्य मेट्रिक्स' },
    sleepPatterns: { en: 'Sleep Patterns', ne: 'निद्रा ढाँचा' },
    last7Days: { en: 'Last 7 days', ne: 'पछिल्लो ७ दिन' },
    activityPatterns: { en: 'Activity Patterns', ne: 'गतिविधि ढाँचा' },
    activityHistory: { en: 'Activity History', ne: 'गतिविधि इतिहास' },
    hygieneChecks: { en: 'Hygiene Checks', ne: 'सरसफाइ जाँच' },
    noTrackingData: { en: 'No tracking data yet', ne: 'अहिलेसम्म ट्र्याकिङ डाटा छैन' },
    noActivityYet: { en: 'No activity yet', ne: 'अहिलेसम्म गतिविधि छैन' },
    usePhotoVideo: { en: 'Use Photo or Video mode to start', ne: 'सुरु गर्न फोटो वा भिडियो मोड प्रयोग गर्नुहोस्' },
    unlockInsights: { en: 'Use the app more to unlock AI-powered insights about your health patterns.', ne: 'तपाईंको स्वास्थ्य ढाँचाको AI अन्तरदृष्टि अनलक गर्न एप थप प्रयोग गर्नुहोस्।' },
    keepGoing: { en: 'Keep Going!', ne: 'जारी राख्नुहोस्!' },
    weeklyGoal: { en: 'weekly goal', ne: 'साप्ताहिक लक्ष्य' },
    thisWeek: { en: 'this week', ne: 'यो हप्ता' },
  },

  // Scan/Interactive Mode
  scan: {
    photo: { en: 'Photo', ne: 'फोटो' },
    video: { en: 'Video', ne: 'भिडियो' },
    tapToScan: { en: 'Tap to scan your environment', ne: 'आफ्नो वातावरण स्क्यान गर्न ट्याप गर्नुहोस्' },
    analyzing: { en: 'Analyzing...', ne: 'विश्लेषण गर्दै...' },
    scanDetails: { en: 'Scan Details', ne: 'स्क्यान विवरण' },
    aiAnalysis: { en: 'AI Analysis', ne: 'AI विश्लेषण' },
    environmentScan: { en: 'Environment scan', ne: 'वातावरण स्क्यान' },
    healthScan: { en: 'Health Scan', ne: 'स्वास्थ्य स्क्यान' },
    scanEnvironment: { en: 'Scan Your Environment', ne: 'आफ्नो वातावरण स्क्यान गर्नुहोस्' },
    scanDescription: { en: 'Point your camera at your surroundings. Swasthya Sathi will analyze and provide health insights.', ne: 'आफ्नो वरपरमा क्यामेरा राख्नुहोस्। साथीले विश्लेषण गर्नेछ र स्वास्थ्य अन्तरदृष्टि प्रदान गर्नेछ।' },
    trackingActivities: { en: 'Tracking your recent activities for personalized insights', ne: 'व्यक्तिगत अन्तरदृष्टिको लागि तपाईंको हालको गतिविधिहरू ट्र्याक गर्दै' },
    startScanning: { en: 'Start Scanning', ne: 'स्क्यान सुरु गर्नुहोस्' },
    openCamera: { en: 'Open Camera', ne: 'क्यामेरा खोल्नुहोस्' },
    cameraDenied: { en: 'Camera access was denied. Please enable it in your browser settings.', ne: 'क्यामेरा पहुँच अस्वीकार गरियो। कृपया आफ्नो ब्राउजर सेटिङमा सक्षम गर्नुहोस्।' },
    pointSurroundings: { en: 'Point at your surroundings', ne: 'आफ्नो वरपरमा राख्नुहोस्' },
    analysisComplete: { en: 'Analysis Complete', ne: 'विश्लेषण सम्पन्न' },
    scanResults: { en: 'Your environment scan results', ne: 'तपाईंको वातावरण स्क्यान परिणामहरू' },
    savedToHistory: { en: 'Saved to your history', ne: 'तपाईंको इतिहासमा सेभ भयो' },
    aiInsights: { en: 'AI Insights', ne: 'AI अन्तरदृष्टि' },
    scanAgain: { en: 'Scan Again', ne: 'फेरि स्क्यान गर्नुहोस्' },
    educationalPurposes: { en: 'For educational purposes only', ne: 'शैक्षिक उद्देश्यको लागि मात्र' },
    somethingWrong: { en: 'Something went wrong', ne: 'केही गलत भयो' },
    tryAgain: { en: 'Try Again', ne: 'फेरि प्रयास गर्नुहोस्' },
    personalizingFor: { en: 'Personalizing insights for', ne: 'अन्तरदृष्टि व्यक्तिगत गर्दै' },
    examiningEnvironment: { en: 'Examining your environment', ne: 'तपाईंको वातावरण जाँच गर्दै' },
  },

  // Video Mode
  video: {
    listening: { en: 'Listening...', ne: 'सुन्दैछ...' },
    thinking: { en: 'Thinking...', ne: 'सोच्दैछ...' },
    speaking: { en: 'Speaking...', ne: 'बोल्दैछ...' },
    ready: { en: 'Ready', ne: 'तयार' },
    tapMicToStart: { en: 'Tap mic to start conversation', ne: 'कुराकानी सुरु गर्न माइक ट्याप गर्नुहोस्' },
    tapSquareToEnd: { en: 'Tap square to end conversation', ne: 'कुराकानी अन्त्य गर्न वर्ग ट्याप गर्नुहोस्' },
    conversationSaved: { en: 'Conversation Saved', ne: 'कुराकानी सेभ भयो' },
    messagesExchanged: { en: 'messages exchanged', ne: 'सन्देशहरू आदानप्रदान भयो' },
    notSupported: { en: 'Not Supported', ne: 'समर्थित छैन' },
    speechRequiresChrome: { en: 'Speech recognition requires Chrome or Edge browser.', ne: 'स्पिच रिकग्निसनको लागि Chrome वा Edge ब्राउजर चाहिन्छ।' },
    goBack: { en: 'Go Back', ne: 'पछाडि जानुहोस्' },
  },

  // Time
  time: {
    justNow: { en: 'Just now', ne: 'अहिले भर्खर' },
    minutesAgo: { en: '{n}m ago', ne: '{n} मिनेट अघि' },
    hoursAgo: { en: '{n}h ago', ne: '{n} घण्टा अघि' },
    daysAgo: { en: '{n}d ago', ne: '{n} दिन अघि' },
  },

  // Onboarding
  onboarding: {
    welcome: { en: 'Welcome to', ne: 'स्वागत छ' },
    tagline: { en: 'Your AI-powered health companion', ne: 'तपाईंको AI-संचालित स्वास्थ्य साथी' },
    getStarted: { en: 'Get Started', ne: 'सुरु गर्नुहोस्' },
    whatsYourName: { en: "What's your name?", ne: 'तपाईंको नाम के हो?' },
    enterName: { en: 'Enter your name', ne: 'आफ्नो नाम लेख्नुहोस्' },
    howOld: { en: 'How old are you?', ne: 'तपाईं कति वर्षको हुनुहुन्छ?' },
    enterAge: { en: 'Enter your age', ne: 'आफ्नो उमेर लेख्नुहोस्' },
    yourWeight: { en: 'Your weight (kg)', ne: 'तपाईंको तौल (kg)' },
    enterWeight: { en: 'Enter your weight', ne: 'आफ्नो तौल लेख्नुहोस्' },
    gender: { en: 'Gender', ne: 'लिङ्ग' },
    male: { en: 'Male', ne: 'पुरुष' },
    female: { en: 'Female', ne: 'महिला' },
    other: { en: 'Other', ne: 'अन्य' },
    location: { en: 'Location', ne: 'स्थान' },
    enterLocation: { en: 'City or region', ne: 'शहर वा क्षेत्र' },
    sleepHours: { en: 'Average sleep (hours)', ne: 'औसत निद्रा (घण्टा)' },
    waterIntake: { en: 'Daily water intake (L)', ne: 'दैनिक पानी सेवन (L)' },
    activityLevel: { en: 'Activity Level', ne: 'गतिविधि स्तर' },
    low: { en: 'Low', ne: 'कम' },
    medium: { en: 'Medium', ne: 'मध्यम' },
    high: { en: 'High', ne: 'उच्च' },
    continue: { en: 'Continue', ne: 'जारी राख्नुहोस्' },
    finish: { en: 'Finish Setup', ne: 'सेटअप सम्पन्न गर्नुहोस्' },
  },

  // Video Chat
  videoChat: {
    title: { en: 'Video Chat', ne: 'भिडियो च्याट' },
    messages: { en: 'messages', ne: 'सन्देशहरू' },
  },

  // Units
  units: {
    hours: { en: 'h', ne: 'घ' },
    liters: { en: 'L', ne: 'लि' },
    score: { en: 'score', ne: 'स्कोर' },
    scans: { en: 'scans', ne: 'स्क्यानहरू' },
    chats: { en: 'chats', ne: 'च्याटहरू' },
  },

  // Metrics
  metrics: {
    sleep: { en: 'Sleep', ne: 'निद्रा' },
    hydration: { en: 'Hydration', ne: 'हाइड्रेशन' },
    activity: { en: 'Activity', ne: 'गतिविधि' },
    hygiene: { en: 'Hygiene', ne: 'सरसफाइ' },
    engagement: { en: 'Engagement', ne: 'संलग्नता' },
    checkIns: { en: 'Check-ins', ne: 'चेक-इनहरू' },
  },
};

// Helper function to get translation
export const t = (key: string, lang: Language, replacements?: Record<string, string | number>): string => {
  const keys = key.split('.');
  let value: any = translations;

  for (const k of keys) {
    if (value[k] === undefined) {
      console.warn(`Translation key not found: ${key}`);
      return key;
    }
    value = value[k];
  }

  let result = value[lang] || value['en'] || key;

  // Handle replacements like {amount}, {hours}, etc.
  if (replacements) {
    for (const [placeholder, replacement] of Object.entries(replacements)) {
      result = result.replace(`{${placeholder}}`, String(replacement));
    }
  }

  return result;
};
