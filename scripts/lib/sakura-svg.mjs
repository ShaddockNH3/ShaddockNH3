/**
 * 「软樱奶白 / 暗梅樱夜」常驻主题 SVG 装饰组件（供统计卡与贪吃蛇复用）。
 */

export function buildSakuraAnimationCss(dropDistance) {
  const totalDrop = Number(dropDistance.toFixed(1));
  const halfDrop = Number((totalDrop * 0.5).toFixed(1));

  return (
    `.sk-star-0{animation:sk-twinkle 3.2s ease-in-out 0s infinite}` +
    `.sk-star-1{animation:sk-twinkle 3.2s ease-in-out 1.1s infinite}` +
    `.sk-star-2{animation:sk-twinkle 3.2s ease-in-out 2.2s infinite}` +
    `@keyframes sk-twinkle{0%,100%{opacity:0.95}50%{opacity:0.28}}` +
    `@keyframes sk-petal-a{0%{transform:translate(0,0) rotate(0deg)}50%{transform:translate(9px,${halfDrop}px) rotate(120deg)}100%{transform:translate(-4px,${totalDrop}px) rotate(240deg)}}` +
    `@keyframes sk-petal-b{0%{transform:translate(0,0) rotate(15deg)}50%{transform:translate(-8px,${halfDrop}px) rotate(-105deg)}100%{transform:translate(5px,${totalDrop}px) rotate(-225deg)}}`
  );
}

export function buildSparkle(x, y, r, fill, cls = "") {
  const inner = Number((r * 0.28).toFixed(2));
  const d = [
    `M0,${-r}`,
    `Q${inner},${-inner} ${r},0`,
    `Q${inner},${inner} 0,${r}`,
    `Q${-inner},${inner} ${-r},0`,
    `Q${-inner},${-inner} 0,${-r}`,
    "Z",
  ].join(" ");
  const classAttr = cls ? ` class="${cls}"` : "";
  return `<path${classAttr} transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})" d="${d}" fill="${fill}"/>`;
}

export function buildSakuraPetals(box, palette, options = {}) {
  const count = options.count ?? 12;
  const opacityScale = options.opacityScale ?? 1;
  const items = [];

  for (let i = 0; i < count; i++) {
    const ratioX = ((i * 41 + 19) % 97) / 97;
    const x = Number((box.minX + 16 + ratioX * (box.width - 32)).toFixed(1));
    const startY = Number((box.minY - 8).toFixed(1));
    const scale = Number((0.75 + ((i * 13) % 4) * 0.16).toFixed(2));
    const duration = Number((8.5 + ((i * 19) % 6) * 1.1).toFixed(1));
    const delay = Number((-((i * 17) % 10) * 0.95).toFixed(2));
    const color = palette.petalColors[i % palette.petalColors.length];
    const opacity = Number(((0.38 + (i % 3) * 0.15) * opacityScale).toFixed(2));
    const animName = i % 2 === 0 ? "sk-petal-a" : "sk-petal-b";

    items.push(
      `<g transform="translate(${x}, ${startY})" opacity="${opacity}">` +
        `<g style="animation: ${animName} ${duration}s linear ${delay}s infinite">` +
        `<path transform="scale(${scale})" d="M0,-4.2 C3.1,-3.8 3.6,0.4 0,3.8 C-3.6,0.4 -3.1,-3.8 0,-4.2 Z" fill="${color}"/>` +
        `</g></g>`,
    );
  }

  return items.join("");
}

export function buildStarlitGarland({ leftX, rightX, topY, palette, starCount = 7 }) {
  const span = Math.max(80, rightX - leftX);
  const midX = leftX + span / 2;
  const parts = [
    `<path d="M${leftX.toFixed(1)} ${topY + 3} Q${midX.toFixed(1)} ${topY + 8} ${rightX.toFixed(1)} ${topY + 3}" fill="none" stroke="${palette.primarySoft}" stroke-width="1" stroke-dasharray="3 4" opacity="0.55"/>`,
  ];

  for (let i = 0; i < starCount; i++) {
    const t = starCount === 1 ? 0.5 : i / (starCount - 1);
    const x = leftX + span * t;
    const curveY =
      (1 - t) * (1 - t) * (topY + 3) +
      2 * (1 - t) * t * (topY + 8) +
      t * t * (topY + 3);
    const r = i % 2 === 0 ? 4.2 : 2.8;
    const color =
      i % 3 === 0 ? palette.secondary : i % 3 === 1 ? palette.primary : palette.starColor;
    parts.push(buildSparkle(x, curveY, r, color, `sk-star-${i % 3}`));
  }

  return parts.join("");
}

export function buildBlossom(x, y, scale, palette) {
  const petals = [0, 72, 144, 216, 288]
    .map(
      (deg) =>
        `<path transform="rotate(${deg})" d="M0,-1.8 C2.4,-2.4 3.4,-6.8 0,-8.2 C-3.4,-6.8 -2.4,-2.4 0,-1.8 Z" fill="${palette.primarySoft}"/>`,
    )
    .join("");
  return (
    `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale})">` +
    petals +
    `<circle cx="0" cy="0" r="1.9" fill="${palette.starColor}" opacity="0.9"/>` +
    `</g>`
  );
}

export function buildRibbonBow(x, y, palette) {
  return (
    `<g class="sakura-bow" transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(14)">` +
    `<path d="M-2,1 L-7,10 L-2.5,8 L0,11 L1,1 Z" fill="${palette.primarySoft}" opacity="0.88"/>` +
    `<path d="M2,1 L7,10 L2.5,8 L0,11 L-1,1 Z" fill="${palette.primary}" opacity="0.88"/>` +
    `<path d="M0,0 C-5,-7 -13,-6 -12,0 C-11,5 -5,4 0,0 Z" fill="${palette.primarySoft}"/>` +
    `<path d="M0,0 C5,-7 13,-6 12,0 C11,5 5,4 0,0 Z" fill="${palette.primary}"/>` +
    `<ellipse cx="0" cy="0" rx="2.6" ry="2.2" fill="${palette.accentCream}" stroke="${palette.primary}" stroke-width="0.9"/>` +
    `</g>`
  );
}
