/**
 * SVG 解析、静态化与基础校验工具。
 */

/**
 * 校验 SVG 字符串的基本结构，防止正则替换或注入导致文件损坏。
 *
 * @param {string} svg
 * @param {string} label
 */
export function assertValidSvg(svg, label = "SVG") {
  if (typeof svg !== "string" || svg.trim().length === 0) {
    throw new Error(`${label} 输出为空`);
  }
  const openCount = (svg.match(/<svg[\s>]/g) || []).length;
  const closeCount = (svg.match(/<\/svg>/g) || []).length;
  if (openCount === 0 || openCount !== closeCount) {
    throw new Error(`${label} 标签不成对: <svg>=${openCount}, </svg>=${closeCount}`);
  }
}

/**
 * 将 github-readme-stats 生成的带 CSS 动画卡片转换为静态 SVG。
 *
 * 上游卡片依赖 @keyframes 渐显（`.stagger { opacity: 0; animation: fadeIn ... }`）
 * 以及 @keyframes rankAnimation 终态控制圆环进度；静态化时需剥离动画并保留终态样式。
 *
 * @param {string} svg
 * @returns {string}
 */
export function staticizeStatsSvg(svg) {
  assertValidSvg(svg, "原始统计卡");

  const hasRankCircle = /<circle class="rank-circle"/.test(svg);
  const rankMatch = svg.match(
    /@keyframes\s+rankAnimation\s*\{[\s\S]*?to\s*\{\s*stroke-dashoffset:\s*([\d.]+)/,
  );
  const finalOffset = rankMatch ? rankMatch[1] : null;

  if (hasRankCircle && !finalOffset) {
    throw new Error("未找到 rankAnimation 终态 stroke-dashoffset，上游模板可能已变更");
  }

  let out = svg
    .replace(/@keyframes[^{]*\{(?:[^{}]|\{[^{}]*\})*\}/g, "")
    // 排除引号、尖括号和花括号，避免吞掉无分号结尾的内联 style 或 CSS 规则块
    .replace(/animation(-[a-z]+)?:[^;"<>}]*;?/g, "")
    .replace(/opacity:\s*0;/g, "opacity: 1;")
    .replace(/\.stagger\s*\{[^}]*\}/g, ".stagger { opacity: 1; }");

  if (finalOffset) {
    out = out.replace(
      /<circle class="rank-circle"/,
      `<circle class="rank-circle" style="stroke-dashoffset: ${finalOffset}"`,
    );
  }

  assertValidSvg(out, "静态化统计卡");
  if (/\.stagger\s*\{[^}]*opacity:\s*0/.test(out)) {
    throw new Error("静态化统计卡仍残留 opacity: 0");
  }

  return out;
}

/**
 * 从根 <svg> 标签解析 viewBox；若缺失则回退至 width/height 属性。
 *
 * @param {string} svg
 * @returns {{ minX: number, minY: number, width: number, height: number }}
 */
export function parseSvgViewBox(svg) {
  const rootMatch = svg.match(/<svg\b([^>]*)>/i);
  if (!rootMatch) {
    throw new Error("未找到 <svg> 根标签");
  }
  const attrs = rootMatch[1];

  const vbMatch = attrs.match(/\bviewBox=["']([^"']+)["']/i);
  if (vbMatch) {
    const parts = vbMatch[1].trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts.every(Number.isFinite)) {
      const [minX, minY, width, height] = parts;
      if (width > 0 && height > 0) {
        return { minX, minY, width, height };
      }
    }
    throw new Error(`非法 viewBox: ${vbMatch[1]}`);
  }

  const widthMatch = attrs.match(/\bwidth=["']([\d.]+)(?:px)?["']/i);
  const heightMatch = attrs.match(/\bheight=["']([\d.]+)(?:px)?["']/i);
  if (widthMatch && heightMatch) {
    const width = Number(widthMatch[1]);
    const height = Number(heightMatch[1]);
    if (width > 0 && height > 0) {
      return { minX: 0, minY: 0, width, height };
    }
  }

  throw new Error("无法从 <svg> 解析 viewBox 或宽高");
}

/**
 * 更新根 <svg> 的 viewBox，并按比例同步数值型的 height 属性避免拉伸变形。
 *
 * @param {string} svg
 * @param {{ minX: number, minY: number, width: number, height: number }} nextBox
 * @param {number} prevHeight
 * @returns {string}
 */
export function rewriteSvgViewBox(svg, nextBox, prevHeight) {
  const formatted = `${nextBox.minX} ${nextBox.minY} ${nextBox.width} ${nextBox.height}`;

  return svg.replace(/<svg\b([^>]*)>/i, (_, attrs) => {
    let updated = /\bviewBox=["'][^"']*["']/i.test(attrs)
      ? attrs.replace(/\bviewBox=["'][^"']*["']/i, `viewBox="${formatted}"`)
      : `${attrs} viewBox="${formatted}"`;

    if (prevHeight > 0) {
      updated = updated.replace(
        /\bheight=["']([\d.]+)(px)?["']/i,
        (_m, rawH, unit = "") => {
          const scaled = Number(((Number(rawH) * nextBox.height) / prevHeight).toFixed(2));
          return `height="${scaled}${unit}"`;
        },
      );
    }

    return `<svg${updated}>`;
  });
}

/**
 * 在最外层根 </svg> 之前插入内容，避免误命中内部嵌套的图标 </svg>。
 *
 * @param {string} svg
 * @param {string} fragment
 * @returns {string}
 */
export function appendBeforeClosingSvg(svg, fragment) {
  const idx = svg.toLowerCase().lastIndexOf("</svg>");
  if (idx === -1) {
    throw new Error("未找到根 </svg> 结束标签");
  }
  return `${svg.slice(0, idx)}${fragment}${svg.slice(idx)}`;
}
