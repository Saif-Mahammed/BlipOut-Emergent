import { useEffect, useRef } from "react";

export default function CursorGlow() {
  const ref = useRef(null);
  const dot = useRef(null);
  const ring = useRef(null);
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    document.documentElement.classList.add("has-custom-cursor");
    let raf, tx = -100, ty = -100, rx = -100, ry = -100;
    const loop = () => {
      rx += (tx - rx) * 0.18; ry += (ty - ry) * 0.18;
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    const move = (e) => {
      tx = e.clientX; ty = e.clientY;
      if (dot.current) dot.current.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      ref.current?.style.setProperty("--x", `${tx}px`);
      ref.current?.style.setProperty("--y", `${ty}px`);
      ring.current?.classList.toggle("is-hover", !!e.target.closest?.("a,button,[role='button'],select,label,[data-radix-collection-item]"));
    };
    const down = () => ring.current?.classList.add("is-down");
    const up = () => ring.current?.classList.remove("is-down");
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    raf = requestAnimationFrame(loop);
    return () => {
      document.documentElement.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <>
      <div ref={ref} aria-hidden data-testid="cursor-glow" className="cursor-glow pointer-events-none fixed inset-0 z-0" />
      <div ref={ring} aria-hidden data-testid="cursor-ring" className="cursor-ring hidden [@media(pointer:fine)]:block" />
      <div ref={dot} aria-hidden className="cursor-dot hidden [@media(pointer:fine)]:block" />
    </>
  );
}
