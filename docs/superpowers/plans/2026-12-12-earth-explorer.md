# 地球转转 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现一个可离线安装、以可旋转 3D 地球为入口、面向 4–6 岁亲子共学的首版探索 PWA。

**Architecture:** React/TypeScript 单页应用，react-globe.gl 负责地球渲染，静态内容经 Zod 校验后进入独立内容仓库；知识卡、语音、互动、印章和家长设置互不依赖地球内部实现。所有核心资源本地打包，WebGL、音频或本地存储失败时均有降级。

**Tech Stack:** React、TypeScript、Vite、Tailwind CSS v4、react-globe.gl、three-globe、Three.js、Radix UI、Zod、vite-plugin-pwa、Vitest、Testing Library、Playwright。

---

## 文件结构

```text
src/
  app/App.tsx
  app/App.test.tsx
  app/app-state.ts
  components/artwork/SpotArtwork.tsx
  components/artwork/GuideMascot.tsx
  components/globe/EarthGlobe.tsx
  components/globe/WorldMapFallback.tsx
  components/guide/GuideOverlay.tsx
  components/knowledge/KnowledgePanel.tsx
  components/knowledge/InteractionPrompt.tsx
  components/parent/ParentGate.tsx
  components/stamps/StampBook.tsx
  components/ui/Button.tsx
  components/ui/IconButton.tsx
  components/ui/Modal.tsx
  content/schema.ts
  content/spots.ts
  content/spots.test.ts
  lib/audio.ts
  lib/audio.test.ts
  lib/progress.ts
  lib/progress.test.ts
  lib/webgl.ts
  lib/webgl.test.ts
  styles/global.css
  main.tsx
public/
  audio/*.m4a
  icons/icon.svg
  icons/icon-192.png
  icons/icon-512.png
tests/
  earth-explorer.spec.ts
docs/
  delivery/acceptance-evidence.md
```

## Task 1: 工程脚手架、设计令牌与基础按钮

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/main.tsx`
- Create: `src/styles/global.css`
- Create: `src/app/App.tsx`
- Create: `src/app/App.test.tsx`
- Create: `src/components/ui/Button.tsx`
- Create: `src/components/ui/IconButton.tsx`

- [ ] **Step 1: 写首屏失败测试**

```tsx
// src/app/App.test.tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('shows the earth explorer heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: '地球转转' })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run: `pnpm vitest run src/app/App.test.tsx`
Expected: FAIL，提示找不到 `./App` 或 React 依赖。

- [ ] **Step 3: 创建工程与最小实现**

```json
{
  "name": "earth-spin",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "check": "tsc --noEmit"
  }
}
```

安装依赖：

```bash
pnpm add react react-dom react-globe.gl three zod @radix-ui/react-dialog @radix-ui/react-switch lucide-react
pnpm add -D typescript vite @vitejs/plugin-react tailwindcss @tailwindcss/vite vitest jsdom @testing-library/react @testing-library/jest-dom @playwright/test @types/react @types/react-dom @types/three vite-plugin-pwa
```

`App.tsx` 至少渲染 `<h1>地球转转</h1>`。`global.css` 使用设计文档中的全部色板、间距、圆角、按钮尺寸和字体令牌。

- [ ] **Step 4: 运行测试和类型检查**

Run: `pnpm vitest run src/app/App.test.tsx && pnpm check`
Expected: PASS，0 个类型错误。

- [ ] **Step 5: 提交**

```bash
git add package.json pnpm-lock.yaml tsconfig.json vite.config.ts index.html src
git commit -m "feat: scaffold earth explorer app"
```

## Task 2: 内容 Schema、12 条知识点与本地进度

**Files:**
- Create: `src/content/schema.ts`
- Create: `src/content/spots.ts`
- Create: `src/content/spots.test.ts`
- Create: `src/lib/progress.ts`
- Create: `src/lib/progress.test.ts`

- [ ] **Step 1: 写内容与进度失败测试**

