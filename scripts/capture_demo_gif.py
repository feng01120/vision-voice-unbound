# -*- coding: utf-8 -*-
"""录制 demo/ 页面并导出 docs/demo.gif。

README 首屏那 15 秒动图必须来自真实运行。两种录制方式：

- `--mode x11`（默认）：Xvfb 起一块虚拟屏，chromium 以 GUI 模式跑在上面，
  ffmpeg 用 x11grab 抓屏。字重、动画、滚动都是真的，不依赖 Playwright 自带
  ffmpeg（那个版本常常和预装浏览器对不上）。
- `--mode playwright`：用 Playwright 的 record_video，机器上 ffmpeg 组件齐全时更省事。

    python3 scripts/capture_demo_gif.py --out docs/demo.gif --seconds 15
"""

import argparse
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEMO = (ROOT / 'demo' / 'index.html').as_uri()


def interactions(page, width: int, height: int) -> bool:
    """按真人顺序点一遍：开面板 → 套政务预设 → 连读高亮 → 字幕 → 收起。

    只用页面级的稳定选择器和库自己的快捷键，不按文本点——正文里也有「页面导航」
    这类字眼，按文本点会误触链接、跳去新标签页，录出来的动图就是一片空白。
    """
    page.wait_for_timeout(1400)
    page.click('#a11yToggle')          # 开面板
    page.wait_for_timeout(900)
    page.mouse.move(width * 0.45, height * 0.55)
    page.wait_for_timeout(600)
    page.click('button[data-preset="gov"]')   # 政务便民：字号、行距、链接高亮一起变
    page.wait_for_timeout(1600)
    page.keyboard.press('Alt+r')       # 连读：段落高亮 + 大字幕
    page.wait_for_timeout(1800)
    page.mouse.wheel(0, 420)
    page.wait_for_timeout(1200)
    page.keyboard.press('Alt+c')       # 字幕条
    page.wait_for_timeout(1600)
    page.keyboard.press('Alt+a')       # 收起面板，留干净收尾
    page.wait_for_timeout(900)
    return page.url.startswith('file:')


def record_x11(workdir: Path, width: int, height: int, fps: int, duration: float) -> Path:
    from playwright.sync_api import sync_playwright

    display = ':99'
    out = workdir / 'screen.mp4'
    xvfb = subprocess.Popen(['Xvfb', display, '-screen', '0', '%dx%dx24' % (width, height)],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.2)
    env = dict(os.environ, DISPLAY=display)
    grab = subprocess.Popen(
        ['ffmpeg', '-y', '-v', 'error', '-f', 'x11grab', '-video_size', '%dx%d' % (width, height),
         '-framerate', str(fps), '-i', display, '-t', str(duration), '-pix_fmt', 'yuv420p',
         str(out)], env=env)
    time.sleep(0.6)
    try:
        with sync_playwright() as p:
            chrome = shutil.which('chromium') or shutil.which('chromium-browser')
            browser = p.chromium.launch(
                executable_path=chrome, headless=False,
                args=['--no-sandbox', '--disable-dev-shm-usage',
                      '--window-size=%d,%d' % (width, height), '--force-device-scale-factor=1'])
            # 视口要小于窗口：面板挂在视口右侧，视口等于窗口宽时会被窗口边缘切掉
            page = browser.new_page(viewport={'width': width - 40, 'height': height - 110},
                                    locale='zh-CN')
            page.goto(DEMO, wait_until='load')
            opened = interactions(page, width, height)
            print('页面导航：%s' % ('已打开' if opened else '未找到入口（动图仍可用）'))
            browser.close()
    finally:
        grab.wait(timeout=30)
        xvfb.send_signal(signal.SIGTERM)
        xvfb.wait(timeout=10)
    if not out.exists() or out.stat().st_size == 0:
        raise RuntimeError('抓屏失败')
    return out


def record_playwright(workdir: Path, width: int, height: int) -> Path:
    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        chrome = shutil.which('chromium') or shutil.which('chromium-browser')
        browser = p.chromium.launch(executable_path=chrome,
                                    args=['--no-sandbox', '--disable-dev-shm-usage'])
        ctx = browser.new_context(viewport={'width': width, 'height': height},
                                  record_video_dir=str(workdir),
                                  record_video_size={'width': width, 'height': height},
                                  locale='zh-CN')
        page = ctx.new_page()
        page.goto(DEMO, wait_until='load')
        interactions(page, width, height)
        video = page.video.path() if page.video else None
        ctx.close()
        browser.close()
    if not video:
        raise RuntimeError('未产生录像文件')
    return Path(video)


def to_gif(src: Path, out: Path, seconds: float, width: int, fps: int) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        palette = Path(tmp) / 'palette.png'
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-t', str(seconds), '-i', str(src),
                        '-vf', 'fps=%d,scale=%d:-1:flags=lanczos,palettegen' % (fps, width),
                        str(palette)], check=True)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-t', str(seconds), '-i', str(src),
                        '-i', str(palette), '-lavfi',
                        'fps=%d,scale=%d:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=3'
                        % (fps, width), str(out)], check=True)


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=str(ROOT / 'docs' / 'demo.gif'))
    ap.add_argument('--seconds', type=float, default=15)
    ap.add_argument('--width', type=int, default=960)
    ap.add_argument('--record-width', type=int, default=1366)
    ap.add_argument('--record-height', type=int, default=860)
    ap.add_argument('--fps', type=int, default=12)
    ap.add_argument('--mode', choices=['x11', 'playwright'], default='x11')
    args = ap.parse_args(argv)

    tools = ('ffmpeg', 'Xvfb') if args.mode == 'x11' else ('ffmpeg',)
    for tool in tools:
        if not shutil.which(tool):
            sys.exit('需要 %s' % tool)

    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        if args.mode == 'x11':
            src = record_x11(work, args.record_width, args.record_height,
                             args.fps, args.seconds + 2)
        else:
            src = record_playwright(work, args.record_width, args.record_height)
        to_gif(src, Path(args.out), args.seconds, args.width, args.fps)
    print('输出：%s（%.1f KB）' % (args.out, Path(args.out).stat().st_size / 1024))


if __name__ == '__main__':
    main()
