import type { CompareHub } from './types';
import { ALL_COMPARE_HUBS } from './all';
export const COMPARE_HUBS: CompareHub[] = ALL_COMPARE_HUBS;
export const getCompareHub = (slug: string) => COMPARE_HUBS.find(c => c.slug === slug);
export type { CompareHub } from './types';
