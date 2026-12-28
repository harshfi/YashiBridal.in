"use client";

import React, { useState } from "react";
import { CheckCircle2, MessageCircle } from "lucide-react";

export function SubscribeForm({ brandName }: { brandName: string }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [explicitConsent, setExplicitConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("submitting");
    setMessage("");

    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, city: city || undefined, explicitConsent }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: { message?: string } };
      if (!res.ok || !json.ok) {
        setStatus("error");
        setMessage(json.error?.message ?? "Could not save subscription. Please check your details.");
        return;
      }
      setStatus("success");
      setMessage(
        `Thank you! Your WhatsApp updates preference for ${brandName} has been recorded. Reply STOP on WhatsApp anytime to opt out.`
      );
      setName("");
      setPhone("");
      setCity("");
      setExplicitConsent(false);
    } catch {
      setStatus("error");
      setMessage("Network error while submitting. Please try again.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-[#E7E1D8] p-6 sm:p-8 space-y-5">
      <div className="space-y-1">
        <h2 className="font-editorial text-2xl text-[#1C1917]">
          Optional WhatsApp Collection Updates
        </h2>
        <p className="text-xs text-[#57534E] leading-relaxed">
          Subscribe only if you wish to receive new collection announcements and private showcase
          invitations from {brandName} on WhatsApp. Unsubscribe anytime by replying STOP.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="sub-name" className="text-xs uppercase tracking-wider text-[#57534E] block mb-1.5">
            Full Name *
          </label>
          <input
            id="sub-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Aaradhya Sharma"
            className="w-full px-3 py-2.5 text-sm border border-[#E7E1D8] bg-[#FAF8F5]"
          />
        </div>
        <div>
          <label htmlFor="sub-phone" className="text-xs uppercase tracking-wider text-[#57534E] block mb-1.5">
            WhatsApp Number (with +91) *
          </label>
          <input
            id="sub-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98XXXXXXXX"
            className="w-full px-3 py-2.5 text-sm border border-[#E7E1D8] bg-[#FAF8F5]"
          />
        </div>
      </div>

      <div>
        <label htmlFor="sub-city" className="text-xs uppercase tracking-wider text-[#57534E] block mb-1.5">
          City (Optional)
        </label>
        <input
          id="sub-city"
          type="text"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Jaipur"
          className="w-full px-3 py-2.5 text-sm border border-[#E7E1D8] bg-[#FAF8F5]"
        />
      </div>

      <label className="flex items-start gap-3 text-xs text-[#44403C] leading-relaxed cursor-pointer">
        <input
          type="checkbox"
          checked={explicitConsent}
          onChange={(e) => setExplicitConsent(e.target.checked)}
          required
          className="mt-0.5 h-4 w-4 accent-[#2C1810]"
        />
        <span>
          I explicitly consent to receive promotional collection announcements and showcase
          invitations from <strong>{brandName}</strong> via WhatsApp. I understand I can
          unsubscribe at any time by replying STOP or contacting {brandName}.
        </span>
      </label>

      {status === "error" ? (
        <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 p-3">
          {message}
        </p>
      ) : null}

      {status === "success" ? (
        <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </p>
      ) : null}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="inline-flex items-center gap-2 px-6 py-3 bg-[#2C1810] text-white text-sm font-medium disabled:opacity-50"
      >
        <MessageCircle className="w-4 h-4 text-[#E5C89B]" />
        {status === "submitting" ? "Saving Preference..." : "Subscribe on WhatsApp"}
      </button>
    </form>
  );
}
