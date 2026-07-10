import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Whispering Vale — an open-world walk",
  description:
    "A peaceful procedural 3D wilderness waiting to be wandered.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
