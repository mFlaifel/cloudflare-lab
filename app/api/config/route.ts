import {lab,json} from '../../../lib/env';
export const dynamic = 'force-dynamic';
export function GET(){return json({publishableKey:lab.CLERK_PUBLISHABLE_KEY || ''});}
