/**
 * 圣诞主题 SVG 装饰公共组件（供贪吃蛇与统计卡复用）。
 */

export const XMAS_PALETTES = {
  light: {
    wire: "#166534",
    treeBody: "#15803d",
    treeTrunk: "#78350f",
    star: "#eab308",
    bulbs: ["#dc2626", "#16a34a", "#d97706", "#0284c7"],
    snowColors: ["#93c5fd", "#bfdbfe", "#cbd5e1"],
    snowMinOpacity: 0.45,
    snowMaxOpacity: 0.78,
    rimStroke: "#16a34a",
    hatRed: "#dc2626",
    hatWhite: "#ffffff",
    hatOutline: "#cbd5e1",
  },
  dark: {
    wire: "#14532d",
    treeBody: "#22c55e",
    treeTrunk: "#a16207",
    star: "#facc15",
    bulbs: ["#ef4444", "#22c55e", "#facc15", "#38bdf8"],
    snowColors: ["#ffffff", "#e0f2fe", "#bae6fd"],
    snowMinOpacity: 0.35,
    snowMaxOpacity: 0.75,
    rimStroke: "#22c55e",
    hatRed: "#ef4444",
    hatWhite: "#f8fafc",
    hatOutline: "#94a3b8",
  },
};

/**
 * 生成不依赖 CSS 变量的飘雪与彩灯闪烁 keyframes，保证在各浏览器 <img> 内稳定播放。
 *
 * @param {number} dropDistance
 * @returns {string}
 */
export function buildXmasAnimationCss(dropDistance) {
  const totalDrop = Number(dropDistance.toFixed(1));
  const halfDrop = Number((totalDrop * 0.5).toFixed(1));

  return (
    `.xmas-bulb-0{animation:xmas-twinkle 2.4s ease-in-out 0s infinite}` +
    `.xmas-bulb-1{animation:xmas-twinkle 2.4s ease-in-out 0.8s infinite}` +
    `.xmas-bulb-2{animation:xmas-twinkle 2.4s ease-in-out 1.6s infinite}` +
    `@keyframes xmas-twinkle{0%,100%{opacity:1}50%{opacity:0.35}}` +
    `@keyframes xmas-snow-a{0%{transform:translate(0,0)}50%{transform:translate(6px,${halfDrop}px)}100%{transform:translate(-3px,${totalDrop}px)}}` +
    `@keyframes xmas-snow-b{0%{transform:translate(0,0)}50%{transform:translate(-6px,${halfDrop}px)}100%{transform:translate(4px,${totalDrop}px)}}`
  );
}

/**
 * 基于确定性序列生成均匀飘雪层，避免每次 CI 生成产生无意义的 diff。
 *
 * @param {{ minX: number, minY: number, width: number, height: number }} box
 * @param {typeof XMAS_PALETTES.light} palette
 * @param {{ count?: number, opacityScale?: number }} [options]
 * @returns {string}
 */
export function buildSnowflakes(box, palette, options = {}) {
  const count = options.count ?? 20;
  const opacityScale = options.opacityScale ?? 1;
  const flakes = [];

  for (let i = 0; i < count; i++) {
    const ratioX = ((i * 37 + 13) % 97) / 97;
    const x = Number((box.minX + 12 + ratioX * (box.width - 24)).toFixed(1));
    const startY = Number((box.minY - 8).toFixed(1));
    const radius = Number((1.2 + ((i * 19) % 5) * 0.35).toFixed(2));
    const duration = Number((6.5 + ((i * 23) % 7) * 0.9).toFixed(1));
    const delay = Number((-((i * 17) % 10) * 0.85).toFixed(2));
    const color = palette.snowColors[i % palette.snowColors.length];
    const baseOpacity =
      palette.snowMinOpacity +
      ((i % 4) / 3) * (palette.snowMaxOpacity - palette.snowMinOpacity);
    const opacity = Number((baseOpacity * opacityScale).toFixed(2));
    const animName = i % 2 === 0 ? "xmas-snow-a" : "xmas-snow-b";

    const shape =
      i % 5 === 0
        ? `<path d="M0 -2.4 V2.4 M-2.1 -1.2 L2.1 1.2 M-2.1 1.2 L2.1 -1.2" stroke="${color}" stroke-width="0.9" stroke-linecap="round"/>`
        : `<circle cx="0" cy="0" r="${radius}" fill="${color}"/>`;

    flakes.push(
      `<g transform="translate(${x}, ${startY})" opacity="${opacity}"><g class="xmas-flake" style="animation: ${animName} ${duration}s linear ${delay}s infinite">${shape}</g></g>`,
    );
  }

  return flakes.join("");
}

/**
 * 构建带松枝弧线与闪烁灯泡的彩灯串。
 */
export function buildGarland({ leftX, rightX, topY, sag = 7, bulbCount, palette }) {
  const span = Math.max(80, rightX - leftX);
  const wireSegments = [];
  const bulbs = [];

  for (let i = 0; i < bulbCount; i++) {
    const x1 = leftX + (span * i) / bulbCount;
    const x2 = leftX + (span * (i + 1)) / bulbCount;
    const midX = (x1 + x2) / 2;
    wireSegments.push(
      `M${x1.toFixed(1)} ${topY} Q${midX.toFixed(1)} ${topY + sag} ${x2.toFixed(1)} ${topY}`,
    );

    const bulbX = Number(midX.toFixed(1));
    const bulbY = Number((topY + sag * 0.55).toFixed(1));
    const color = palette.bulbs[i % palette.bulbs.length];
    const phaseClass = `xmas-bulb-${i % 3}`;

    bulbs.push(
      `<g class="xmas-bulb ${phaseClass}" transform="translate(${bulbX}, ${bulbY})">` +
        `<rect x="-1.3" y="-1" width="2.6" height="2.2" rx="0.5" fill="${palette.wire}"/>` +
        `<ellipse cx="0" cy="3.8" rx="2.3" ry="3.1" fill="${color}"/>` +
        `<circle cx="-0.7" cy="2.9" r="0.65" fill="#ffffff" opacity="0.55"/>` +
        `</g>`,
    );
  }

  return (
    `<path d="${wireSegments.join(" ")}" fill="none" stroke="${palette.wire}" stroke-width="1.5" stroke-linecap="round"/>` +
    bulbs.join("")
  );
}

/**
 * 构建迷你几何圣诞树（带树顶金星与小彩球）。
 */
export function buildMiniTree(x, y, palette) {
  return (
    `<g transform="translate(${x}, ${y})">` +
    `<rect x="-1.6" y="13" width="3.2" height="4" rx="0.5" fill="${palette.treeTrunk}"/>` +
    `<polygon points="0,3 -7,13 7,13" fill="${palette.treeBody}"/>` +
    `<polygon points="0,0 -5.4,8.2 5.4,8.2" fill="${palette.treeBody}"/>` +
    `<polygon points="0,-3.5 -3.6,3.5 3.6,3.5" fill="${palette.treeBody}"/>` +
    `<circle cx="0" cy="-4.5" r="1.7" fill="${palette.star}"/>` +
    `<circle cx="-2.2" cy="6.2" r="1" fill="${palette.bulbs[0]}"/>` +
    `<circle cx="2.5" cy="10.4" r="1" fill="${palette.bulbs[2]}"/>` +
    `</g>`
  );
}
