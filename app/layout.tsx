import Arrow from "./components/Arrow";
import Header from "./components/Header";
import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import mark from "../public/og.png";
import "./globals.css";

const title = "Daniel Zhou";
const description = "My work, writing, and what I’m listening to.";
const image = {
  url: mark.src,
  width: mark.width,
  height: mark.height,
  alt: "Daniel Zhou’s abstract Z mark",
  type: "image/png",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "https://dzhou.dev"),
  title,
  description,
  openGraph: {
    title,
    description,
    type: "website",
    siteName: "dzhou.dev",
    images: [image],
  },
  twitter: {
    card: "summary",
    title,
    description,
    images: [image],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('dz-color')==='dark')document.documentElement.dataset.theme='dark'}catch{}",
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
              GitHub <Arrow />
            </a>
            <a
              href="https://www.linkedin.com/in/dzhou05/"
              target="_blank"
              rel="noopener"
            >
              LinkedIn <Arrow />
            </a>
          </div>
          <a href="mailto:danielzhou.nc@gmail.com">
            Email me <Arrow />
          </a>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
