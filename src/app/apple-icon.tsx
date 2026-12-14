import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Datum mark on the ink tile. iOS rounds the corners itself, so the tile is square.
const INK = "#0e1622";
const PAPER = "#f6f7f9";
const COBALT = "#7f9cff";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 12,
        boxSizing: "border-box",
        padding: "0 44px",
        backgroundColor: INK,
      }}
    >
      <div
        style={{
          display: "flex",
          height: 22,
          borderRadius: 4,
          backgroundColor: PAPER,
        }}
      />
      <div
        style={{
          display: "flex",
          height: 22,
          borderRadius: 4,
          backgroundColor: COBALT,
        }}
      />
      <div
        style={{
          display: "flex",
          width: "66%",
          height: 22,
          borderRadius: 4,
          backgroundColor: PAPER,
        }}
      />
    </div>,
    { ...size },
  );
}
