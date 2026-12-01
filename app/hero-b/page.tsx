import type { Metadata } from "next";
import Assurance from "@/components/Assurance";
import Concerns from "@/components/Concerns";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";
import Fundamentals from "@/components/Fundamentals";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import HowItWorks from "@/components/HowItWorks";

// Test page: same homepage, second hero video. Not linked from the site; hidden from search engines.
export const metadata: Metadata = {
  title: "Crafted for You (hero test B)",
  robots: { index: false, follow: false },
};

export default function HeroB() {
  return (
    <>
      <Header />
      <main>
        <Hero video="/images/hero-b.mp4" poster="/images/hero-b.jpg" />
        <HowItWorks />
        <Fundamentals />
        <Concerns />
        <Assurance />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
