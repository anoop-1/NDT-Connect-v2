// Side-car rebuilds of thin main-app pages outside the city/training/blog/glossary families. Same shape as an
// Article plus `path`; slug = path without the first slash, '/' written as '--' (standards--aws-d1-1), and it is the
// file name. nginx routes only the listed paths; every other URL in the section stays on the main app.
import type { Article } from '../articles/types';
export type PageSection = 'standards' | 'services' | 'certifications' | 'industries';
export interface PageHub extends Article { path: string; section: PageSection }
