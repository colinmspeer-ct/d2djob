import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { siteUrl } from "@/lib/site";
import { ogImage } from "@/lib/seo";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

const themeInit = `(function(){try{if(localStorage.getItem("d2d-theme")==="light")document.documentElement.classList.add("light")}catch(e){}})();`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "D2D Job — door-to-door sales reps",
    template: "%s · D2D Job",
  },
  description:
    "D2D Job is the Swyft Marketing desk for door-to-door sales reps. Browse anonymized profiles or open job listings.",
  applicationName: "D2D Job",
  openGraph: {
    type: "website",
    siteName: "D2D Job",
    title: "D2D Job — door-to-door sales reps",
    description: "Approved reps, without the phone number.",
    images: [ogImage],
  },
  twitter: {
    card: "summary_large_image",
    title: "D2D Job — door-to-door sales reps",
    description: "Approved reps, without the phone number.",
    images: [ogImage.url],
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${instrument.variable} ${jetbrains.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className="flex min-h-full flex-col bg-background text-foreground">{children}</body>
    </html>
  );
}
