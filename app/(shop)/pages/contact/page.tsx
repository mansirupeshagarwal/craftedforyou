"use client";

import { useState } from "react";

const CARE_PHONE = "917977072209";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [comment, setComment] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = [
      "Hi Crafted for You,",
      name && `Name: ${name}`,
      email && `Email: ${email}`,
      phone && `Phone: ${phone}`,
      comment && `Message: ${comment}`,
    ].filter(Boolean);
    window.open(`https://wa.me/${CARE_PHONE}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <section className="shopify-section section">
        <div className="page-width page-width--narrow section-main-padding">
          <h1 className="main-page-title page-title h0">CONTACT</h1>
        </div>
      </section>
      <section className="shopify-section section">
        <div className="color-scheme-1 gradient">
          <div className="contact page-width page-width--narrow section-form-padding">
            <h2 className="visually-hidden">Contact form</h2>
            <form onSubmit={submit} id="ContactForm" className="isolate">
              <div className="contact__fields">
                <div className="field">
                  <input
                    className="field__input"
                    autoComplete="name"
                    type="text"
                    id="ContactForm-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Name"
                  />
                  <label className="field__label" htmlFor="ContactForm-name">
                    Name
                  </label>
                </div>
                <div className="field">
                  <input
                    autoComplete="email"
                    type="email"
                    id="ContactForm-email"
                    className="field__input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="Email"
                  />
                  <label className="field__label" htmlFor="ContactForm-email">
                    Email <span aria-hidden="true">*</span>
                  </label>
                </div>
              </div>
              <div className="field">
                <input
                  type="tel"
                  id="ContactForm-phone"
                  className="field__input"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone number"
                />
                <label className="field__label" htmlFor="ContactForm-phone">
                  Phone number
                </label>
              </div>
              <div className="field">
                <textarea
                  rows={10}
                  id="ContactForm-body"
                  className="text-area field__input"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Comment"
                />
                <label className="form__label field__label" htmlFor="ContactForm-body">
                  Comment
                </label>
              </div>
              <div className="contact__button">
                <button type="submit" className="button">
                  Send
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
