import Assurance from "@/components/Assurance";
import Concerns from "@/components/Concerns";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";
import Fundamentals from "@/components/Fundamentals";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import HowItWorks from "@/components/HowItWorks";

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <Hero />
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
