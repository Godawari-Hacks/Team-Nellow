
import React from 'react';
import {
  Home,
  Camera,
  BarChart3
} from 'lucide-react';
import { AppScreen } from './types';

export const NAV_ITEMS = [
  { label: 'Home', screen: AppScreen.DASHBOARD, icon: <Home size={24} strokeWidth={2} /> },
  { label: 'Scan', screen: AppScreen.INTERACTIVE_MODE, icon: <Camera size={26} strokeWidth={2} /> },
  { label: 'Insights', screen: AppScreen.HISTORY, icon: <BarChart3 size={24} strokeWidth={2} /> },
];

export const INITIAL_METRICS = []; // Removed dummy data

// Added MOCK_MYTHS for MisconceptionChecker
export const MOCK_MYTHS = [
  {
    category: "Nutrition",
    myth: "Drinking milk immediately after eating fish causes white spots on skin.",
    truth: "There is no scientific evidence to support this. Skin depigmentation like vitiligo is an autoimmune condition unrelated to diet combinations."
  },
  {
    category: "Fever",
    myth: "Starve a fever, feed a cold.",
    truth: "Both conditions require adequate nutrition and hydration. Fluids are especially important during a fever to prevent dehydration."
  },
  {
    category: "First Aid",
    myth: "Applying butter or toothpaste on a burn helps it heal.",
    truth: "These can trap heat and increase the risk of infection. Use cool running water and seek medical attention for severe burns."
  },
  {
    category: "Hygiene",
    myth: "If you drop food on the floor and pick it up within 5 seconds, it's safe to eat.",
    truth: "Bacteria can transfer to food instantaneously. It's safer to discard food that has touched unsanitized surfaces."
  }
];
