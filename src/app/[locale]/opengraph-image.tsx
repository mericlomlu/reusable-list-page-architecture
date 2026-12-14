import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import {
  SOCIAL_IMAGE_ALT,
  SOCIAL_IMAGE_SIZE,
  SOCIAL_IMAGE_TYPE,
} from "@/lib/site-config";

export const alt = SOCIAL_IMAGE_ALT;
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = SOCIAL_IMAGE_TYPE;

// Datum tokens (light theme). Kept literal: ImageResponse can't read CSS variables.
const BACKGROUND = "#f6f7f9";
const FOREGROUND = "#0e1622";
const MUTED = "#525c6b";
const BORDER = "#d9dee5";
const PRIMARY = "#1f48c9";
const QUERY = "#0e1622";
const QUERY_FG = "#e6ebf2";
const QUERY_VALUE = "#a9bdff";
const QUERY_MUTED = "#8b96a7";
const QUERY_CHANGED = "#2b468f";

const FONT_DIR = join(process.cwd(), "src/assets/og");

async function loadFonts() {
  const file = (name: string) => readFile(join(FONT_DIR, name));
  const [sg600, sg600x, sg500, sg500x, jb400, jb400x, jb600, jb600x] =
    await Promise.all([
      file("space-grotesk-latin-600-normal.woff"),
      file("space-grotesk-latin-ext-600-normal.woff"),
      file("space-grotesk-latin-500-normal.woff"),
      file("space-grotesk-latin-ext-500-normal.woff"),
      file("jetbrains-mono-latin-400-normal.woff"),
      file("jetbrains-mono-latin-ext-400-normal.woff"),
      file("jetbrains-mono-latin-600-normal.woff"),
      file("jetbrains-mono-latin-ext-600-normal.woff"),
    ]);
  // latin and latin-ext are separate files. The "Ext" families are listed second
  // in every fontFamily below, so Turkish glyphs (ğ İ ş) fall through to them.
  return [
    { name: "Space Grotesk", data: sg600, weight: 600 as const },
    { name: "Space Grotesk Ext", data: sg600x, weight: 600 as const },
    { name: "Space Grotesk", data: sg500, weight: 500 as const },
    { name: "Space Grotesk Ext", data: sg500x, weight: 500 as const },
    { name: "JetBrains Mono", data: jb400, weight: 400 as const },
    { name: "JetBrains Mono Ext", data: jb400x, weight: 400 as const },
    { name: "JetBrains Mono", data: jb600, weight: 600 as const },
    { name: "JetBrains Mono Ext", data: jb600x, weight: 600 as const },
  ];
}

const PARAMS: [string, string, boolean][] = [
  ["status", "open", false],
  ["priority", "high", true],
  ["view", "table", false],
];

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata" });

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        boxSizing: "border-box",
        padding: "64px 72px",
        backgroundColor: BACKGROUND,
        color: FOREGROUND,
        fontFamily: "Space Grotesk, Space Grotesk Ext",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 5,
            width: 48,
            height: 48,
            padding: "0 11px",
            borderRadius: 10,
            backgroundColor: FOREGROUND,
          }}
        >
          <div
            style={{
              display: "flex",
              height: 6,
              borderRadius: 1.5,
              backgroundColor: BACKGROUND,
            }}
          />
          <div
            style={{
              display: "flex",
              height: 6,
              borderRadius: 1.5,
              backgroundColor: "#7f9cff",
            }}
          />
          <div
            style={{
              display: "flex",
              width: "66%",
              height: 6,
              borderRadius: 1.5,
              backgroundColor: BACKGROUND,
            }}
          />
        </div>
        <div
          style={{
            display: "flex",
            fontFamily: "JetBrains Mono, JetBrains Mono Ext",
            fontWeight: 600,
            fontSize: 26,
          }}
        >
          list/arch
        </div>
        <div
          style={{
            display: "flex",
            width: 1,
            height: 28,
            backgroundColor: BORDER,
            margin: "0 4px",
          }}
        />
        <div
          style={{
            display: "flex",
            fontSize: 24,
            fontWeight: 500,
            color: MUTED,
          }}
        >
          Reusable List Page Architecture
        </div>
      </div>

      <div
        style={{
          display: "flex",
          fontSize: 68,
          fontWeight: 600,
          lineHeight: 1.06,
          letterSpacing: -2,
          maxWidth: 1000,
        }}
      >
        {t("ogImage.headline")}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 20,
          width: "100%",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "18px 22px",
            borderRadius: 8,
            backgroundColor: QUERY,
            fontFamily: "JetBrains Mono, JetBrains Mono Ext",
            gap: 16,
            fontSize: 24,
          }}
        >
          <div style={{ display: "flex", whiteSpace: "nowrap" }}>
            <span style={{ color: QUERY_MUTED }}>/examples/issues</span>
            {PARAMS.map(([key, value, changed], i) => (
              <div key={key} style={{ display: "flex" }}>
                <span style={{ color: QUERY_MUTED }}>
                  {i === 0 ? "?" : "&"}
                </span>
                <div
                  style={{
                    display: "flex",
                    padding: "0 3px",
                    borderRadius: 3,
                    backgroundColor: changed ? QUERY_CHANGED : "transparent",
                  }}
                >
                  <span style={{ color: QUERY_FG }}>{key}</span>
                  <span style={{ color: QUERY_MUTED }}>=</span>
                  <span style={{ color: QUERY_VALUE }}>{value}</span>
                </div>
              </div>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              flexShrink: 0,
              whiteSpace: "nowrap",
              padding: "6px 14px",
              borderRadius: 4,
              border: `1.5px solid ${QUERY_MUTED}`,
              color: QUERY_FG,
              fontFamily: "Space Grotesk, Space Grotesk Ext",
              fontWeight: 500,
              fontSize: 20,
            }}
          >
            {t("ogImage.copyLink")}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontFamily: "JetBrains Mono, JetBrains Mono Ext",
            fontSize: 20,
            color: MUTED,
          }}
        >
          <span>Next.js · React · TypeScript · Tailwind CSS</span>
          <span style={{ color: PRIMARY }}>{t("ogImage.tagline")}</span>
        </div>
      </div>
    </div>,
    { ...size, fonts: await loadFonts() },
  );
}
