"use client";

import { whatsappHref, type ContactInfo } from "@/lib/contact";
import type { Locale } from "@/lib/locale";
import { ui } from "@/lib/messages";
import { motion } from "motion/react";
import { useEffect, useState } from "react";

export function WhatsAppChat({ contact, locale }: { contact: ContactInfo; locale: Locale }) {
  const [ready, setReady] = useState(false);
  const phone = contact.phones.find((item) => item.whatsapp);
  const copy = ui(locale);

  useEffect(() => setReady(true), []);

  if (!phone) return null;

  return (
    <motion.a
      href={whatsappHref(phone.number)}
      target="_blank"
      rel="noreferrer"
      aria-label={`${copy.reach}, ${copy.phone} ${phone.number}`}
      data-theme="brand"
      className="shadow-brand fixed bottom-5 right-5 z-40 flex max-w-[calc(100vw-2.5rem)] items-center gap-3.5 rounded-full bg-brand py-3 pl-4 pr-5 text-on-brand transition hover:bg-brand-hot max-md:h-16 max-md:w-16 max-md:justify-center max-md:p-0"
      initial={{ opacity: 0, y: 16 }}
      animate={ready ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.6, delay: 0.85, ease: [0.22, 1, 0.36, 1] }}
    >
      <span className="wa-icon grid shrink-0 place-items-center" aria-hidden>
        <svg viewBox="0 0 24 24" className="h-9 w-9" fill="#25D366">
          <path d="M12.04 3.2A8.7 8.7 0 0 0 4.5 16.3L3.4 20.2l4-1.05A8.7 8.7 0 1 0 12.04 3.2Zm5.02 12.28c-.21.6-1.23 1.14-1.7 1.18-.44.04-.99.06-1.6-.1-.37-.1-.84-.27-1.45-.53-2.55-1.1-4.2-3.67-4.33-3.84-.12-.17-1.04-1.38-1.04-2.63 0-1.25.66-1.86.9-2.11.23-.25.51-.32.68-.32h.49c.16 0 .37-.06.58.44.21.52.72 1.8.78 1.93.06.13.1.28.02.45-.08.17-.12.28-.24.43-.12.15-.25.33-.36.44-.12.12-.24.25-.1.49.13.23.6.99 1.29 1.6.88.79 1.63 1.03 1.86 1.15.23.12.37.1.5-.06.14-.17.58-.67.73-.9.16-.23.31-.19.52-.11.21.08 1.34.63 1.57.75.23.11.38.17.44.27.06.1.06.56-.15 1.16Z" />
        </svg>
      </span>
      <span className="text-[12px] font-bold uppercase tracking-[0.16em] max-md:hidden">{copy.reach}</span>
      <span className="h-8 w-px shrink-0 bg-on-brand/25 max-lg:hidden" aria-hidden />
      <span className="min-w-0 max-lg:hidden">
        <span data-theme="on-brand" className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-on-brand/60">{copy.phone}</span>
        <span dir="ltr" className="block text-sm font-semibold leading-tight">{phone.number}</span>
      </span>
    </motion.a>
  );
}
