import type { Metadata } from "next";
import "../globals.css";
import "./dermat.css";

export const metadata: Metadata = {
  title: "Dermat panel – Crafted for You",
  description: "Private dermatologist panel for booked calls.",
  robots: { index: false, follow: false },
};

export default function DermatLayout({ children }: { children: React.ReactNode }) {
  return <div className="dp">{children}</div>;
}
