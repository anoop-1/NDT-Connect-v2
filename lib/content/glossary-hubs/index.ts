import type { GlossaryHub } from './types';
import { ALL_GLOSSARY_HUBS } from './all';
export const GLOSSARY_HUBS: GlossaryHub[] = ALL_GLOSSARY_HUBS;
export const getGlossaryHub = (slug: string) => GLOSSARY_HUBS.find((g) => g.slug === slug);
export type { GlossaryHub } from './types';
