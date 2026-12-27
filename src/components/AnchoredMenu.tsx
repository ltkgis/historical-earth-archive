"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

type MenuBox = { top: number; left: number; maxHeight: number };

export function AnchoredMenu({
  open,
  anchorRef,
  onClose,
  align = "start",
  className,
  children,
}: {
  open: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  align?: "start" | "end";
  className?: string;
  children: ReactNode;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<MenuBox | null>(null);

  useLayoutEffect(() => {
    if (!open) {
      setBox(null);
      return;
    }
    const place = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const menu = menuRef.current;
      const width = menu?.offsetWidth || 240;
      const height = menu?.offsetHeight || 0;
      let left = align === "end" ? rect.right - width : rect.left;
      left = Math.min(Math.max(8, left), Math.max(8, window.innerWidth - width - 8));
      const below = rect.bottom + 6;
      const spaceBelow = window.innerHeight - below - 8;
      const spaceAbove = rect.top - 8;
      let top = below;
      let maxHeight = Math.max(160, spaceBelow);
      if (height > spaceBelow && spaceAbove > spaceBelow) {
        maxHeight = Math.max(160, spaceAbove);
        top = Math.max(8, rect.top - 6 - Math.min(height || maxHeight, maxHeight));
      }
      setBox({ top, left, maxHeight });
    };
    place();
    const frame = window.requestAnimationFrame(place);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, align, anchorRef]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (anchorRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open, onClose, anchorRef]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={menuRef}
      className={`toolbar-menu-panel is-portal ${className ?? ""}`.trim()}
      role="menu"
      style={{
        position: "fixed",
        top: box?.top ?? -9999,
        left: box?.left ?? -9999,
        zIndex: 9999,
        maxHeight: box?.maxHeight,
        overflow: "auto",
      }}
    >
      {children}
    </div>,
    document.body,
  );
}

export function ToolbarDropdown({
  open,
  label,
  active,
  accent,
  onToggle,
  onClose,
  align = "start",
  children,
}: {
  open: boolean;
  label: string;
  active?: boolean;
  accent?: boolean;
  onToggle: () => void;
  onClose: () => void;
  align?: "start" | "end";
  children: ReactNode;
}) {
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <div className="toolbar-menu">
      <button
        ref={anchorRef}
        type="button"
        className={`${open || active ? "active" : ""} ${accent ? "context-accent" : ""}`.trim()}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={onToggle}
      >
        {label}
      </button>
      <AnchoredMenu open={open} anchorRef={anchorRef} onClose={onClose} align={align}>
        {children}
      </AnchoredMenu>
    </div>
  );
}
