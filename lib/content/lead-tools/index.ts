export * from './types';
export { LEAD_TOOLS } from './data';
import { LEAD_TOOLS } from './data';
export const getLeadTool = (slug: string) => LEAD_TOOLS.find((t) => t.slug === slug);
