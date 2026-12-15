"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [displayChildren, setDisplayChildren] = useState(children);
  const [transitioning, setTransitioning] = useState(false);
  const prevPath = useRef(pathname);

  useEffect(() => {
    if (prevPath.current !== pathname) {
      setTransitioning(true);
      window.scrollTo({ top: 0, behavior: "instant" });
      const timer = setTimeout(() => {
        setDisplayChildren(children);
        setTransitioning(false);
        prevPath.current = pathname;
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setDisplayChildren(children);
    }
  }, [pathname, children]);

  return (
    <div className={`page-transition ${transitioning ? "page-exit" : "page-enter"}`}>
      {displayChildren}
    </div>
  );
}
