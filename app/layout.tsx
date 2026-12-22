import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "SENTINEL", description: "Private application", robots: { index: false, follow: false, nocache: true },
  manifest: "/manifest.webmanifest", icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-180.png" },
  appleWebApp: { capable: true, title: "SENTINEL", statusBarStyle: "black-translucent", startupImage: ["1290x2796@3", "1179x2556@3", "1206x2622@3", "1320x2868@3", "1170x2532@3", "750x1334@2"].map((s) => { const [d, r] = s.split("@"), [w, h] = d.split("x").map(Number); return { url: `/icons/splash-${d}.png`, media: `(device-width: ${w / +r}px) and (device-height: ${h / +r}px) and (-webkit-device-pixel-ratio: ${r})` }; }) },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: "#090b0a", width: "device-width", initialScale: 1, viewportFit: "cover" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
