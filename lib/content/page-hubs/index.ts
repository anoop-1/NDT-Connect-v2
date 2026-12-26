import type { PageHub, PageSection } from './types';
import { ALL_PAGE_HUBS } from './all';
export const PAGE_HUBS: PageHub[] = ALL_PAGE_HUBS;
export const inSection = (s: PageSection) => PAGE_HUBS.filter((p) => p.section === s);
export const getPageHub = (path: string) => PAGE_HUBS.find((p) => p.path === path);
export type { PageHub, PageSection } from './types';
