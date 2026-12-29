export { proxy } from "@mustafaaldhaifi/auth-server/proxy";

export const config = {
  matcher: [
    "/api/:path*",
    "/((?!api(?:/|$)|_next(?:/|$)|.*\\.[^/]+$).*)",
  ],
};
