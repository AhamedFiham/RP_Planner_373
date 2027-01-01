'use client';
import useDietDetection from './useDietDetection';
import { analyzeMealGuidance } from '@/features/diet/lib/api';
export default function useDietMealGuidance(currentGlucose, glucoseUnit) {
  return useDietDetection((file, options) => analyzeMealGuidance(file, {...options, currentGlucose, glucoseUnit}));
}
