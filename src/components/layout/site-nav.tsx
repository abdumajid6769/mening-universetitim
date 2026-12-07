"use client";

import { domAnimation, LazyMotion, MotionConfig } from "framer-motion";
import * as m from "framer-motion/m";
import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Link, usePathname } from "@/i18n/navigation";
import { sectionGroups } from "@/lib/sections";
import { LanguageSwitcher } from "./language-switcher";

function NavigationLinks({ onNavigate }: { onNavigate?: () => void }) {
  const nav = useTranslations("nav");
  const t = useTranslations("sections");
  const pathname = usePathname();

  return (
    <nav aria-label={nav("label")}>
      <ul className="nav-links">
        {[...sectionGroups.explore, "sources" as const].map((section) => {
          const href = `/${section}`;
          return (
            <li key={section}>
              <Link href={href} aria-current={pathname === href ? "page" : undefined} onClick={onNavigate}>
                {t(`${section}.title`)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const t = useTranslations("nav");

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && open) {
      setOpen(false);
      trigger.current?.focus();
    }
  }

  return (
    <div className="site-nav" onKeyDown={onKeyDown}>
      <div className="desktop-nav"><NavigationLinks /></div>
      <LanguageSwitcher />
      <Button
        ref={trigger}
        variant="ghost"
        size="icon"
        className="mobile-toggle"
        aria-label={t(open ? "close" : "open")}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
      </Button>
      <div id={menuId} className="mobile-panel" hidden={!open}>
        {open && (
          <LazyMotion features={domAnimation}>
            <MotionConfig reducedMotion="user">
              <m.div initial={{ y: -5 }} animate={{ y: 0 }} transition={{ duration: 0.16 }}>
                <NavigationLinks onNavigate={() => setOpen(false)} />
              </m.div>
            </MotionConfig>
          </LazyMotion>
        )}
      </div>
    </div>
  );
}
