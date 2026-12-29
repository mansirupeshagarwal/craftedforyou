"use client";

import Image from "next/image";
import { useState } from "react";
import { footerColumns } from "@/lib/content";
import { ArrowUpRight, HeartIcon } from "./Icons";

const FOOTER_LINKS: Record<string, string> = {
  Cleanse: "/shop?step=cleanse",
  Moisturise: "/shop?step=moisturise",
  Protect: "/shop?step=sunscreen",
  FAQ: "/#faq",
};

export default function Footer() {
  const [subscribed, setSubscribed] = useState(false);

  return (
    <footer id="footer" className="ft">
      <div className="ft__main page-width">
        <div className="ft__brand">
          <Image src="/images/unfilter-you-logo-white.png" alt="Unfilter You" width={661} height={432} className="ft__logo" />
          <p className="ft__blurb">
            Science-led skincare, designed for Indian skin. Understand your skin before you buy.
          </p>
          <a href="#" className="ft__handle">
            @UnfilterYou
          </a>
        </div>

        {footerColumns.map((col) => (
          <div key={col.title} className="ft__col">
            <h2 className="ft__col-h">{col.title}</h2>
            <ul>
              {col.links.map((l) => (
                <li key={l}>
                  <a href={FOOTER_LINKS[l] ?? "#"}>{l}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div className="ft__nl">
          <h2 className="ft__nl-h">
            Skin tips, early drops &amp; <em>zero</em> spam.
          </h2>
          {subscribed ? (
            <p className="ft__thanks">Thanks for subscribing.</p>
          ) : (
            <form
              className="ft__form"
              onSubmit={(e) => {
                e.preventDefault();
                setSubscribed(true);
              }}
            >
              <input type="email" required placeholder="Email" aria-label="Email" />
              <button type="submit" aria-label="Subscribe">
                <ArrowUpRight />
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="ft__bar page-width">
        © 2026 Unfilter You. All rights reserved. <span aria-hidden>|</span> Made with <HeartIcon /> by FarziEngineer
      </div>
    </footer>
  );
}
