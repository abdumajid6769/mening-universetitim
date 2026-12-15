"use client";

import { domAnimation, LazyMotion, MotionConfig } from "framer-motion";
import * as m from "framer-motion/m";
import { Menu, Search, X } from "lucide-react";
import {useLocale, useTranslations } from "next-intl";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Link, usePathname } from "@/i18n/navigation";
import { sectionGroups, type Section } from "@/lib/sections";
import { LanguageSwitcher } from "./language-switcher";

function NavigationLinks({ onNavigate }: { onNavigate?: () => void }) {
  const lang=useLocale()
  const nav = useTranslations("nav");
  const t = useTranslations("sections");
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  function item(href:string, title:string) {
    const active = pathname === href || pathname.startsWith(href + "/");
    return <li key={href}><Link href={href} aria-current={active ? "page" : undefined}
      onClick={() => {
        if (menu.current) menu.current.open = false;
        onNavigate?.();
      }}>{href==="/search" && <Search size={16} aria-hidden="true"/>}{title}</Link></li>;
  }
  const sectionLink = (section:Section) => item("/"+section,t(`${section}.title`));
  function group(title:string, links:readonly Section[]) {
    if (onNavigate) return links.map(sectionLink);
    return <li><details ref={menu} className="reference-menu"
      onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open=false;}}
      onKeyDown={e=>{
        if(e.key==="Escape"){
          e.currentTarget.open=false;
          e.currentTarget.querySelector("summary")?.focus();
        }
      }}>
      <summary>{title}</summary>
      <ul>{links.map(sectionLink)}</ul>
    </details></li>;
  }
  return (
    <nav aria-label={nav("label")}>
      <ul className="nav-links">
        {item("/",nav("home"))}
        {sectionLink("water-reforms")}
        {item("/regions",lang==="uz"?"Xarita":lang==="ru"?"Карта":"Map")}
        {sectionGroups.evidence.map(sectionLink)}
        {group(nav("profile"),["biography","career","timeline"])}
        {item("/search",nav("search"))}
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
