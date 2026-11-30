import type { Metadata } from "next";
import AnalyzeFlow from "@/components/analyze/AnalyzeFlow";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import "./analyze.css";

export const metadata: Metadata = {
  title: "Analyze My Skin – Crafted for You",
  description: "Take one selfie and get a routine matched to your main skin concern.",
};

export default function AnalyzePage() {
  return (
    <>
      <Header />
      <main>
        <AnalyzeFlow />
      </main>
      <Footer />
    </>
  );
}
