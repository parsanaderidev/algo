import { ImageResponse } from "next/og";

export const alt = "Algo — Algorithm & Flowchart Builder";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0a0a0a",
          color: "#ededed",
          fontFamily: "sans-serif",
          padding: "48px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            border: "1px solid #262626",
            backgroundColor: "#111111",
            borderRadius: "20px",
            padding: "56px 80px",
            gap: "24px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "18px",
            }}
          >
            <svg width="44" height="44" viewBox="0 0 18 18" fill="none">
              <rect
                x="2"
                y="2"
                width="14"
                height="14"
                rx="3.5"
                stroke="#ededed"
                strokeWidth="1.5"
              />
              <path
                d="M6.2 12.2L9 5.8L11.8 12.2M7.2 10.2H10.8"
                stroke="#ededed"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span
              style={{
                fontSize: "52px",
                fontWeight: 600,
                letterSpacing: "-0.03em",
              }}
            >
              Algo
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
              fontSize: "24px",
              color: "#a3a3a3",
              fontFamily: "monospace",
            }}
          >
            <span>Start</span>
            <span style={{ color: "#3291ff" }}>→</span>
            <span>Decide</span>
            <span style={{ color: "#3291ff" }}>→</span>
            <span>End</span>
            <span style={{ color: "#525252" }}>·</span>
            <span>Flowcharts</span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
