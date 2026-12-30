import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/auth/signin",
    error: "/auth/signin",
  },
});

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - auth (login, register)
     * - privacy, robots.txt, sitemap.xml (public identity & crawler pages)
     * - api/auth (NextAuth API, register API)
     * - api/snooker (Hardware device telemetry sync)
     * - _next/static, _next/image, favicon.ico, and static public images
     */
    "/((?!auth|privacy|robots\\.txt|sitemap\\.xml|api/auth|api/snooker|_next/static|_next/image|favicon.ico|logo.png|snooka-logo.png|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)",
  ],
};