```ts
// src/content/spots.test.ts
import { describe, expect, it } from 'vitest';
import { knowledgeSpots, parseKnowledgeSpots } from './spots';

describe('knowledge spots', () => {
  it('contains 12 valid spots, three per theme', () => {
    const parsed = parseKnowledgeSpots(knowledgeSpots);
    expect(parsed).toHaveLength(12);
    expect(new Set(parsed.map((spot) => spot.theme))).toEqual(
      new Set(['life', 'earth-science', 'natural-history', 'astronomy']),
    );
    for (const theme of ['life', 'earth-science', 'natural-history', 'astronomy']) {
      expect(parsed.filter((spot) => spot.theme === theme)).toHaveLength(3);
    }
  });

  it('keeps astronomy locations optional', () => {
    expect(parseKnowledgeSpots(knowledgeSpots).filter((spot) => spot.theme === 'astronomy').every((spot) => spot.location === null)).toBe(true);
  });
});
```

```ts
// src/lib/progress.test.ts
import { describe, expect, it } from 'vitest';
import { loadProgress, markDiscovered, saveProgress } from './progress';

describe('progress store', () => {
  it('persists discovered ids and guide completion', () => {
    const storage = new Map<string, string>();
    const adapter = {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => void storage.set(key, value),
    };
    const next = markDiscovered({ version: 1, discoveredIds: [], guideCompleted: false }, 'african-elephant');
    saveProgress(adapter, next);
    expect(loadProgress(adapter)).toEqual({ version: 1, discoveredIds: ['african-elephant'], guideCompleted: false });
  });
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run: `pnpm vitest run src/content/spots.test.ts src/lib/progress.test.ts`
Expected: FAIL，模块或导出函数不存在。

- [ ] **Step 3: 实现 Schema、12 条内容和进度存储**

内容必须包含设计文档中的 12 个 ID：

```text
african-elephant, giant-panda, polar-bear,
volcano, rainforest, ocean,
dinosaur, early-human, ancient-ocean-life,
moon, sun, solar-system
```

每条数据必须包含：主题、标题、地球坐标或 `null`、插画路径和 alt、语音路径和完整字幕、2–3 句讲解、一个 `tap-choice` 互动、印章、至少一个来源链接、`reviewStatus: "approved"`。

进度存储使用键 `earth-spin:progress:v1`，解析失败时返回空进度，不抛出到 UI。

- [ ] **Step 4: 运行测试**

Run: `pnpm vitest run src/content/spots.test.ts src/lib/progress.test.ts`
Expected: PASS，12 个知识点和持久化测试通过。

- [ ] **Step 5: 提交**

```bash
git add src/content src/lib/progress.ts src/lib/progress.test.ts
git commit -m "feat: add knowledge content and progress storage"
```

## Task 3: 生成地球资源、12 张 SVG 插画与中文语音

**Files:**
- Create: `public/audio/*.m4a`
- Create: `src/components/artwork/SpotArtwork.tsx`
- Create: `src/components/artwork/GuideMascot.tsx`
- Create: `public/icons/icon.svg`
- Create: `public/icons/icon-192.png`
- Create: `public/icons/icon-512.png`

- [ ] **Step 1: 写资源完整性失败测试**

```ts
// src/content/assets.test.ts
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { knowledgeSpots } from './spots';

describe('local assets', () => {
  it('has every referenced audio and illustration source', () => {
    for (const spot of knowledgeSpots) {
      expect(existsSync(resolve('public', spot.narration.src.replace(/^\//, ''))), spot.narration.src).toBe(true);
      expect(existsSync(resolve('public', spot.illustration.src.replace(/^\//, ''))), spot.illustration.src).toBe(true);
    }
  });
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run: `pnpm vitest run src/content/assets.test.ts`
Expected: FAIL，音频或插画文件缺失。

- [ ] **Step 3: 创建统一风格的 12 张 SVG 插画**

插画由 `SpotArtwork` 组件按 `spot.id` 输出内联 SVG，统一 `1.75px` 深青描边、暖纸底和低饱和自然色。覆盖大象、熊猫、北极熊、火山、雨林、海洋、恐龙、早期人类、远古海洋生命、月球、太阳和太阳系。

- [ ] **Step 4: 用本机中文语音生成音频**

```bash
mkdir -p public/audio
say -v Tingting -r 155 -o /private/tmp/african-elephant.aiff "非洲象是陆地上最大的动物。它用长长的鼻子呼吸、闻味道，还能吸水喝。"
afconvert -f m4af -d aac -b 64000 /private/tmp/african-elephant.aiff public/audio/african-elephant.m4a
```

对 12 条字幕逐条执行相同命令，输出文件名与内容数据一致，完成后删除 `/private/tmp/*.aiff` 中本轮生成的文件。

- [ ] **Step 5: 生成 PWA 图标并验证资源**

Run: `pnpm vitest run src/content/assets.test.ts`
Expected: PASS，12 条音频和插画引用均存在。

- [ ] **Step 6: 提交**

```bash
git add public src/components/artwork src/content/assets.test.ts
git commit -m "feat: add local artwork and narration assets"
```

## Task 4: 可旋转地球、热点与 2D 降级

**Files:**
- Create: `src/lib/webgl.ts`
- Create: `src/lib/webgl.test.ts`
- Create: `src/components/globe/EarthGlobe.tsx`
- Create: `src/components/globe/WorldMapFallback.tsx`
- Modify: `src/app/App.tsx`

- [ ] **Step 1: 写 WebGL 能力失败测试**

```ts
// src/lib/webgl.test.ts
import { describe, expect, it } from 'vitest';
import { supportsWebGL } from './webgl';

describe('supportsWebGL', () => {
  it('returns false when canvas context is unavailable', () => {
    const canvas = document.createElement('canvas');
    canvas.getContext = () => null;
    expect(supportsWebGL(() => canvas)).toBe(false);
  });
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run: `pnpm vitest run src/lib/webgl.test.ts`
Expected: FAIL，`supportsWebGL` 不存在。

- [ ] **Step 3: 实现地球与 2D 降级**

`EarthGlobe` 使用 `react-globe.gl`：

- 默认 90 秒自转一周，触摸时暂停
- 地球海洋为深青，陆地使用暖纸色多边形
- 12 个 HTML 热点按钮，热区 64px
- 点击热点后暂停旋转并飞向指定经纬度
- `prefers-reduced-motion` 下关闭自转和飞行动画
- WebGL 不可用时渲染 `WorldMapFallback`，热点仍可点击

- [ ] **Step 4: 运行测试、类型检查与本地构建**

Run: `pnpm vitest run src/lib/webgl.test.ts && pnpm check && pnpm build`
Expected: PASS，构建成功。

- [ ] **Step 5: 提交**

```bash
git add src/lib/webgl.ts src/lib/webgl.test.ts src/components/globe src/app/App.tsx
git commit -m "feat: add interactive globe with 2d fallback"
```

## Task 5: 知识卡、语音、互动与天空模式

**Files:**
- Create: `src/lib/audio.ts`
- Create: `src/lib/audio.test.ts`
- Create: `src/components/knowledge/KnowledgePanel.tsx`
- Create: `src/components/knowledge/InteractionPrompt.tsx`
- Create: `src/app/app-state.ts`
- Modify: `src/app/App.tsx`

- [ ] **Step 1: 写音频失败降级测试**

```ts
// src/lib/audio.test.ts
import { describe, expect, it, vi } from 'vitest';
import { playNarration } from './audio';

describe('playNarration', () => {
  it('returns failed state and keeps transcript available when audio throws', async () => {
    const result = await playNarration('/missing.m4a', async () => {
      throw new Error('decode failed');
    });
    expect(result).toEqual({ status: 'failed', showTranscript: true });
  });
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run: `pnpm vitest run src/lib/audio.test.ts`
Expected: FAIL，模块不存在。

- [ ] **Step 3: 实现知识卡与互动**

知识卡从右侧打开，包含插画、播放/重播、同步字幕、讲解、单一互动和“回到地球”。互动答错不显示失败，只提供温和提示并允许再次选择。完成互动后触发 `onComplete(spot.id)`。

- [ ] **Step 4: 实现天空模式**

点击“天空”后切换右侧天体入口，地球缩小并变暗。月球、太阳、太阳系使用与知识卡相同的完成和印章逻辑。

- [ ] **Step 5: 运行测试与构建**

Run: `pnpm vitest run src/lib/audio.test.ts && pnpm check && pnpm build`
Expected: PASS。

- [ ] **Step 6: 提交**

```bash
git add src/lib/audio.ts src/lib/audio.test.ts src/components/knowledge src/app
git commit -m "feat: add knowledge cards audio and interactions"
```

## Task 6: 首次引导、印章册与家长入口

**Files:**
- Create: `src/components/guide/GuideOverlay.tsx`
- Create: `src/components/stamps/StampBook.tsx`
- Create: `src/components/parent/ParentGate.tsx`
- Create: `src/components/ui/Modal.tsx`
- Modify: `src/app/App.tsx`

- [ ] **Step 1: 写首次引导与家长门禁测试**

```tsx
// src/components/guide/GuideOverlay.test.tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GuideOverlay } from './GuideOverlay';

describe('GuideOverlay', () => {
  it('starts the elephant discovery and can be skipped', () => {
    const onFindElephant = vi.fn();
    const onSkip = vi.fn();
    render(<GuideOverlay onFindElephant={onFindElephant} onSkip={onSkip} />);
    fireEvent.click(screen.getByRole('button', { name: /找非洲象/ }));
    fireEvent.click(screen.getByRole('button', { name: /跳过引导/ }));
    expect(onFindElephant).toHaveBeenCalledOnce();
    expect(onSkip).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run: `pnpm vitest run src/components/guide/GuideOverlay.test.tsx`
Expected: FAIL，组件不存在。

- [ ] **Step 3: 实现三个入口**

- 首次引导显示小宇航员和“找非洲象”脉冲提示，可跳过。
- 印章册显示 12 个位置，已完成印章有图形和名称。
- 家长入口长按 2 秒进入，含声音、来源和清除进度；清除必须二次确认。

- [ ] **Step 4: 运行测试**

Run: `pnpm vitest run src/components/guide src/components/stamps src/components/parent`
Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add src/components/guide src/components/stamps src/components/parent src/components/ui/Modal.tsx src/app/App.tsx
git commit -m "feat: add guide stamps and parent controls"
```

## Task 7: PWA、离线缓存与内容构建校验

**Files:**
- Create: `src/pwa/registerSW.ts`
- Create: `src/content/validate-content.ts`
- Modify: `vite.config.ts`
- Modify: `src/main.tsx`
- Modify: `package.json`

- [ ] **Step 1: 写内容构建校验测试**

```ts
// src/content/validate-content.test.ts
import { describe, expect, it } from 'vitest';
import { validateContent } from './validate-content';

describe('validateContent', () => {
  it('rejects a spot without a transcript', () => {
    expect(() => validateContent([{ id: 'broken', narration: { src: '/a.m4a', transcript: '' } }])).toThrow();
  });
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run: `pnpm vitest run src/content/validate-content.test.ts`
Expected: FAIL，模块不存在。

- [ ] **Step 3: 实现 PWA 与构建校验**

`vite-plugin-pwa` 使用 `registerType: 'prompt'`，预缓存应用壳、12 条音频、插画、地球数据与图标。`package.json` 的 `build` 先执行内容校验，再执行 TypeScript 和 Vite 构建。

- [ ] **Step 4: 验证离线构建**

Run: `pnpm build`
Expected: 构建成功，生成 `dist/sw.js` 和 manifest。

- [ ] **Step 5: 提交**

```bash
git add vite.config.ts src/pwa src/content/validate-content* package.json pnpm-lock.yaml
git commit -m "feat: add pwa and content build validation"
```

## Task 8: 响应式、可访问性与视觉验收

**Files:**
- Modify: `src/styles/global.css`
- Modify: `src/components/**`
- Create: `tests/visual.spec.ts`

- [ ] **Step 1: 写布局与 AX 失败测试**

```ts
// tests/visual.spec.ts
import { expect, test } from '@playwright/test';

for (const viewport of [{ width: 1180, height: 820 }, { width: 1024, height: 768 }]) {
  test(`no horizontal overflow at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow).toBe(false);
    await expect(page.getByRole('heading', { name: '地球转转' })).toBeVisible();
  });
}
```

- [ ] **Step 2: 运行并确认失败或发现布局问题**

Run: `pnpm exec playwright test tests/visual.spec.ts`
Expected: 首次运行先记录真实失败或通过；任何横向溢出都不得保留。

- [ ] **Step 3: 修复响应式与可访问性**

- 四类按钮均有 `aria-label`
- 焦点环 2px
- 对比度达到 WCAG AA
- 知识卡在窄屏改底部抽屉
- `prefers-reduced-motion` 关闭循环动效
- 所有交互可键盘操作
- 不出现横向溢出

- [ ] **Step 4: 截图验收**

Run: `pnpm exec playwright test tests/visual.spec.ts --update-snapshots`
Expected: 生成 1180×820 和 1024×768 基准截图，人工检查排版、留白、层级和触控尺寸。

- [ ] **Step 5: 提交**

```bash
git add src/styles src/components tests/visual.spec.ts tests/visual.spec.ts-snapshots
git commit -m "test: verify responsive and accessible layouts"
```

## Task 9: 单元、组件和端到端完整验证

**Files:**
- Create: `tests/earth-explorer.spec.ts`
- Modify: `docs/delivery/acceptance-evidence.md`

- [ ] **Step 1: 写核心 E2E**

```ts
// tests/earth-explorer.spec.ts
import { expect, test } from '@playwright/test';

test('first guide opens elephant and grants a stamp', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /找非洲象/ }).click();
  await expect(page.getByRole('dialog')).toContainText('非洲象');
  await page.getByRole('button', { name: /河流/ }).click();
  await expect(page.getByText(/第一枚印章/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: /印章册/ })).toBeVisible();
});
```

- [ ] **Step 2: 运行全部自动测试**

Run: `pnpm test && pnpm check && pnpm build && pnpm exec playwright test`
Expected: 所有测试通过，构建成功。

- [ ] **Step 3: 离线验证**

Run: `pnpm preview --host 127.0.0.1 --port 4173`，首次加载后切换到浏览器离线模式，重新加载并打开一个知识点。
Expected: 应用壳、插画、音频和知识卡均可使用。

- [ ] **Step 4: 更新验收证据**

在 `docs/delivery/acceptance-evidence.md` 中记录命令、结果、截图路径、版本和未验证项。

- [ ] **Step 5: 提交**

```bash
git add tests docs/delivery/acceptance-evidence.md
git commit -m "test: verify earth explorer end to end"
```

## Task 10: 评审、交付文档与发布准备

**Files:**
- Create: `README.md`
- Create: `docs/delivery/release-notes.md`
- Modify: `docs/delivery/agent-run-ledger.md`
- Modify: `docs/delivery/acceptance-evidence.md`

- [ ] **Step 1: 运行最终验证**

Run: `pnpm test && pnpm check && pnpm build && pnpm exec playwright test`
Expected: 全部通过，输出干净。

- [ ] **Step 2: 自审差异**

Run: `git diff master...HEAD --stat && git diff master...HEAD --check`
Expected: 只包含设计、实现、测试和交付文档，无尾随空格或冲突标记。

- [ ] **Step 3: 独立评审**

使用 read-only reviewer 视角检查：儿童安全、内容准确性、触控尺寸、WebGL 降级、PWA 缓存、隐私和无障碍。发现项记录到 `acceptance-evidence.md`，高严重度问题修复后重跑验证。

- [ ] **Step 4: 更新运行台账与发布说明**

记录角色、预算、重试、变更文件、测试证据、未验证项、回滚路径和下一版本候选。

- [ ] **Step 5: 提交并合并**

```bash
git add README.md docs/delivery
git commit -m "docs: add delivery evidence and release notes"
git switch master
git merge --no-ff feature/earth-explorer
```

- [ ] **Step 6: 部署准备**

确认目标 HTTPS 静态托管环境、构建产物版本、缓存头和上一版本回滚目录。若目标环境未提供，保留构建产物并明确标记“待部署验收”，不得把本地通过当作线上交付完成。
