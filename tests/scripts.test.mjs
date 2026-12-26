import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  decorateSakuraSnakeSvg,
  decorateSakuraStatsSvg,
} from "../scripts/decorate-sakura.mjs";
import { decorateSnakeSvg } from "../scripts/decorate-snake.mjs";
import { decorateStatsSvg } from "../scripts/decorate-stats.mjs";
import { buildBannerSvg } from "../scripts/generate-banner.mjs";
import { buildBubbleSvg } from "../scripts/generate-bubble.mjs";
import { buildNowBarSvg } from "../scripts/generate-now-bar.mjs";
import {
  assertValidSvg,
  parseSvgViewBox,
  rewriteSvgViewBox,
  staticizeStatsSvg,
} from "../scripts/lib/svg-utils.mjs";
import { resolveProfileTheme } from "../scripts/lib/theme.mjs";

const SAMPLE_STATS_SVG = `<svg width="467" height="195" viewBox="0 0 467 195" xmlns="http://www.w3.org/2000/svg">
  <style>
    .stagger { opacity: 0; animation: fadeInAnimation 0.3s ease-in-out forwards; }
    .rank-circle-rim { stroke: #dc2626; fill: none; stroke-width: 6; opacity: 0.2; }
    @keyframes rankAnimation { from { stroke-dashoffset: 251.3; } to { stroke-dashoffset: 88.3019; } }
    @keyframes fadeInAnimation { from { opacity: 0; } to { opacity: 1; } }
  </style>
  <g data-testid="main-card-body" transform="translate(0, 55)">
    <g data-testid="rank-circle" transform="translate(390.5, 47.5)">
      <circle class="rank-circle-rim" cx="-10" cy="8" r="40" />
      <circle class="rank-circle" cx="-10" cy="8" r="40" />
    </g>
    <svg x="0" y="0">
      <g class="stagger" style="animation-delay: 450ms">
        <svg data-testid="icon" viewBox="0 0 16 16" width="16" height="16"><path d="M0 0h16v16H0z"/></svg>
        <text>Commits</text>
      </g>
    </svg>
  </g>
</svg>`;

const SAMPLE_SNAKE_SVG = `<svg viewBox="-16 -32 880 192" width="880" height="192" xmlns="http://www.w3.org/2000/svg">
  <style>.c { fill: #eef2f6; }</style>
  <rect class="c" x="0" y="0" width="11" height="11" />
</svg>`;

describe("svg-utils", () => {
  it("staticizeStatsSvg 剥离动画并固化 rank 终态与可见度", () => {
    const out = staticizeStatsSvg(SAMPLE_STATS_SVG);
    assert.doesNotMatch(out, /@keyframes/);
    assert.doesNotMatch(out, /animation-delay/);
    assert.match(out, /\.stagger\s*\{\s*opacity:\s*1;\s*\}/);
    assert.match(
      out,
      /<circle class="rank-circle" style="stroke-dashoffset: 88\.3019"/,
    );
    assert.match(out, /style=""/);
    assertValidSvg(out, "test-stats");
  });

  it("staticizeStatsSvg 在缺失 rankAnimation 时主动报错", () => {
    const broken = SAMPLE_STATS_SVG.replace(/rankAnimation/, "otherAnim");
    assert.throws(() => staticizeStatsSvg(broken), /rankAnimation/);
  });

  it("parseSvgViewBox 与 rewriteSvgViewBox 正确解析并按比例扩展高度", () => {
    const box = parseSvgViewBox(SAMPLE_SNAKE_SVG);
    assert.deepEqual(box, { minX: -16, minY: -32, width: 880, height: 192 });

    const rewritten = rewriteSvgViewBox(
      SAMPLE_SNAKE_SVG,
      { minX: -16, minY: -48, width: 880, height: 208 },
      192,
    );
    assert.match(rewritten, /viewBox="-16 -48 880 208"/);
    assert.match(rewritten, /height="208"/);
  });
});

