"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
const pages = [
  ["Home", "/"],
  ["Work", "/work"],
  ["Writing", "/blog"],
  ["Music", "/music"],
];
export default function Header() {
  const pathname = usePathname();
  const active = pages.findIndex(
    ([, href]) => pathname === href || pathname.startsWith(href + "/"),
  );
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.dataset.theme === "dark");
  }, []);
  function toggle() {
    const next = document.documentElement.dataset.theme !== "dark";
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try {
      localStorage.setItem("dz-color", next ? "dark" : "light");
    } catch {}
  }
  return (
    <header>
      <div className="bar">
        <Link
          className="mark"
          href="/"
          lang="zh"
          aria-label="Daniel Zhou"
          title="Daniel Zhou"
        >
          周
        </Link>
        <nav aria-label="Pages">
          <b
            hidden={active < 0}
            style={{ transform: `translateX(${active * 100}%)` }}
          />
          {pages.map(([title, href], i) => (
            <Link
              key={href}
              href={href}
              aria-current={active === i ? "page" : undefined}
            >
              {title}
            </Link>
          ))}
        </nav>
        <button
          id="theme"
          aria-label="Dark mode"
          aria-pressed={dark}
          onClick={toggle}
        >
          <Moon className="moon" strokeWidth={1.6} />
          <Sun className="sun" strokeWidth={1.6} />
        </button>
      </div>
    </header>
  );
}
