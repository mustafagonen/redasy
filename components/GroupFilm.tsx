"use client";

import { Photo } from "@/components/Photo";
import { filmClip, filmGap } from "@/lib/filmFrame";
import { useState, type CSSProperties, type FocusEvent, type PointerEvent } from "react";

const filmGrow = 2.25;
const filmEase = "cubic-bezier(0.22, 1, 0.36, 1)";
const filmMs = 780;

export type GroupFilmItem = { id: string; href: string; label: string; src: string; current: boolean };

function sliceFlex(index: number, count: number, active: number | null, animate: boolean): CSSProperties {
  return {
    flexGrow: count > 1 && active === index ? filmGrow : 1,
    flexShrink: 1,
    flexBasis: "0%",
    marginRight: filmGap(index, count),
    zIndex: active === index ? 2 : 0,
    transition: animate ? `flex-grow ${filmMs}ms ${filmEase}` : undefined,
  };
}

export function GroupFilm({ items }: { items: GroupFilmItem[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const count = items.length;

  function leave(event: PointerEvent<HTMLDivElement> | FocusEvent<HTMLDivElement>) {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget.contains(next)) return;
    setHovered(null);
  }

  return (
    <div className="relative h-[300px] overflow-hidden bg-surface [container-type:size] sm:h-[360px] lg:h-[420px]">
      <div className="pointer-events-none flex h-full">
        {items.map((item, index) => (
          <div key={item.id} className="relative min-w-0" style={sliceFlex(index, count, hovered, true)}>
            <span className="absolute inset-0 overflow-hidden" style={{ clipPath: filmClip(index, count) }}>
              <span
                className="absolute top-0 left-1/2 h-full -translate-x-1/2"
                style={{ width: count > 1 ? `max(100%, calc(100cqw * ${filmGrow} / ${filmGrow + count - 1}))` : "100%" }}
              >
                <Photo src={item.src} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover grayscale" />
                <Photo
                  src={item.src}
                  alt=""
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover"
                  style={{ opacity: hovered === index ? 1 : 0, transition: `opacity ${filmMs}ms ${filmEase}` }}
                />
              </span>
            </span>
          </div>
        ))}
      </div>
      <div className="absolute inset-0 z-20 flex" onPointerLeave={leave} onBlur={leave}>
        {items.map((item, index) => (
          <a
            key={item.id}
            href={item.href}
            aria-current={item.current ? "page" : undefined}
            aria-label={item.label}
            className="block h-full min-w-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand"
            style={sliceFlex(index, count, hovered, false)}
            onPointerEnter={() => setHovered(index)}
            onFocus={() => setHovered(index)}
          />
        ))}
      </div>
    </div>
  );
}
