export const filmCut = "min(14cqw, 24cqh)";

export function filmClip(index: number, count: number) {
  const topLeft = index === 0 ? "0 0" : `${filmCut} 0`;
  const bottomRight = index === count - 1 ? "100% 100%" : `calc(100% - ${filmCut}) 100%`;
  return `polygon(${topLeft}, 100% 0, ${bottomRight}, 0 100%)`;
}

export function filmGap(index: number, count: number) {
  return index < count - 1 ? `calc(0.65vw - ${filmCut})` : undefined;
}
