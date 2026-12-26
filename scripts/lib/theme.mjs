/**
 * ShaddockNH3 主页共享配色与季节主题判定。
 * - 浅色：Rosé Pine Dawn（丝绒玫瑰 · 低饱和暖奶油粉）
 * - 深色：Catppuccin Mocha（柔雾樱芋 · 奶油金 × 柔樱 × 芋紫）
 * - 12 月（北京时间 UTC+8）复用原本的圣诞主题脚本，其余月份使用 sakura 主题。
 * 可通过环境变量 PROFILE_THEME=sakura|christmas 显式覆盖。
 */

export const SAKURA_PALETTES = {
  light: {
    // Rosé Pine Dawn
    bgStart: "#faf4ed",
    bgMid: "#f6ebe6",
    bgEnd: "#f2e6ea",
    border: "rgba(180, 99, 122, 0.18)",
    grid: "rgba(180, 99, 122, 0.055)",
    glow: "#d7827e",
    glowOp: "0.22",
    glowSecondary: "#c4a7e7",
    glowSecondaryOp: "0.16",
    primary: "#b4637a",
    primarySoft: "#d7827e",
    secondary: "#907aa9",
    accentCream: "#ea9d34",
    title: "#575279",
    titleMid: "#8f5b72",
    titleEnd: "#b4637a",
    subtitle: "#6e6a86",
    pillBg: "rgba(255, 250, 243, 0.84)",
    pillBorder: "rgba(180, 99, 122, 0.24)",
    pillText: "#9a4e67",
    wave1: [
      ["#fffaf3", "0.78"],
      ["#f2d6d3", "0.48"],
      ["#fffaf3", "0.72"],
    ],
    wave2: [
      ["#e4d9ee", "0.28"],
      ["#fffaf3", "0.65"],
      ["#f2d5dc", "0.30"],
    ],
    motifStroke: "rgba(180, 99, 122, 0.34)",
    motifSoft: "rgba(144, 122, 169, 0.26)",
    moonFill: "rgba(255, 250, 243, 0.55)",
    sparkColors: ["#d7827e", "#ea9d34", "#907aa9", "#d7827e"],
    bubbleBg: "#fffaf3",
    bubbleBorder: "rgba(180, 99, 122, 0.26)",
    bubbleLabel: "#b4637a",
    bubbleText: "#575279",
    petalColors: ["#ebbcba", "#f2d6d3", "#c4a7e7"],
    starColor: "#ea9d34",
    stats: {
      theme: "default",
      title_color: "b4637a",
      icon_color: "907aa9",
      text_color: "575279",
      ring_color: "d7827e",
      border_color: "e8dad6",
    },
    snake: {
      snakeColor: "#907aa9",
      dots: ["#f4ede8", "#f2d6d3", "#e6b8b8", "#d7827e", "#b4637a"],
    },
  },
  dark: {
    // Catppuccin Mocha
    bgStart: "#181825",
    bgMid: "#1e1e2e",
    bgEnd: "#252035",
    border: "rgba(245, 194, 231, 0.18)",
    grid: "rgba(245, 194, 231, 0.05)",
    glow: "#f5c2e7",
    glowOp: "0.16",
    glowSecondary: "#cba6f7",
    glowSecondaryOp: "0.18",
    primary: "#f5c2e7",
    primarySoft: "#f2cdcd",
    secondary: "#cba6f7",
    accentCream: "#f5e0dc",
    title: "#f5e0dc",
    titleMid: "#f5c2e7",
    titleEnd: "#cba6f7",
    subtitle: "#bac2de",
    pillBg: "rgba(49, 50, 68, 0.68)",
    pillBorder: "rgba(245, 194, 231, 0.28)",
    pillText: "#f5c2e7",
    wave1: [
      ["#cba6f7", "0.14"],
      ["#f5c2e7", "0.15"],
      ["#f2cdcd", "0.10"],
    ],
    wave2: [
      ["#f5c2e7", "0.08"],
      ["#cba6f7", "0.10"],
      ["#b4befe", "0.10"],
    ],
    motifStroke: "rgba(245, 194, 231, 0.34)",
    motifSoft: "rgba(203, 166, 247, 0.24)",
    moonFill: "none",
    sparkColors: ["#f5c2e7", "#f9e2af", "#cba6f7", "#f2cdcd"],
    bubbleBg: "#1e1e2e",
    bubbleBorder: "rgba(245, 194, 231, 0.28)",
    bubbleLabel: "#f5c2e7",
    bubbleText: "#cdd6f4",
    petalColors: ["#f5c2e7", "#f2cdcd", "#cba6f7"],
    starColor: "#f9e2af",
    stats: {
      theme: "dracula",
      title_color: "f5c2e7",
      icon_color: "cba6f7",
      text_color: "cdd6f4",
      ring_color: "f5c2e7",
      border_color: "313244",
    },
    snake: {
      snakeColor: "#cba6f7",
      dots: ["#1e1e2e", "#313244", "#58446c", "#b889c7", "#f5c2e7"],
    },
  },
};

/**
 * 解析当前生效的主页主题（北京时间 UTC+8：仅 12 月启用圣诞主题）。
 *
 * @param {string | undefined} [override]
 * @param {Date} [now]
 * @returns {"sakura" | "christmas"}
 */
export function resolveProfileTheme(override = process.env.PROFILE_THEME, now = new Date()) {
  const normalized = typeof override === "string" ? override.trim().toLowerCase() : "";
  if (normalized === "christmas" || normalized === "xmas") {
    return "christmas";
  }
  if (normalized === "sakura" || normalized === "default") {
    return "sakura";
  }
  const cstDate = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  return cstDate.getUTCMonth() === 11 ? "christmas" : "sakura";
}
