export interface DropdownPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

export interface ComputeDropdownOptions {
  maxHeight?: number;
  margin?: number;
  minHeight?: number;
}

/**
 * محاسبه‌ی موقعیت dropdown بر اساس trigger element.
 * از viewport (fixed) استفاده می‌کند، پس با اسکرول هر والدی مستقل است.
 * اگر فضای کافی زیر نبود، به بالا باز می‌شود.
 */
export function computeDropdownPosition(
  triggerEl: HTMLElement,
  options: ComputeDropdownOptions = {},
): DropdownPosition {
  const { maxHeight = 320, margin = 4, minHeight = 150 } = options;
  const rect = triggerEl.getBoundingClientRect();
  const viewportH = window.innerHeight;
  const viewportW = window.innerWidth;

  const spaceBelow = viewportH - rect.bottom - margin;
  const spaceAbove = rect.top - margin;

  let direction: 'down' | 'up' = 'down';
  let computedMaxHeight = maxHeight;

  if (spaceBelow < minHeight && spaceAbove > spaceBelow) {
    direction = 'up';
    computedMaxHeight = Math.min(maxHeight, spaceAbove);
  } else {
    computedMaxHeight = Math.min(maxHeight, spaceBelow);
  }

  const width = Math.min(rect.width, viewportW - margin * 2);
  const left = Math.max(margin, Math.min(rect.left, viewportW - width - margin));

  const top =
    direction === 'down'
      ? rect.bottom + margin
      : rect.top - computedMaxHeight - margin;

  return {
    top: Math.max(margin, top),
    left,
    width,
    maxHeight: Math.max(minHeight, computedMaxHeight),
  };
}