describe("decorateSnakeSvg (原圣诞脚本)", () => {
  for (const variant of ["light", "dark"]) {
    it(`为 ${variant} 主题注入圣诞灯串、圣诞树与飘雪动画`, () => {
      const decorated = decorateSnakeSvg(SAMPLE_SNAKE_SVG, variant);
      assertValidSvg(decorated, `snake-${variant}`);
      assert.match(decorated, /data-xmas-decorated="true"/);
      assert.match(decorated, /viewBox="-16 -48 880 208"/);
      assert.match(decorated, /xmas-twinkle/);
      assert.match(decorated, /xmas-snow-a/);
      assert.match(decorated, /class="xmas-decorations"/);
      assert.doesNotMatch(decorated, /var\(--xmas-drop/);
    });
  }

  it("具备幂等性，重复调用不会重复注入", () => {
    const once = decorateSnakeSvg(SAMPLE_SNAKE_SVG, "light");
    const twice = decorateSnakeSvg(once, "light");
    assert.equal(once, twice);
  });
});

describe("decorateStatsSvg (原圣诞脚本)", () => {
  for (const variant of ["light", "dark"]) {
    it(`为 ${variant} 统计卡注入圣诞帽、冬青浆果、彩灯、拐杖糖纹与飘雪`, () => {
      const staticSvg = staticizeStatsSvg(SAMPLE_STATS_SVG);
      const decorated = decorateStatsSvg(staticSvg, variant);
      assertValidSvg(decorated, `stats-${variant}`);
      assert.match(decorated, /data-xmas-decorated="true"/);
      assert.match(decorated, /class="xmas-santa-hat"/);
      assert.match(decorated, /translate\(382\.5, 72\.0\)/);
      assert.match(decorated, /class="xmas-holly"/);
      assert.match(decorated, /xmas-candy-/);
      assert.match(decorated, /xmas-twinkle/);
      assert.match(decorated, /xmas-snow-a/);
      const iconCloseIdx = decorated.indexOf("</svg>");
      const decoIdx = decorated.indexOf('class="xmas-decorations"');
      assert.ok(decoIdx > iconCloseIdx, "装饰层必须注入在最外层根 </svg> 前，而非嵌套图标内");
    });
  }

  it("具备幂等性，重复调用不会重复注入", () => {
    const staticSvg = staticizeStatsSvg(SAMPLE_STATS_SVG);
    const once = decorateStatsSvg(staticSvg, "dark");
    const twice = decorateStatsSvg(once, "dark");
    assert.equal(once, twice);
  });
});

describe("sakura theme & profile SVGs", () => {
  it("resolveProfileTheme 仅在 12 月默认启用圣诞主题并支持显式覆盖", () => {
    assert.equal(resolveProfileTheme("", new Date("2026-12-26T00:00:00Z")), "christmas");
    assert.equal(resolveProfileTheme("", new Date("2026-11-30T15:59:59Z")), "sakura");
    assert.equal(resolveProfileTheme("", new Date("2026-11-30T16:00:00Z")), "christmas");
    assert.equal(resolveProfileTheme("", new Date("2027-01-01T00:00:00Z")), "sakura");
    assert.equal(resolveProfileTheme("sakura", new Date("2026-12-26T00:00:00Z")), "sakura");
    assert.equal(resolveProfileTheme("christmas", new Date("2026-05-01T00:00:00Z")), "christmas");
  });

  it("decorateSakuraStatsSvg 与 decorateSakuraSnakeSvg 输出合法且幂等", () => {
    const staticSvg = staticizeStatsSvg(SAMPLE_STATS_SVG);
    for (const variant of ["light", "dark"]) {
      const s1 = decorateSakuraStatsSvg(staticSvg, variant);
      assertValidSvg(s1, `sakura-stats-${variant}`);
      assert.match(s1, /data-sakura-decorated="true"/);
      assert.match(s1, /class="sakura-bow"/);
      assert.equal(s1, decorateSakuraStatsSvg(s1, variant));
      assert.ok(s1.indexOf('class="sakura-decorations"') > s1.indexOf("</svg>"));

      const n1 = decorateSakuraSnakeSvg(SAMPLE_SNAKE_SVG, variant);
      assertValidSvg(n1, `sakura-snake-${variant}`);
      assert.match(n1, /data-sakura-decorated="true"/);
      assert.match(n1, /sk-petal-a/);
      assert.equal(n1, decorateSakuraSnakeSvg(n1, variant));
    }
  });

  it("buildBannerSvg / buildBubbleSvg / buildNowBarSvg 输出严格转义的双主题 SVG", () => {
    const rawAmp = /&(?!(?:amp|lt|gt|quot|apos|#\d+);)/;
    for (const variant of ["light", "dark"]) {
      const banner = buildBannerSvg(variant);
      assertValidSvg(banner, `banner-${variant}`);
      assert.doesNotMatch(banner, rawAmp);
      assert.match(banner, /<animate attributeName="d"/);

      for (const lang of ["en", "zh"]) {
        const bubble = buildBubbleSvg(variant, lang);
        assertValidSvg(bubble, `bubble-${lang}-${variant}`);
        assert.match(bubble, /Voyage Evermore, Starlit Dawn/);
        assert.doesNotMatch(bubble, rawAmp);

        const nowBar = buildNowBarSvg(variant, lang);
        assertValidSvg(nowBar, `now-bar-${lang}-${variant}`);
        assert.doesNotMatch(nowBar, rawAmp);
      }
    }
  });
});
