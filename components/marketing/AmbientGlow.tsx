"use client";

import { useEffect, useState } from "react";

export default function AmbientGlow() {
  const [mousePosition, setMousePosition] = useState({ x: 50, y: 50 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Use clientX/clientY for viewport-relative coordinates
      const x = (e.clientX / window.innerWidth) * 100;
      const y = (e.clientY / window.innerHeight) * 100;
      setMousePosition({ x, y });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && (window.location.search.includes("from=logo") || window.location.search.includes("ref=logo"))) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  return (
    <div 
      className="fixed pointer-events-none w-[500px] h-[500px] rounded-full blur-[60px] mix-blend-screen transition-transform duration-1000 ease-out z-[9999]"
      style={{
        background: 'radial-gradient(circle, rgba(201,164,92,0.15) 0%, rgba(201,164,92,0) 60%)',
        left: `${mousePosition.x}%`,
        top: `${mousePosition.y}%`,
        transform: 'translate(-50%, -50%)',
      }}
    />
  );
}
