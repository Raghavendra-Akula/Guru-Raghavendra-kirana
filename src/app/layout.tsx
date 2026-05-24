import type { Metadata } from "next";
import Link from "next/link";
import { ShoppingBasket } from "lucide-react";
import { HeaderNav } from "@/components/HeaderNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "FreshBasket Grocery Commerce",
  description: "Online grocery storefront and admin operations platform."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <Link href="/" className="brand" aria-label="FreshBasket home">
            <span className="brand-mark">
              <ShoppingBasket size={20} />
            </span>
            <span>FreshBasket</span>
          </Link>
          <HeaderNav />
        </header>
        {children}
      </body>
    </html>
  );
}
