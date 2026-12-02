"use client";

import { useState, type ImgHTMLAttributes, type SyntheticEvent } from "react";

export const placeholderSrc = "/images/placeholder.svg";

function missingFile(img: HTMLImageElement) {
  return img.complete && img.naturalWidth === 0 && !img.currentSrc.includes(placeholderSrc);
}

export function Photo({ src, onError, onLoad, style, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const source = src || "";
  const [state, setState] = useState({ source, failed: !source });
  if (state.source !== source) setState({ source, failed: !source });

  function fail(img: HTMLImageElement | null) {
    if (!img || !missingFile(img)) return;
    setState((current) => (current.failed ? current : { ...current, failed: true }));
  }

  const shown = state.failed || !source ? placeholderSrc : source;

  return (
    <img
      {...props}
      src={shown}
      style={{
        backgroundColor: "#550506",
        backgroundImage: `url(${placeholderSrc})`,
        backgroundPosition: "center",
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
        ...style,
      }}
      ref={fail}
      onLoad={(event: SyntheticEvent<HTMLImageElement>) => {
        onLoad?.(event);
        fail(event.currentTarget);
      }}
      onError={(event: SyntheticEvent<HTMLImageElement>) => {
        onError?.(event);
        fail(event.currentTarget);
      }}
    />
  );
}
