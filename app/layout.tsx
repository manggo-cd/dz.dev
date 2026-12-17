import Header from "./components/Header";
import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : 'http://localhost:3000')),
  title: "Daniel Zhou",
  description: "Daniel Zhou's personal website and blog.",
  icons: {
    icon: "/icon.svg",
    apple: "/apple-icon.svg",
  },
  openGraph: {
    title: "Daniel Zhou",
    description: "Daniel Zhou's personal website and blog.",
    type: "website",
    siteName: "Daniel Zhou",
    images: [
      {
        url: "/og.png",
        width: 512,
        height: 512,
        alt: "Daniel Zhou",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Daniel Zhou",
    description: "Daniel Zhou's personal website and blog.",
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "let dark=matchMedia('(prefers-color-scheme: dark)').matches;try{const choice=localStorage.getItem('dz-color')||localStorage.getItem('theme');if(choice)dark=choice==='dark'}catch{}document.documentElement.dataset.theme=dark?'dark':'light'",
          }}
        />
      </head>
      <body>
        <Header />
        <main>{children}</main>
        <footer>
          <div>
            <a
              href="https://github.com/manggo-cd"
              target="_blank"
              rel="noopener"
            >
              GitHub <i>↗</i>
            </a>
            <a
              href="https://www.linkedin.com/in/dzhou05/"
              target="_blank"
              rel="noopener"
            >
              LinkedIn <i>↗</i>
            </a>
          </div>
          <a href="mailto:danielzhou.nc@gmail.com">
            Email me <i>↗</i>
          </a>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
