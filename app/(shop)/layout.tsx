import "./shop.css";
import "./editorial.css";
import { CartProvider } from "@/components/shop/CartContext";
import CartDrawer from "@/components/shop/CartDrawer";
import ShopFooter from "@/components/shop/ShopFooter";
import ShopHeader from "@/components/shop/ShopHeader";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <div className="gradient animate--hover-vertical-lift" style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
        <a className="skip-to-content-link button visually-hidden" href="#MainContent">
          Skip to content
        </a>
        <CartDrawer />
        <ShopHeader />
        <main id="MainContent" className="content-for-layout focus-none" role="main" tabIndex={-1} style={{ flex: 1 }}>
          {children}
        </main>
        <ShopFooter />
      </div>
    </CartProvider>
  );
}
