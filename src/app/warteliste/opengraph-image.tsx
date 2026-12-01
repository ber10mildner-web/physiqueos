import { ImageResponse } from "next/og";

export const alt = "Visely – Die Fitness-App, die wirklich alles zählt";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Preview image when the waitlist link is shared on social media or in chats. */
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#1b1c1e", color: "#f2ede3" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <svg viewBox="0 0 512 512" width="96" height="96">
            <rect width="512" height="512" rx="114" fill="#f2ede3" />
            <circle cx="256" cy="256" r="128" fill="none" stroke="#1b1c1e" strokeWidth="46" strokeLinecap="round" strokeDasharray="627.3 804.2" transform="rotate(-50 256 256)" />
            <circle cx="256" cy="256" r="46" fill="#b8935a" />
          </svg>
          <div style={{ fontSize: 56, fontWeight: 600 }}>Visely</div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", marginTop: 48, fontSize: 72, fontWeight: 600, lineHeight: 1.1, letterSpacing: -2 }}>
          <span>Die Fitness-App, die&nbsp;</span>
          <span style={{ color: "#d9bc8c" }}>wirklich alles</span>
          <span>&nbsp;zählt.</span>
        </div>
        <div style={{ marginTop: 32, fontSize: 32, color: "#a19c93" }}>Ballaststoffe · Vitamine · Training · Schlaf · KI-Coach</div>
        <div style={{ marginTop: 48, display: "flex" }}>
          <div style={{ background: "#d9bc8c", color: "#1b1c1e", fontSize: 30, fontWeight: 600, padding: "14px 30px", borderRadius: 20 }}>Jetzt auf die Warteliste</div>
        </div>
      </div>
    ),
    size,
  );
}
