import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { MotionProvider } from "@/components/MotionProvider";
import "./globals.css";

// Base of the absolute addresses (canonical, shared image): the open site.
export const metadata: Metadata = { metadataBase: new URL("https://medallion-platform.vercel.app") };

// Before React hydrates, so the page never flashes or jumps: marks that there is JavaScript and applies the saved (or
// system) theme.
const temaInicial = `(function(){document.documentElement.classList.add('js');try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: temaInicial }} />
      </head>
      <body
        className={`${GeistSans.variable} ${GeistMono.variable} min-h-full bg-white font-sans text-gray-900 dark:bg-gray-950 dark:text-gray-100`}
      >
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary-strong focus:px-4 focus:py-2 focus:text-white"
        >
          Pular para o conteúdo
        </a>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
