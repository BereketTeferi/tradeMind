// =============================================================================
// TradeMind — Edge-safe NextAuth configuration
// =============================================================================
// This file MUST stay free of Node-only APIs (Prisma, bcrypt, fs, etc.) so it
// can be imported by middleware.ts which runs on the Edge Runtime.
// The full Node.js config (with bcrypt + Prisma adapter logic) lives in
// `auth.ts` which extends this config.
// =============================================================================

import type { NextAuthConfig } from 'next-auth';

export const authConfig: NextAuthConfig = {
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  trustHost: true,
  // Providers are added in the Node-side auth.ts (where bcrypt lives).
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = request.nextUrl;

      const publicRoutes = ['/', '/login', '/register', '/pricing'];
      const isPublic =
        publicRoutes.includes(pathname) ||
        pathname.startsWith('/api/auth') ||
        pathname.startsWith('/api/register') ||
        pathname.startsWith('/_next');

      if (isPublic) return true;
      return isLoggedIn;
    },
  },
};
