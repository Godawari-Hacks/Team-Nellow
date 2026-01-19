
import React, { useState } from 'react';
import { UserProfile } from '../types';
import { saveProfile } from '../db';
import { ArrowRight, ArrowLeft, Check, Sparkles } from 'lucide-react';
import { useLanguage } from '../LanguageContext';

interface OnboardingProps {
  onComplete: (profile: UserProfile) => void;
}

const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const { t } = useLanguage();
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({
    name: '',
    age: 18,
    weight: 60,
    gender: '',
    location: '',
    avgSleep: 7,
    avgWater: 2,
    activityLevel: 'medium' as 'low' | 'medium' | 'high'
  });

  const nextStep = () => setStep(s => s + 1);
  const prevStep = () => setStep(s => s - 1);

  const handleSubmit = async () => {
    const profile: UserProfile = {
      name: formData.name || 'Friend',
      age: formData.age,
      weight: formData.weight,
      gender: formData.gender || 'Not specified',
      location: formData.location || 'Not specified',
      onboarded: true,
      habits: {
        avgSleep: formData.avgSleep,
        avgWater: formData.avgWater,
        activityLevel: formData.activityLevel
      }
    };
    await saveProfile(profile);
    onComplete(profile);
  };

  const canProceed = () => {
    if (step === 1) return formData.name.trim().length > 0;
    return true;
  };

  const steps = [
    // Welcome Screen
    {
      title: '',
      content: (
        <div className="flex flex-col items-center justify-center text-center px-8 animate-fadeIn">
          <div className="w-24 h-24 bg-apple-gray-900 rounded-[28px] flex items-center justify-center mb-8 shadow-apple-lg">
            <span className="text-white font-bold text-4xl">SS</span>
          </div>
          <h1 className="text-3xl font-bold text-apple-gray-900 mb-3 tracking-tight">
            {t('onboarding.welcome')} {t('common.appName')}
          </h1>
          <p className="text-apple-gray-500 text-base leading-relaxed max-w-xs">
            {t('onboarding.tagline')}
          </p>
        </div>
      )
    },
    // Name
    {
      title: t('onboarding.whatsYourName'),
      subtitle: "",
      content: (
        <div className="space-y-6 animate-fadeIn">
          <input
            type="text"
            className="w-full text-2xl font-semibold bg-transparent border-b-2 border-apple-gray-200 focus:border-apple-blue py-3 outline-none text-apple-gray-900 transition-colors placeholder:text-apple-gray-300"
            placeholder={t('onboarding.enterName')}
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            autoFocus
          />
        </div>
      )
    },
    // Basic Info
    {
      title: t('onboarding.howOld'),
      subtitle: "",
      content: (
        <div className="space-y-6 animate-fadeIn">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-apple-gray-500 uppercase tracking-wide">{t('onboarding.enterAge')}</label>
              <div className="relative">
                <input
                  type="number"
                  className="w-full p-4 bg-apple-gray-50 rounded-2xl border-none outline-none font-semibold text-apple-gray-900 text-lg focus:ring-2 focus:ring-apple-blue/20 transition-all"
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: parseInt(e.target.value) || 18 })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-apple-gray-500 uppercase tracking-wide">{t('onboarding.yourWeight')}</label>
              <div className="relative">
                <input
                  type="number"
                  className="w-full p-4 bg-apple-gray-50 rounded-2xl border-none outline-none font-semibold text-apple-gray-900 text-lg focus:ring-2 focus:ring-apple-blue/20 transition-all"
                  value={formData.weight}
                  onChange={(e) => setFormData({ ...formData, weight: parseInt(e.target.value) || 60 })}
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-apple-gray-400 text-sm">kg</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-apple-gray-500 uppercase tracking-wide">{t('onboarding.gender')}</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'Male', label: t('onboarding.male') },
                { value: 'Female', label: t('onboarding.female') },
                { value: 'Other', label: t('onboarding.other') }
              ].map(g => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, gender: formData.gender === g.value ? '' : g.value })}
                  className={`p-3 rounded-xl font-medium text-sm transition-all ${
                    formData.gender === g.value
                      ? 'bg-apple-gray-900 text-white shadow-apple'
                      : 'bg-apple-gray-50 text-apple-gray-600 hover:bg-apple-gray-100'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )
    },
    // Habits
    {
      title: t('onboarding.sleepHours'),
      subtitle: "",
      content: (
        <div className="space-y-8 animate-fadeIn">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <label className="text-sm font-medium text-apple-gray-700">{t('metrics.sleep')}</label>
              <span className="text-lg font-bold text-apple-blue">{formData.avgSleep} {t('units.hours')}</span>
            </div>
            <input
              type="range"
              min="4"
              max="12"
              className="w-full h-2 bg-apple-gray-100 rounded-full appearance-none cursor-pointer accent-apple-blue"
              value={formData.avgSleep}
              onChange={(e) => setFormData({ ...formData, avgSleep: parseInt(e.target.value) })}
            />
            <div className="flex justify-between text-xs text-apple-gray-400">
              <span>4{t('units.hours')}</span>
              <span>12{t('units.hours')}</span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <label className="text-sm font-medium text-apple-gray-700">{t('onboarding.waterIntake')}</label>
              <span className="text-lg font-bold text-apple-blue">{formData.avgWater}{t('units.liters')}</span>
            </div>
            <input
              type="range"
              min="1"
              max="5"
              step="0.5"
              className="w-full h-2 bg-apple-gray-100 rounded-full appearance-none cursor-pointer accent-apple-blue"
              value={formData.avgWater}
              onChange={(e) => setFormData({ ...formData, avgWater: parseFloat(e.target.value) })}
            />
            <div className="flex justify-between text-xs text-apple-gray-400">
              <span>1{t('units.liters')}</span>
              <span>5{t('units.liters')}</span>
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-medium text-apple-gray-700">{t('onboarding.activityLevel')}</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'low', label: t('onboarding.low') },
                { value: 'medium', label: t('onboarding.medium') },
                { value: 'high', label: t('onboarding.high') }
              ].map(level => (
                <button
                  key={level.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, activityLevel: level.value as 'low' | 'medium' | 'high' })}
                  className={`p-3 rounded-xl text-center transition-all ${
                    formData.activityLevel === level.value
                      ? 'bg-apple-gray-900 text-white shadow-apple'
                      : 'bg-apple-gray-50 text-apple-gray-600 hover:bg-apple-gray-100'
                  }`}
                >
                  <div className="font-semibold text-sm">{level.label}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )
    },
    // Ready
    {
      title: "",
      subtitle: "",
      content: (
        <div className="flex flex-col items-center justify-center text-center animate-fadeIn">
          <div className="w-20 h-20 bg-apple-green/10 rounded-full flex items-center justify-center mb-6">
            <Sparkles size={36} className="text-apple-green" />
          </div>
          <h2 className="text-xl font-bold text-apple-gray-900 mb-2">
            {t('greetings.morning')}, {formData.name || 'Friend'}!
          </h2>
          <p className="text-apple-gray-500 text-base leading-relaxed max-w-xs">
            {t('onboarding.tagline')}
          </p>
        </div>
      )
    }
  ];

  const currentStep = steps[step];
  const isFirstStep = step === 0;
  const isLastStep = step === steps.length - 1;

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Progress Bar */}
      {step > 0 && !isLastStep && (
        <div className="px-6 pt-16 pb-2">
          <div className="flex gap-1.5">
            {steps.slice(1, -1).map((_, i) => (
              <div
                key={i}
                className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                  i < step ? 'bg-apple-gray-900' : 'bg-apple-gray-100'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Content */}
      <div className={`flex-1 flex flex-col ${isFirstStep || isLastStep ? 'justify-center' : 'pt-8'} px-6 overflow-y-auto hide-scrollbar`}>
        {currentStep.title && (
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-apple-gray-900 tracking-tight mb-1">
              {currentStep.title}
            </h1>
            {currentStep.subtitle && (
              <p className="text-apple-gray-500 text-sm">{currentStep.subtitle}</p>
            )}
          </div>
        )}
        {currentStep.content}
      </div>

      {/* Navigation */}
      <div className="px-6 pb-10 pt-6 safe-area-bottom">
        <div className="flex gap-3">
          {step > 0 && !isLastStep && (
            <button
              type="button"
              onClick={prevStep}
              className="w-14 h-14 rounded-2xl bg-apple-gray-100 text-apple-gray-600 flex items-center justify-center hover:bg-apple-gray-200 transition-colors"
            >
              <ArrowLeft size={22} />
            </button>
          )}
          <button
            type="button"
            onClick={isLastStep ? handleSubmit : nextStep}
            disabled={!canProceed()}
            className={`flex-1 h-14 rounded-2xl font-semibold text-base flex items-center justify-center gap-2 transition-all ${
              canProceed()
                ? 'bg-apple-gray-900 text-white hover:bg-apple-gray-800 active:scale-[0.98]'
                : 'bg-apple-gray-100 text-apple-gray-400 cursor-not-allowed'
            }`}
          >
            {isFirstStep ? (
              <>{t('onboarding.getStarted')}</>
            ) : isLastStep ? (
              <>{t('onboarding.finish')} <Check size={20} /></>
            ) : (
              <>{t('onboarding.continue')} <ArrowRight size={20} /></>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Onboarding;
