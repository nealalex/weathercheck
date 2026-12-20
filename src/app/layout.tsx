import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WeatherWatch — Position & Camera Monitor",
  description:
    "Monitor favorite weather positions by lat/long with live Canadian highway traffic cams, animated precipitation radar, mountain driving conditions, and custom alerts.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "WeatherWatch",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#070d19",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased selection:bg-sky-500/30 selection:text-sky-100">
        {children}
      </body>
    </html>
  );
}
