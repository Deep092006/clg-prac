import type { Metadata } from "next";
import { Inter, Fraunces, Newsreader, Public_Sans, JetBrains_Mono, Caveat, Space_Grotesk, Sora, Anton, Archivo, Fredoka, Outfit, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { ToastProvider } from "@/components/toast";
import { AstryxProvider } from "@/components/astryx-provider";
import { StyleProvider } from "@/components/style-context";
import { ScrollToTop } from "@/components/scroll-to-top";

const inter = Inter({ subsets: ["latin"] });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader" });
const publicSans = Public_Sans({ subsets: ["latin"], variable: "--font-public" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-hand" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk" });
const sora = Sora({ subsets: ["latin"], variable: "--font-sora" });
const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--font-anton" });
const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo" });
const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-fredoka" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });
const instrument = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-instrument" });

export const metadata: Metadata = {
  title: "PlacePath — Campus Placements",
  description: "Campus placement and career platform",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${inter.className} ${fraunces.variable} ${newsreader.variable} ${publicSans.variable} ${jetbrains.variable} ${caveat.variable} ${spaceGrotesk.variable} ${sora.variable} ${anton.variable} ${archivo.variable} ${fredoka.variable} ${outfit.variable} ${instrument.variable}`}
      >
        <StyleProvider>
          <AstryxProvider>
            <AuthProvider>
              <ToastProvider><ScrollToTop />{children}</ToastProvider>
            </AuthProvider>
          </AstryxProvider>
        </StyleProvider>
      </body>
    </html>
  );
}
