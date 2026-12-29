"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { navLinks } from "@/lib/content";
import { BagIcon, CloseIcon, MenuIcon, SearchIcon, SparkleIcon, UserIcon } from "./Icons";

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header className="header">
      <div className="header__inner page-width">
        <button
          className="header__icon header__burger"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>

        <a href="/" className="header__logo" aria-label="Unfilter You home">
          <Image src="/images/unfilter-you-logo.png" alt="Unfilter You" width={661} height={432} priority />
        </a>

        <nav className="header__nav" aria-label="Main">
          {navLinks.map((l) => (
            <a key={l.label} href={l.href} className="header__link">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="header__icons">
          <button className="header__icon" aria-label="Search" onClick={() => setSearchOpen((o) => !o)}>
            <SearchIcon />
          </button>
          <Link href="/analyze" className="ai-cta">
            <SparkleIcon />
            <span>Free skin scan</span>
          </Link>
          <a href="#" className="header__icon header__account" aria-label="Account">
            <UserIcon />
          </a>
          <button className="header__icon" aria-label="Cart">
            <BagIcon />
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="header__search page-width">
          <input type="search" placeholder="Search" aria-label="Search" autoFocus />
          <button className="header__icon" aria-label="Close search" onClick={() => setSearchOpen(false)}>
            <CloseIcon size={18} />
          </button>
        </div>
      )}

      {menuOpen && (
        <nav className="drawer" aria-label="Mobile">
          {navLinks.map((l) => (
            <a key={l.label} href={l.href} onClick={() => setMenuOpen(false)}>
              {l.label}
            </a>
          ))}
          <Link href="/analyze" className="ai-cta drawer__cta" onClick={() => setMenuOpen(false)}>
            <SparkleIcon />
            <span>Free skin scan</span>
          </Link>
        </nav>
      )}
    </header>
  );
}
