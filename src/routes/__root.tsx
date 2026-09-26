import {
  createRootRoute,
  HeadContent,
  Link,
  Outlet,
  Scripts,
} from "@tanstack/react-router";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { GalleryModalHost } from "@/components/GalleryModalHost";
import { LanguageProvider, readLanguage } from "@/lib/language-context";
import appCss from "../styles.css?url";

// Fonts used above the fold. Preloading them lets the first paint use the real
// fonts, so the hero text does not jump when the fonts swap in.
const PRELOAD_FONTS = Object.values(
  import.meta.glob(
    [
      "/node_modules/@fontsource/instrument-serif/files/instrument-serif-latin{,-ext}-400-{normal,italic}.woff2",
      "/node_modules/@fontsource-variable/geist/files/geist-latin{,-ext}-wght-normal.woff2",
    ],
    { eager: true, query: "?url", import: "default" },
  ),
) as string[];

type RootSearch = {
  /** Gallery item shown in the quick-view modal (the URL is masked as /gallery/$id). */
  item?: number;
};

export const Route = createRootRoute({
  validateSearch: (search: Record<string, unknown>): RootSearch => {
    const item = Number(search.item);
    return Number.isInteger(item) && item > 0 ? { item } : {};
  },
  beforeLoad: () => ({ language: readLanguage() }),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Zlatarna Popović" },
      {
        name: "description",
        content: "Timeless jewelry crafted with precision and passion.",
      },
      { name: "theme-color", content: "#f3eee5" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico" },
      { rel: "preconnect", href: "https://images.unsplash.com" },
      ...PRELOAD_FONTS.map((href) => ({
        rel: "preload",
        href,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous" as const,
      })),
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFound,
});

function RootShell({ children }: { children: ReactNode }) {
  const { language } = Route.useRouteContext();
  return (
    <html lang={language} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { language } = Route.useRouteContext();
  return (
    <LanguageProvider initialLanguage={language}>
      {/* Springs and slides become fades when the user asks for reduced motion. */}
      <MotionConfig reducedMotion="user">
        <Outlet />
        <GalleryModalHost />
      </MotionConfig>
      <Toaster
        position="top-center"
        richColors
        toastOptions={{ style: { fontFamily: "var(--font-geist-sans)" } }}
      />
    </LanguageProvider>
  );
}

function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-cream px-5 text-center text-ink">
      <span className="eyebrow text-stone">404</span>
      <h1 className="font-serif text-[4rem] leading-none md:text-[6rem]">
        Nije <i className="text-forest">pronađeno</i>
      </h1>
      <Link
        to="/"
        className="press rounded-full bg-ink px-7 py-4 text-sm text-cream"
      >
        Početna
      </Link>
    </main>
  );
}
