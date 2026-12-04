import { createClerkClient } from '@clerk/backend';
import { lab } from './env';
export async function userId(request: Request): Promise<string | null> {
  const {CLERK_SECRET_KEY: secretKey, CLERK_PUBLISHABLE_KEY: publishableKey, CLERK_ALLOWED_ORIGINS: origins} = lab;
  if (!secretKey || !publishableKey || !origins || !request.headers.get('authorization')?.startsWith('Bearer ')) return null;
  const authorizedParties = origins.split(',').map(x => x.trim()).filter(Boolean);
  if (!authorizedParties.length || !authorizedParties.includes(new URL(request.url).origin)) return null;
  try {
    const clerk = createClerkClient({secretKey, publishableKey});
    const state = await clerk.authenticateRequest(request, {authorizedParties, acceptsToken: 'session_token'});
    if (!state.isAuthenticated) return null;
    const auth = state.toAuth();
    return auth.userId || null;
  } catch { return null; }
}
