import createMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";

// Next.js 16 renamed the `middleware` file convention to `proxy`. next-intl
// still calls its request handler factory `createMiddleware`.
const proxy = createMiddleware(routing);

export default proxy;

export const config = {
  matcher: ["/((?!api|_next|_vercel|apple-icon|.*\\..*).*)"],
};
