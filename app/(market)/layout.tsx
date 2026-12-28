import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { StoreNote } from "@/components/market/ui";
import "@/components/market/market.css";

export default function MarketLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="ms">
        {children}
        <StoreNote />
      </main>
      <Footer />
    </>
  );
}
