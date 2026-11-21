/*! inclusive-layer v0.3.2 | MIT | 启明通听（Vision & Voice Unbound）：可嵌入网页的无障碍增强层，提供朗读、视觉辅助、页面自检，以及可插拔的本地实时字幕（浏览器识别 / sherpa-onnx / 标签页音频扩展）。零运行时依赖。 */

/* ===== inline css ===== */
(function (IL) {
  IL.css = "/* inclusive-layer · Shadow DOM 内 UI 样式\n * 构建时会被内联进 dist/inclusive-layer.js（IL.css），因此只需一条脚本即可接入。\n */\n\n/* ---------- 悬浮入口 ---------- */\n.il-float-entry {\n  position: fixed;\n  right: 16px;\n  bottom: 16px;\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  min-height: 48px;\n  padding: 10px 16px;\n  border-radius: 999px;\n  border: 2px solid #fff;\n  background: #0b57d0;\n  color: #fff;\n  font-size: 14px;\n  font-weight: 600;\n  cursor: pointer;\n  box-shadow: 0 6px 22px rgba(0, 0, 0, .32);\n  pointer-events: auto;\n  z-index: 2147483000;\n  font-family: system-ui, -apple-system, \"Segoe UI\", \"PingFang SC\", \"Microsoft YaHei\", sans-serif;\n}\n.il-float-entry:hover { background: #0a4bb5; }\n.il-float-entry:focus-visible { outline: 3px solid #ffbf00; outline-offset: 3px; }\n.il-float-icon { font-size: 16px; line-height: 1; }\n\n/* ---------- 面板 ---------- */\n.il-panel {\n  position: fixed;\n  top: 12px;\n  right: 12px;\n  width: 368px;\n  max-width: calc(100vw - 24px);\n  max-height: calc(100vh - 24px);\n  overflow-y: auto;\n  overscroll-behavior: contain;\n  background: #fff;\n  color: #1b1b1b;\n  border: 1px solid #dfe3e8;\n  border-radius: 14px;\n  box-shadow: 0 12px 40px rgba(0, 0, 0, .28);\n  padding: 14px;\n  box-sizing: border-box;\n  pointer-events: auto;\n  z-index: 2147483001;\n  font-family: system-ui, -apple-system, \"Segoe UI\", \"PingFang SC\", \"Microsoft YaHei\", sans-serif;\n  font-size: 14px;\n  line-height: 1.6;\n  text-align: left;\n}\n\n.il-head { display: flex; align-items: flex-start; gap: 8px; margin-bottom: 8px; }\n.il-head-text { flex: 1; min-width: 0; }\n.il-title { font-size: 16px; font-weight: 700; }\n.il-subtitle { font-size: 12px; color: #5f6368; margin-top: 2px; }\n.il-close {\n  flex: none;\n  width: 36px;\n  height: 36px;\n  padding: 0;\n  font-size: 20px;\n  line-height: 1;\n  border-radius: 50%;\n  border: 1px solid #c9ced6;\n  background: #fff;\n  color: #1b1b1b;\n  cursor: pointer;\n}\n.il-close:hover { background: #f1f3f4; }\n\n/* ---------- 折叠分组 ---------- */\n.il-section {\n  border: 1px solid #e3e6ea;\n  border-radius: 12px;\n  margin: 8px 0;\n  padding: 0 10px 10px;\n  background: #fbfcfd;\n}\n.il-section-title {\n  cursor: pointer;\n  list-style: none;\n  font-size: 13px;\n  font-weight: 700;\n  color: #0b57d0;\n  padding: 10px 2px;\n  margin: 0;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  min-height: 40px;\n  box-sizing: border-box;\n}\n.il-section-title::-webkit-details-marker { display: none; }\n.il-section-title::after { content: '⌄'; font-size: 14px; color: #5f6368; }\n.il-section[open] .il-section-title::after { content: '⌃'; }\n.il-section-body { padding-top: 2px; }\n\n/* ---------- 通用控件 ---------- */\n.il-row { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0; }\n\n.il-btn {\n  appearance: none;\n  min-height: 36px;\n  padding: 7px 12px;\n  border: 1px solid #0b57d0;\n  border-radius: 8px;\n  background: #fff;\n  color: #0b57d0;\n  font-size: 13px;\n  font-weight: 500;\n  cursor: pointer;\n  pointer-events: auto;\n  font-family: inherit;\n}\n.il-btn:hover { background: #e8f0fe; }\n.il-btn:focus-visible { outline: 3px solid #ffbf00; outline-offset: 1px; }\n.il-btn-primary { background: #0b57d0; color: #fff; }\n.il-btn-primary:hover { background: #0a4bb5; }\n\n.il-chips { display: flex; flex-wrap: wrap; gap: 6px; }\n.il-chip {\n  min-height: 32px;\n  padding: 5px 10px;\n  border-radius: 999px;\n  border: 1px solid #c9ced6;\n  background: #fff;\n  color: #1b1b1b;\n  font-size: 12px;\n  cursor: pointer;\n  font-family: inherit;\n}\n.il-chip.is-active { background: #0b57d0; border-color: #0b57d0; color: #fff; }\n.il-chip:focus-visible { outline: 3px solid #ffbf00; outline-offset: 1px; }\n\n.il-toggle { display: flex; align-items: center; gap: 10px; margin: 6px 0; min-height: 40px; }\n.il-switch {\n  flex: none;\n  width: 44px;\n  height: 26px;\n  border-radius: 999px;\n  border: 1px solid #9aa0a6;\n  background: #e8eaed;\n  position: relative;\n  cursor: pointer;\n  padding: 0;\n}\n.il-switch[aria-checked=\"true\"] { background: #0b57d0; border-color: #0b57d0; }\n.il-switch-dot {\n  position: absolute;\n  top: 2px;\n  left: 2px;\n  width: 20px;\n  height: 20px;\n  border-radius: 50%;\n  background: #fff;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, .3);\n  transition: left .15s ease;\n}\n.il-switch[aria-checked=\"true\"] .il-switch-dot { left: 20px; }\n.il-switch:focus-visible { outline: 3px solid #ffbf00; outline-offset: 2px; }\n.il-toggle-label { font-size: 13px; }\n\n.il-range { display: block; margin: 10px 0; }\n.il-range-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 2px; }\n.il-range-label { font-size: 13px; }\n.il-range-value { font-size: 12px; color: #5f6368; font-variant-numeric: tabular-nums; }\n.il-range input[type=\"range\"] { width: 100%; accent-color: #0b57d0; height: 28px; }\n.il-range input[type=\"range\"]:focus-visible { outline: 3px solid #ffbf00; outline-offset: 2px; }\n\n.il-select, .il-field { display: block; margin: 10px 0; }\n.il-select-label, .il-field-label { display: block; font-size: 13px; margin-bottom: 4px; }\n.il-select select, .il-input {\n  width: 100%;\n  min-height: 36px;\n  padding: 7px 8px;\n  border: 1px solid #c9ced6;\n  border-radius: 8px;\n  background: #fff;\n  color: #1b1b1b;\n  font-size: 13px;\n  font-family: inherit;\n  box-sizing: border-box;\n}\n.il-select select:focus-visible, .il-input:focus-visible { outline: 3px solid #ffbf00; outline-offset: 1px; }\n\n.il-zoom-row { align-items: center; }\n.il-zoom-value { min-width: 56px; text-align: center; font-weight: 600; font-variant-numeric: tabular-nums; }\n\n.il-hint { font-size: 12px; color: #5f6368; margin: 6px 0; line-height: 1.6; }\n.il-notice {\n  font-size: 12px;\n  color: #5f6368;\n  background: #f1f3f4;\n  border-left: 3px solid #f9ab00;\n  border-radius: 6px;\n  padding: 8px;\n  margin: 8px 0;\n  line-height: 1.6;\n}\n.il-progress { font-size: 12px; color: #0b57d0; min-height: 18px; margin: 4px 0; font-variant-numeric: tabular-nums; }\n.il-help-text { font-size: 12px; color: #3c4043; line-height: 1.7; margin: 8px 0; }\n.il-version { font-size: 11px; color: #80868b; margin-top: 8px; }\n\n.il-kbd {\n  display: inline-block;\n  min-width: 56px;\n  padding: 2px 6px;\n  border: 1px solid #c9ced6;\n  border-bottom-width: 2px;\n  border-radius: 6px;\n  background: #fff;\n  font-size: 11px;\n  font-family: ui-monospace, Menlo, Consolas, monospace;\n  text-align: center;\n  color: #3c4043;\n}\n.il-shortcuts { margin: 6px 0; }\n.il-shortcut-row { display: flex; align-items: center; gap: 8px; margin: 4px 0; }\n.il-shortcut-label { font-size: 12px; color: #3c4043; }\n\n/* ---------- 页面自检 ---------- */\n.il-audit { margin-top: 8px; }\n.il-audit-summary { font-size: 12px; font-weight: 600; color: #b06000; margin: 8px 0; }\n.il-ok { font-size: 12px; color: #137333; margin: 8px 0; }\n.il-audit-list { max-height: 240px; overflow-y: auto; border-top: 1px solid #eceff1; }\n.il-audit-item { padding: 8px 0; border-bottom: 1px solid #eceff1; }\n.il-audit-title { font-size: 12px; font-weight: 600; }\n.il-audit-sample { font-size: 11px; color: #5f6368; margin-top: 2px; word-break: break-all; }\n\n/* ---------- 大字幕（朗读跟随） ---------- */\n.il-bigtext {\n  position: fixed;\n  top: 14px;\n  left: 50%;\n  transform: translateX(-50%);\n  width: min(880px, 92vw);\n  max-height: 34vh;\n  overflow: hidden;\n  box-sizing: border-box;\n  padding: 12px 18px;\n  border-radius: 14px;\n  background: rgba(17, 17, 17, .92);\n  color: #fff;\n  font-weight: 700;\n  line-height: 1.4;\n  letter-spacing: .02em;\n  text-align: center;\n  text-wrap: balance;\n  overflow-wrap: anywhere;\n  pointer-events: none;\n  z-index: 2147483000;\n  box-shadow: 0 8px 28px rgba(0, 0, 0, .35);\n}\n.il-bigtext[hidden] { display: none; }\n\n/* ---------- 页面结构导航 ---------- */\n.il-structure-summary { font-size: 12px; color: #5f6368; margin: 6px 0; line-height: 1.6; }\n.il-quick-links { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0; }\n.il-quick-label { font-size: 12px; font-weight: 700; color: #b06000; }\n.il-quick {\n  min-height: 32px;\n  padding: 4px 9px;\n  border: 1px solid #b06000;\n  border-radius: 999px;\n  background: #fff7e0;\n  color: #7a4300;\n  font-size: 12px;\n  font-weight: 600;\n  cursor: pointer;\n  font-family: inherit;\n}\n.il-quick:hover { background: #ffe8ad; }\n.il-quick:focus-visible { outline: 3px solid #ffbf00; outline-offset: 1px; }\n.il-structure-actions { margin: 6px 0 8px; }\n.il-nav-list {\n  max-height: 230px;\n  overflow-y: auto;\n  border-top: 1px solid #eceff1;\n  border-bottom: 1px solid #eceff1;\n  margin: 6px 0;\n}\n.il-nav-item {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  width: 100%;\n  min-height: 34px;\n  padding: 3px 0;\n  border: 0;\n  border-bottom: 1px solid #f1f3f4;\n  background: transparent;\n  color: #1b1b1b;\n  text-align: left;\n  cursor: pointer;\n  font-family: inherit;\n  font-size: 12px;\n}\n.il-nav-item:hover { background: #e8f0fe; }\n.il-nav-item:focus-visible { outline: 3px solid #ffbf00; outline-offset: 1px; }\n.il-nav-level {\n  flex: none;\n  min-width: 30px;\n  padding: 1px 5px;\n  border-radius: 4px;\n  background: #e8f0fe;\n  color: #0b57d0;\n  font-size: 10px;\n  font-weight: 700;\n  text-align: center;\n}\n.il-nav-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.il-nav-jump {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex: 1;\n  min-width: 0;\n  min-height: 30px;\n  padding: 0;\n  border: 0;\n  background: transparent;\n  color: #1b1b1b;\n  text-align: left;\n  cursor: pointer;\n  font-family: inherit;\n  font-size: 12px;\n}\n.il-nav-jump:hover { color: #0b57d0; }\n.il-nav-jump:focus-visible { outline: 3px solid #ffbf00; outline-offset: 1px; }\n.il-nav-play {\n  flex: none;\n  width: 28px;\n  height: 28px;\n  padding: 0;\n  border: 1px solid #c9ced6;\n  border-radius: 6px;\n  background: #fff;\n  color: #0b57d0;\n  cursor: pointer;\n  font-size: 12px;\n  line-height: 1;\n}\n.il-nav-play:hover { background: #e8f0fe; }\n.il-nav-play:focus-visible { outline: 2px solid #ffbf00; outline-offset: 1px; }\n.il-landmarks { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0; }\n.il-landmark {\n  min-height: 30px;\n  padding: 4px 8px;\n  border: 1px solid #c9ced6;\n  border-radius: 999px;\n  background: #fff;\n  color: #1b1b1b;\n  font-size: 11px;\n  cursor: pointer;\n  font-family: inherit;\n}\n.il-landmark:hover { background: #e8f0fe; }\n.il-landmark:focus-visible { outline: 3px solid #ffbf00; outline-offset: 1px; }\n.il-nav-details { margin: 6px 0; }\n.il-nav-details summary { cursor: pointer; font-size: 12px; color: #0b57d0; min-height: 30px; line-height: 30px; }\n.il-link-list { max-height: 180px; overflow-y: auto; }\n.il-link-item { display: block; width: 100%; border: 0; background: transparent; text-align: left; font-size: 12px; padding: 4px 0; color: #1b1b1b; cursor: pointer; font-family: inherit; }\n.il-link-item:hover { background: #e8f0fe; }\n.il-link-item:focus-visible { outline: 3px solid #ffbf00; outline-offset: 1px; }\n\n/* ---------- 实时字幕浮层 ---------- */\n.il-cap {\n  position: fixed;\n  left: 50%;\n  transform: translateX(-50%);\n  width: min(760px, 94vw);\n  background: rgba(17, 17, 17, .92);\n  color: #fff;\n  border-radius: 14px;\n  padding: 8px 12px 10px;\n  box-sizing: border-box;\n  pointer-events: auto;\n  z-index: 2147483002;\n  font-family: system-ui, -apple-system, \"Segoe UI\", \"PingFang SC\", \"Microsoft YaHei\", sans-serif;\n  text-align: left;\n  box-shadow: 0 8px 28px rgba(0, 0, 0, .35);\n}\n.il-cap[data-position=\"bottom\"] { bottom: 16px; }\n.il-cap[data-position=\"top\"] { top: 16px; }\n\n.il-cap-bar {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  margin-bottom: 6px;\n  min-height: 32px;\n}\n.il-cap-drag {\n  width: 32px;\n  height: 28px;\n  border: 1px solid rgba(255, 255, 255, .25);\n  background: rgba(255, 255, 255, .08);\n  color: #fff;\n  border-radius: 6px;\n  cursor: grab;\n  font-size: 14px;\n  line-height: 1;\n  padding: 0;\n}\n.il-cap-btn {\n  min-height: 28px;\n  padding: 4px 9px;\n  border: 1px solid rgba(255, 255, 255, .35);\n  background: transparent;\n  color: #fff;\n  border-radius: 6px;\n  font-size: 12px;\n  cursor: pointer;\n  font-family: inherit;\n}\n.il-cap-btn:hover { background: rgba(255, 255, 255, .16); }\n.il-cap-btn:focus-visible, .il-cap-drag:focus-visible { outline: 3px solid #ffbf00; outline-offset: 1px; }\n\n.il-cap-notice {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  font-size: 12px;\n  color: #ffe08a;\n  background: rgba(255, 255, 255, .06);\n  border-radius: 6px;\n  padding: 6px 8px;\n  margin: 4px 0 6px;\n}\n.il-cap-notice[hidden] { display: none; }\n\n.il-cap-list {\n  max-height: 180px;\n  overflow-y: auto;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  line-height: 1.6;\n  scrollbar-width: thin;\n}\n.il-cap[data-mode=\"latest\"] .il-cap-list { max-height: 120px; }\n\n.il-cap-final { font-weight: 600; }\n.il-cap-interim { color: rgba(255, 255, 255, .75); font-style: italic; }\n.il-cap-empty { font-size: 12px; color: rgba(255, 255, 255, .6); padding: 4px 0; }\n.il-cap-empty[hidden] { display: none; }\n\n.il-cap-speaker {\n  display: inline-block;\n  margin-right: 6px;\n  padding: 1px 7px;\n  border-radius: 999px;\n  border: 0;\n  font-size: .72em;\n  font-weight: 600;\n  color: #fff;\n  cursor: pointer;\n  vertical-align: baseline;\n  font-family: inherit;\n}\n.il-cap-speaker.is-repeat { opacity: .62; }\n.il-cap-speaker:focus-visible { outline: 2px solid #ffbf00; outline-offset: 1px; }\n.spk0 { background: #1a73e8; }\n.spk1 { background: #188038; }\n.spk2 { background: #b06000; }\n.spk3 { background: #8430ce; }\n.spk4 { background: #c5221f; }\n.spk5 { background: #007b83; }\n\n.il-cap-text ruby { ruby-position: over; }\n.il-cap-text rt { font-size: .52em; color: #ffe08a; font-weight: 400; }\n\n.il-cap[data-size=\"sm\"] .il-cap-list { font-size: 14px; }\n.il-cap[data-size=\"md\"] .il-cap-list { font-size: 16px; }\n.il-cap[data-size=\"lg\"] .il-cap-list { font-size: 19px; }\n.il-cap[data-size=\"xl\"] .il-cap-list { font-size: 23px; }\n\n.il-sr-only {\n  position: absolute !important;\n  width: 1px; height: 1px;\n  padding: 0; margin: -1px;\n  overflow: hidden;\n  clip: rect(0 0 0 0);\n  white-space: nowrap;\n  border: 0;\n}\n\n/* ---------- 追踪层（十字准线 / 大指针 / 阅读尺） ---------- */\n.il-tracker { position: fixed; inset: 0; pointer-events: none; overflow: hidden; }\n.il-line-h { position: absolute; left: 0; right: 0; height: 2px; background: rgba(11, 87, 208, .45); }\n.il-line-v { position: absolute; top: 0; bottom: 0; width: 2px; background: rgba(11, 87, 208, .45); }\n.il-cursor-dot {\n  position: absolute;\n  width: 30px;\n  height: 30px;\n  border: 3px solid #0b57d0;\n  border-radius: 50%;\n  transform: translate(-50%, -50%);\n  box-shadow: 0 0 0 2px rgba(255, 255, 255, .8);\n  background: rgba(11, 87, 208, .12);\n}\n.il-ruler {\n  position: fixed;\n  left: 0;\n  right: 0;\n  background: rgba(255, 214, 0, .32);\n  border-top: 1px solid rgba(0, 0, 0, .18);\n  border-bottom: 1px solid rgba(0, 0, 0, .18);\n  pointer-events: none;\n}\n\n/* ---------- Toast ---------- */\n.il-toast {\n  position: fixed;\n  left: 50%;\n  bottom: 92px;\n  transform: translateX(-50%) translateY(8px);\n  max-width: 80vw;\n  background: rgba(32, 33, 36, .95);\n  color: #fff;\n  font-size: 13px;\n  padding: 8px 14px;\n  border-radius: 10px;\n  opacity: 0;\n  transition: opacity .22s, transform .22s;\n  pointer-events: none;\n  z-index: 2147483003;\n}\n.il-toast.is-show { opacity: 1; transform: translateX(-50%) translateY(0); }\n\n/* ---------- 响应式与动效偏好 ---------- */\n@media (max-width: 480px) {\n  .il-panel {\n    left: 8px;\n    right: 8px;\n    width: auto;\n    max-width: none;\n    top: 8px;\n    max-height: calc(100vh - 16px);\n    max-height: calc(100dvh - 16px);\n    padding: 12px 10px;\n    border-radius: 12px;\n  }\n  .il-float-entry { right: 8px; bottom: 8px; min-height: 48px; padding: 8px 13px; }\n  .il-close { width: 44px; height: 44px; }\n  .il-cap {\n    left: 8px;\n    right: 8px;\n    width: auto;\n    max-width: none;\n    transform: none;\n  }\n  .il-bigtext {\n    left: 8px;\n    right: 8px;\n    width: auto;\n    max-width: none;\n    transform: none;\n    max-height: 38vh;\n    padding: 10px 12px;\n  }\n  .il-btn, .il-chip, .il-quick, .il-landmark { min-height: 40px; }\n  .il-nav-item { min-height: 44px; }\n  .il-nav-jump { min-height: 44px; }\n  .il-nav-play { width: 40px; height: 40px; }\n  .il-link-item { min-height: 40px; padding: 8px 2px; }\n  .il-nav-details summary { min-height: 40px; line-height: 40px; }\n  .il-switch { width: 48px; height: 30px; }\n  .il-switch-dot { top: 3px; left: 3px; width: 22px; height: 22px; }\n  .il-switch[aria-checked=\"true\"] .il-switch-dot { left: 21px; }\n  .il-range input[type=\"range\"] { height: 36px; }\n  .il-select select, .il-input { min-height: 42px; }\n  .il-cap-btn, .il-cap-drag { min-height: 36px; }\n}\n\n/* 触屏设备（含横屏平板）：按 WCAG 2.2 目标尺寸建议放大到 44px */\n@media (pointer: coarse) {\n  .il-btn, .il-chip, .il-quick, .il-landmark, .il-link-item { min-height: 44px; }\n  .il-nav-item { min-height: 48px; }\n  .il-nav-jump { min-height: 44px; }\n  .il-nav-play { width: 44px; height: 44px; }\n  .il-close { width: 44px; height: 44px; }\n  .il-switch { width: 48px; height: 32px; }\n  .il-switch-dot { top: 4px; left: 4px; width: 24px; height: 24px; }\n  .il-switch[aria-checked=\"true\"] .il-switch-dot { left: 18px; }\n  .il-range input[type=\"range\"] { height: 40px; }\n  .il-select select, .il-input { min-height: 44px; }\n  .il-cap-btn, .il-cap-drag { min-height: 40px; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .il-switch-dot, .il-toast { transition: none; }\n}\n";
})(window.InclusiveLayer = window.InclusiveLayer || {});

/* ===== inclusive-layer.js ===== */
/*!
 * 启明通听 · Vision & Voice Unbound
 * 面向视障、听障、读写障碍、肢体障碍及老年人群的可嵌入网页无障碍增强工具条。
 *
 * 产品显示名：启明通听 / Vision & Voice Unbound。
 * 内部命名空间、文件名与全局 API 仍沿用 inclusive-layer，以保持已有接入兼容。
 *
 * 源码按依赖顺序拆分在 src/ 下；scripts/build.js 按 manifest 合并为单文件
 * dist/inclusive-layer.js（IIFE），并把 Shadow UI 样式内联为 IL.css（一条脚本即可接入）。
 */
(function (global, IL) {
  'use strict';

  IL.version = '0.3.2';
  IL.productName = '启明通听';
  IL.productNameEn = 'Vision & Voice Unbound';
  IL._instance = null;

  // 记录脚本自身地址，供中文增强包按相对路径加载
  try {
    var current = document.currentScript;
    IL._baseUrl = current && current.src ? current.src.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : '';
  } catch (e) { IL._baseUrl = ''; }

  function createInstance(userConfig) {
    var store = IL.store.create(IL.config.DEFAULTS.storageKey);
    var saved = store.get() || {};
    var config = IL.config.resolve(IL.config.deepMerge(saved, userConfig || {}));
    IL.configNow = config;
    IL.logger.enable(!!config.debug);

    var ctx = {
      config: config,
      store: store,
      bus: IL.bus.create(),
      i18n: IL.i18n.create(config.lang),
      shadowRoot: IL.dom.ensureShadowHost(),
      currentPreset: null
    };

    // 保存配置到 localStorage（节流，避免滑块高频写入）
    var saveTimer = null;
    ctx.saveConfig = function () {
      if (!config.persist) return;
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        saveTimer = null;
        try {
          store.replace({
            lang: config.lang,
            shortcuts: config.shortcuts,
            reader: config.reader,
            visual: config.visual,
            captions: config.captions,
            sherpa: config.sherpa
          });
        } catch (e) {
          IL.logger.warn('persist failed', e);
        }
      }, 150);
    };

    // ASR Provider 注册中心
    var registry = new IL.captions.Registry();
    // 注册顺序即 auto 的优先顺序：已配置的本地 sherpa 优先于浏览器识别，
    // 扩展桥需要显式启动（autoEligible=false），避免页面悄悄走外部采集。
    registry.register(new IL.captions.SherpaProvider(ctx));
    registry.register(new IL.captions.WebSpeechProvider());
    registry.register(new IL.captions.ExternalProvider(ctx));

    var controllers = {
      reader: new IL.modules.Reader(ctx),
      visual: new IL.modules.Visual(ctx),
      structure: new IL.modules.Structure(ctx),
      captions: new IL.modules.Captions(ctx, registry)
    };
    ctx.registry = registry;

    var toolbar = new IL.ui.Toolbar(ctx, controllers);
    ctx.toolbar = toolbar;
    toolbar.init();

    ctx.bus.on('toast', function (p) {
      IL.ui.toast.show(ctx.shadowRoot, p && p.message);
    });

    // 应用 URL hash 里的分享配置（预设优先，再由具体项覆盖）
    applyHashConfig(ctx, controllers, registry);

    controllers.visual.applyAll();

    // SPA 跟随：路由变化或正文候选 DOM 变动后，刷新正文范围与页面导航。
    var pageWatch = new IL.modules.PageWatch(ctx, controllers, toolbar);
    ctx.pageWatch = pageWatch;
    pageWatch.start();

    return { ctx: ctx, controllers: controllers, toolbar: toolbar, registry: registry, pageWatch: pageWatch };
  }

  function applyHashConfig(ctx, controllers, registry) {
    var h = IL.hash.read();
    if (!h) return;

    if (h.preset) {
      IL.modules.presets.apply(h.preset, ctx, controllers);
      ctx.currentPreset = h.preset;
    }
    if (h.theme) controllers.visual.setTheme(h.theme);
    if (h.zoomMode) controllers.visual.setZoomMode(h.zoomMode);
    if (h.zoom) controllers.visual.setZoom(h.zoom);
    if (h.ruler != null) controllers.visual.setReadingRuler(h.ruler);
    if (h.size) ctx.config.captions.fontSize = h.size;
    if (h.pos) ctx.config.captions.position = h.pos;
    if (h.transform) ctx.config.captions.transform = h.transform;
    if (h.display) ctx.config.captions.displayMode = h.display;
    controllers.captions.refreshChrome();
    // 分享链接里已经指定拼音/简繁时预加载中文包，避免用户等到第一句字幕才看到“需要加载”的提示
    if (h.transform && h.transform !== 'none' && IL.loadZhPack) {
      IL.loadZhPack().then(function () {
        controllers.captions.refreshChrome();
      }).catch(function () { /* 提示由字幕模块在渲染时给出 */ });
    }
    if (h.caps) {
      // 分享链接不再“静默抢麦克风”：扩展桥没有页面采集，可以直接开；
      // 其余 Provider 只有在权限已授予时才自动启动，否则只打开面板等用户点击。
      var providerId = ctx.config.captions.provider;
      var begin = function () { setTimeout(function () { controllers.captions.start(); }, 300); };
      if (providerId === 'extension') {
        begin();
      } else if (navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({ name: 'microphone' }).then(function (st) {
          if (st.state === 'granted') begin();
          else {
            ctx.toolbar.openPanel();
            ctx.bus.emit('toast', { message: ctx.i18n.t('toast.capsManual') });
          }
        }).catch(function () { ctx.toolbar.openPanel(); });
      } else {
        ctx.toolbar.openPanel();
      }
    }
  }

  IL._createInstance = createInstance;
})(window, window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== core/logger.js ===== */
/*!
 * inclusive-layer / core/logger
 * 统一日志包装；生产环境可通过 config.debug 关闭。
 */
(function (IL) {
  'use strict';

  var enabled = false;

  function fmt(args) {
    return ['[inclusive-layer]'].concat(Array.prototype.slice.call(args));
  }

  IL.logger = {
    enable: function (v) { enabled = !!v; },
    debug: function () { if (enabled) console.log.apply(console, fmt(arguments)); },
    info: function () { if (enabled) console.info.apply(console, fmt(arguments)); },
    warn: function () { console.warn.apply(console, fmt(arguments)); },
    error: function () { console.error.apply(console, fmt(arguments)); }
  };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== core/config.js ===== */
/*!
 * inclusive-layer / core/config
 * 默认配置与用户配置合并。
 */
(function (IL) {
  'use strict';

  var DEFAULTS = {
    // 全局语言，影响界面文案与 ASR/TTS 语言偏好
    lang: 'zh-CN',
    // 宿主页面已有入口按钮的选择器；命中则复用，否则插件自动生成悬浮入口
    entrySelector: '#a11yToggle, .a11y-entry, [data-a11y-entry]',
    // 是否把设置持久化到 localStorage
    persist: true,
    // 产品显示名为「启明通听 / Vision & Voice Unbound」；存储键保持旧名以兼容已有设置
    storageKey: 'inclusive-layer:settings',
    // 调试日志
    debug: false,
    // 中文增强包地址；留空按脚本目录推导 inclusive-layer-zh.js
    zhPackUrl: '',
    // 严格 CSP 站点可指定 nonce，注入的 <style> 会带上该值
    styleNonce: '',
    // 是否在 DOMContentLoaded 后自动初始化
    autoInit: true,

    shortcuts: {
      enabled: true,
      open: 'alt+a',
      read: 'alt+r',
      captions: 'alt+c'
    },

    reader: {
      enabled: true,
      // 悬停/聚焦即朗读（默认关闭，避免误触）
      hoverRead: false,
      // 选中文字后按快捷键 / 点击「朗读选中」朗读选区
      selectionRead: true,
      rate: 1,
      volume: 1,
      voiceURI: '',
      highlight: true,
      // 长文本按句切分，规避浏览器单条朗读被截断
      chunk: true,
      maxChunk: 160,
      // 跳过不可见节点
      skipHidden: true,
      // 自动识别正文，连读时跳过导航/页头/页脚/侧栏；识别把握不足时自动回退整页
      mainContentOnly: true,
      // 低视力大字幕：朗读时在页面顶部显示当前句子
      bigText: false,
      bigTextSize: 32
    },

    visual: {
      // page：整页 zoom；text：逐元素字号缩放（不改变 fixed 定位）
      zoomMode: 'page',
      zoom: 1,
      theme: 'default',
      // 文本间距（WCAG 1.4.12）：开启后按下列值统一应用
      textSpacing: false,
      lineHeight: 1.6,
      letterSpacing: 0,
      wordSpacing: 0,
      paragraphSpacing: 0,
      textAlignLeft: false,
      dyslexiaFont: false,
      readingRuler: false,
      rulerHeight: 34,
      linkHighlight: false,
      hideImages: false,
      pauseAnimations: false,
      largeCursor: false,
      crosshair: false,
      readingMode: false
    },

    captions: {
      enabled: true,
      provider: 'auto',
      position: 'bottom',
      fontSize: 'md',
      maxLines: 20,
      showInterim: true,
      lang: '',
      // none | s2t | t2s | pinyin（后三者需中文增强包）
      transform: 'none',
      // history：保留历史；latest：只显示最新一句
      displayMode: 'history',
      speakers: true,
      draggable: true,
      exportFormat: 'txt',
      // mic：插件自己采集麦克风；external：由外部（浏览器扩展）推送
      audioSource: 'mic'
    },

    sherpa: {
      url: '',
      reconnect: true,
      maxRetries: 4,
      sampleRate: 16000
    },

    audit: { enabled: true },
    presets: { enabled: true }
  };

  function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  // 深拷贝，确保运行时配置不会反向引用（并污染）默认值
  function clone(v) {
    if (Array.isArray(v)) return v.map(clone);
    if (isPlainObject(v)) {
      var o = {};
      Object.keys(v).forEach(function (k) { o[k] = clone(v[k]); });
      return o;
    }
    return v;
  }

  function deepMerge(base, override) {
    if (!isPlainObject(override)) return clone(base);
    var out = clone(base);
    Object.keys(override).forEach(function (key) {
      var ov = override[key];
      if (isPlainObject(ov) && isPlainObject(out[key])) {
        out[key] = deepMerge(out[key], ov);
      } else if (ov !== undefined) {
        out[key] = clone(ov);
      }
    });
    return out;
  }

  function deepFreeze(obj) {
    if (!isPlainObject(obj) && !Array.isArray(obj)) return obj;
    Object.keys(obj).forEach(function (k) { deepFreeze(obj[k]); });
    return Object.freeze(obj);
  }

  function resolve(overrides) {
    return deepMerge(DEFAULTS, overrides || {});
  }

  deepFreeze(DEFAULTS);
  IL.config = { DEFAULTS: DEFAULTS, resolve: resolve, deepMerge: deepMerge, clone: clone };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== core/store.js ===== */
/*!
 * inclusive-layer / core/store
 * localStorage 容错封装：隐私模式、存储被禁用时静默降级到内存。
 */
(function (IL) {
  'use strict';

  function MemoryStore() {
    this.map = {};
  }
  MemoryStore.prototype.get = function (k) { return this.map[k] != null ? this.map[k] : null; };
  MemoryStore.prototype.set = function (k, v) { this.map[k] = v; };
  MemoryStore.prototype.remove = function (k) { delete this.map[k]; };

  function detectLocalStorage() {
    try {
      var k = '__il_probe__';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return true;
    } catch (e) {
      return false;
    }
  }

  function Store(storageKey) {
    this.key = storageKey;
    this.memory = new MemoryStore();
    this.enabled = detectLocalStorage();
  }

  Store.prototype._read = function () {
    var raw = this.enabled ? window.localStorage.getItem(this.key) : this.memory.get(this.key);
    if (!raw) return {};
    try { return JSON.parse(raw) || {}; } catch (e) { return {}; }
  };

  Store.prototype._write = function (data) {
    var raw = JSON.stringify(data);
    if (this.enabled) {
      try { window.localStorage.setItem(this.key, raw); return; } catch (e) { /* fall through */ }
    }
    this.memory.set(this.key, raw);
  };

  Store.prototype.get = function (path) {
    var data = this._read();
    if (!path) return data;
    return path.split('.').reduce(function (acc, p) {
      return acc == null ? undefined : acc[p];
    }, data);
  };

  Store.prototype.set = function (path, value) {
    var data = this._read();
    var parts = path.split('.');
    var node = data;
    for (var i = 0; i < parts.length - 1; i++) {
      if (!isPlain(node[parts[i]])) node[parts[i]] = {};
      node = node[parts[i]];
    }
    node[parts[parts.length - 1]] = value;
    this._write(data);
  };

  Store.prototype.clear = function () {
    if (this.enabled) {
      try { window.localStorage.removeItem(this.key); } catch (e) { /* ignore */ }
    }
    this.memory.remove(this.key);
  };

  /** 整体替换存储内容（用于保存完整设置快照） */
  Store.prototype.replace = function (data) {
    this._write(data || {});
  };

  function isPlain(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  IL.store = { create: function (key) { return new Store(key); } };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== core/bus.js ===== */
/*!
 * inclusive-layer / core/bus
 * 极简事件总线：on / off / emit。
 */
(function (IL) {
  'use strict';

  function Bus() {
    this.map = {};
  }

  Bus.prototype.on = function (event, handler) {
    if (typeof handler !== 'function') return this;
    (this.map[event] = this.map[event] || []).push(handler);
    return this;
  };

  Bus.prototype.off = function (event, handler) {
    if (!this.map[event]) return this;
    if (!handler) { delete this.map[event]; return this; }
    this.map[event] = this.map[event].filter(function (h) { return h !== handler; });
    return this;
  };

  Bus.prototype.emit = function (event, payload) {
    var handlers = this.map[event];
    if (!handlers) return this;
    handlers.slice().forEach(function (h) {
      try { h(payload); } catch (e) { if (IL.logger) IL.logger.error('bus handler', event, e); }
    });
    return this;
  };

  IL.bus = { create: function () { return new Bus(); } };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== core/dom.js ===== */
/*!
 * inclusive-layer / core/dom
 * DOM 工具：Shadow Host、样式注入（CSP 友好）、可见性判断、可读文本提取。
 */
(function (IL) {
  'use strict';

  var HOST_ID = 'inclusive-layer-host';
  var STYLE_ATTR = 'data-il-style';
  var shadowSheet = null;

  /**
   * 创建（或复用）Shadow Host。UI 样式在 Shadow 内注入，避免被宿主 CSS 污染。
   */
  function ensureShadowHost() {
    var host = document.getElementById(HOST_ID);
    if (host && host.shadowRoot) return host.shadowRoot;
    if (host) host.remove();

    host = document.createElement('div');
    host.id = HOST_ID;
    host.setAttribute('aria-hidden', 'false');
    host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483000;';
    var root = host.attachShadow({ mode: 'open' });
    document.body.appendChild(host);
    applyShadowStyles(root);
    return root;
  }

  /**
   * 把构建时内联的 CSS 应用到 shadowRoot。
   * 优先构造样式表（不受 style-src 'unsafe-inline' 限制），失败回退 <style>。
   */
  function applyShadowStyles(root) {
    var css = IL.css || '';
    if (!css) return;
    try {
      if (typeof CSSStyleSheet !== 'undefined' && 'adoptedStyleSheets' in root) {
        if (!shadowSheet) {
          shadowSheet = new CSSStyleSheet();
          shadowSheet.replaceSync(css);
        }
        root.adoptedStyleSheets = [shadowSheet];
        return;
      }
    } catch (e) { /* 回退 */ }
    var style = document.createElement('style');
    if (IL.configNow && IL.configNow.styleNonce) style.setAttribute('nonce', IL.configNow.styleNonce);
    style.textContent = css;
    root.appendChild(style);
  }

  /**
   * 向宿主文档注入样式；返回移除函数。退出/重置时调用，保证不残留。
   */
  function injectHostStyle(id, cssText) {
    var cfg = IL.configNow || {};
    var style = document.createElement('style');
    style.setAttribute(STYLE_ATTR, id);
    if (cfg.styleNonce) style.setAttribute('nonce', cfg.styleNonce);
    style.textContent = cssText;
    document.head.appendChild(style);
    return function remove() {
      if (style.parentNode) style.parentNode.removeChild(style);
    };
  }

  function removeHostStyle(id) {
    var nodes = (document.head || document.documentElement).querySelectorAll('[' + STYLE_ATTR + '="' + id + '"]');
    Array.prototype.forEach.call(nodes, function (n) { n.parentNode && n.parentNode.removeChild(n); });
  }

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.hidden) return false;
    if (el.closest && el.closest('#' + HOST_ID)) return false;
    var rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return false;
    var cs = window.getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
  }

  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, NAV: 1, HEADER: 1, FOOTER: 1, SVG: 1 };

  function isIgnored(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.closest && el.closest('#' + HOST_ID)) return true;
    // 忽略标记要覆盖整棵子树，而不是只看元素自身
    if (el.closest && el.closest('[data-a11y-ignore], .a11y-hide, .a11y-decor')) return true;
    if (el.closest && el.closest('[aria-hidden="true"]')) return true;
    return !!SKIP_TAGS[el.tagName];
  }

  /** 提取可读文本：aria-label / alt / title 优先，其次 innerText。 */
  function readableText(el) {
    if (!el) return '';
    if (el.getAttribute && el.getAttribute('aria-label')) return el.getAttribute('aria-label').trim();
    if (el.tagName === 'IMG') return (el.getAttribute('alt') || '').trim();
    if (el.getAttribute && el.getAttribute('title')) return el.getAttribute('title').trim();
    var text = '';
    if (typeof el.innerText === 'string') text = el.innerText;
    if (!text) text = el.textContent || '';
    return text.replace(/\s+/g, ' ').trim();
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /** 判断节点是否为可聚焦的交互元素（用于审计） */
  function isInteractive(el) {
    if (!el || el.nodeType !== 1) return false;
    var tag = el.tagName;
    if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return true;
    var role = el.getAttribute && el.getAttribute('role');
    return !!role && /^(button|link|checkbox|radio|switch|tab|menuitem)$/.test(role);
  }

  IL.dom = {
    HOST_ID: HOST_ID,
    ensureShadowHost: ensureShadowHost,
    applyShadowStyles: applyShadowStyles,
    injectHostStyle: injectHostStyle,
    removeHostStyle: removeHostStyle,
    isVisible: isVisible,
    isIgnored: isIgnored,
    readableText: readableText,
    escapeHtml: escapeHtml,
    isInteractive: isInteractive
  };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== core/i18n.js ===== */
/*!
 * inclusive-layer / core/i18n
 * 界面文案：简体中文 / English。回退：当前语言 -> 英文 -> 键名。
 */
(function (IL) {
  'use strict';

  var dict = {
    'zh-CN': {
      'app.title': '启明通听',
      'app.subtitle': 'Vision & Voice Unbound · 不改动原网站，叠加朗读、视觉辅助与实时字幕',
      'entry.label': '启明通听',
      'entry.open': '打开无障碍面板',

      'group.presets': '常用模式',
      'group.read': '朗读',
      'group.structure': '页面导航',
      'group.visual': '视觉与阅读',
      'group.captions': '实时字幕',
      'group.audit': '页面自检',
      'group.help': '帮助与设置',

      'preset.none': '默认',
      'preset.lowVision': '低视力',
      'preset.dyslexia': '读写障碍',
      'preset.senior': '长者关怀',
      'preset.deaf': '听障字幕',
      'preset.photosensitive': '减少动效',
      'preset.gov': '政务便民',
      'preset.hint': '一键套用一组设置，之后可继续微调',
      'preset.applied': '已套用：{name}',

      'reader.start': '开始连读',
      'reader.pause': '暂停',
      'reader.resume': '继续',
      'reader.prev': '上一段',
      'reader.next': '下一段',
      'reader.stop': '停止',
      'reader.selection': '朗读选中',
      'reader.hover': '悬停指读',
      'reader.rate': '语速',
      'reader.volume': '音量',
      'reader.voice': '语音',
      'reader.voiceDefault': '系统默认',
      'reader.progress': '进度 {index}/{total}',
      'reader.noVoice': '未检测到中文语音包，已使用系统默认语音',
      'reader.empty': '没有找到可朗读的正文',
      'reader.unsupported': '当前浏览器不支持语音朗读',
      'reader.mainContent': '仅读正文（自动跳过导航与页脚）',
      'reader.scopeMain': '朗读范围：正文，约 {n} 字',
      'reader.scopePage': '朗读范围：整页（未识别到明确的正文区域）',
      'reader.bigText': '大字幕（朗读跟随）',
      'reader.bigTextSize': '大字幕字号',
      'reader.jumpMain': '跳到正文',

      'structure.summary': '{h} 个标题 · {l} 个地标 · {k} 个链接',
      'structure.quick': '便民入口',
      'structure.headings': '标题',
      'structure.landmarks': '页面地标',
      'structure.links': '页面链接（{n}）',
      'structure.none': '当前页面没有可导航的结构',
      'structure.refresh': '刷新导航',
      'structure.refreshHint': '页面内容变化后重新扫描标题、地标和链接',
      'structure.pageLabel': '页面',
      'structure.playHeading': '朗读此标题',
      'structure.jumpTo': '跳转到：{text}',
      'structure.play': '朗读：{text}',
      'structure.jumpMain': '跳到正文',
      'structure.noMain': '未识别到独立正文，可整页朗读',
      'structure.landmark.main': '主内容',
      'structure.landmark.banner': '页头',
      'structure.landmark.contentinfo': '页脚',
      'structure.landmark.navigation': '导航',
      'structure.landmark.complementary': '侧栏',
      'structure.landmark.search': '搜索',
      'structure.landmark.region': '区域',

      'visual.zoomMode': '缩放方式',
      'visual.zoomMode.page': '整页',
      'visual.zoomMode.text': '仅文字',
      'visual.zoomOut': '缩小',
      'visual.zoomIn': '放大',
      'visual.zoomReset': '复位',
      'visual.zoomValue': '{n}%',
      'visual.theme': '配色',
      'visual.theme.default': '默认',
      'visual.theme.contrast': '高对比',
      'visual.theme.dark': '深色',
      'visual.theme.yellow': '黄底黑字',
      'visual.theme.grayscale': '灰度',
      'visual.lineHeight': '行距',
      'visual.textSpacing': '文本间距',
      'visual.letterSpacing': '字距',
      'visual.wordSpacing': '词距',
      'visual.paragraphSpacing': '段距',
      'visual.alignLeft': '左对齐',
      'visual.dyslexiaFont': '易读字体',
      'visual.readingRuler': '阅读尺',
      'visual.linkHighlight': '高亮链接',
      'visual.hideImages': '隐藏图片',
      'visual.pauseAnimations': '暂停动画',
      'visual.crosshair': '十字准线',
      'visual.largeCursor': '放大指针',
      'visual.readingMode': '纯文本模式',

      'captions.start': '开启字幕',
      'captions.stop': '关闭字幕',
      'captions.provider': '识别引擎',
      'captions.providerUnavailable': '（当前浏览器不可用）',
      'captions.provider.auto': '自动选择',
      'captions.provider.webSpeech': '浏览器内置',
      'captions.provider.sherpa': '本地 sherpa 服务',
      'captions.provider.extension': '浏览器扩展',
      'captions.source': '声音来源',
      'captions.source.mic': '麦克风',
      'captions.source.external': '外部推送',
      'captions.position': '位置',
      'captions.position.bottom': '底部',
      'captions.position.top': '顶部',
      'captions.fontSize': '字号',
      'captions.size.sm': '小',
      'captions.size.md': '中',
      'captions.size.lg': '大',
      'captions.size.xl': '特大',
      'captions.displayMode': '显示方式',
      'captions.displayMode.history': '保留历史',
      'captions.displayMode.latest': '仅最新一句',
      'captions.speakers': '显示说话人',
      'captions.transform': '字幕字形',
      'captions.transform.none': '原文',
      'captions.transform.s2t': '简体→繁体',
      'captions.transform.t2s': '繁体→简体',
      'captions.transform.pinyin': '汉字加拼音',
      'captions.exportFormat': '导出格式',
      'captions.clear': '清空',
      'captions.copy': '复制',
      'captions.export': '导出',
      'captions.unsupported': '当前浏览器不支持语音识别。可接入本地 sherpa 服务或安装浏览器扩展。',
      'captions.noMicrophone': '未获得麦克风权限，无法开启字幕。',
      'captions.error': '识别出错：{message}',
      'captions.empty': '开启后，说话内容会实时显示在这里',
      'captions.zhPackMissing': '中文增强包未加载，点击加载',
      'captions.zhPackFailed': '中文增强包加载失败，请检查 zhPackUrl',
      'captions.speakerUnknown': '说话人',
      'captions.renameSpeaker': '点击可重命名说话人',
      'captions.externalHint': '请在浏览器扩展中开始标签页字幕',
      'captions.sherpaNoUrl': '未配置本地服务地址，请在下方填写 ws:// 地址',
      'captions.reconnecting': '连接已断开，正在重连…',
      'captions.sherpaUrl': '服务地址',
      'captions.sherpaUrlHint': '例如 ws://127.0.0.1:8765/asr',

      'audit.run': '开始自检',
      'audit.running': '正在检查页面…',
      'audit.summary': '发现 {n} 类问题，共 {m} 处',
      'audit.ok': '未发现常见无障碍问题',
      'audit.copy': '复制报告',
      'audit.empty': '检查图片替代文本、控件名称、表单标签、标题层级等常见问题',
      'audit.rule.imgAlt': '图片缺少替代文本',
      'audit.rule.controlName': '按钮或链接缺少可读名称',
      'audit.rule.formLabel': '表单控件缺少标签',
      'audit.rule.headingOrder': '标题层级跳跃',
      'audit.rule.lang': '页面未声明语言',
      'audit.rule.duplicateId': '存在重复 id',
      'audit.rule.vagueLink': '链接名称过于模糊',
      'audit.rule.iframeTitle': 'iframe 缺少标题',
      'audit.rule.tableHeader': '表格缺少表头',
      'audit.rule.positiveTabindex': '使用了正数 tabindex',
      'audit.rule.autoplay': '存在自动播放的媒体',

      'help.text': '本工具条在不改动原网站的前提下提供增强：朗读页面文字、调整视觉呈现、把现场声音转成可见字幕。设置仅保存在本机浏览器。',
      'help.shortcuts': '快捷键',
      'help.shortcut.open': '开合面板',
      'help.shortcut.read': '朗读 / 停止',
      'help.shortcut.captions': '开合字幕',
      'help.share': '复制分享链接',
      'help.shareHint': '打开链接的人会自动套用当前配色、缩放与字幕设置',
      'help.reset': '恢复默认',
      'help.version': '版本 {v} · @烬羽鱼',

      'common.close': '关闭',
      'common.copy': '复制',
      'common.on': '开',
      'common.off': '关',

      'toast.copied': '已复制',
      'toast.shareCopied': '分享链接已复制',
      'toast.cleared': '字幕已清空',
      'toast.exported': '已导出字幕文件',
      'toast.presetApplied': '已切换模式：{name}',
      'toast.zhLoaded': '中文增强包已加载',
      'toast.resetDone': '已恢复默认设置',
      'toast.auditCopied': '自检报告已复制',
      'toast.capsManual': '分享设置已应用。麦克风尚未授权，请点「开始字幕」后再允许录音。'
    },
    en: {
      'app.title': 'Vision & Voice Unbound',
      'app.subtitle': '启明通听 · Read aloud, visual aids and live captions on top of any site',
      'entry.label': 'Unbound',
      'entry.open': 'Open accessibility panel',

      'group.presets': 'Presets',
      'group.read': 'Read aloud',
      'group.structure': 'Page navigation',
      'group.visual': 'Visual & reading',
      'group.captions': 'Live captions',
      'group.audit': 'Page check',
      'group.help': 'Help & settings',

      'preset.none': 'Default',
      'preset.lowVision': 'Low vision',
      'preset.dyslexia': 'Dyslexia',
      'preset.senior': 'Senior',
      'preset.deaf': 'Deaf / HoH',
      'preset.photosensitive': 'Reduce motion',
      'preset.gov': 'Public service',
      'preset.hint': 'One tap applies a group of settings; fine-tune afterwards',
      'preset.applied': 'Applied: {name}',

      'reader.start': 'Read aloud',
      'reader.pause': 'Pause',
      'reader.resume': 'Resume',
      'reader.prev': 'Previous',
      'reader.next': 'Next',
      'reader.stop': 'Stop',
      'reader.selection': 'Read selection',
      'reader.hover': 'Hover to read',
      'reader.rate': 'Rate',
      'reader.volume': 'Volume',
      'reader.voice': 'Voice',
      'reader.voiceDefault': 'System default',
      'reader.progress': '{index}/{total}',
      'reader.noVoice': 'No Chinese voice pack found; using the system default voice',
      'reader.empty': 'No readable content found',
      'reader.unsupported': 'Speech synthesis is not supported in this browser',
      'reader.mainContent': 'Main content only (skip navigation and footer)',
      'reader.scopeMain': 'Reading main content, about {n} characters',
      'reader.scopePage': 'Reading the whole page (no clear main region detected)',
      'reader.bigText': 'Large reading text',
      'reader.bigTextSize': 'Large text size',
      'reader.jumpMain': 'Jump to main content',

      'structure.summary': '{h} headings · {l} landmarks · {k} links',
      'structure.quick': 'Quick services',
      'structure.headings': 'Headings',
      'structure.landmarks': 'Landmarks',
      'structure.links': 'Links ({n})',
      'structure.none': 'No navigable structure found on this page',
      'structure.refresh': 'Refresh navigation',
      'structure.refreshHint': 'Rescan headings, landmarks and links after the page changes',
      'structure.pageLabel': 'Page',
      'structure.playHeading': 'Read this heading',
      'structure.jumpTo': 'Jump to: {text}',
      'structure.play': 'Read: {text}',
      'structure.jumpMain': 'Jump to main content',
      'structure.noMain': 'No separate main region detected; the whole page will be read',
      'structure.landmark.main': 'Main',
      'structure.landmark.banner': 'Header',
      'structure.landmark.contentinfo': 'Footer',
      'structure.landmark.navigation': 'Navigation',
      'structure.landmark.complementary': 'Aside',
      'structure.landmark.search': 'Search',
      'structure.landmark.region': 'Region',

      'visual.zoomMode': 'Zoom mode',
      'visual.zoomMode.page': 'Whole page',
      'visual.zoomMode.text': 'Text only',
      'visual.zoomOut': 'Smaller',
      'visual.zoomIn': 'Larger',
      'visual.zoomReset': 'Reset',
      'visual.zoomValue': '{n}%',
      'visual.theme': 'Theme',
      'visual.theme.default': 'Default',
      'visual.theme.contrast': 'High contrast',
      'visual.theme.dark': 'Dark',
      'visual.theme.yellow': 'Yellow on black',
      'visual.theme.grayscale': 'Grayscale',
      'visual.lineHeight': 'Line height',
      'visual.textSpacing': 'Text spacing',
      'visual.letterSpacing': 'Letter spacing',
      'visual.wordSpacing': 'Word spacing',
      'visual.paragraphSpacing': 'Paragraph spacing',
      'visual.alignLeft': 'Left align',
      'visual.dyslexiaFont': 'Dyslexia-friendly font',
      'visual.readingRuler': 'Reading ruler',
      'visual.linkHighlight': 'Highlight links',
      'visual.hideImages': 'Hide images',
      'visual.pauseAnimations': 'Pause animations',
      'visual.crosshair': 'Crosshair',
      'visual.largeCursor': 'Large cursor',
      'visual.readingMode': 'Text mode',

      'captions.start': 'Start captions',
      'captions.stop': 'Stop captions',
      'captions.provider': 'Engine',
      'captions.providerUnavailable': ' (unavailable in this browser)',
      'captions.provider.auto': 'Auto',
      'captions.provider.webSpeech': 'Browser built-in',
      'captions.provider.sherpa': 'Local sherpa service',
      'captions.provider.extension': 'Browser extension',
      'captions.source': 'Audio source',
      'captions.source.mic': 'Microphone',
      'captions.source.external': 'External feed',
      'captions.position': 'Position',
      'captions.position.bottom': 'Bottom',
      'captions.position.top': 'Top',
      'captions.fontSize': 'Font size',
      'captions.size.sm': 'S',
      'captions.size.md': 'M',
      'captions.size.lg': 'L',
      'captions.size.xl': 'XL',
      'captions.displayMode': 'Display',
      'captions.displayMode.history': 'Keep history',
      'captions.displayMode.latest': 'Latest only',
      'captions.speakers': 'Show speakers',
      'captions.transform': 'Script',
      'captions.transform.none': 'Original',
      'captions.transform.s2t': 'Simplified → Traditional',
      'captions.transform.t2s': 'Traditional → Simplified',
      'captions.transform.pinyin': 'Hanzi + pinyin',
      'captions.exportFormat': 'Export format',
      'captions.clear': 'Clear',
      'captions.copy': 'Copy',
      'captions.export': 'Export',
      'captions.unsupported': 'Speech recognition is not supported here. Plug in a local sherpa service or install the browser extension.',
      'captions.noMicrophone': 'Microphone permission was not granted.',
      'captions.error': 'Recognition error: {message}',
      'captions.empty': 'Speech will appear here once started',
      'captions.zhPackMissing': 'Chinese pack not loaded — tap to load',
      'captions.zhPackFailed': 'Failed to load the Chinese pack; check zhPackUrl',
      'captions.speakerUnknown': 'Speaker',
      'captions.renameSpeaker': 'Click to rename this speaker',
      'captions.externalHint': 'Start tab captions from the browser extension',
      'captions.sherpaNoUrl': 'No local service URL configured — enter a ws:// address below',
      'captions.reconnecting': 'Connection lost — reconnecting…',
      'captions.sherpaUrl': 'Service URL',
      'captions.sherpaUrlHint': 'e.g. ws://127.0.0.1:8765/asr',

      'audit.run': 'Run page check',
      'audit.running': 'Checking…',
      'audit.summary': '{n} issue types, {m} places',
      'audit.ok': 'No common accessibility issues found',
      'audit.copy': 'Copy report',
      'audit.empty': 'Checks image alt text, control names, form labels, heading order and more',
      'audit.rule.imgAlt': 'Images without alt text',
      'audit.rule.controlName': 'Buttons or links without an accessible name',
      'audit.rule.formLabel': 'Form controls without a label',
      'audit.rule.headingOrder': 'Skipped heading levels',
      'audit.rule.lang': 'Page language not declared',
      'audit.rule.duplicateId': 'Duplicate ids',
      'audit.rule.vagueLink': 'Vague link names',
      'audit.rule.iframeTitle': 'iframes without a title',
      'audit.rule.tableHeader': 'Tables without headers',
      'audit.rule.positiveTabindex': 'Positive tabindex values',
      'audit.rule.autoplay': 'Autoplaying media',

      'help.text': 'This layer enhances a site without modifying it: read text aloud, adjust visual presentation, and turn live speech into captions. Settings stay in this browser.',
      'help.shortcuts': 'Shortcuts',
      'help.shortcut.open': 'Toggle panel',
      'help.shortcut.read': 'Read / stop',
      'help.shortcut.captions': 'Toggle captions',
      'help.share': 'Copy share link',
      'help.shareHint': 'Opening the link applies the same theme, zoom and caption settings',
      'help.reset': 'Reset',
      'help.version': 'Version {v} · @烬羽鱼',

      'common.close': 'Close',
      'common.copy': 'Copy',
      'common.on': 'On',
      'common.off': 'Off',

      'toast.copied': 'Copied',
      'toast.shareCopied': 'Share link copied',
      'toast.cleared': 'Captions cleared',
      'toast.exported': 'Captions exported',
      'toast.presetApplied': 'Preset applied: {name}',
      'toast.zhLoaded': 'Chinese pack loaded',
      'toast.resetDone': 'Settings reset',
      'toast.auditCopied': 'Report copied',
      'toast.capsManual': 'Shared settings applied. Microphone is not granted yet — press Start captions to allow it.'
    }
  };

  function normalize(lang) {
    if (!lang) return 'zh-CN';
    if (dict[lang]) return lang;
    var base = String(lang).split('-')[0];
    return base === 'zh' ? 'zh-CN' : 'en';
  }

  function I18n(lang) {
    this.lang = normalize(lang);
  }

  I18n.prototype.setLang = function (lang) { this.lang = normalize(lang); };

  I18n.prototype.t = function (key, vars) {
    var source = dict[this.lang] || dict.en;
    var str = source[key] != null ? source[key] : (dict.en[key] != null ? dict.en[key] : key);
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        str = str.split('{' + k + '}').join(String(vars[k]));
      });
    }
    return str;
  };

  IL.i18n = { create: function (lang) { return new I18n(lang); }, dict: dict };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== core/hash.js ===== */
/*!
 * inclusive-layer / core/hash
 * 通过 URL hash 分享一套无障碍配置，便于机构把「已调好的阅读设置」直接发给用户。
 * 格式：#il=theme:contrast,zoom:1.3,caps:1,preset:lowVision
 * 仅接受白名单键与校验后的取值，避免被注入任意配置。
 */
(function (IL) {
  'use strict';

  var KEYS = ['preset', 'theme', 'zoom', 'zoomMode', 'caps', 'size', 'pos', 'transform', 'display', 'ruler'];
  var THEMES = { default: 1, contrast: 1, dark: 1, yellow: 1, grayscale: 1 };
  var ZOOM_MODES = { page: 1, text: 1 };
  var SIZES = { sm: 1, md: 1, lg: 1, xl: 1 };
  var POS = { bottom: 1, top: 1 };
  var TRANSFORMS = { none: 1, s2t: 1, t2s: 1, pinyin: 1 };
  var DISPLAY = { history: 1, latest: 1 };
  var PRESETS = { none: 1, lowVision: 1, dyslexia: 1, senior: 1, deaf: 1, photosensitive: 1, gov: 1 };

  function parse(hash) {
    if (!hash) return null;
    var raw = String(hash).replace(/^#/, '');
    if (raw.indexOf('il=') !== 0) return null;
    var out = {};
    raw.slice(3).split(',').forEach(function (pair) {
      var idx = pair.indexOf(':');
      if (idx === -1) return;
      var k = pair.slice(0, idx).trim();
      var v = decodeURIComponent(pair.slice(idx + 1).trim());
      if (KEYS.indexOf(k) === -1) return;

      if (k === 'theme' && THEMES[v]) out.theme = v;
      else if (k === 'zoomMode' && ZOOM_MODES[v]) out.zoomMode = v;
      else if (k === 'size' && SIZES[v]) out.size = v;
      else if (k === 'pos' && POS[v]) out.pos = v;
      else if (k === 'transform' && TRANSFORMS[v]) out.transform = v;
      else if (k === 'display' && DISPLAY[v]) out.display = v;
      else if (k === 'preset' && PRESETS[v]) out.preset = v;
      else if (k === 'caps') out.caps = v === '1' || v === 'true';
      else if (k === 'ruler') out.ruler = v === '1' || v === 'true';
      else if (k === 'zoom') {
        var n = Number(v);
        if (isFinite(n) && n >= 0.8 && n <= 2) out.zoom = Math.round(n * 100) / 100;
      }
    });
    return Object.keys(out).length ? out : null;
  }

  function build(state) {
    var parts = [];
    if (state.preset) parts.push('preset:' + state.preset);
    if (state.theme && state.theme !== 'default') parts.push('theme:' + state.theme);
    if (state.zoom && state.zoom !== 1) parts.push('zoom:' + state.zoom);
    if (state.zoomMode && state.zoomMode !== 'page') parts.push('zoomMode:' + state.zoomMode);
    if (state.caps) parts.push('caps:1');
    if (state.size && state.size !== 'md') parts.push('size:' + state.size);
    if (state.pos && state.pos !== 'bottom') parts.push('pos:' + state.pos);
    if (state.transform && state.transform !== 'none') parts.push('transform:' + state.transform);
    if (state.display && state.display !== 'history') parts.push('display:' + state.display);
    if (state.ruler) parts.push('ruler:1');
    return '#il=' + parts.join(',');
  }

  function read() {
    try { return parse(window.location.hash); } catch (e) { return null; }
  }

  IL.hash = { parse: parse, build: build, read: read };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== core/shortcuts.js ===== */
/*!
 * inclusive-layer / core/shortcuts
 * 键盘快捷键：Alt+A 开合面板、Alt+R 朗读/停止、Alt+C 字幕。
 * 在输入框、可编辑区域与宿主自定义输入中不触发，避免干扰打字。
 */
(function (IL) {
  'use strict';

  var ALIASES = { esc: 'escape', space: ' ', del: 'delete', left: 'arrowleft', right: 'arrowright' };

  function parseCombo(combo) {
    if (!combo) return null;
    var parts = String(combo).toLowerCase().split('+');
    var out = { alt: false, ctrl: false, shift: false, meta: false, key: '' };
    parts.forEach(function (p) {
      p = p.trim();
      if (p === 'alt') out.alt = true;
      else if (p === 'ctrl' || p === 'control') out.ctrl = true;
      else if (p === 'shift') out.shift = true;
      else if (p === 'meta' || p === 'cmd') out.meta = true;
      else out.key = ALIASES[p] || p;
    });
    return out.key ? out : null;
  }

  function isTyping(target) {
    if (!target || target.nodeType !== 1) return false;
    var tag = target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (target.isContentEditable) return true;
    var role = target.getAttribute && target.getAttribute('role');
    return role === 'textbox' || role === 'searchbox' || role === 'combobox';
  }

  function matches(e, combo) {
    if (!combo) return false;
    var key = (e.key || '').toLowerCase();
    if (ALIASES[key]) key = ALIASES[key];
    if (key !== combo.key) return false;
    return !!e.altKey === combo.alt && !!e.ctrlKey === combo.ctrl &&
      !!e.shiftKey === combo.shift && !!e.metaKey === combo.meta;
  }

  function Shortcuts(cfg, handlers) {
    this.cfg = cfg || {};
    this.handlers = handlers || {};
    this.combos = {
      open: parseCombo(this.cfg.open),
      read: parseCombo(this.cfg.read),
      captions: parseCombo(this.cfg.captions)
    };
    this._onKey = this._onKey.bind(this);
  }

  Shortcuts.prototype.bind = function () {
    document.addEventListener('keydown', this._onKey);
    return this;
  };

  Shortcuts.prototype._onKey = function (e) {
    if (this.cfg.enabled === false) return;
    if (e.defaultPrevented) return;
    if (isTyping(e.target)) return;

    var combo = null;
    var action = null;
    if (matches(e, this.combos.open)) { action = 'open'; combo = this.combos.open; }
    else if (matches(e, this.combos.read)) { action = 'read'; combo = this.combos.read; }
    else if (matches(e, this.combos.captions)) { action = 'captions'; combo = this.combos.captions; }
    if (!action) return;

    e.preventDefault();
    if (typeof this.handlers[action] === 'function') this.handlers[action]();
  };

  Shortcuts.prototype.unbind = function () {
    document.removeEventListener('keydown', this._onKey);
  };

  Shortcuts.prototype.list = function () {
    return [
      { action: 'open', combo: this.cfg.open },
      { action: 'read', combo: this.cfg.read },
      { action: 'captions', combo: this.cfg.captions }
    ];
  };

  IL.shortcuts = { create: function (cfg, handlers) { return new Shortcuts(cfg, handlers); }, parseCombo: parseCombo };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/content.js ===== */
/*!
 * inclusive-layer / modules/content
 * 正文识别：为长文章、政务公开页挑出主内容，避免连读把导航、页脚、推荐位一起读完。
 * 只做保守的启发式判断：没有足够把握时返回 body，不牺牲“整页可读”。
 */
(function (IL) {
  'use strict';

  var CANDIDATES = [
    'main', '[role="main"]', 'article', '#content', '#main', '#article',
    '.content', '.main-content', '.article', '.post', '.entry-content',
    '.article-content', '.detail-content', '.news-content', '.text-content',
    // 政务网站常见的正文容器（中国政府网、地方政务公开、TRS/UCAP 建站）
    '#zoom', '.TRS_Editor', '#UCAP-CONTENT', '.pages_content',
    '.article_content', '.news_content', '.detail_content', '.wzcon',
    '.zwcontent', '.content_main'
  ].join(',');

  var CHROME = 'nav,header,footer,aside,[role="navigation"],[role="banner"],[role="contentinfo"],[role="complementary"]';
  // 政务建站系统的专用正文容器，比通用的 .content 包裹层更可信
  var GOV_TOKENS = /(^|\s)(zoom|ucap-content|pages_content|trs_editor|trs_editor_view|trs_ueditor|article_content|news_content|detail_content|wzcon|zwcontent|content_main)(\s|$)/i;
  var cache = null;

  function textOf(el) {
    if (!el) return '';
    var raw = typeof el.innerText === 'string' ? el.innerText : '';
    if (!raw && document.createTreeWalker) {
      // jsdom / 老浏览器没有 innerText 时，用文本节点遍历并排除 script/style，
      // 否则政务页 TRS_Editor 内嵌的排版 CSS 会被当成正文长度。
      var walker = document.createTreeWalker(el, 4, null);
      var parts = [];
      var node;
      while ((node = walker.nextNode())) {
        var parent = node.parentNode;
        var tag = parent && parent.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEMPLATE') continue;
        parts.push(node.nodeValue || '');
      }
      raw = parts.join(' ');
    }
    if (!raw) raw = el.textContent || '';
    return raw.replace(/\s+/g, ' ').trim();
  }

  function isChrome(el) {
    return !!(el && el.closest && el.closest(CHROME));
  }

  function linkTextLength(el) {
    var total = 0;
    Array.prototype.forEach.call(el.querySelectorAll('a'), function (a) {
      total += textOf(a).length;
    });
    return total;
  }

  function visible(el) {
    if (!el || !IL.dom.isVisible(el)) return false;
    if (isChrome(el)) return false;
    return true;
  }

  function score(el) {
    var text = textOf(el);
    if (!text) return null;
    var linkLen = linkTextLength(el);
    var linkRatio = text.length ? linkLen / text.length : 1;
    // 链接密度高的多半是导航/聚合页，不当作正文
    if (linkRatio > 0.42) return null;
    var paras = el.querySelectorAll('p,li,dd,blockquote').length;
    var heads = el.querySelectorAll('h1,h2,h3,h4,h5,h6').length;
    var base = text.length * (1 - linkRatio * 0.8) + paras * 70 + heads * 15;
    var tokens = (el.id || '') + ' ' + (el.className || '');
    if (el.tagName === 'MAIN' || el.getAttribute('role') === 'main') base += 900;
    else if (el.tagName === 'ARTICLE') base += 700;
    else if (GOV_TOKENS.test(tokens)) base += 600;
    else if (/content|article|post|detail|news|zoom|gov|ucap|trs|pages|zw/i.test(tokens)) base += 300;
    return { el: el, text: text, score: base, linkRatio: linkRatio, paras: paras };
  }

  /**
   * 返回 { el, detected, length, reason }。
   * detected=false 时 el=document.body，调用方可继续整页朗读。
   */
  function findMain(force) {
    var body = document.body;
    var url = typeof location !== 'undefined' ? location.href : '';
    if (!force && cache && cache.url === url && cache.body === body &&
      (cache.result.el === body || document.contains(cache.result.el))) {
      return cache.result;
    }

    var best = null;
    var nodes = document.querySelectorAll(CANDIDATES);
    Array.prototype.forEach.call(nodes, function (el) {
      if (!el || !visible(el)) return;
      var s = score(el);
      if (!s) return;
      if (s.text.length < 500) return;
      if (!best || s.score > best.score) best = s;
    });

    var result;
    if (!best || best.score < 1000) {
      result = { el: body, detected: false, length: textOf(body).length, reason: 'fallback' };
    } else {
      result = {
        el: best.el,
        detected: true,
        length: best.text.length,
        reason: best.el.tagName.toLowerCase() + (best.el.id ? '#' + best.el.id : '')
      };
    }
    cache = { url: url, body: body, result: result };
    return result;
  }

  function invalidate() { cache = null; }

  function describe() {
    var main = findMain(true);
    return {
      detected: main.detected,
      length: main.length,
      tag: main.el && main.el.tagName ? main.el.tagName.toLowerCase() : 'body',
      reason: main.reason
    };
  }

  /** 连读时是否应跳过站点框架（导航/页头/页脚/侧栏） */
  function isSiteChrome(el) {
    return isChrome(el);
  }

  IL.content = { findMain: findMain, describe: describe, isSiteChrome: isSiteChrome, CHROME: CHROME, CANDIDATES: CANDIDATES, invalidate: invalidate };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/reader.js ===== */
/*!
 * inclusive-layer / modules/reader
 * TTS 朗读：连读（按 DOM 顺序遍历，长文本按句切分）、指读、朗读选中。
 */
(function (IL) {
  'use strict';

  var dom = IL.dom;

  // 只收集承载正文的块级 / 交互元素；不收集 article/section 等容器，避免整段重复朗读
  var BLOCK_SELECTOR = [
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'li', 'blockquote', 'figcaption',
    'dd', 'dt', 'td', 'th', 'summary', 'label', 'button', 'a'
  ].join(',');

  var SENTENCE_RE = /[^。！？!?；;…\n]+[。！？!?；;…\n]?/g;

  function Reader(ctx) {
    this.ctx = ctx;
    this.cfg = ctx.config.reader;
    this.bus = ctx.bus;
    this.i18n = ctx.i18n;

    this.supported = typeof window.speechSynthesis !== 'undefined' &&
      typeof window.SpeechSynthesisUtterance !== 'undefined';

    this.queue = [];
    this.index = 0;
    this.state = 'idle';
    this.stopped = true;
    this.currentEl = null;
    this._chunks = [];
    this._chunkIndex = 0;
    this._utter = null;
    this._origStyle = null;
    this._lastHoverEl = null;
    this._hoverBound = false;
    this._voices = [];
    this._onVoicesChanged = this._loadVoices.bind(this);
    this._warnedNoVoice = false;
    this._bigEl = null;
    this._currentText = '';
    this._wordMap = null;
    this._wordStyleCleanup = null;
    this._currentItem = null;
    this._chunkCursor = 0;
    this._scopeInfo = null;

    if (this.supported) {
      this._bindVoices();
      this._bindWordHighlightStyle();
    }
  }

  Reader.prototype._bindWordHighlightStyle = function () {
    if (typeof CSS === 'undefined' || !CSS.highlights || typeof window.Highlight === 'undefined') return;
    this._wordStyleCleanup = dom.injectHostStyle(
      'il-reader-word',
      '::highlight(il-word){background-color:#ffd54a;color:#111;}'
    );
  };

  /* ---------- 语音包 ---------- */

  Reader.prototype._bindVoices = function () {
    this._loadVoices();
    var synth = window.speechSynthesis;
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', this._onVoicesChanged);
    } else {
      synth.onvoiceschanged = this._onVoicesChanged;
    }
  };

  Reader.prototype._loadVoices = function () {
    try { this._voices = window.speechSynthesis.getVoices() || []; } catch (e) { this._voices = []; }
    if (this.bus) this.bus.emit('reader:voices', this.voices());
  };

  Reader.prototype.voices = function () {
    return this._voices.map(function (v) {
      return { uri: v.voiceURI, name: v.name, lang: v.lang, default: v.default };
    });
  };

  Reader.prototype._resolveVoice = function () {
    var uri = this.cfg.voiceURI;
    if (!uri) return null;
    for (var i = 0; i < this._voices.length; i++) {
      if (this._voices[i].voiceURI === uri) return this._voices[i];
    }
    return null;
  };

  Reader.prototype._checkVoice = function () {
    if (this._warnedNoVoice) return;
    var want = (this.ctx.config.lang || 'zh').slice(0, 2);
    if (want !== 'zh') return;
    var hasZh = this._voices.some(function (v) { return /^zh/i.test(v.lang); });
    if (!hasZh && this._voices.length > 0) {
      this._warnedNoVoice = true;
      this.bus.emit('toast', { message: this.i18n.t('reader.noVoice') });
    }
  };

  /* ---------- 基础朗读 ---------- */

  Reader.prototype._speakChunk = function (text, onend, meta) {
    if (!this.supported || !text) { if (onend) onend(); return; }
    var self = this;
    this._currentText = text;
    if (this.cfg.bigText) this._showBigText(text);
    this._clearWordHighlight();
    this._wordMap = meta && meta.el ? this._prepareWordHighlight(meta.el, meta.source, meta.offset, text) : null;

    var utter = new window.SpeechSynthesisUtterance(text);
    utter.rate = clamp(this.cfg.rate, 0.5, 2);
    utter.volume = clamp(this.cfg.volume, 0, 1);
    utter.lang = this.ctx.config.lang;
    var voice = this._resolveVoice();
    if (voice) utter.voice = voice;

    utter.onboundary = function (e) {
      if (self._wordMap && typeof e.charIndex === 'number') {
        self._highlightWordAt(e.charIndex);
      }
    };
    utter.onend = function () { self._clearWordHighlight(); if (onend) onend(); };
    utter.onerror = function (e) {
      var err = e && e.error;
      // interrupted / canceled 属于主动停止，不当作错误
      if (err && err !== 'interrupted' && err !== 'canceled') IL.logger.warn('speech error', err);
      self._clearWordHighlight();
      if (onend) onend();
    };

    // 保留引用，规避部分浏览器因 utterance 被回收而中断朗读
    this._utter = utter;
    window.speechSynthesis.speak(utter);
    if (self.state === 'speaking') this._checkVoice();
  };

  /** 单段文字按句切分，规避浏览器单条朗读长度限制；切出的 chunk 必须是原文的连续片段 */
  Reader.prototype._split = function (text) {
    if (!this.cfg.chunk) return [text];
    var max = Math.max(40, Number(this.cfg.maxChunk) || 160);
    var re = new RegExp(SENTENCE_RE.source, 'g');
    var parts = [];
    var last = 0;
    var m;
    while ((m = re.exec(text)) !== null) {
      if (!m[0].trim()) {
        if (m.index === re.lastIndex) re.lastIndex += 1;
        continue;
      }
      parts.push(text.slice(last, m.index + m[0].length));
      last = m.index + m[0].length;
    }
    if (last < text.length) parts.push(text.slice(last));
    if (!parts.length) parts.push(text);

    var chunks = [];
    var buf = '';
    parts.forEach(function (part) {
      if (!part.trim()) return;
      if (buf && (buf.length + part.length) > max) { chunks.push(buf); buf = part; }
      else buf += part;
    });
    if (buf.trim()) chunks.push(buf);
    return chunks.length ? chunks : [text];
  };

  Reader.prototype.readText = function (text) {
    if (!this.supported) { this.bus.emit('reader:unsupported'); return; }
    text = (text || '').trim();
    if (!text) return;
    var chunks = this._split(text);
    var self = this;
    this.stopped = false;
    this._currentItem = null;
    this._chunkCursor = 0;
    this._setState('speaking');
    this._speakChunk(chunks[0], function next() {
      chunks.shift();
      if (!self.stopped && chunks.length) self._speakChunk(chunks[0], next);
      else if (!self.stopped) self.stop();
    });
  };

  Reader.prototype.readElement = function (el) {
    if (!el || dom.isIgnored(el)) return;
    var text = dom.readableText(el);
    if (!text) return;
    this._highlight(el);
    this.readText(text);
  };

  Reader.prototype.readSelection = function () {
    var sel = window.getSelection ? window.getSelection().toString().trim() : '';
    if (!sel) { this.bus.emit('toast', { message: this.i18n.t('reader.empty') }); return; }
    this.readText(sel);
  };

  /* ---------- 连读 ---------- */

  Reader.prototype._collect = function () {
    var rootEl = document.body;
    if (this.cfg.mainContentOnly !== false && IL.content) {
      var main = IL.content.findMain(true);
      rootEl = main.el || rootEl;
      this._scopeInfo = main;
    } else {
      this._scopeInfo = { el: rootEl, detected: false, length: 0, reason: 'page' };
    }

    var nodes = (rootEl || document).querySelectorAll(BLOCK_SELECTOR);
    var list = [];
    var seen = Object.create(null);

    Array.prototype.forEach.call(nodes, function (el) {
      if (dom.isIgnored(el)) return;
      // 导航、页头、页脚、侧栏不进入连读队列，即使正文识别回退到整页
      if (IL.content && IL.content.isSiteChrome(el)) return;
      if (this.cfg.skipHidden !== false && !dom.isVisible(el)) return;

      // 链接与按钮只读短文本，避免把整块导航读成一段
      if ((el.tagName === 'A' || el.tagName === 'BUTTON') && el.textContent.trim().length > 40) return;

      var text = dom.readableText(el);
      if (!text) return;
      // 父元素若与子元素文本完全一致（单纯的包裹层），只保留最内层
      var inner = el.querySelector && el.querySelector(BLOCK_SELECTOR);
      if (inner) {
        var innerText = dom.readableText(inner);
        if (innerText && innerText.length >= text.length) return;
      }
      if (seen[text]) return;
      seen[text] = true;
      list.push({ el: el, text: text });
    }, this);

    return list;
  };

  Reader.prototype.startSequential = function () {
    if (!this.supported) { this.bus.emit('reader:unsupported'); return; }
    var list = this._collect();
    if (!list.length) { this.bus.emit('toast', { message: this.i18n.t('reader.empty') }); return; }
    this.queue = list;
    this.index = 0;
    this.stopped = false;
    this._setState('speaking');
    this.bus.emit('reader:scope', {
      detected: !!(this._scopeInfo && this._scopeInfo.detected),
      length: this._scopeInfo ? this._scopeInfo.length : 0,
      reason: this._scopeInfo ? this._scopeInfo.reason : '',
      count: list.length
    });
    this._next();
  };

  Reader.prototype._next = function () {
    var self = this;
    if (this.stopped) return;
    if (this.index >= this.queue.length) { this.stop(); return; }

    var item = this.queue[this.index];
    this.index += 1;
    // SPA 换页后旧节点已脱离文档，继续读会把已消失的内容念出来
    if (item.el && !document.contains(item.el)) { this._next(); return; }
    if (this.cfg.skipHidden !== false && !dom.isVisible(item.el)) { this._next(); return; }

    this._highlight(item.el);
    this._scrollIfNeeded(item.el);
    this.bus.emit('reader:advance', { index: this.index, total: this.queue.length, text: item.text });
    this._emitState('speaking');

    this._chunks = this._split(item.text);
    this._chunkIndex = 0;
    this._currentItem = item;
    this._chunkCursor = 0;
    this._speakNextChunk();
  };

  Reader.prototype._speakNextChunk = function () {
    var self = this;
    if (this.stopped) return;
    // 当前条目在朗读途中被 SPA 移除：丢弃剩余 chunk，跳到下一个仍存在的条目
    if (this._currentItem && this._currentItem.el && !document.contains(this._currentItem.el)) {
      this._next();
      return;
    }
    if (this._chunkIndex >= this._chunks.length) { this._next(); return; }
    var chunk = this._chunks[this._chunkIndex];
    this._chunkIndex += 1;

    var meta = null;
    if (this._currentItem && this._currentItem.el) {
      var at = this._currentItem.text.indexOf(chunk, this._chunkCursor);
      if (at < 0) at = this._currentItem.text.indexOf(chunk);
      if (at >= 0) this._chunkCursor = at + chunk.length;
      meta = { el: this._currentItem.el, source: this._currentItem.text, offset: at };
    }
    this._speakChunk(chunk, function () {
      if (!self.stopped) self._speakNextChunk();
    }, meta);
  };

  Reader.prototype.prev = function () {
    if (!this.queue.length) return;
    this.index = Math.max(0, this.index - 2);
    this.stopped = false;
    window.speechSynthesis.cancel();
    this._next();
  };

  Reader.prototype.next = function () {
    if (!this.queue.length) return;
    window.speechSynthesis.cancel();
    this.stopped = false;
    this._next();
  };

  Reader.prototype.pause = function () {
    if (!this.supported || this.state !== 'speaking') return;
    try { window.speechSynthesis.pause(); } catch (e) { /* ignore */ }
    this._setState('paused');
  };

  Reader.prototype.resume = function () {
    if (!this.supported || this.state !== 'paused') return;
    try { window.speechSynthesis.resume(); } catch (e) { /* ignore */ }
    this._setState('speaking');
  };

  Reader.prototype.stop = function () {
    this.stopped = true;
    this._chunks = [];
    this._chunkIndex = 0;
    this._utter = null;
    this._currentItem = null;
    this._chunkCursor = 0;
    this._currentText = '';
    this._clearWordHighlight();
    this._hideBigText();
    if (this.supported) { try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
    this._clearHighlight();
    this._setState('idle');
  };

  /* ---------- 词级高亮（CSS Custom Highlight API） ---------- */

  Reader.prototype._prepareWordHighlight = function (el, source, offset, chunk) {
    if (!el || !source || !chunk) return null;
    if (!document.contains(el)) return null;
    if (typeof CSS === 'undefined' || !CSS.highlights ||
        typeof window.Highlight === 'undefined' || typeof window.Range === 'undefined') return null;
    // readableText 会优先取 aria-label/title，此时无法可靠对应到文本节点
    if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title')) return null;

    var map = buildTextMap(el);
    if (!map) return null;
    // 不要求 map.text 与 readableText 完全一致：innerText 与 textContent 在块级边界
    // 可能相差空白。只要 chunk 能在标准化文本里找到，就按实际位置建 Range。
    var start = typeof offset === 'number' && offset >= 0 ? offset : -1;
    if (start < 0 || map.text.slice(start, start + chunk.length) !== chunk) {
      start = map.text.indexOf(chunk);
    }
    if (start < 0) return null;

    var words = segmentWords(chunk, this.ctx.config.lang);
    var ranges = [];
    var segments = [];
    for (var i = 0; i < words.length; i++) {
      var s = start + words[i].start;
      var e = start + words[i].end;
      if (e > map.normMap.length) continue;
      var rawS = map.normMap[s];
      var rawE = map.normMap[e - 1];
      if (rawS == null || rawE == null) continue;
      var a = map.rawMap[rawS];
      var b = map.rawMap[rawE];
      if (!a || !b) continue;
      try {
        var r = new window.Range();
        r.setStart(a.node, a.offset);
        r.setEnd(b.node, b.offset + 1);
        ranges.push(r);
        segments.push({ start: words[i].start, end: words[i].end });
      } catch (err) { /* 单个词失败不影响整段 */ }
    }
    return ranges.length ? { ranges: ranges, segments: segments } : null;
  };

  Reader.prototype._highlightWordAt = function (charIndex) {
    if (!this._wordMap || !this._wordMap.ranges.length) return;
    var segments = this._wordMap.segments;
    var pick = -1;
    for (var i = 0; i < segments.length; i++) {
      if (charIndex >= segments[i].start && charIndex < segments[i].end) { pick = i; break; }
    }
    if (pick < 0) {
      for (var j = 0; j < segments.length; j++) {
        if (segments[j].start >= charIndex) { pick = j; break; }
      }
    }
    if (pick < 0 || !this._wordMap.ranges[pick]) return;
    try {
      CSS.highlights.set('il-word', new window.Highlight(this._wordMap.ranges[pick]));
    } catch (e) { /* 浏览器实现差异，退回元素高亮 */ }
  };

  Reader.prototype._clearWordHighlight = function () {
    this._wordMap = null;
    try {
      if (typeof CSS !== 'undefined' && CSS.highlights) CSS.highlights.delete('il-word');
    } catch (e) { /* ignore */ }
  };

  /* ---------- 大字幕 ---------- */

  Reader.prototype._ensureBigText = function () {
    if (this._bigEl && this._bigEl.parentNode) return this._bigEl;
    var el = document.createElement('div');
    el.className = 'il-bigtext';
    el.setAttribute('aria-hidden', 'true');
    el.hidden = true;
    el.style.fontSize = clamp(this.cfg.bigTextSize, 20, 56) + 'px';
    this.ctx.shadowRoot.appendChild(el);
    this._bigEl = el;
    return el;
  };

  Reader.prototype._showBigText = function (text) {
    if (!text) return;
    var el = this._ensureBigText();
    el.textContent = text;
    el.style.fontSize = clamp(this.cfg.bigTextSize, 20, 56) + 'px';
    el.hidden = false;
  };

  Reader.prototype._hideBigText = function () {
    if (this._bigEl) {
      this._bigEl.hidden = true;
      this._bigEl.textContent = '';
    }
  };

  Reader.prototype.setBigText = function (on) {
    this.cfg.bigText = !!on;
    if (!on) this._hideBigText();
    else if (this._currentText && (this.state === 'speaking' || this.state === 'paused')) {
      this._showBigText(this._currentText);
    }
  };

  Reader.prototype.setBigTextSize = function (v) {
    this.cfg.bigTextSize = clamp(Number(v), 20, 56);
    if (this._bigEl) this._bigEl.style.fontSize = this.cfg.bigTextSize + 'px';
  };

  Reader.prototype.setMainContentOnly = function (on) {
    this.cfg.mainContentOnly = !!on;
  };

  Reader.prototype.getScope = function () {
    if (IL.content) return IL.content.describe();
    return { detected: false, length: 0, tag: 'body', reason: 'page' };
  };

  /* ---------- 指读（悬停 / 聚焦） ---------- */

  Reader.prototype.setHoverRead = function (enabled) {
    this.cfg.hoverRead = !!enabled;
    if (enabled && !this._hoverBound) this._bindHover();
  };

  Reader.prototype._bindHover = function () {
    var self = this;
    this._hoverBound = true;
    this._onHover = function (e) {
      if (!self.cfg.hoverRead) return;
      // 忽略插件自身 UI 内的移动（composedPath 可穿透 Shadow）
      var path = e.composedPath ? e.composedPath() : [e.target];
      if (path.some(function (n) { return n && n.id === IL.dom.HOST_ID; })) return;
      self._handlePointer(e.target);
    };
    this._onFocus = function (e) {
      if (!self.cfg.hoverRead) return;
      self._handlePointer(e.target);
    };
    document.addEventListener('mouseover', this._onHover, { passive: true });
    document.addEventListener('focusin', this._onFocus);
  };

  Reader.prototype._handlePointer = function (target) {
    var el = target && target.closest ? target.closest(BLOCK_SELECTOR) : null;
    if (!el || dom.isIgnored(el) || !dom.isVisible(el)) return;
    if (el === this._lastHoverEl) return;
    this._lastHoverEl = el;
    this.readElement(el);
    var self = this;
    setTimeout(function () { self._lastHoverEl = null; }, 800);
  };

  /* ---------- 高亮与滚动 ---------- */

  Reader.prototype._highlight = function (el) {
    if (!this.cfg.highlight) return;
    this._clearHighlight();
    this.currentEl = el;
    // 记录原内联样式，退出时精确还魂，避免把站点自身样式清成空值
    this._origStyle = {
      outline: el.style.outline,
      outlineOffset: el.style.outlineOffset,
      backgroundColor: el.style.backgroundColor
    };
    el.style.outline = '3px solid #1a73e8';
    el.style.outlineOffset = '2px';
    el.style.backgroundColor = 'rgba(26,115,232,0.12)';
  };

  Reader.prototype._clearHighlight = function () {
    if (this.currentEl && this._origStyle) {
      this.currentEl.style.outline = this._origStyle.outline;
      this.currentEl.style.outlineOffset = this._origStyle.outlineOffset;
      this.currentEl.style.backgroundColor = this._origStyle.backgroundColor;
    }
    this.currentEl = null;
    this._origStyle = null;
  };

  Reader.prototype._scrollIfNeeded = function (el) {
    var rect = el.getBoundingClientRect();
    var vh = window.innerHeight || 800;
    if (rect.top >= 0 && rect.bottom <= vh) return;
    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* 旧浏览器 */ }
  };

  /* ---------- 设置与状态 ---------- */

  Reader.prototype.setRate = function (v) { this.cfg.rate = clamp(Number(v), 0.5, 2); };
  Reader.prototype.setVolume = function (v) { this.cfg.volume = clamp(Number(v), 0, 1); };
  Reader.prototype.setVoice = function (uri) { this.cfg.voiceURI = uri || ''; };

  Reader.prototype._setState = function (state) {
    this.state = state;
    this._emitState(state);
  };

  Reader.prototype._emitState = function (state) {
    this.bus.emit('reader:state', {
      state: state,
      index: this.index,
      total: this.queue.length
    });
  };

  Reader.prototype.destroy = function () {
    this.stop();
    if (this.supported) {
      var synth = window.speechSynthesis;
      if (typeof synth.removeEventListener === 'function') synth.removeEventListener('voiceschanged', this._onVoicesChanged);
      else synth.onvoiceschanged = null;
      try { synth.cancel(); } catch (e) { /* ignore */ }
    }
    if (this._hoverBound) {
      document.removeEventListener('mouseover', this._onHover);
      document.removeEventListener('focusin', this._onFocus);
    }
    this._clearWordHighlight();
    this._hideBigText();
    if (this._bigEl && this._bigEl.parentNode) this._bigEl.parentNode.removeChild(this._bigEl);
    this._bigEl = null;
    if (this._wordStyleCleanup) { this._wordStyleCleanup(); this._wordStyleCleanup = null; }
    this.queue = [];
  };

  /* ---------- 文本节点映射 ---------- */

  function buildTextMap(el) {
    if (!el || !document.createTreeWalker || !window.NodeFilter) return null;
    var walker = document.createTreeWalker(el, window.NodeFilter.SHOW_TEXT, null, false);
    var raw = '';
    var rawMap = [];
    var node;
    while ((node = walker.nextNode())) {
      var value = node.nodeValue || '';
      for (var i = 0; i < value.length; i++) rawMap.push({ node: node, offset: i });
      raw += value;
    }
    if (!raw.length) return null;

    var text = '';
    var normMap = [];
    var pendingSpace = false;
    for (var j = 0; j < raw.length; j++) {
      var ch = raw.charAt(j);
      if (/\s/.test(ch)) {
        if (text.length) pendingSpace = true;
        continue;
      }
      if (pendingSpace) {
        text += ' ';
        normMap.push(j);
        pendingSpace = false;
      }
      text += ch;
      normMap.push(j);
    }
    return { text: text, normMap: normMap, rawMap: rawMap };
  }

  function segmentWords(text, lang) {
    var out = [];
    if (!text) return out;
    try {
      if (typeof Intl !== 'undefined' && Intl.Segmenter) {
        var seg = new Intl.Segmenter(lang || 'zh', { granularity: 'word' });
        var arr = Array.from(seg.segment(text));
        arr.forEach(function (s) {
          if (s.segment && s.segment.trim()) out.push({ start: s.index, end: s.index + s.segment.length });
        });
        if (out.length) return out;
      }
    } catch (e) { out = []; }
    var re = /[\u3400-\u9FFF\uF900-\uFAFF\u3040-\u30FF]|[A-Za-z0-9]+(?:['’\-][A-Za-z0-9]+)*/g;
    var m;
    while ((m = re.exec(text))) out.push({ start: m.index, end: m.index + m[0].length });
    return out;
  }

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

  IL.modules = IL.modules || {};
  IL.modules.Reader = Reader;
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/visual.js ===== */
/*!
 * inclusive-layer / modules/visual
 * 视觉与阅读辅助：缩放（整页 / 仅文字）、配色主题、文本间距、易读字体、阅读尺、
 * 十字准线、放大指针、链接高亮、隐藏图片、暂停动画、纯文本模式。
 * 作用于宿主页面的样式均通过可移除的 <style> 注入，退出时精确还原。
 */
(function (IL) {
  'use strict';

  var STYLE_ID = 'il-host-visual';
  var dom = IL.dom;

  var THEME_CSS = {
    contrast: [
      'html.il-theme-contrast body{background:#000 !important;color:#fff !important;}',
      'html.il-theme-contrast :is(h1,h2,h3,h4,h5,h6,p,li,td,th,blockquote,span,div,strong,em){color:#fff !important;}',
      'html.il-theme-contrast a{color:#ffff00 !important;text-decoration:underline !important;}',
      'html.il-theme-contrast :is(button,input,select,textarea){background:#000 !important;color:#fff !important;border:2px solid #fff !important;}',
      'html.il-theme-contrast ::placeholder{color:#ddd !important;}',
      'html.il-theme-contrast :is(button,a,input,select,textarea):focus-visible{outline:3px solid #ffff00 !important;outline-offset:2px !important;}',
      'html.il-theme-contrast img{filter:contrast(1.15);}'
    ].join('\n'),
    dark: [
      'html.il-theme-dark{color-scheme:dark;}',
      'html.il-theme-dark body{background:#121212 !important;color:#eee !important;}',
      'html.il-theme-dark :is(h1,h2,h3,h4,h5,h6,p,li,td,th,blockquote,span,div,strong,em){color:#eee !important;}',
      'html.il-theme-dark a{color:#8ab4f8 !important;}',
      'html.il-theme-dark :is(button,input,select,textarea){background:#1e1e1e !important;color:#eee !important;border-color:#555 !important;}',
      'html.il-theme-dark ::placeholder{color:#aaa !important;}'
    ].join('\n'),
    yellow: [
      'html.il-theme-yellow body{background:#fff8c6 !important;color:#000 !important;}',
      'html.il-theme-yellow :is(h1,h2,h3,h4,h5,h6,p,li,td,th,blockquote,span,div,strong,em){color:#000 !important;}',
      'html.il-theme-yellow a{color:#6b3f00 !important;text-decoration:underline !important;}',
      'html.il-theme-yellow :is(button,input,select,textarea){background:#fffdf0 !important;color:#000 !important;border-color:#6b3f00 !important;}'
    ].join('\n'),
    grayscale: 'html.il-theme-grayscale{filter:grayscale(1) !important;}'
  };

  // 48px 大指针（内联 SVG，无需外部资源）
  var LARGE_CURSOR = 'url("data:image/svg+xml;utf8,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">' +
      '<path d="M8 4 L8 40 L18 31 L25 45 L32 42 L25 28 L38 27 Z" fill="#fff" stroke="#000" stroke-width="3"/></svg>') +
    '") 8 4, auto';

  function Visual(ctx) {
    this.ctx = ctx;
    this.cfg = ctx.config.visual;
    this.bus = ctx.bus;
    this.shadow = ctx.shadowRoot;

    this._removeStyle = null;
    this._tracker = null;
    this._lineH = null;
    this._lineV = null;
    this._dot = null;
    this._ruler = null;
    this._pointerBound = false;
    this._lastX = 0;
    this._lastY = 0;

    this._scaledEls = [];
    this._scaledFonts = null;
    this._textObserver = null;
    this._textDebounce = null;
  }

  /* ---------- 统一应用 ---------- */

  Visual.prototype.applyAll = function () {
    this._applyHostStyle();
    this._applyZoomMode();
    this._applyTracker();
    this._applyRuler();
    this._applyPointer();
    this._syncRootAttrs();
  };

  Visual.prototype._syncRootAttrs = function () {
    var root = document.documentElement;
    ['contrast', 'dark', 'yellow', 'grayscale'].forEach(function (t) {
      root.classList.toggle('il-theme-' + t, t === this.cfg.theme);
    }, this);
    root.setAttribute('data-il-theme', this.cfg.theme || 'default');
  };

  /* ---------- 宿主样式 ---------- */

  Visual.prototype._buildCss = function () {
    var css = [];
    var c = this.cfg;

    if (c.zoomMode !== 'text') {
      css.push('html{zoom:' + clamp(c.zoom, 0.8, 2) + ' !important;}');
    }

    if (c.textSpacing || c.dyslexiaFont) {
      css.push([
        'body :is(p,li,blockquote,dd,dt,h1,h2,h3,h4,h5,h6,td,th,figcaption,summary,label)',
        '{line-height:' + clamp(c.lineHeight, 1.2, 2.6) + ' !important;',
        'letter-spacing:' + clamp(c.letterSpacing, 0, 0.3) + 'em !important;',
        'word-spacing:' + clamp(c.wordSpacing, 0, 0.4) + 'em !important;}',
        ':is(p,li,blockquote,dd,dt){margin-bottom:' + clamp(c.paragraphSpacing, 0, 4) + 'em !important;}'
      ].join(''))
    }

    if (c.dyslexiaFont) {
      css.push('body,body *{font-family:"OpenDyslexic","Comic Sans MS","Trebuchet MS",Verdana,system-ui,sans-serif !important;}');
      css.push('body *{letter-spacing:.12em !important;word-spacing:.16em !important;line-height:1.8 !important;}');
    }

    if (c.textAlignLeft) css.push('body *{text-align:left !important;}');

    if (c.linkHighlight) {
      css.push('body a{outline:2px dashed #ff9800 !important;outline-offset:2px !important;background:rgba(255,193,7,.18) !important;}');
    }

    if (c.hideImages) css.push('body img,body picture,body figure>img,body video{visibility:hidden !important;}');

    if (c.pauseAnimations) {
      css.push('html{scroll-behavior:auto !important;}');
      css.push('body *,body *::before,body *::after{animation:none !important;transition:none !important;}');
    }

    if (c.readingMode) {
      css.push([
        'body :is(.a11y-decor,[data-a11y-decor],nav,aside,[role="complementary"],[role="banner"]){display:none !important;}',
        'body{max-width:72ch !important;margin-left:auto !important;margin-right:auto !important;}'
      ].join(''));
    }

    if (c.largeCursor) css.push('body,body *{cursor:' + LARGE_CURSOR + ' !important;}');

    var themeCss = THEME_CSS[c.theme];
    if (themeCss) css.push(themeCss);

    return css.join('\n');
  };

  Visual.prototype._applyHostStyle = function () {
    var css = this._buildCss();
    if (!css) css = '/* noop */';
    if (this._removeStyle) { this._removeStyle(); this._removeStyle = null; }
    try {
      this._removeStyle = dom.injectHostStyle(STYLE_ID, css);
    } catch (e) {
      IL.logger.warn('inject host style failed', e);
    }
  };

  /* ---------- 文字缩放 ---------- */

  Visual.prototype._applyZoomMode = function () {
    if (this.cfg.zoomMode === 'text') this._applyTextScale();
    else this._restoreTextScale();
  };

  Visual.prototype._applyTextScale = function () {
    this._restoreTextScale();
    var z = clamp(this.cfg.zoom, 0.8, 2);
    if (z === 1) return;

    var limit = 1500;
    var count = 0;
    this._scaledFonts = new WeakMap();
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode()) && count < limit) {
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      var parent = node.parentNode;
      if (!parent || parent.nodeType !== 1) continue;
      if (dom.isIgnored(parent)) continue;
      if (this._scaledFonts.has(parent)) continue;

      var cs = null;
      try { cs = window.getComputedStyle(parent); } catch (e) { continue; }
      if (!cs || cs.display === 'none' || cs.visibility === 'hidden') continue;
      var base = parseFloat(cs.fontSize);
      if (!base || isNaN(base)) continue;

      this._scaledFonts.set(parent, parent.style.fontSize || '');
      this._scaledEls.push(parent);
      parent.style.fontSize = (base * z) + 'px';
      count++;
    }
    this._observeText();
  };

  Visual.prototype._restoreTextScale = function () {
    if (!this._scaledEls.length) return;
    for (var i = 0; i < this._scaledEls.length; i++) {
      var el = this._scaledEls[i];
      el.style.fontSize = (this._scaledFonts && this._scaledFonts.get(el)) || '';
    }
    this._scaledEls = [];
    this._scaledFonts = null;
  };

  Visual.prototype._observeText = function () {
    if (this._textObserver || typeof MutationObserver === 'undefined') return;
    var self = this;
    this._textObserver = new MutationObserver(function () {
      if (self.cfg.zoomMode !== 'text') return;
      if (self._textDebounce) return;
      self._textDebounce = setTimeout(function () {
        self._textDebounce = null;
        self._applyTextScale();
      }, 350);
    });
    this._textObserver.observe(document.body, { childList: true, subtree: true });
  };

  /* ---------- 十字准线与放大指针 ---------- */

  Visual.prototype._ensureTracker = function () {
    if (this._tracker) return;
    var wrap = document.createElement('div');
    wrap.className = 'il-tracker';
    wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;';

    this._lineH = document.createElement('div');
    this._lineV = document.createElement('div');
    this._dot = document.createElement('div');
    this._lineH.className = 'il-line-h';
    this._lineV.className = 'il-line-v';
    this._dot.className = 'il-cursor-dot';

    wrap.appendChild(this._lineV);
    wrap.appendChild(this._lineH);
    wrap.appendChild(this._dot);
    this.shadow.appendChild(wrap);
    this._tracker = wrap;
  };

  Visual.prototype._applyTracker = function () {
    this._ensureTracker();
    this._lineH.style.display = this.cfg.crosshair ? 'block' : 'none';
    this._lineV.style.display = this.cfg.crosshair ? 'block' : 'none';
  };

  /* ---------- 阅读尺 ---------- */

  Visual.prototype._ensureRuler = function () {
    if (this._ruler) return;
    var ruler = document.createElement('div');
    ruler.className = 'il-ruler';
    ruler.style.cssText = 'position:fixed;left:0;right:0;pointer-events:none;' +
      'background:rgba(255,214,0,.32);border-top:1px solid rgba(0,0,0,.18);border-bottom:1px solid rgba(0,0,0,.18);';
    this.shadow.appendChild(ruler);
    this._ruler = ruler;
  };

  Visual.prototype._applyRuler = function () {
    this._ensureRuler();
    var h = clamp(Number(this.cfg.rulerHeight) || 34, 16, 90);
    this._ruler.style.height = h + 'px';
    this._ruler.style.display = this.cfg.readingRuler ? 'block' : 'none';
    if (this.cfg.readingRuler) this._positionRuler();
  };

  Visual.prototype._positionRuler = function () {
    if (!this._ruler) return;
    var h = this._ruler.offsetHeight || 34;
    this._ruler.style.top = Math.max(0, this._lastY - h / 2) + 'px';
  };

  /* ---------- 指针事件 ---------- */

  Visual.prototype._applyPointer = function () {
    this._ensureTracker();
    var need = !!(this.cfg.crosshair || this.cfg.readingRuler || this.cfg.largeCursor);
    if (need && !this._pointerBound) {
      this._pointerBound = true;
      this._onMove = this._handleMove.bind(this);
      document.addEventListener('pointermove', this._onMove, { passive: true });
    } else if (!need && this._pointerBound) {
      this._pointerBound = false;
      document.removeEventListener('pointermove', this._onMove);
    }
    this._dot.style.display = this.cfg.largeCursor ? 'block' : 'none';
  };

  Visual.prototype._handleMove = function (e) {
    this._lastX = e.clientX;
    this._lastY = e.clientY;
    if (this.cfg.crosshair) {
      this._lineH.style.top = this._lastY + 'px';
      this._lineV.style.left = this._lastX + 'px';
    }
    if (this.cfg.largeCursor) {
      this._dot.style.left = this._lastX + 'px';
      this._dot.style.top = this._lastY + 'px';
    }
    if (this.cfg.readingRuler) this._positionRuler();
  };

  /* ---------- 设置接口 ---------- */

  Visual.prototype._changed = function (payload) {
    this.bus.emit('visual:change', payload || {});
    if (this.ctx.saveConfig) this.ctx.saveConfig();
  };

  Visual.prototype.setZoom = function (v) {
    this.cfg.zoom = clamp(Number(v), 0.8, 2);
    this._applyHostStyle();
    this._applyZoomMode();
    this.bus.emit('visual:zoom', { zoom: this.cfg.zoom });
    this._changed();
  };
  Visual.prototype.setZoomMode = function (mode) {
    this.cfg.zoomMode = mode === 'text' ? 'text' : 'page';
    this._applyHostStyle();
    this._applyZoomMode();
    this._changed();
  };
  Visual.prototype.setTheme = function (theme) {
    var valid = !!THEME_CSS[theme] || theme === 'default';
    this.cfg.theme = valid ? theme : 'default';
    this._applyHostStyle();
    this._syncRootAttrs();
    this.bus.emit('visual:theme', { theme: this.cfg.theme });
    this._changed();
  };
  Visual.prototype.setTextSpacing = function (on) {
    on = !!on;
    // 单独开启时补到 WCAG 1.4.12 的建议下限（1.5 行距、0.12em 字距、0.16em 词距、2em 段距），
    // 已有更大的自定义值则保留；关闭后不强制回滚，用户可继续微调。
    if (on) {
      if (this.cfg.lineHeight < 1.5) this.cfg.lineHeight = 1.6;
      if (this.cfg.letterSpacing < 0.12) this.cfg.letterSpacing = 0.12;
      if (this.cfg.wordSpacing < 0.16) this.cfg.wordSpacing = 0.16;
      if (this.cfg.paragraphSpacing < 2) this.cfg.paragraphSpacing = 2;
    }
    this.cfg.textSpacing = on;
    this._applyHostStyle();
    this._changed();
  };
  Visual.prototype.setLineHeight = function (v) { this.cfg.lineHeight = clamp(Number(v), 1.2, 2.6); this._applyHostStyle(); this._changed(); };
  Visual.prototype.setLetterSpacing = function (v) { this.cfg.letterSpacing = clamp(Number(v), 0, 0.3); this._applyHostStyle(); this._changed(); };
  Visual.prototype.setWordSpacing = function (v) { this.cfg.wordSpacing = clamp(Number(v), 0, 0.4); this._applyHostStyle(); this._changed(); };
  Visual.prototype.setParagraphSpacing = function (v) { this.cfg.paragraphSpacing = clamp(Number(v), 0, 4); this._applyHostStyle(); this._changed(); };
  Visual.prototype.setTextAlignLeft = function (on) { this.cfg.textAlignLeft = !!on; this._applyHostStyle(); this._changed(); };
  Visual.prototype.setDyslexiaFont = function (on) { this.cfg.dyslexiaFont = !!on; this._applyHostStyle(); this._changed(); };
  Visual.prototype.setReadingRuler = function (on) { this.cfg.readingRuler = !!on; this._applyRuler(); this._applyPointer(); this._changed(); };
  Visual.prototype.setRulerHeight = function (v) { this.cfg.rulerHeight = clamp(Number(v), 16, 90); this._applyRuler(); this._changed(); };
  Visual.prototype.setLinkHighlight = function (on) { this.cfg.linkHighlight = !!on; this._applyHostStyle(); this._changed(); };
  Visual.prototype.setHideImages = function (on) { this.cfg.hideImages = !!on; this._applyHostStyle(); this._changed(); };
  Visual.prototype.setPauseAnimations = function (on) { this.cfg.pauseAnimations = !!on; this._applyHostStyle(); this._changed(); };
  Visual.prototype.setCrosshair = function (on) { this.cfg.crosshair = !!on; this._applyTracker(); this._applyPointer(); this._changed(); };
  Visual.prototype.setLargeCursor = function (on) { this.cfg.largeCursor = !!on; this._applyHostStyle(); this._applyPointer(); this._changed(); };
  Visual.prototype.setReadingMode = function (on) { this.cfg.readingMode = !!on; this._applyHostStyle(); this._changed(); };

  Visual.prototype.reset = function () {
    var d = IL.config.DEFAULTS.visual;
    Object.keys(d).forEach(function (k) { this.cfg[k] = d[k]; }, this);
    this._restoreTextScale();
    this.applyAll();
    this.bus.emit('visual:theme', { theme: this.cfg.theme });
    this.bus.emit('visual:zoom', { zoom: this.cfg.zoom });
    this._changed({ reset: true });
  };

  Visual.prototype.destroy = function () {
    this._restoreTextScale();
    if (this._textObserver) { this._textObserver.disconnect(); this._textObserver = null; }
    if (this._textDebounce) { clearTimeout(this._textDebounce); this._textDebounce = null; }
    if (this._removeStyle) { this._removeStyle(); this._removeStyle = null; }
    dom.removeHostStyle(STYLE_ID);
    if (this._pointerBound) {
      document.removeEventListener('pointermove', this._onMove);
      this._pointerBound = false;
    }
    if (this._tracker && this._tracker.parentNode) this._tracker.parentNode.removeChild(this._tracker);
    if (this._ruler && this._ruler.parentNode) this._ruler.parentNode.removeChild(this._ruler);
    this._tracker = this._ruler = null;
    var root = document.documentElement;
    ['contrast', 'dark', 'yellow', 'grayscale'].forEach(function (t) { root.classList.remove('il-theme-' + t); });
    root.removeAttribute('data-il-theme');
  };

  function clamp(n, min, max) {
    n = Number(n);
    if (isNaN(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  IL.modules = IL.modules || {};
  IL.modules.Visual = Visual;
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/presets.js ===== */
/*!
 * inclusive-layer / modules/presets
 * 常用模式预设：低视力、读写障碍、长者关怀、听障字幕、减少动效。
 * 每个预设先复位相关分组，再批量套用，避免上一次预设的残留设置互相干扰。
 */
(function (IL) {
  'use strict';

  var PRESETS = {
    none: {
      visual: {},
      reader: {},
      captions: {}
    },
    lowVision: {
      visual: {
        theme: 'contrast', zoom: 1.4, zoomMode: 'page', textSpacing: true,
        lineHeight: 1.8, largeCursor: true, crosshair: false, linkHighlight: true
      },
      reader: { rate: 0.95 },
      captions: { fontSize: 'lg' }
    },
    dyslexia: {
      visual: {
        dyslexiaFont: true, textSpacing: true, lineHeight: 1.9,
        letterSpacing: 0.14, wordSpacing: 0.2, paragraphSpacing: 2.2,
        readingRuler: true, textAlignLeft: true, zoom: 1.15, zoomMode: 'text'
      },
      reader: { rate: 0.9 },
      captions: { fontSize: 'lg' }
    },
    senior: {
      visual: { zoom: 1.3, zoomMode: 'text', largeCursor: true, textSpacing: true, theme: 'default' },
      reader: { rate: 0.85, volume: 1 },
      captions: { fontSize: 'xl' }
    },
    gov: {
      visual: {
        theme: 'default', zoom: 1.15, zoomMode: 'text', textSpacing: true,
        lineHeight: 1.7, linkHighlight: true, largeCursor: true
      },
      reader: { rate: 0.9, mainContentOnly: true, bigText: true, bigTextSize: 34 },
      captions: { fontSize: 'xl' }
    },
    deaf: {
      visual: {},
      reader: {},
      captions: { fontSize: 'xl', position: 'bottom', displayMode: 'history', speakers: true }
    },
    photosensitive: {
      visual: { pauseAnimations: true, hideImages: false, theme: 'default' },
      reader: {},
      captions: {}
    }
  };

  function applyGroup(defaults, targetCfg, values, beforeApply) {
    Object.keys(defaults).forEach(function (k) { targetCfg[k] = defaults[k]; });
    if (beforeApply) beforeApply();
    Object.keys(values || {}).forEach(function (k) {
      if (k in defaults) targetCfg[k] = values[k];
    });
  }

  function apply(name, ctx, controllers) {
    var preset = PRESETS[name];
    if (!preset) return false;

    var visual = controllers.visual;
    applyGroup(IL.config.DEFAULTS.visual, visual.cfg, preset.visual, function () {
      visual._restoreTextScale();
    });
    // 预设里只打开 textSpacing 时，也要补到 WCAG 1.4.12 的建议下限
    if (visual.cfg.textSpacing) {
      if (visual.cfg.lineHeight < 1.5) visual.cfg.lineHeight = 1.6;
      if (visual.cfg.letterSpacing < 0.12) visual.cfg.letterSpacing = 0.12;
      if (visual.cfg.wordSpacing < 0.16) visual.cfg.wordSpacing = 0.16;
      if (visual.cfg.paragraphSpacing < 2) visual.cfg.paragraphSpacing = 2;
    }
    visual.applyAll();

    var reader = controllers.reader;
    Object.keys(IL.config.DEFAULTS.reader).forEach(function (k) { reader.cfg[k] = IL.config.DEFAULTS.reader[k]; });
    Object.keys(preset.reader || {}).forEach(function (k) {
      if (k in IL.config.DEFAULTS.reader) reader.cfg[k] = preset.reader[k];
    });

    var captions = controllers.captions;
    Object.keys(IL.config.DEFAULTS.captions).forEach(function (k) { captions.cfg[k] = IL.config.DEFAULTS.captions[k]; });
    Object.keys(preset.captions || {}).forEach(function (k) {
      if (k in IL.config.DEFAULTS.captions) captions.cfg[k] = preset.captions[k];
    });
    if (captions.refreshChrome) captions.refreshChrome();

    if (ctx.saveConfig) ctx.saveConfig();
    ctx.bus.emit('preset:applied', { name: name });
    return true;
  }

  function list(i18n) {
    return Object.keys(PRESETS).map(function (k) {
      return { id: k, label: i18n.t('preset.' + k), hint: k === 'none' ? '' : i18n.t('preset.hint') };
    });
  }

  IL.modules = IL.modules || {};
  IL.modules.presets = { PRESETS: PRESETS, apply: apply, list: list };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/audit.js ===== */
/*!
 * inclusive-layer / modules/audit
 * 页面无障碍自检：只做静态、可解释的常见问题检查，不替代专业审计工具。
 */
(function (IL) {
  'use strict';

  var VAGUE = {
    '点击这里': 1, '点击此处': 1, '这里': 1, '更多': 1, '详情': 1, '查看': 1, '了解更多': 1,
    'click here': 1, 'here': 1, 'more': 1, 'read more': 1, 'learn more': 1, 'details': 1
  };

  var RULES = {
    imgAlt: 'audit.rule.imgAlt',
    controlName: 'audit.rule.controlName',
    formLabel: 'audit.rule.formLabel',
    headingOrder: 'audit.rule.headingOrder',
    lang: 'audit.rule.lang',
    duplicateId: 'audit.rule.duplicateId',
    vagueLink: 'audit.rule.vagueLink',
    iframeTitle: 'audit.rule.iframeTitle',
    tableHeader: 'audit.rule.tableHeader',
    positiveTabindex: 'audit.rule.positiveTabindex',
    autoplay: 'audit.rule.autoplay'
  };

  function pathOf(el) {
    if (!el || el.nodeType !== 1) return '';
    var parts = [];
    var node = el;
    var depth = 0;
    while (node && node.nodeType === 1 && depth < 4) {
      var tag = node.tagName.toLowerCase();
      var idx = 1;
      var sib = node.previousElementSibling;
      while (sib) { if (sib.tagName === node.tagName) idx++; sib = sib.previousElementSibling; }
      parts.unshift(tag + ':nth-of-type(' + idx + ')');
      node = node.parentElement;
      depth++;
    }
    return parts.join(' > ');
  }

  function textWithoutHidden(el) {
    var out = [];
    var skip = function (node) {
      if (!node || node.nodeType !== 1) return false;
      if (node.getAttribute('aria-hidden') === 'true') return true;
      if (node.getAttribute('data-a11y-ignore') !== null) return true;
      var cls = ' ' + (node.className || '') + ' ';
      return cls.indexOf(' a11y-hide ') !== -1 || cls.indexOf(' a11y-decor ') !== -1;
    };
    var walk = function (node) {
      for (var child = node.firstChild; child; child = child.nextSibling) {
        if (child.nodeType === 3) { out.push(child.nodeValue); continue; }
        if (child.nodeType !== 1) continue;
        if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(child.tagName)) continue;
        if (skip(child)) continue;
        walk(child);
      }
    };
    walk(el);
    return out.join('');
  }

  function sample(el) {
    var text = (el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('alt'))) || '';
    if (!text) text = textWithoutHidden(el);
    text = text.replace(/\s+/g, ' ').trim().slice(0, 60);
    return { tag: el.tagName.toLowerCase(), path: pathOf(el), text: text };
  }

  function accessibleName(el) {
    if (el.getAttribute('aria-label')) return el.getAttribute('aria-label').trim();
    var labelledby = el.getAttribute('aria-labelledby');
    if (labelledby) {
      var ref = document.getElementById(labelledby.split(/\s+/)[0]);
      if (ref) return (ref.textContent || '').trim();
    }
    if (el.getAttribute('title')) return el.getAttribute('title').trim();
    var text = textWithoutHidden(el).replace(/\s+/g, ' ').trim();
    if (text) return text;
    var img = el.querySelector && el.querySelector('img[alt]');
    if (img && !img.closest('[aria-hidden="true"]') && img.getAttribute('alt').trim()) return img.getAttribute('alt').trim();
    var svgTitle = el.querySelector && el.querySelector('svg title');
    if (svgTitle && !svgTitle.closest('[aria-hidden="true"]')) return (svgTitle.textContent || '').trim();
    return '';
  }

  function hasLabel(el) {
    var id = el.getAttribute('id');
    if (id) {
      var labels = document.querySelectorAll('label[for="' + cssEscape(id) + '"]');
      if (labels.length && (labels[0].textContent || '').trim()) return true;
    }
    if (el.closest && el.closest('label')) return true;
    if (el.getAttribute('aria-label') && el.getAttribute('aria-label').trim()) return true;
    if (el.getAttribute('aria-labelledby')) return true;
    if (el.getAttribute('title') && el.getAttribute('title').trim()) return true;
    return false;
  }

  function cssEscape(str) {
    return String(str).replace(/["\\]/g, '\\$&');
  }

  function run() {
    var issues = [];
    var push = function (rule, nodes, extra) {
      if (!nodes || !nodes.length) return;
      // 跳过 data-a11y-ignore / aria-hidden / 装饰类，避免把“故意隐藏”的内容报成问题
      nodes = Array.prototype.filter.call(nodes, function (n) {
        return !IL.dom.isIgnored(n) && !(n.closest && n.closest('[aria-hidden="true"]'));
      });
      if (!nodes.length) return;
      issues.push({
        rule: rule,
        label: RULES[rule],
        count: nodes.length,
        samples: Array.prototype.slice.call(nodes, 0, 3).map(sample),
        extra: extra || ''
      });
    };

    // 1. 图片替代文本
    push('imgAlt', document.querySelectorAll('img:not([alt])'));

    // 2. 控件可读名称
    var unnamed = [];
    Array.prototype.forEach.call(document.querySelectorAll('button, a, [role="button"], [role="link"]'), function (el) {
      if (IL.dom.isIgnored(el)) return;
      if (!accessibleName(el)) unnamed.push(el);
    });
    push('controlName', unnamed);

    // 3. 表单标签
    var unlabeled = [];
    Array.prototype.forEach.call(document.querySelectorAll('input, select, textarea'), function (el) {
      var type = (el.getAttribute('type') || '').toLowerCase();
      if (/^(hidden|submit|button|reset|image)$/.test(type)) return;
      if (!hasLabel(el)) unlabeled.push(el);
    });
    push('formLabel', unlabeled);

    // 4. 标题层级跳跃
    var headings = document.querySelectorAll('h1,h2,h3,h4,h5,h6');
    var jumps = [];
    var lastLevel = 0;
    Array.prototype.forEach.call(headings, function (h) {
      var level = Number(h.tagName.slice(1));
      if (lastLevel && level > lastLevel + 1) jumps.push(h);
      lastLevel = level;
    });
    push('headingOrder', jumps);

    // 5. 页面语言
    var lang = document.documentElement.getAttribute('lang');
    if (!lang || !lang.trim()) {
      issues.push({ rule: 'lang', label: RULES.lang, count: 1, samples: [{ tag: 'html', path: 'html', text: '' }] });
    }

    // 6. 重复 id
    var idMap = Object.create(null);
    Array.prototype.forEach.call(document.querySelectorAll('[id]'), function (el) {
      var id = el.id;
      if (!id) return;
      (idMap[id] = idMap[id] || []).push(el);
    });
    var dupes = [];
    Object.keys(idMap).forEach(function (id) {
      if (idMap[id].length > 1) dupes = dupes.concat(idMap[id].slice(1));
    });
    push('duplicateId', dupes);

    // 7. 模糊链接名
    var vague = [];
    Array.prototype.forEach.call(document.querySelectorAll('a'), function (a) {
      var name = accessibleName(a).toLowerCase().replace(/[：:，,。.\s]/g, '');
      if (VAGUE[name]) vague.push(a);
    });
    push('vagueLink', vague);

    // 8. iframe 标题
    push('iframeTitle', document.querySelectorAll('iframe:not([title])'));

    // 9. 表格表头
    var noHeader = [];
    Array.prototype.forEach.call(document.querySelectorAll('table'), function (t) {
      if (t.querySelectorAll('tr').length < 2) return;
      if (!t.querySelector('th')) noHeader.push(t);
    });
    push('tableHeader', noHeader);

    // 10. 正数 tabindex
    var positive = [];
    Array.prototype.forEach.call(document.querySelectorAll('[tabindex]'), function (el) {
      var v = Number(el.getAttribute('tabindex'));
      if (v > 0) positive.push(el);
    });
    push('positiveTabindex', positive);

    // 11. 自动播放媒体
    var autoplay = [];
    Array.prototype.forEach.call(document.querySelectorAll('video[autoplay], audio[autoplay]'), function (m) {
      if (!m.hasAttribute('muted')) autoplay.push(m);
    });
    push('autoplay', autoplay);

    return issues;
  }

  function toMarkdown(issues, i18n) {
    if (!issues.length) return i18n.t('audit.ok');
    var lines = ['# 页面无障碍自检报告', '', 'URL: ' + location.href, '时间: ' + new Date().toLocaleString(), ''];
    var total = 0;
    issues.forEach(function (item) {
      total += item.count;
      lines.push('## ' + i18n.t(item.label) + '（' + item.count + '）');
      item.samples.forEach(function (s) {
        lines.push('- `' + s.path + '`' + (s.text ? ' — ' + s.text : ''));
      });
      lines.push('');
    });
    lines.splice(4, 0, '合计：' + issues.length + ' 类 / ' + total + ' 处', '');
    return lines.join('\n');
  }

  IL.modules = IL.modules || {};
  IL.modules.audit = { run: run, toMarkdown: toMarkdown, RULES: RULES };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/structure.js ===== */
/*!
 * inclusive-layer / modules/structure
 * 页面结构导航：标题、地标、链接。面向读屏用户与键盘用户，帮助快速跳到政务页面的
 * “办事指南 / 通知公告 / 正文 / 页脚联系方式”，而不是从头 Tab 到尾。
 */
(function (IL) {
  'use strict';

  var LANDMARK_SELECTOR = 'main,header,footer,nav,aside,[role="main"],[role="banner"],[role="contentinfo"],[role="navigation"],[role="complementary"],[role="search"]';
  // 政务模板常用 div 承载文章标题；只认这些明确类名，避免把通用 .title 当成文章标题
  var TITLE_SELECTOR = '.article-title, .article_title, .detail-title, .detail_title, .news-title, .news_title, .content-title, .content_title, .lzy-zn-tt, .wz-title, .wztitle, .zw-title, .zwtitle, [role="heading"]';
  // 政务页面最常见的“马上要办的事”，优先浮到导航区顶部
  var QUICK_RE = /(办事指南|办事流程|办理指南|申请材料|办理材料|受理条件|办理条件|在线办理|网上办理|咨询电话|联系电话|联系方式|联系我们|服务热线|表格下载|常见问题|政策解读|通知公告|预约|申报|缴费|查询|guide|apply|contact|download|notice|policy)/i;
  function textOf(el, max) {
    var t = (el && (el.innerText || el.textContent) || '').replace(/\s+/g, ' ').trim();
    return max && t.length > max ? t.slice(0, max) + '…' : t;
  }

  function labelOf(el) {
    var label = el.getAttribute('aria-label') || el.getAttribute('title') || '';
    if (!label) {
      var by = el.getAttribute('aria-labelledby');
      if (by) {
        var ref = document.getElementById(by.split(/\s+/)[0]);
        if (ref) label = textOf(ref, 40);
      }
    }
    if (!label) {
      var h = el.querySelector('h1,h2,h3,h4,h5,h6');
      if (h) label = textOf(h, 40);
    }
    return label;
  }

  function kindOf(el) {
    var role = el.getAttribute('role');
    if (role && /main|banner|contentinfo|navigation|complementary|search/.test(role)) return role;
    var tag = el.tagName.toLowerCase();
    if (tag === 'main') return 'main';
    if (tag === 'header') return 'banner';
    if (tag === 'footer') return 'contentinfo';
    if (tag === 'nav') return 'navigation';
    if (tag === 'aside') return 'complementary';
    return 'region';
  }

  function usable(el) {
    if (!el || !IL.dom.isVisible(el)) return false;
    if (el.closest && el.closest('#' + IL.dom.HOST_ID)) return false;
    // 页面导航需要包含 header/nav/footer 这些“站点框架”，
    // 因此不能直接复用朗读用的 isIgnored（它会把 NAV/HEADER/FOOTER 跳过）。
    if (el.closest && el.closest('[data-a11y-ignore], .a11y-hide, .a11y-decor, [aria-hidden="true"]')) return false;
    return true;
  }

  function scan() {
    var headings = [];
    Array.prototype.forEach.call(document.querySelectorAll('h1,h2,h3,h4,h5,h6'), function (el) {
      if (!usable(el)) return;
      var text = textOf(el, 80);
      if (!text) return;
      headings.push({ el: el, level: Number(el.tagName.slice(1)), text: text });
    });

    // 政务模板常用 div 承载标题、没有 h1；有正文时补一个页面标题入口
    var hasH1 = headings.some(function (h) { return h.level === 1; });
    if (!hasH1 && IL.content) {
      var main = IL.content.findMain();
      if (main && main.detected) {
        var pageTitle = '';
        Array.prototype.some.call(document.querySelectorAll(TITLE_SELECTOR), function (el) {
          if (!usable(el) || (el.closest && el.closest('nav,footer,#header,.site-header'))) return false;
          var t = textOf(el, 80);
          if (t.length >= 5 && t.length <= 80) { pageTitle = t; return true; }
          return false;
        });
        if (!pageTitle) {
          pageTitle = (document.title || '').replace(/\s+/g, ' ').trim();
          if (pageTitle.length > 80) pageTitle = pageTitle.slice(0, 80) + '…';
        }
        var duplicate = headings.some(function (h) { return h.text === pageTitle; });
        if (pageTitle && !duplicate) {
          headings.unshift({ el: main.el, level: 1, text: pageTitle, synthetic: true });
        }
      }
    }

    var landmarks = [];
    Array.prototype.forEach.call(document.querySelectorAll(LANDMARK_SELECTOR), function (el) {
      if (!usable(el)) return;
      landmarks.push({ el: el, kind: kindOf(el), label: labelOf(el) });
    });

    var links = [];
    var quick = [];
    var quickSeen = Object.create(null);
    Array.prototype.forEach.call(document.querySelectorAll('a[href]'), function (el) {
      if (!usable(el)) return;
      var href = el.getAttribute('href') || '';
      if (/^(javascript:|#$)/i.test(href)) return;
      var text = textOf(el, 60);
      if (!text) return;
      links.push({ el: el, text: text, href: href });
      if (quick.length < 8 && QUICK_RE.test(text) && !quickSeen[text]) {
        quickSeen[text] = true;
        quick.push({ el: el, text: text, href: href });
      }
    });

    return {
      headings: headings,
      landmarks: landmarks,
      links: links.slice(0, 120),
      quick: quick,
      counts: { headings: headings.length, landmarks: landmarks.length, links: links.length, quick: quick.length }
    };
  }

  function jump(el) {
    if (!el || !el.scrollIntoView) return false;
    var hadTabindex = el.hasAttribute('tabindex');
    var oldTabindex = el.getAttribute('tabindex');
    var oldOutline = el.style.outline;
    var oldOffset = el.style.outlineOffset;

    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* 旧浏览器 */ }
    if (!hadTabindex) el.setAttribute('tabindex', '-1');
    try { el.focus({ preventScroll: true }); } catch (e2) { try { el.focus(); } catch (e3) { /* ignore */ } }
    el.style.outline = '3px solid #ffbf00';
    el.style.outlineOffset = '3px';

    setTimeout(function () {
      el.style.outline = oldOutline;
      el.style.outlineOffset = oldOffset;
      if (!hadTabindex) el.removeAttribute('tabindex');
      else if (oldTabindex !== null) el.setAttribute('tabindex', oldTabindex);
    }, 2600);
    return true;
  }

  IL.structure = { scan: scan, jump: jump };

  function Structure(ctx) {
    this.ctx = ctx;
  }
  Structure.prototype.scan = function () { return scan(); };
  Structure.prototype.jump = function (el) { return jump(el); };

  IL.modules = IL.modules || {};
  IL.modules.Structure = Structure;
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/page-watch.js ===== */
/*!
 * inclusive-layer / modules/page-watch
 * SPA 页面跟随：pushState/popstate/hashchange + 正文候选的 DOM 变化与主容器显隐。
 * 只关心“可能换页/换正文”的变动，轮播、广告、字幕自身 UI 不触发刷新。
 */
(function (IL) {
  'use strict';

  var HOST_SELECTOR = '#' + IL.dom.HOST_ID;
  var IGNORE_SELECTOR = '[data-a11y-ignore], .a11y-hide, .a11y-decor, [aria-hidden="true"]';
  var HEADING_SELECTOR = 'h1,h2,h3,h4,h5,h6';
  // 只对“正文主容器”的显隐/类名变化做跟随；通用 article 卡片、.content 的动画类名不触发
  var PRIMARY_SELECTOR = 'main,[role="main"],#UCAP-CONTENT,#zoom,.pages_content,.TRS_Editor,.article_content,.news_content,.detail_content,.wzcon,.zwcontent,.content_main';

  function contentSelector() {
    return (IL.content && IL.content.CANDIDATES) || 'main,article,[role="main"]';
  }

  function inHost(el) {
    return !!(el && el.closest && el.closest(HOST_SELECTOR));
  }

  function contentNode(node) {
    if (!node) return false;
    if (node.nodeType !== 1) return false;
    if (inHost(node) || (node.closest && node.closest(IGNORE_SELECTOR))) return false;
    var selector = contentSelector();
    var hint = selector + ',' + HEADING_SELECTOR;
    try {
      if (node.matches(hint) || node.querySelector(hint)) return true;
    } catch (e) { /* 选择器异常时按普通元素处理 */ }
    return false;
  }

  function mutationRelevant(records) {
    for (var i = 0; i < records.length; i++) {
      var rec = records[i];
      var target = rec.target;
      if (inHost(target)) continue;
      if (target && target.closest) {
        if (target.closest(IGNORE_SELECTOR)) continue;
        if (rec.type === 'attributes') {
          try {
            if (target.matches(PRIMARY_SELECTOR) &&
                /^(hidden|aria-hidden|class|style)$/.test(rec.attributeName || '')) return true;
          } catch (e) { /* ignore */ }
          continue;
        }
        try {
          if (target.closest(contentSelector())) return true;
        } catch (e) { /* ignore */ }
      }
      var nodes = rec.addedNodes || [];
      for (var j = 0; j < nodes.length; j++) {
        if (contentNode(nodes[j])) return true;
      }
      var removed = rec.removedNodes || [];
      for (var k = 0; k < removed.length; k++) {
        if (contentNode(removed[k])) return true;
      }
    }
    return false;
  }

  function PageWatch(ctx, controllers, toolbar) {
    this.ctx = ctx;
    this.controllers = controllers;
    this.toolbar = toolbar;
    this.observer = null;
    this._timer = null;
    this._dirty = false;
    this._source = 'mutation';
    this._lastUrl = '';
    this._lastCheck = 0;
    this._started = false;
    this._onNav = this._schedule.bind(this, 'navigation');
  }

  PageWatch.prototype.start = function () {
    if (this._started) return;
    this._started = true;
    var self = this;
    this._lastUrl = location.href;
    window.addEventListener('popstate', this._onNav);
    window.addEventListener('hashchange', this._onNav);
    // 很多 SPA 只调用 pushState/replaceState 而不触发 popstate，需要包一层通知
    if (window.history && window.history.pushState) {
      this._origPush = window.history.pushState;
      this._origReplace = window.history.replaceState;
      var notify = function () {
        if (!self._started) return; // 宿主页面可能保留了旧包装引用，销毁后不再触发
        self._schedule('history');
      };
      this._wrappedPush = function () {
        var ret = self._origPush.apply(this, arguments);
        notify();
        return ret;
      };
      this._wrappedReplace = function () {
        var ret = self._origReplace.apply(this, arguments);
        notify();
        return ret;
      };
      window.history.pushState = this._wrappedPush;
      window.history.replaceState = this._wrappedReplace;
    }
    if (typeof window.MutationObserver !== 'undefined') {
      this.observer = new window.MutationObserver(function (records) {
        if (!mutationRelevant(records)) return;
        self._dirty = true;
        self._schedule('mutation');
      });
      var target = document.body || document.documentElement;
      if (target) this.observer.observe(target, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['hidden', 'aria-hidden', 'class', 'style']
      });
    }
  };

  PageWatch.prototype.stop = function () {
    this._started = false;
    if (this._timer) { clearTimeout(this._timer); this._timer = null; }
    window.removeEventListener('popstate', this._onNav);
    window.removeEventListener('hashchange', this._onNav);
    if (window.history) {
      if (this._wrappedPush && window.history.pushState === this._wrappedPush) {
        window.history.pushState = this._origPush;
      }
      if (this._wrappedReplace && window.history.replaceState === this._wrappedReplace) {
        window.history.replaceState = this._origReplace;
      }
    }
    this._wrappedPush = null;
    this._wrappedReplace = null;
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    this._dirty = false;
  };

  PageWatch.prototype._schedule = function (source) {
    var self = this;
    this._source = source || 'mutation';
    if (this._timer) clearTimeout(this._timer);
    // 合并抖动的 DOM 变动；1.5 秒内最多刷新一次，避免长页轮播把面板刷花
    var since = Date.now() - this._lastCheck;
    var delay = 450;
    if (since < 1500) delay = 1500 - since + 50;
    this._timer = setTimeout(function () {
      self._timer = null;
      self.check(false);
    }, delay);
  };

  /**
   * 立即检查并刷新。返回是否执行了刷新。
   * manual=true 时不看 dirty 标记，强制重扫。
   */
  PageWatch.prototype.check = function (manual, source) {
    var url = location.href;
    var changedUrl = url !== this._lastUrl;
    if (!manual && !changedUrl && !this._dirty) return false;

    this._dirty = false;
    this._lastUrl = url;
    this._lastCheck = Date.now();
    if (IL.content && IL.content.invalidate) IL.content.invalidate();

    this.ctx.bus.emit('page:change', {
      url: url,
      source: source || this._source || 'mutation'
    });
    if (this.toolbar && this.toolbar.refreshPageViews) this.toolbar.refreshPageViews();
    return true;
  };

  PageWatch.prototype.now = function (source) {
    if (this._timer) { clearTimeout(this._timer); this._timer = null; }
    return this.check(true, source || 'manual');
  };

  IL.modules = IL.modules || {};
  IL.modules.PageWatch = PageWatch;
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/captions/provider.js ===== */
/*!
 * inclusive-layer / captions/provider
 * ASR 适配层：Provider 接口契约与注册中心。
 *
 * Provider 需实现：
 *   id / label / supported() / start(opts) / stop() / on(evt, cb) / off(evt, cb)
 * 事件：partial / final / error / state
 * autoEligible === false 的 Provider 不参与 auto 自动选择（如需要显式配置的扩展桥）。
 */
(function (IL) {
  'use strict';

  function Registry() {
    this.providers = {};
    this.order = [];
  }

  Registry.prototype.register = function (provider) {
    if (!provider || !provider.id) throw new Error('Provider 必须包含 id');
    if (!this.providers[provider.id]) this.order.push(provider.id);
    this.providers[provider.id] = provider;
    return provider;
  };

  Registry.prototype.get = function (id) { return this.providers[id] || null; };

  Registry.prototype.has = function (id) { return !!this.providers[id]; };

  Registry.prototype.list = function () {
    var self = this;
    return this.order.map(function (id) { return self.providers[id]; });
  };

  Registry.prototype.resolve = function (prefer) {
    if (prefer && prefer !== 'auto') return this.get(prefer);
    var list = this.list();
    for (var i = 0; i < list.length; i++) {
      if (list[i].autoEligible === false) continue;
      if (list[i].supported()) return list[i];
    }
    return null;
  };

  Registry.prototype.unregister = function (id) {
    delete this.providers[id];
    var idx = this.order.indexOf(id);
    if (idx !== -1) this.order.splice(idx, 1);
  };

  IL.captions = IL.captions || {};
  IL.captions.Registry = Registry;
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/captions/transforms.js ===== */
/*!
 * inclusive-layer / captions/transforms
 * 字幕字形变换注册表。内置「原文」；简繁与拼音由中文增强包注册。
 * 变换函数返回 { text, ruby? }，ruby 为 [{ ch, py }]，用于逐字注音渲染。
 */
(function (IL) {
  'use strict';

  var registry = {
    none: function (text) { return { text: text }; }
  };

  function register(name, fn) {
    if (typeof fn === 'function') registry[name] = fn;
  }

  function get(name) {
    return registry[name] || registry.none;
    }

  function apply(name, text) {
    if (!text) return { text: '' };
    try {
      var out = get(name)(text);
      if (typeof out === 'string') return { text: out };
      return out || { text: text };
    } catch (e) {
      IL.logger.warn('transform failed', name, e);
      return { text: text };
    }
  }

  IL.captions = IL.captions || {};
  IL.captions.transforms = { register: register, get: get, apply: apply, has: function (n) { return !!registry[n] && n !== 'none'; } };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/captions/audio.js ===== */
/*!
 * inclusive-layer / captions/audio
 * 音频采集与 PCM 分帧：麦克风 / 标签页音频流 -> 16kHz 单声道 Int16 帧。
 * 优先 AudioWorklet，失败回退 ScriptProcessor；停止时释放麦克风与 AudioContext。
 */
(function (IL) {
  'use strict';

  var WORKLET_CODE = [
    'class ILPCM extends AudioWorkletProcessor {',
    '  process(inputs) {',
    '    const ch = inputs[0] && inputs[0][0];',
    '    if (ch) this.port.postMessage(new Float32Array(ch));',
    '    return true;',
    '  }',
    '}',
    "registerProcessor('il-pcm', ILPCM);"
  ].join('\n');

  function Capture(stream, opts) {
    opts = opts || {};
    this.stream = stream;
    this.targetRate = Number(opts.sampleRate) || 16000;
    this.chunkMs = Number(opts.chunkMs) || 100;
    this.onFrame = opts.onFrame || function () {};
    this.onError = opts.onError || function () {};
    this.stopTracks = opts.stopTracks !== false;

    this.ctx = null;
    this.source = null;
    this.node = null;
    this.gain = null;
    this.workletUrl = null;
    this.stopped = false;
    this._buf = null;
    this._bufLen = 0;
    this._frameLen = Math.round(this.targetRate * this.chunkMs / 1000);
  }

  Capture.prototype.start = function () {
    var self = this;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return Promise.reject(new Error('AudioContext unsupported'));

    var ctx;
    try { ctx = new Ctx({ sampleRate: this.targetRate }); }
    catch (e) { ctx = new Ctx(); }
    this.ctx = ctx;

    this._buf = new Int16Array(this._frameLen);
    this._bufLen = 0;

    this.source = ctx.createMediaStreamSource(this.stream);
    // 用 0 增益接到 destination，保证处理节点被驱动，同时不产生回声
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    this.gain.connect(ctx.destination);

    var useWorklet = !!(ctx.audioWorklet && window.AudioWorkletNode && window.Blob && URL.createObjectURL);
    if (!useWorklet) return this._startScriptProcessor();

    return this._startWorklet(ctx).catch(function (e) {
      IL.logger.warn('worklet failed, fallback to ScriptProcessor', e);
      return self._startScriptProcessor();
    });
  };

  Capture.prototype._startWorklet = function (ctx) {
    var self = this;
    var blob = new Blob([WORKLET_CODE], { type: 'application/javascript' });
    this.workletUrl = URL.createObjectURL(blob);
    return ctx.audioWorklet.addModule(this.workletUrl).then(function () {
      if (self.stopped) return;
      var node = new AudioWorkletNode(ctx, 'il-pcm', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1 });
      node.port.onmessage = function (ev) { self._handleFloat(ev.data); };
      self.source.connect(node);
      node.connect(self.gain);
      self.node = node;
    });
  };

  Capture.prototype._startScriptProcessor = function () {
    var self = this;
    var ctx = this.ctx;
    if (typeof ctx.createScriptProcessor !== 'function') throw new Error('no audio processor available');
    var node = ctx.createScriptProcessor(4096, 1, 1);
    node.onaudioprocess = function (e) {
      if (self.stopped) return;
      self._handleFloat(e.inputBuffer.getChannelData(0));
    };
    this.source.connect(node);
    node.connect(this.gain);
    this.node = node;
  };

  /** 重采样并累积为 Int16 帧 */
  Capture.prototype._handleFloat = function (float32) {
    if (this.stopped || !float32 || !float32.length) return;
    var ctxRate = this.ctx ? this.ctx.sampleRate : this.targetRate;
    var samples = float32;
    if (Math.abs(ctxRate - this.targetRate) > 1) {
      samples = downsample(float32, ctxRate / this.targetRate);
    }

    for (var i = 0; i < samples.length; i++) {
      var s = samples[i];
      if (s > 1) s = 1; else if (s < -1) s = -1;
      this._buf[this._bufLen++] = s < 0 ? s * 0x8000 : s * 0x7fff;
      if (this._bufLen >= this._frameLen) {
        var out = new Int16Array(this._frameLen);
        out.set(this._buf);
        this._bufLen = 0;
        this.onFrame(out.buffer);
      }
    }
  };

  Capture.prototype.stop = function () {
    if (this.stopped) return;
    this.stopped = true;
    try { if (this.node) this.node.disconnect(); } catch (e) { /* ignore */ }
    try { if (this.source) this.source.disconnect(); } catch (e) { /* ignore */ }
    try { if (this.gain) this.gain.disconnect(); } catch (e) { /* ignore */ }
    if (this.node && this.node.port) { try { this.node.port.onmessage = null; } catch (e) { /* ignore */ } }
    if (this.workletUrl) { try { URL.revokeObjectURL(this.workletUrl); } catch (e) { /* ignore */ } }
    this.workletUrl = null;
    this.node = this.source = this.gain = null;

    if (this.ctx && this.ctx.state !== 'closed') {
      try { this.ctx.close(); } catch (e) { /* ignore */ }
    }
    this.ctx = null;

    if (this.stopTracks && this.stream) {
      try { this.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { /* ignore */ }
    }
    this.stream = null;
  };

  /** 简单按窗口平均降采样，避免混叠且无需重采样库 */
  function downsample(buffer, ratio) {
    if (ratio <= 1) return buffer;
    var len = Math.floor(buffer.length / ratio);
    var out = new Float32Array(len);
    for (var i = 0; i < len; i++) {
      var start = Math.floor(i * ratio);
      var end = Math.min(buffer.length, Math.floor((i + 1) * ratio));
      var sum = 0;
      for (var j = start; j < end; j++) sum += buffer[j];
      out[i] = end > start ? sum / (end - start) : 0;
    }
    return out;
  }

  function mic(constraints) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return Promise.reject(new Error('getUserMedia unsupported'));
    }
    return navigator.mediaDevices.getUserMedia({
      audio: constraints || {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1
      },
      video: false
    });
  }

  IL.captions = IL.captions || {};
  IL.captions.audio = {
    create: function (stream, opts) { return new Capture(stream, opts); },
    mic: mic,
    downsample: downsample
  };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/captions/web-speech.js ===== */
/*!
 * inclusive-layer / captions/web-speech
 * 内置 Provider：浏览器 Web Speech 识别（webkitSpeechRecognition / SpeechRecognition）。
 *
 * 边界（详见 docs/asr-guide.md）：
 * - 仅采集默认麦克风输入，无法抓取系统音频或视频音轨；
 * - 无说话人分离；识别质量受浏览器厂商与网络影响；
 * - Firefox Android 不支持；Safari iOS 后台标签页行为不稳定。
 */
(function (IL) {
  'use strict';

  function WebSpeechProvider() {
    this.id = 'web-speech';
    this.label = 'Web Speech（浏览器内置）';
    this.recognition = null;
    this.stopped = true;
    this.handlers = {};
    this._restartTimer = null;
  }

  WebSpeechProvider.prototype.supported = function () {
    return typeof window.SpeechRecognition !== 'undefined' ||
      typeof window.webkitSpeechRecognition !== 'undefined';
  };

  WebSpeechProvider.prototype.on = function (event, cb) {
    (this.handlers[event] = this.handlers[event] || []).push(cb);
    return this;
  };

  WebSpeechProvider.prototype.off = function (event, cb) {
    if (!this.handlers[event]) return;
    this.handlers[event] = this.handlers[event].filter(function (h) { return h !== cb; });
  };

  WebSpeechProvider.prototype._emit = function (event, payload) {
    (this.handlers[event] || []).slice().forEach(function (cb) {
      try { cb(payload); } catch (e) { IL.logger.error('provider emit', event, e); }
    });
  };

  WebSpeechProvider.prototype.start = function (opts) {
    var Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) { this._emit('error', { message: 'unsupported' }); return; }

    this.stop();
    var rec = new Ctor();
    rec.lang = (opts && opts.lang) || 'zh-CN';
    rec.continuous = true;
    rec.interimResults = !(opts && opts.interim === false);
    rec.maxAlternatives = 1;

    var self = this;

    rec.onresult = function (event) {
      var interim = '';
      for (var i = event.resultIndex; i < event.results.length; i++) {
        var result = event.results[i];
        var text = result[0] ? result[0].transcript : '';
        if (result.isFinal) {
          if (text.trim()) self._emit('final', { text: text.trim(), speaker: '' });
        } else {
          interim += text;
        }
      }
      if (interim) self._emit('partial', { text: interim, speaker: '' });
    };

    rec.onerror = function (event) {
      var message = event && event.error ? event.error : 'unknown';
      if (message === 'not-allowed' || message === 'service-not-allowed') {
        self._emit('error', { message: 'no-microphone' });
      } else {
        self._emit('error', { message: message });
      }
      self._emit('state', 'error');
    };

    rec.onend = function () {
      // continuous 模式下部分浏览器会在静音后自动结束；未主动停止则自动重启续上
      if (!self.stopped) {
        self._restartTimer = setTimeout(function () {
          if (!self.stopped) { try { rec.start(); } catch (e) { /* ignore */ } }
        }, 200);
      }
    };

    this.recognition = rec;
    this.stopped = false;
    this._emit('state', 'running');
    try { rec.start(); } catch (e) { this._emit('error', { message: e && e.message }); }
  };

  WebSpeechProvider.prototype.stop = function () {
    this.stopped = true;
    if (this._restartTimer) { clearTimeout(this._restartTimer); this._restartTimer = null; }
    if (this.recognition) {
      try { this.recognition.abort(); } catch (e) { /* ignore */ }
      this.recognition = null;
    }
    this._emit('state', 'idle');
  };

  IL.captions = IL.captions || {};
  IL.captions.WebSpeechProvider = WebSpeechProvider;
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/captions/sherpa-ws.js ===== */
/*!
 * inclusive-layer / captions/sherpa-ws
 * 本地 / 私有流式 ASR 服务接入（WebSocket + PCM16 单声道）。
 *
 * 协议：
 *   客户端 -> {"type":"config","lang":"zh-CN","sampleRate":16000,"format":"pcm16"}  + 二进制 PCM 帧
 *   服务端 -> {"type":"ready"} / {"type":"partial","text":...,"speaker":...}
 *            / {"type":"final","text":...,"speaker":...} / {"type":"error","message":...}
 *
 * 连接断开时按指数退避重连（可配置），重连成功后重新开始采集。
 */
(function (IL) {
  'use strict';

  function SherpaProvider(ctx) {
    this.ctx = ctx;
    this.id = 'sherpa-ws';
    this.label = '本地 sherpa 服务';
    this.handlers = {};
    this.ws = null;
    this.capture = null;
    this.stopped = true;
    this.retries = 0;
    this.timer = null;
    this._opts = null;
    this._startedAt = 0;
  }

  SherpaProvider.prototype.supported = function () {
    var c = this.ctx.config.sherpa || {};
    return !!c.url && typeof window.WebSocket !== 'undefined' &&
      !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  };

  SherpaProvider.prototype.on = function (evt, cb) {
    (this.handlers[evt] = this.handlers[evt] || []).push(cb);
    return this;
  };

  SherpaProvider.prototype.off = function (evt, cb) {
    if (!this.handlers[evt]) return;
    this.handlers[evt] = this.handlers[evt].filter(function (h) { return h !== cb; });
  };

  SherpaProvider.prototype._emit = function (evt, payload) {
    (this.handlers[evt] || []).slice().forEach(function (cb) {
      try { cb(payload); } catch (e) { IL.logger.error('sherpa emit', evt, e); }
    });
  };

  SherpaProvider.prototype.start = function (opts) {
    var c = this.ctx.config.sherpa || {};
    if (!c.url) {
      this._emit('error', { message: 'sherpa-url-missing' });
      this._emit('state', 'error');
      return;
    }
    this.stop(true);
    this._opts = opts || {};
    this.stopped = false;
    this.retries = 0;
    this._connect();
  };

  SherpaProvider.prototype._connect = function () {
    var self = this;
    var cfg = this.ctx.config.sherpa || {};
    var ws;
    try {
      ws = new window.WebSocket(cfg.url);
    } catch (e) {
      this._emit('error', { message: 'ws-invalid-url' });
      this._emit('state', 'error');
      return;
    }
    ws.binaryType = 'arraybuffer';
    this.ws = ws;

    ws.onopen = function () {
      if (self.stopped) { try { ws.close(); } catch (e) { /* ignore */ } return; }
      self.retries = 0;
      self._startedAt = Date.now();
      try {
        ws.send(JSON.stringify({
          type: 'config',
          lang: (self._opts && self._opts.lang) || self.ctx.config.lang || 'zh-CN',
          sampleRate: Number(cfg.sampleRate) || 16000,
          format: 'pcm16',
          channels: 1
        }));
      } catch (e) { /* ignore */ }
      self._emit('state', 'running');
      self._startCapture();
    };

    ws.onmessage = function (ev) {
      var msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (msg.type === 'partial') self._emit('partial', { text: msg.text || '', speaker: msg.speaker || '' });
      else if (msg.type === 'final') self._emit('final', { text: msg.text || '', speaker: msg.speaker || '' });
      else if (msg.type === 'error') {
        // 服务端拒绝/识别失败时先释放麦克风，避免“看着报错、其实还在录”
        self._stopCapture();
        self._emit('error', { message: msg.message || 'asr-error' });
        self._emit('state', 'error');
      } else if (msg.type === 'ready') IL.logger.debug('sherpa ready');
    };

    ws.onerror = function () {
      // 具体错误由 onclose 统一处理，避免重复提示
      IL.logger.warn('sherpa ws error');
    };

    ws.onclose = function () {
      self._stopCapture();
      if (self.stopped) return;
      var max = Number(cfg.maxRetries) || 0;
      if (cfg.reconnect !== false && self.retries < max) {
        var delay = Math.min(8000, 500 * Math.pow(2, self.retries));
        self.retries += 1;
        if (self.retries === 1) self._emit('error', { message: 'ws-reconnecting' });
        else self._emit('state', 'reconnecting');
        self.timer = setTimeout(function () {
          self.timer = null;
          if (!self.stopped) self._connect();
        }, delay);
        return;
      }
      self.stopped = true;
      self._emit('error', { message: 'ws-closed' });
      self._emit('state', 'error');
    };
  };

  SherpaProvider.prototype._startCapture = function () {
    var self = this;
    var cfg = this.ctx.config.sherpa || {};
    var opts = this._opts || {};
    if (opts.capture === 'none') return; // 由外部推送音频

    IL.captions.audio.mic().then(function (stream) {
      if (self.stopped) {
        try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { /* ignore */ }
        return;
      }
      var capture;
      try {
        capture = IL.captions.audio.create(stream, {
          sampleRate: Number(cfg.sampleRate) || 16000,
          chunkMs: 100,
          onFrame: function (buf) {
            if (self.ws && self.ws.readyState === 1) {
              try { self.ws.send(buf); } catch (e) { /* ignore */ }
            }
          }
        });
      } catch (e) {
        try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e2) { /* ignore */ }
        self._emit('error', { message: 'audio-init-failed' });
        self._emit('state', 'error');
        return;
      }
      self.capture = capture;
      var started = capture.start();
      if (started && started.catch) started.catch(function (e) {
        self._stopCapture();
        self._emit('error', { message: (e && e.message) || 'audio-init-failed' });
        self._emit('state', 'error');
      });
    }).catch(function (err) {
      var name = err && err.name;
      self._stopCapture();
      self._emit('error', { message: name === 'NotAllowedError' ? 'no-microphone' : 'mic-error' });
      self._emit('state', 'error');
    });
  };

  SherpaProvider.prototype._stopCapture = function () {
    if (this.capture) {
      try { this.capture.stop(); } catch (e) { /* ignore */ }
      this.capture = null;
    }
  };

  SherpaProvider.prototype.stop = function (silent) {
    this.stopped = true;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    this._stopCapture();
    if (this.ws) {
      try { this.ws.close(); } catch (e) { /* ignore */ }
      this.ws = null;
    }
    if (!silent) this._emit('state', 'idle');
  };

  IL.captions = IL.captions || {};
  IL.captions.SherpaProvider = SherpaProvider;
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/captions/external.js ===== */
/*!
 * inclusive-layer / captions/external
 * 外部推送 Provider：由浏览器扩展采集标签页音频、识别后通过 postMessage 推送到页面。
 * 该 Provider 不参与 auto 自动选择，需显式配置 captions.provider = 'extension'。
 */
(function (IL) {
  'use strict';

  var CHANNEL = 'inclusive-layer';

  function ExternalProvider(ctx) {
    this.ctx = ctx;
    this.id = 'extension';
    this.label = '浏览器扩展';
    this.autoEligible = false;
    this.handlers = {};
    this.running = false;
    this._bound = false;
    this._onMessage = this._handleMessage.bind(this);
  }

  ExternalProvider.prototype.supported = function () {
    return typeof window.postMessage === 'function';
  };

  ExternalProvider.prototype.on = function (evt, cb) {
    (this.handlers[evt] = this.handlers[evt] || []).push(cb);
    return this;
  };

  ExternalProvider.prototype.off = function (evt, cb) {
    if (!this.handlers[evt]) return;
    this.handlers[evt] = this.handlers[evt].filter(function (h) { return h !== cb; });
  };

  ExternalProvider.prototype._emit = function (evt, payload) {
    (this.handlers[evt] || []).slice().forEach(function (cb) {
      try { cb(payload); } catch (e) { IL.logger.error('external emit', evt, e); }
    });
  };

  ExternalProvider.prototype._post = function (payload) {
    try {
      window.postMessage(Object.assign({ channel: CHANNEL, from: 'page' }, payload), window.location.origin || '*');
    } catch (e) {
      try { window.postMessage(Object.assign({ channel: CHANNEL, from: 'page' }, payload), '*'); } catch (e2) { /* ignore */ }
    }
  };

  ExternalProvider.prototype._handleMessage = function (event) {
    if (event.source !== window) return;
    var data = event.data;
    if (!data || data.channel !== CHANNEL || data.from !== 'extension') return;

    // 扩展可能在页面点“开始”之前就已经在采集，状态消息不能因为 !running 丢掉
    if (data.type === 'state') {
      var st = data.state || (data.running === false ? 'idle' : 'running');
      this._emit('state', st);
      return;
    }
    if (!this.running) return;

    if (data.type === 'partial') this._emit('partial', { text: data.text || '', speaker: data.speaker || '' });
    else if (data.type === 'final') this._emit('final', { text: data.text || '', speaker: data.speaker || '' });
    else if (data.type === 'error') {
      this._emit('error', { message: data.message || 'extension-error' });
      this._emit('state', 'error');
    }
  };

  ExternalProvider.prototype.start = function (opts) {
    if (!this._bound) {
      window.addEventListener('message', this._onMessage);
      this._bound = true;
    }
    this.running = true;
    this._emit('state', 'running');
    this._post({ type: 'start', lang: (opts && opts.lang) || this.ctx.config.lang || 'zh-CN' });
  };

  ExternalProvider.prototype.stop = function () {
    this.running = false;
    this._post({ type: 'stop' });
    if (this._bound) {
      window.removeEventListener('message', this._onMessage);
      this._bound = false;
    }
    this._emit('state', 'idle');
  };

  IL.captions = IL.captions || {};
  IL.captions.ExternalProvider = ExternalProvider;
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== modules/captions/index.js ===== */
/*!
 * inclusive-layer / modules/captions
 * 实时字幕控制器：浮层渲染、Provider 生命周期、说话人、字形变换、导出。
 */
(function (IL) {
  'use strict';

  var SIZES = ['sm', 'md', 'lg', 'xl'];
  var MAX_ENTRIES = 2000;

  function Captions(ctx, registry) {
    this.ctx = ctx;
    this.cfg = ctx.config.captions;
    this.bus = ctx.bus;
    this.i18n = ctx.i18n;
    this.registry = registry;
    this.shadow = ctx.shadowRoot;

    this.provider = null;
    this._boundProvider = null;
    this._handlers = [];
    this.running = false;

    this.entries = [];
    this.speakerNames = {};
    this.lastSpeaker = '';

    this._el = null;
    this._list = null;
    this._empty = null;
    this._notice = null;
    this._sr = null;
    this._interimNode = null;
    this._zhHinted = false;
    this._drag = null;
  }

  /* ================= DOM ================= */

  Captions.prototype.attach = function () {
    if (this._el) return;
    var self = this;
    var el = document.createElement('div');
    el.className = 'il-cap';
    el.dataset.position = this.cfg.position;
    el.dataset.size = this.cfg.fontSize;
    el.dataset.mode = this.cfg.displayMode;
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', this.i18n.t('group.captions'));

    var bar = document.createElement('div');
    bar.className = 'il-cap-bar';

    var drag = document.createElement('button');
    drag.type = 'button';
    drag.className = 'il-cap-drag';
    drag.textContent = '⠿';
    drag.title = '拖动字幕';
    drag.setAttribute('aria-label', '拖动字幕');
    if (this.cfg.draggable) drag.addEventListener('pointerdown', function (e) { self._startDrag(e); });
    bar.appendChild(drag);

    [
      { act: 'copy', key: 'captions.copy' },
      { act: 'export', key: 'captions.export' },
      { act: 'clear', key: 'captions.clear' },
      { act: 'stop', key: 'captions.stop' }
    ].forEach(function (a) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'il-cap-btn';
      btn.textContent = self.i18n.t(a.key);
      btn.dataset.act = a.act;
      btn.addEventListener('click', function () { self._onAction(a.act); });
      bar.appendChild(btn);
    });

    var notice = document.createElement('div');
    notice.className = 'il-cap-notice';
    notice.hidden = true;

    var list = document.createElement('div');
    list.className = 'il-cap-list';

    var empty = document.createElement('div');
    empty.className = 'il-cap-empty';
    empty.textContent = this.i18n.t('captions.empty');

    var sr = document.createElement('div');
    sr.className = 'il-sr-only';
    sr.setAttribute('aria-live', 'polite');
    sr.setAttribute('aria-atomic', 'true');

    el.appendChild(bar);
    el.appendChild(notice);
    el.appendChild(list);
    el.appendChild(empty);
    el.appendChild(sr);
    this.shadow.appendChild(el);

    this._el = el;
    this._list = list;
    this._empty = empty;
    this._notice = notice;
    this._sr = sr;
  };

  Captions.prototype.refreshChrome = function () {
    if (!this._el) return;
    this._el.dataset.position = this.cfg.position;
    this._el.dataset.size = this.cfg.fontSize;
    this._el.dataset.mode = this.cfg.displayMode;
    if (this.cfg.displayMode === 'latest') this._renderAll();
  };

  /* ================= 生命周期 ================= */

  Captions.prototype.start = function () {
    if (this.running) return;
    this.attach();

    var provider = this.registry.resolve(this.cfg.provider);
    if (!provider) {
      this._showNotice(this.i18n.t('captions.unsupported'));
      this._emitState(false, 'unsupported');
      return;
    }

    this.provider = provider;
    this._bindProvider(provider);
    this.running = true;
    this._setRunningUI(true);
    this._empty.hidden = false;
    this._clearInterim();
    this._emitState(true);

    try {
      provider.start({
        lang: this.cfg.lang || this.ctx.config.lang || 'zh-CN',
        interim: this.cfg.showInterim,
        source: this.cfg.audioSource
      });
    } catch (e) {
      this._onError({ message: (e && e.message) || 'start-failed' });
    }
  };

  Captions.prototype.stop = function () {
    this._unbindProvider();
    if (this.provider) {
      try { this.provider.stop(); } catch (e) { IL.logger.warn('provider stop', e); }
    }
    this.provider = null;
    this.running = false;
    this._clearInterim();
    this._setRunningUI(false);
    this._emitState(false);
  };

  Captions.prototype._bindProvider = function (provider) {
    var self = this;
    this._unbindProvider();
    this._boundProvider = provider;

    this._addHandler(provider, 'partial', function (p) { self._renderInterim(p.text, p.speaker); });
    this._addHandler(provider, 'final', function (f) { self._renderFinal(f.text, f.speaker); });
    this._addHandler(provider, 'error', function (e) { self._onError(e); });
    this._addHandler(provider, 'state', function (s) { self._onProviderState(s); });
  };

  Captions.prototype._addHandler = function (provider, evt, fn) {
    provider.on(evt, fn);
    this._handlers.push({ provider: provider, evt: evt, fn: fn });
  };

  Captions.prototype._unbindProvider = function () {
    var provider = this._boundProvider;
    if (!provider) return;
    this._handlers.forEach(function (h) {
      try { h.provider.off(h.evt, h.fn); } catch (e) { /* ignore */ }
    });
    this._handlers = [];
    this._boundProvider = null;
  };

  Captions.prototype._onProviderState = function (state) {
    if (state === 'error' || state === 'idle') {
      if (!this.running) return;
      this.running = false;
      this._setRunningUI(false);
      this._emitState(false, state);
    }
  };

  /* ================= 渲染 ================= */

  Captions.prototype._transform = function (text) {
    var t = this.cfg.transform;
    if (!t || t === 'none') return { text: text };
    var api = IL.captions.transforms;
    if (!api.has(t)) {
      this._hintZhPack();
      return { text: text };
    }
    return api.apply(t, text);
  };

  Captions.prototype._hintZhPack = function () {
    if (this._zhHinted) return;
    this._zhHinted = true;
    var self = this;
    this._showNotice(this.i18n.t('captions.zhPackMissing'), this.i18n.t('captions.zhPackMissing'), function () {
      if (!IL.loadZhPack) return;
      IL.loadZhPack().then(function () {
        self._zhHinted = false;
        self._hideNotice();
        self._renderAll();
        self.bus.emit('toast', { message: self.i18n.t('toast.zhLoaded') });
      }).catch(function () {
        self.bus.emit('toast', { message: self.i18n.t('captions.zhPackFailed') });
      });
    });
  };

  Captions.prototype._renderFinal = function (text, speaker) {
    if (!text) return;
    if (!this._el) this.attach();
    // 有些服务会把同一句重复推送，短时间内同文同人只记一次
    var last = this.entries[this.entries.length - 1];
    if (last && last.text === text && last.speaker === (speaker || '') && Date.now() - last.t < 1500) return;
    var result = this._transform(text);
    var entry = {
      text: result.text,
      ruby: result.ruby || null,
      speaker: speaker || '',
      t: Date.now()
    };
    this.entries.push(entry);
    if (this.entries.length > MAX_ENTRIES) this.entries.shift();

    this._clearInterim();
    this._appendEntry(entry, result);
    this._updateSr(entry);
    this._hideEmpty();
    this._setRunningUI(true);

    if (this.cfg.displayMode === 'latest') {
      this._list.innerHTML = '';
      this._appendEntry(entry, result);
    } else {
      this._trimDom();
      this._list.scrollTop = this._list.scrollHeight;
    }
  };

  Captions.prototype._appendEntry = function (entry, result) {
    var self = this;
    var line = document.createElement('div');
    line.className = 'il-cap-final';
    if (entry.speaker) line.dataset.speaker = entry.speaker;

    if (entry.speaker && this.cfg.speakers) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'il-cap-speaker spk' + hashIndex(entry.speaker, 6);
      chip.textContent = this._speakerName(entry.speaker);
      chip.title = this.i18n.t('captions.renameSpeaker');
      if (entry.speaker === this.lastSpeaker) chip.classList.add('is-repeat');
      chip.addEventListener('click', function () { self._renameSpeaker(entry.speaker); });
      line.appendChild(chip);
      this.lastSpeaker = entry.speaker;
    }

    var body = document.createElement('span');
    body.className = 'il-cap-text';
    renderText(body, result || { text: entry.text, ruby: entry.ruby });
    line.appendChild(body);
    this._list.appendChild(line);
  };

  Captions.prototype._renderInterim = function (text, speaker) {
    if (!text) return;
    if (this.cfg.showInterim === false) return;
    if (!this._el) this.attach();
    this._hideEmpty();

    var result = this._transform(text);
    var node = this._interimNode;
    if (!node) {
      node = document.createElement('div');
      node.className = 'il-cap-interim';
      this._list.appendChild(node);
      this._interimNode = node;
    }
    node.textContent = '';
    if (speaker && this.cfg.speakers) {
      var chip = document.createElement('span');
      chip.className = 'il-cap-speaker spk' + hashIndex(speaker, 6);
      chip.textContent = this._speakerName(speaker);
      node.appendChild(chip);
    }
    var body = document.createElement('span');
    body.className = 'il-cap-text';
    renderText(body, result);
    node.appendChild(body);

    if (this.cfg.displayMode === 'latest') this._list.scrollTop = 0;
    else this._list.scrollTop = this._list.scrollHeight;
  };

  Captions.prototype._clearInterim = function () {
    if (this._interimNode) {
      if (this._interimNode.parentNode) this._interimNode.parentNode.removeChild(this._interimNode);
      this._interimNode = null;
    }
  };

  Captions.prototype._trimDom = function () {
    var finals = this._list.querySelectorAll('.il-cap-final');
    var max = Math.max(1, Number(this.cfg.maxLines) || 20);
    while (finals.length > max) {
      finals[0].parentNode.removeChild(finals[0]);
      finals = this._list.querySelectorAll('.il-cap-final');
    }
  };

  Captions.prototype._renderAll = function () {
    if (!this._list) return;
    var self = this;
    this._list.innerHTML = '';
    this._interimNode = null;
    this.lastSpeaker = '';
    var shown = this.entries;
    if (this.cfg.displayMode === 'latest') shown = this.entries.slice(-1);
    else shown = this.entries.slice(-Math.max(1, Number(this.cfg.maxLines) || 20));

    shown.forEach(function (entry) {
      self._appendEntry(entry, { text: entry.text, ruby: entry.ruby });
    });
    if (this.entries.length) this._hideEmpty();
  };

  Captions.prototype._updateSr = function (entry) {
    if (!this._sr) return;
    var name = entry.speaker ? this._speakerName(entry.speaker) + '：' : '';
    this._sr.textContent = name + entry.text;
  };

  Captions.prototype._speakerName = function (id) {
    if (!id) return this.i18n.t('captions.speakerUnknown');
    return this.speakerNames[id] || id;
  };

  Captions.prototype._renameSpeaker = function (id) {
    var current = this._speakerName(id);
    var next = window.prompt(this.i18n.t('captions.renameSpeaker'), current);
    if (next == null) return;
    next = String(next).trim();
    if (!next) return;
    this.speakerNames[id] = next;
    this._renderAll();
  };

  /* ================= 工具动作 ================= */

  Captions.prototype._onAction = function (act) {
    if (act === 'copy') this.copy();
    else if (act === 'export') this.exportTranscript();
    else if (act === 'clear') this.clear();
    else if (act === 'stop') this.stop();
  };

  Captions.prototype._hideEmpty = function () {
    if (this._empty) this._empty.hidden = true;
  };

  Captions.prototype._showEmpty = function () {
    if (this._empty) {
      this._empty.hidden = false;
      this._empty.textContent = this.i18n.t('captions.empty');
      this._empty.classList.remove('is-notice');
    }
  };

  Captions.prototype._showNotice = function (msg, actionLabel, action) {
    if (!this._el) return;
    this._notice.hidden = false;
    this._notice.textContent = '';
    var span = document.createElement('span');
    span.textContent = msg;
    this._notice.appendChild(span);
    if (actionLabel && action) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'il-cap-btn';
      btn.textContent = actionLabel;
      btn.addEventListener('click', action);
      this._notice.appendChild(btn);
    }
  };

  Captions.prototype._hideNotice = function () {
    if (this._notice) { this._notice.hidden = true; this._notice.textContent = ''; }
  };

  Captions.prototype.clear = function () {
    this.entries = [];
    this.speakerNames = {};
    this.lastSpeaker = '';
    this._clearInterim();
    if (this._list) this._list.innerHTML = '';
    if (this._sr) this._sr.textContent = '';
    this._showEmpty();
    this._hideNotice();
    this.bus.emit('toast', { message: this.i18n.t('toast.cleared') });
  };

  Captions.prototype._plainLines = function () {
    var self = this;
    return this.entries.map(function (e) {
      return (e.speaker ? '[' + self._speakerName(e.speaker) + '] ' : '') + e.text;
    });
  };

  Captions.prototype.copy = function () {
    var text = this._plainLines().join('\n');
    var self = this;
    copyText(text).then(function () {
      self.bus.emit('toast', { message: self.i18n.t('toast.copied') });
    }).catch(function () {
      self.bus.emit('toast', { message: self.i18n.t('toast.copied') });
    });
  };

  Captions.prototype.exportTranscript = function () {
    var fmt = (this.cfg.exportFormat || 'txt').toLowerCase();
    var content, ext, mime = 'text/plain;charset=utf-8';
    var stamp = stampOf(new Date());

    if (fmt === 'srt') { content = this._toSrt(); ext = 'srt'; mime = 'application/x-subrip'; }
    else if (fmt === 'vtt') { content = this._toVtt(); ext = 'vtt'; mime = 'text/vtt'; }
    else if (fmt === 'md') {
      content = '# 字幕记录\n\n' + this.entries.map(function (e, i) {
        return '**' + (e.speaker || '—') + '**（' + timeOf(e.t) + '）：' + e.text;
      }, this).join('\n\n');
      ext = 'md';
    } else {
      content = this._plainLines().join('\n');
      ext = 'txt';
    }

    download(content, 'captions-' + stamp + '.' + ext, mime);
    this.bus.emit('toast', { message: this.i18n.t('toast.exported') });
  };

  Captions.prototype._toSrt = function () {
    var self = this;
    if (!this.entries.length) return '';
    var start = this.entries[0].t;
    return this.entries.map(function (e, i) {
      var from = e.t - start;
      var to = (i + 1 < self.entries.length ? self.entries[i + 1].t - start : from + 4000);
      if (to <= from) to = from + 1000; // 连续同时间戳也要有合法时长
      return (i + 1) + '\n' + srtTime(from) + ' --> ' + srtTime(to) + '\n' +
        (e.speaker ? self._speakerName(e.speaker) + '：' : '') + e.text + '\n';
    }).join('\n');
  };

  Captions.prototype._toVtt = function () {
    var self = this;
    if (!this.entries.length) return 'WEBVTT\n';
    var start = this.entries[0].t;
    var body = this.entries.map(function (e, i) {
      var from = e.t - start;
      var to = (i + 1 < self.entries.length ? self.entries[i + 1].t - start : from + 4000);
      if (to <= from) to = from + 1000; // 连续同时间戳也要有合法时长
      return vttTime(from) + ' --> ' + vttTime(to) + '\n' +
        (e.speaker ? self._speakerName(e.speaker) + '：' : '') + e.text + '\n';
    }).join('\n');
    return 'WEBVTT\n\n' + body;
  };

  Captions.prototype._emitState = function (running, reason) {
    this.bus.emit('captions:state', { running: running, reason: reason || '', provider: this.provider ? this.provider.id : '' });
  };

  Captions.prototype._setRunningUI = function (running) {
    if (this._el) this._el.classList.toggle('is-running', running);
    if (running) this._hideEmpty();
  };

  Captions.prototype._onError = function (err) {
    var code = (err && err.message) || 'unknown';
    var msg;
    if (code === 'no-microphone') msg = this.i18n.t('captions.noMicrophone');
    else if (code === 'sherpa-url-missing') msg = this.i18n.t('captions.sherpaNoUrl');
    else if (code === 'ws-reconnecting') msg = this.i18n.t('captions.reconnecting');
    else if (code === 'unsupported') msg = this.i18n.t('captions.unsupported');
    else msg = this.i18n.t('captions.error', { message: code });

    this._showNotice(msg);
    IL.logger.warn('captions error', code);
  };

  /* ================= 拖拽 ================= */

  Captions.prototype._startDrag = function (e) {
    if (!this._el || !this.cfg.draggable) return;
    e.preventDefault();
    var self = this;
    var rect = this._el.getBoundingClientRect();
    var offsetX = e.clientX - rect.left;
    var offsetY = e.clientY - rect.top;

    this._el.style.left = rect.left + 'px';
    this._el.style.top = rect.top + 'px';
    this._el.style.bottom = 'auto';
    this._el.style.right = 'auto';
    this._el.style.transform = 'none';

    var move = function (ev) {
      var maxX = window.innerWidth - self._el.offsetWidth - 8;
      var maxY = window.innerHeight - self._el.offsetHeight - 8;
      self._el.style.left = Math.max(8, Math.min(maxX, ev.clientX - offsetX)) + 'px';
      self._el.style.top = Math.max(8, Math.min(maxY, ev.clientY - offsetY)) + 'px';
    };
    var up = function () {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      self._drag = null;
    };
    this._drag = { move: move, up: up };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  };

  Captions.prototype.destroy = function () {
    this.stop();
    if (this._drag) {
      document.removeEventListener('pointermove', this._drag.move);
      document.removeEventListener('pointerup', this._drag.up);
      this._drag = null;
    }
    if (this._el && this._el.parentNode) this._el.parentNode.removeChild(this._el);
    this._el = this._list = this._empty = this._notice = this._sr = null;
    this.entries = [];
  };

  /* ================= 工具函数 ================= */

  function renderText(el, result) {
    el.textContent = '';
    if (!result || !result.ruby || !result.ruby.length) {
      el.textContent = (result && result.text) || '';
      return;
    }
    result.ruby.forEach(function (item) {
      if (!item.py) {
        el.appendChild(document.createTextNode(item.ch));
        return;
      }
      var ruby = document.createElement('ruby');
      ruby.appendChild(document.createTextNode(item.ch));
      var rt = document.createElement('rt');
      rt.textContent = item.py;
      ruby.appendChild(rt);
      el.appendChild(ruby);
    });
  }

  function hashIndex(str, mod) {
    var h = 0;
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 9973;
    return h % mod;
  }

  function pad(n, len) { n = String(n); while (n.length < len) n = '0' + n; return n; }

  function srtTime(ms) {
    var h = Math.floor(ms / 3600000);
    var m = Math.floor((ms % 3600000) / 60000);
    var s = Math.floor((ms % 60000) / 1000);
    var f = ms % 1000;
    return pad(h, 2) + ':' + pad(m, 2) + ':' + pad(s, 2) + ',' + pad(f, 3);
  }

  function vttTime(ms) {
    return srtTime(ms).replace(',', '.');
  }

  function stampOf(d) {
    return d.getFullYear() + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2) + '-' +
      pad(d.getHours(), 2) + pad(d.getMinutes(), 2);
  }

  function timeOf(t) {
    var d = new Date(t);
    return pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2) + ':' + pad(d.getSeconds(), 2);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy failed')); }
      catch (e) { reject(e); }
      ta.remove();
    });
  }

  function download(content, filename, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  IL.modules = IL.modules || {};
  IL.modules.Captions = Captions;
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== ui/widgets.js ===== */
/*!
 * inclusive-layer / ui/widgets
 * 通用控件：按钮、开关、滑块、下拉、分段选择、输入框、折叠分组。
 */
(function (IL) {
  'use strict';

  function h(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function button(label, onClick, opts) {
    opts = opts || {};
    var btn = h('button', 'il-btn' + (opts.variant ? ' il-btn-' + opts.variant : ''), label);
    btn.type = 'button';
    if (opts.title) btn.title = opts.title;
    if (opts.ariaLabel) btn.setAttribute('aria-label', opts.ariaLabel);
    btn.addEventListener('click', function (e) { e.stopPropagation(); if (onClick) onClick(e); });
    return btn;
  }

  function chip(label, active, onClick) {
    var btn = h('button', 'il-chip' + (active ? ' is-active' : ''), label);
    btn.type = 'button';
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.addEventListener('click', function () { if (onClick) onClick(); });
    return btn;
  }

  function toggle(label, checked, onChange) {
    var wrap = h('label', 'il-toggle');
    var btn = h('button', 'il-switch');
    btn.type = 'button';
    btn.setAttribute('role', 'switch');
    btn.setAttribute('aria-checked', checked ? 'true' : 'false');
    btn.setAttribute('aria-label', label);
    btn.appendChild(h('span', 'il-switch-dot'));
    btn.addEventListener('click', function () {
      var next = btn.getAttribute('aria-checked') !== 'true';
      btn.setAttribute('aria-checked', next ? 'true' : 'false');
      if (onChange) onChange(next);
    });
    wrap.appendChild(btn);
    wrap.appendChild(h('span', 'il-toggle-label', label));
    return wrap;
  }

  function range(label, min, max, step, value, onChange, opts) {
    opts = opts || {};
    var wrap = h('label', 'il-range');
    var head = h('span', 'il-range-head');
    head.appendChild(h('span', 'il-range-label', label));
    var val = h('span', 'il-range-value', format(value, opts));
    head.appendChild(val);
    var input = document.createElement('input');
    input.type = 'range';
    input.min = min; input.max = max; input.step = step;
    input.value = value;
    input.setAttribute('aria-label', label);
    input.addEventListener('input', function () {
      val.textContent = format(input.value, opts);
      if (onChange) onChange(Number(input.value));
    });
    wrap.appendChild(head);
    wrap.appendChild(input);
    return wrap;
  }

  function format(v, opts) {
    var n = Number(v);
    var text = opts && opts.integer ? String(Math.round(n)) : (Math.round(n * 100) / 100).toFixed(opts && opts.digits != null ? opts.digits : 2);
    return text + (opts && opts.unit ? opts.unit : '');
  }

  function select(label, options, value, onChange, opts) {
    opts = opts || {};
    var wrap = h('label', 'il-select');
    if (label) wrap.appendChild(h('span', 'il-select-label', label));
    var sel = document.createElement('select');
    sel.setAttribute('aria-label', label || '');
    options.forEach(function (opt) {
      var o = document.createElement('option');
      o.value = opt.value;
      o.textContent = opt.label;
      if (opt.disabled) { o.disabled = true; o.textContent = opt.label + (opts.unavailable || ''); }
      if (String(opt.value) === String(value)) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () { if (onChange) onChange(sel.value); });
    wrap.appendChild(sel);
    return wrap;
  }

  function input(label, value, placeholder, onChange) {
    var wrap = h('label', 'il-field');
    if (label) wrap.appendChild(h('span', 'il-field-label', label));
    var el = document.createElement('input');
    el.type = 'text';
    el.className = 'il-input';
    el.value = value || '';
    if (placeholder) el.placeholder = placeholder;
    el.setAttribute('aria-label', label || '');
    el.addEventListener('change', function () { if (onChange) onChange(el.value.trim()); });
    wrap.appendChild(el);
    return wrap;
  }

  /** 折叠分组；open 控制初始展开 */
  function section(title, open) {
    var wrap = document.createElement('details');
    wrap.className = 'il-section';
    if (open) wrap.open = true;
    var summary = h('summary', 'il-section-title', title);
    wrap.appendChild(summary);
    var body = h('div', 'il-section-body');
    wrap.appendChild(body);
    return { el: wrap, body: body };
  }

  function row(children) {
    var r = h('div', 'il-row');
    children.forEach(function (c) { if (c) r.appendChild(c); });
    return r;
  }

  IL.ui = IL.ui || {};
  IL.ui.widgets = {
    h: h, button: button, chip: chip, toggle: toggle, range: range,
    select: select, input: input, section: section, row: row, format: format
  };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== ui/toast.js ===== */
/*!
 * inclusive-layer / ui/toast
 * 轻量临时提示条，挂在 Shadow 内，若干秒后自动消失。
 */
(function (IL) {
  'use strict';

  var timers = {};

  function show(shadowRoot, message, duration) {
    if (!shadowRoot) return;
    var tip = document.createElement('div');
    tip.className = 'il-toast';
    tip.textContent = message;
    shadowRoot.appendChild(tip);

    setTimeout(function () { tip.classList.add('is-show'); }, 10);

    var key = 't';
    if (timers[key]) clearTimeout(timers[key]);
    timers[key] = setTimeout(function () {
      tip.classList.remove('is-show');
      setTimeout(function () { tip.parentNode && tip.parentNode.removeChild(tip); }, 300);
    }, duration || 2200);
  }

  IL.ui = IL.ui || {};
  IL.ui.toast = { show: show };
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== ui/toolbar.js ===== */
/*!
 * inclusive-layer / ui/toolbar
 * 工具条：入口按钮 + 分组面板（常用模式、朗读、视觉、字幕、页面自检、帮助）。
 */
(function (IL) {
  'use strict';

  var w = IL.ui.widgets;

  function Toolbar(ctx, controllers) {
    this.ctx = ctx;
    this.bus = ctx.bus;
    this.i18n = ctx.i18n;
    this.c = controllers;
    this.panel = null;
    this.open = false;
    this._existingEntry = null;
    this._floatEntry = null;
    this._closeBtn = null;
    this._progress = null;
    this._auditIssues = null;
    this._shortcuts = null;
    this._onKey = this._onKey.bind(this);
  }

  Toolbar.prototype.init = function () {
    this._bindExistingEntry();
    if (!this._existingEntry) this._createFloatEntry();
    this._buildPanel();
    this._bindShortcuts();
    this._bindBus();
    document.addEventListener('keydown', this._onKey);
  };

  /* ---------- 入口 ---------- */

  Toolbar.prototype._bindExistingEntry = function () {
    var sel = this.ctx.config.entrySelector;
    var el = sel && document.querySelector(sel);
    if (!el) return;
    this._existingEntry = el;
    var self = this;
    el.addEventListener('click', function (e) { e.preventDefault(); self.toggle(); });
    if (!el.hasAttribute('aria-controls')) el.setAttribute('aria-controls', 'il-panel');
    el.setAttribute('aria-expanded', 'false');
    el.setAttribute('aria-haspopup', 'dialog');
  };

  Toolbar.prototype._createFloatEntry = function () {
    var self = this;
    var btn = w.button('', function () { self.toggle(); });
    btn.className = 'il-float-entry';
    btn.setAttribute('aria-label', this.i18n.t('entry.open'));
    btn.setAttribute('aria-controls', 'il-panel');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.appendChild(w.h('span', 'il-float-icon', '◎'));
    btn.appendChild(w.h('span', 'il-float-text', this.i18n.t('entry.label')));
    this.ctx.shadowRoot.appendChild(btn);
    this._floatEntry = btn;
  };

  /* ---------- 面板 ---------- */

  Toolbar.prototype._buildPanel = function () {
    var panel = w.h('div', 'il-panel');
    panel.id = 'il-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', this.i18n.t('app.title'));
    panel.hidden = true;
    this.ctx.shadowRoot.appendChild(panel);
    this.panel = panel;
  };

  Toolbar.prototype.render = function () {
    if (!this.panel) return;
    this.panel.innerHTML = '';
    this._progress = null;
    this._structureEl = null;

    this.panel.appendChild(this._buildHeader());
    this.panel.appendChild(this._buildPresets());
    this.panel.appendChild(this._buildReaderSection());
    this._structureEl = this._buildStructureSection();
    this.panel.appendChild(this._structureEl);
    this.panel.appendChild(this._buildVisualSection());
    this.panel.appendChild(this._buildCaptionsSection());
    this.panel.appendChild(this._buildAuditSection());
    this.panel.appendChild(this._buildHelpSection());
  };

  Toolbar.prototype._buildHeader = function () {
    var self = this;
    var head = w.h('div', 'il-head');
    var text = w.h('div', 'il-head-text');
    text.appendChild(w.h('div', 'il-title', this.i18n.t('app.title')));
    text.appendChild(w.h('div', 'il-subtitle', this.i18n.t('app.subtitle')));
    head.appendChild(text);

    var close = w.button('×', function () { self.closePanel(); }, { ariaLabel: this.i18n.t('common.close') });
    close.className = 'il-close';
    this._closeBtn = close;
    head.appendChild(close);
    return head;
  };

  Toolbar.prototype._buildPresets = function () {
    var self = this;
    var sec = w.section(this.i18n.t('group.presets'), true);
    var chips = w.h('div', 'il-chips');
    IL.modules.presets.list(this.i18n).forEach(function (p) {
      chips.appendChild(w.chip(p.label, self.ctx.currentPreset === p.id, function () {
        IL.modules.presets.apply(p.id, self.ctx, self.c);
        self.ctx.currentPreset = p.id;
        self.render();
        self.bus.emit('toast', { message: self.i18n.t('toast.presetApplied', { name: p.label }) });
      }));
    });
    sec.body.appendChild(chips);
    sec.body.appendChild(w.h('p', 'il-hint', this.i18n.t('preset.hint')));
    return sec.el;
  };

  /* ---------- 朗读 ---------- */

  Toolbar.prototype._buildReaderSection = function () {
    var self = this;
    var sec = w.section(this.i18n.t('group.read'));
    var reader = this.c.reader;

    if (!reader.supported) {
      sec.body.appendChild(w.h('p', 'il-notice', this.i18n.t('reader.unsupported')));
      return sec.el;
    }

    var row1 = w.row([
      w.button(this.i18n.t('reader.start'), function () { reader.startSequential(); }, { variant: 'primary' }),
      w.button(this.i18n.t('reader.pause'), function () { reader.pause(); }),
      w.button(this.i18n.t('reader.resume'), function () { reader.resume(); }),
      w.button(this.i18n.t('reader.stop'), function () { reader.stop(); })
    ]);
    sec.body.appendChild(row1);

    var row2 = w.row([
      w.button('‹ ' + this.i18n.t('reader.prev'), function () { reader.prev(); }),
      w.button(this.i18n.t('reader.next') + ' ›', function () { reader.next(); }),
      w.button(this.i18n.t('reader.selection'), function () { reader.readSelection(); })
    ]);
    sec.body.appendChild(row2);

    this._progress = w.h('p', 'il-progress', '');
    sec.body.appendChild(this._progress);

    this._scopeHint = w.h('p', 'il-hint', '');
    this._updateScopeHint();
    sec.body.appendChild(this._scopeHint);

    sec.body.appendChild(w.toggle(this.i18n.t('reader.mainContent'), reader.cfg.mainContentOnly !== false, function (on) {
      reader.setMainContentOnly(on);
      self._updateScopeHint();
      self.ctx.saveConfig();
    }));

    sec.body.appendChild(w.toggle(this.i18n.t('reader.bigText'), reader.cfg.bigText, function (on) {
      reader.setBigText(on);
      self.ctx.saveConfig();
    }));

    sec.body.appendChild(w.range(this.i18n.t('reader.bigTextSize'), 20, 56, 2, reader.cfg.bigTextSize, function (v) {
      reader.setBigTextSize(v);
      self.ctx.saveConfig();
    }, { integer: true, unit: 'px' }));

    sec.body.appendChild(w.toggle(this.i18n.t('reader.hover'), reader.cfg.hoverRead, function (v) {
      reader.setHoverRead(v);
      self.ctx.saveConfig();
    }));

    sec.body.appendChild(w.range(this.i18n.t('reader.rate'), 0.5, 2, 0.05, reader.cfg.rate, function (v) {
      reader.setRate(v);
      self.ctx.saveConfig();
    }, { digits: 2, unit: '×' }));

    sec.body.appendChild(w.range(this.i18n.t('reader.volume'), 0, 1, 0.05, reader.cfg.volume, function (v) {
      reader.setVolume(v);
      self.ctx.saveConfig();
    }, { digits: 2 }));

    var voiceWrap = w.select(this.i18n.t('reader.voice'), this._voiceOptions(), reader.cfg.voiceURI, function (v) {
      reader.setVoice(v);
      self.ctx.saveConfig();
    });
    voiceWrap.className = 'il-select il-voice';
    sec.body.appendChild(voiceWrap);

    this._voiceHost = voiceWrap;

    return sec.el;
  };

  Toolbar.prototype._voiceOptions = function () {
    var opts = [{ value: '', label: this.i18n.t('reader.voiceDefault') }];
    this.c.reader.voices().forEach(function (v) {
      opts.push({ value: v.uri, label: v.name + '（' + v.lang + '）' });
    });
    return opts;
  };

  Toolbar.prototype._updateScopeHint = function () {
    if (!this._scopeHint) return;
    var scope = this.c.reader.getScope();
    this._scopeHint.textContent = scope.detected
      ? this.i18n.t('reader.scopeMain', { n: scope.length })
      : this.i18n.t('reader.scopePage');
  };

  /** SPA 换页或正文变化后，刷新正文范围提示和页面导航（面板打开时）。 */
  Toolbar.prototype.refreshPageViews = function () {
    this._updateScopeHint();
    if (this.open) this._refreshStructureSection();
  };

  Toolbar.prototype._refreshStructureSection = function () {
    if (!this._structureEl || !this._structureEl.parentNode) return;
    var wasOpen = this._structureEl.open;
    var next = this._buildStructureSection();
    next.open = wasOpen;
    this._structureEl.parentNode.replaceChild(next, this._structureEl);
    this._structureEl = next;
  };

  /* ---------- 页面导航 ---------- */

  Toolbar.prototype._buildStructureSection = function () {
    var self = this;
    var sec = w.section(this.i18n.t('group.structure'), false);
    if (!IL.structure) return sec.el;
    var data = IL.structure.scan();

    var actions = w.h('div', 'il-structure-actions');
    actions.appendChild(w.button(this.i18n.t('structure.refresh'), function () {
      self._refreshStructureSection();
      self._updateScopeHint();
    }, { title: this.i18n.t('structure.refreshHint') }));
    sec.body.appendChild(actions);

    if (!data.headings.length && !data.landmarks.length && !data.links.length) {
      sec.body.appendChild(w.h('p', 'il-notice', this.i18n.t('structure.none')));
      return sec.el;
    }

    sec.body.appendChild(w.h('p', 'il-structure-summary',
      this.i18n.t('structure.summary', { h: data.counts.headings, l: data.counts.landmarks, k: data.counts.links })));

    var main = IL.content ? IL.content.findMain() : null;
    if (data.quick && data.quick.length) {
      var quickWrap = w.h('div', 'il-quick-links');
      quickWrap.appendChild(w.h('span', 'il-quick-label', this.i18n.t('structure.quick')));
      data.quick.forEach(function (item) {
        var q = w.h('button', 'il-quick', item.text);
        q.type = 'button';
        q.addEventListener('click', function () { IL.structure.jump(item.el); });
        quickWrap.appendChild(q);
      });
      sec.body.appendChild(quickWrap);
    }
    if (main && main.detected) {
      sec.body.appendChild(w.row([
        w.button(this.i18n.t('structure.jumpMain'), function () { IL.structure.jump(main.el); })
      ]));
    } else {
      sec.body.appendChild(w.h('p', 'il-hint', this.i18n.t('structure.noMain')));
    }

    if (data.headings.length) {
      var hWrap = w.h('div', 'il-nav-list');
      data.headings.forEach(function (h) {
        var row = w.h('div', 'il-nav-item');
        var jump = w.h('button', 'il-nav-jump');
        jump.type = 'button';
        jump.setAttribute('aria-label', self.i18n.t('structure.jumpTo', { text: h.text }));
        jump.appendChild(w.h('span', 'il-nav-level', h.synthetic ? self.i18n.t('structure.pageLabel') : 'H' + h.level));
        jump.appendChild(w.h('span', 'il-nav-text', h.text));
        jump.addEventListener('click', function () { IL.structure.jump(h.el); });
        row.appendChild(jump);
        var play = w.button('▶', function () { self.c.reader.readElement(h.el); }, {
          ariaLabel: self.i18n.t('structure.play', { text: h.text })
        });
        play.className = 'il-nav-play';
        row.appendChild(play);
        hWrap.appendChild(row);
      });
      sec.body.appendChild(hWrap);
    }

    if (data.landmarks.length) {
      var lm = w.h('div', 'il-landmarks');
      data.landmarks.forEach(function (item) {
        var label = self.i18n.t('structure.landmark.' + item.kind);
        if (item.label && item.label !== label) label += ' · ' + item.label.slice(0, 18);
        var b = w.h('button', 'il-landmark', label);
        b.type = 'button';
        b.addEventListener('click', function () { IL.structure.jump(item.el); });
        lm.appendChild(b);
      });
      sec.body.appendChild(lm);
    }

    if (data.links.length) {
      var det = document.createElement('details');
      det.className = 'il-nav-details';
      var sum = w.h('summary', '', this.i18n.t('structure.links', { n: data.links.length }));
      det.appendChild(sum);
      var list = w.h('div', 'il-link-list');
      data.links.slice(0, 40).forEach(function (item) {
        var b = w.h('button', 'il-link-item', item.text);
        b.type = 'button';
        b.addEventListener('click', function () { IL.structure.jump(item.el); });
        list.appendChild(b);
      });
      det.appendChild(list);
      sec.body.appendChild(det);
    }

    return sec.el;
  };

  /* ---------- 视觉 ---------- */

  Toolbar.prototype._buildVisualSection = function () {
    var self = this;
    var sec = w.section(this.i18n.t('group.visual'));
    var v = this.c.visual;

    sec.body.appendChild(w.select(this.i18n.t('visual.zoomMode'), [
      { value: 'page', label: this.i18n.t('visual.zoomMode.page') },
      { value: 'text', label: this.i18n.t('visual.zoomMode.text') }
    ], v.cfg.zoomMode, function (mode) { v.setZoomMode(mode); }));

    var zoomVal = w.h('span', 'il-zoom-value', this.i18n.t('visual.zoomValue', { n: Math.round(v.cfg.zoom * 100) }));
    var dec = w.button('−', function () { v.setZoom(Math.round((v.cfg.zoom - 0.1) * 10) / 10); self.render(); }, { ariaLabel: this.i18n.t('visual.zoomOut') });
    var inc = w.button('+', function () { v.setZoom(Math.round((v.cfg.zoom + 0.1) * 10) / 10); self.render(); }, { ariaLabel: this.i18n.t('visual.zoomIn') });
    var reset = w.button(this.i18n.t('visual.zoomReset'), function () { v.setZoom(1); self.render(); });
    var zoomRow = w.h('div', 'il-row il-zoom-row');
    zoomRow.appendChild(dec); zoomRow.appendChild(zoomVal); zoomRow.appendChild(inc); zoomRow.appendChild(reset);
    sec.body.appendChild(zoomRow);

    sec.body.appendChild(w.select(this.i18n.t('visual.theme'), [
      { value: 'default', label: this.i18n.t('visual.theme.default') },
      { value: 'contrast', label: this.i18n.t('visual.theme.contrast') },
      { value: 'dark', label: this.i18n.t('visual.theme.dark') },
      { value: 'yellow', label: this.i18n.t('visual.theme.yellow') },
      { value: 'grayscale', label: this.i18n.t('visual.theme.grayscale') }
    ], v.cfg.theme, function (t) { v.setTheme(t); self.ctx.saveConfig(); }));

    sec.body.appendChild(w.toggle(this.i18n.t('visual.textSpacing'), v.cfg.textSpacing, function (on) {
      v.setTextSpacing(on);
      self.render();
      self.ctx.saveConfig();
    }));

    if (v.cfg.textSpacing || v.cfg.dyslexiaFont) {
      sec.body.appendChild(w.range(this.i18n.t('visual.lineHeight'), 1.2, 2.6, 0.05, v.cfg.lineHeight, function (n) { v.setLineHeight(n); }, { digits: 2 }));
      sec.body.appendChild(w.range(this.i18n.t('visual.letterSpacing'), 0, 0.3, 0.01, v.cfg.letterSpacing, function (n) { v.setLetterSpacing(n); }, { digits: 2, unit: 'em' }));
      sec.body.appendChild(w.range(this.i18n.t('visual.wordSpacing'), 0, 0.4, 0.01, v.cfg.wordSpacing, function (n) { v.setWordSpacing(n); }, { digits: 2, unit: 'em' }));
      sec.body.appendChild(w.range(this.i18n.t('visual.paragraphSpacing'), 0, 4, 0.1, v.cfg.paragraphSpacing, function (n) { v.setParagraphSpacing(n); }, { digits: 1, unit: 'em' }));
    }

    var toggles = [
      ['textAlignLeft', 'setTextAlignLeft'],
      ['dyslexiaFont', 'setDyslexiaFont'],
      ['linkHighlight', 'setLinkHighlight'],
      ['hideImages', 'setHideImages'],
      ['pauseAnimations', 'setPauseAnimations'],
      ['readingRuler', 'setReadingRuler'],
      ['crosshair', 'setCrosshair'],
      ['largeCursor', 'setLargeCursor'],
      ['readingMode', 'setReadingMode']
    ];
    toggles.forEach(function (pair) {
      var key = pair[0], setter = pair[1];
      sec.body.appendChild(w.toggle(self.i18n.t('visual.' + key), v.cfg[key], function (on) {
        v[setter](on);
        if (key === 'dyslexiaFont') self.render();
        self.ctx.saveConfig();
      }));
    });

    if (v.cfg.readingRuler) {
      sec.body.appendChild(w.range(this.i18n.t('visual.readingRuler'), 16, 90, 2, v.cfg.rulerHeight, function (n) {
        v.setRulerHeight(n);
      }, { integer: true, unit: 'px' }));
    }

    return sec.el;
  };

  /* ---------- 字幕 ---------- */

  Toolbar.prototype._buildCaptionsSection = function () {
    var self = this;
    var sec = w.section(this.i18n.t('group.captions'));
    var cap = this.c.captions;

    var providerOptions = [
      { value: 'auto', label: this.i18n.t('captions.provider.auto') },
      { value: 'web-speech', label: this.i18n.t('captions.provider.webSpeech') },
      { value: 'sherpa-ws', label: this.i18n.t('captions.provider.sherpa') },
      { value: 'extension', label: this.i18n.t('captions.provider.extension') }
    ];
    var registry = this.ctx.registry;
    providerOptions.forEach(function (opt) {
      if (opt.value === 'auto') return;
      var p = registry.get(opt.value);
      if (!p || (p.supported && !p.supported())) opt.disabled = true;
    });
    registry.list().forEach(function (p) {
      if (['web-speech', 'sherpa-ws', 'extension'].indexOf(p.id) === -1) {
        providerOptions.push({ value: p.id, label: p.label || p.id });
      }
    });

    sec.body.appendChild(w.select(this.i18n.t('captions.provider'), providerOptions, this.ctx.config.captions.provider, function (v) {
      self.ctx.config.captions.provider = v;
      self.ctx.saveConfig();
    }, { unavailable: this.i18n.t('captions.providerUnavailable') }));

    sec.body.appendChild(w.select(this.i18n.t('captions.source'), [
      { value: 'mic', label: this.i18n.t('captions.source.mic') },
      { value: 'external', label: this.i18n.t('captions.source.external') }
    ], this.ctx.config.captions.audioSource, function (v) {
      self.ctx.config.captions.audioSource = v;
      self.ctx.saveConfig();
    }));

    var row = w.row([
      w.button(this.i18n.t('captions.start'), function () { cap.start(); }, { variant: 'primary' }),
      w.button(this.i18n.t('captions.stop'), function () { cap.stop(); })
    ]);
    sec.body.appendChild(row);

    sec.body.appendChild(w.select(this.i18n.t('captions.position'), [
      { value: 'bottom', label: this.i18n.t('captions.position.bottom') },
      { value: 'top', label: this.i18n.t('captions.position.top') }
    ], this.ctx.config.captions.position, function (v) {
      self.ctx.config.captions.position = v; cap.refreshChrome(); self.ctx.saveConfig();
    }));

    sec.body.appendChild(w.select(this.i18n.t('captions.fontSize'), [
      { value: 'sm', label: this.i18n.t('captions.size.sm') },
      { value: 'md', label: this.i18n.t('captions.size.md') },
      { value: 'lg', label: this.i18n.t('captions.size.lg') },
      { value: 'xl', label: this.i18n.t('captions.size.xl') }
    ], this.ctx.config.captions.fontSize, function (v) {
      self.ctx.config.captions.fontSize = v; cap.refreshChrome(); self.ctx.saveConfig();
    }));

    sec.body.appendChild(w.select(this.i18n.t('captions.displayMode'), [
      { value: 'history', label: this.i18n.t('captions.displayMode.history') },
      { value: 'latest', label: this.i18n.t('captions.displayMode.latest') }
    ], this.ctx.config.captions.displayMode, function (v) {
      self.ctx.config.captions.displayMode = v; cap.refreshChrome(); self.ctx.saveConfig();
    }));

    sec.body.appendChild(w.toggle(this.i18n.t('captions.speakers'), this.ctx.config.captions.speakers, function (on) {
      self.ctx.config.captions.speakers = on; cap.refreshChrome(); self.ctx.saveConfig();
    }));

    sec.body.appendChild(w.select(this.i18n.t('captions.transform'), [
      { value: 'none', label: this.i18n.t('captions.transform.none') },
      { value: 's2t', label: this.i18n.t('captions.transform.s2t') },
      { value: 't2s', label: this.i18n.t('captions.transform.t2s') },
      { value: 'pinyin', label: this.i18n.t('captions.transform.pinyin') }
    ], this.ctx.config.captions.transform, function (v) {
      self.ctx.config.captions.transform = v;
      cap.refreshChrome();
      self.ctx.saveConfig();
      if (v !== 'none' && !IL.captions.transforms.has(v) && IL.loadZhPack) {
        IL.loadZhPack().then(function () { cap.refreshChrome(); })
          .catch(function () { /* 提示由字幕模块处理 */ });
      }
    }));

    sec.body.appendChild(w.select(this.i18n.t('captions.exportFormat'), [
      { value: 'txt', label: 'TXT' },
      { value: 'srt', label: 'SRT' },
      { value: 'vtt', label: 'VTT' },
      { value: 'md', label: 'Markdown' }
    ], this.ctx.config.captions.exportFormat, function (v) {
      self.ctx.config.captions.exportFormat = v;
      self.ctx.saveConfig();
    }));

    sec.body.appendChild(w.row([
      w.button(this.i18n.t('captions.copy'), function () { cap.copy(); }),
      w.button(this.i18n.t('captions.export'), function () { cap.exportTranscript(); }),
      w.button(this.i18n.t('captions.clear'), function () { cap.clear(); })
    ]));

    sec.body.appendChild(w.input(this.i18n.t('captions.sherpaUrl'), this.ctx.config.sherpa.url, this.i18n.t('captions.sherpaUrlHint'), function (val) {
      self.ctx.config.sherpa.url = val;
      self.ctx.saveConfig();
    }));

    if (!registry.get('web-speech') || !registry.get('web-speech').supported()) {
      sec.body.appendChild(w.h('p', 'il-hint', this.i18n.t('captions.unsupported')));
    }

    return sec.el;
  };

  /* ---------- 页面自检 ---------- */

  Toolbar.prototype._buildAuditSection = function () {
    var self = this;
    var sec = w.section(this.i18n.t('group.audit'));
    var out = w.h('div', 'il-audit');

    sec.body.appendChild(w.h('p', 'il-hint', this.i18n.t('audit.empty')));
    sec.body.appendChild(w.button(this.i18n.t('audit.run'), function () {
      var issues = IL.modules.audit.run();
      self._auditIssues = issues;
      self._renderAudit(out, issues);
    }));

    sec.body.appendChild(out);
    return sec.el;
  };

  Toolbar.prototype._renderAudit = function (container, issues) {
    var self = this;
    container.innerHTML = '';
    var total = issues.reduce(function (sum, i) { return sum + i.count; }, 0);

    if (!issues.length) {
      container.appendChild(w.h('p', 'il-ok', this.i18n.t('audit.ok')));
      return;
    }

    container.appendChild(w.h('p', 'il-audit-summary', this.i18n.t('audit.summary', { n: issues.length, m: total })));

    var list = w.h('div', 'il-audit-list');
    issues.forEach(function (item) {
      var rowEl = w.h('div', 'il-audit-item');
      var title = w.h('div', 'il-audit-title', self.i18n.t(item.label) + '（' + item.count + '）');
      rowEl.appendChild(title);
      item.samples.forEach(function (s) {
        rowEl.appendChild(w.h('div', 'il-audit-sample', '· ' + s.tag + '  ' + (s.text ? s.text : s.path)));
      });
      list.appendChild(rowEl);
    });
    container.appendChild(list);

    container.appendChild(w.button(this.i18n.t('audit.copy'), function () {
      copyText(IL.modules.audit.toMarkdown(issues, self.i18n));
      self.bus.emit('toast', { message: self.i18n.t('toast.auditCopied') });
    }));
  };

  /* ---------- 帮助 ---------- */

  Toolbar.prototype._buildHelpSection = function () {
    var self = this;
    var sec = w.section(this.i18n.t('group.help'));

    sec.body.appendChild(w.h('p', 'il-help-text', this.i18n.t('help.text')));

    var sc = this.ctx.config.shortcuts;
    sec.body.appendChild(w.toggle(this.i18n.t('help.shortcuts'), sc.enabled, function (on) {
      sc.enabled = on;
      self._bindShortcuts();
      self.ctx.saveConfig();
    }));

    var table = w.h('div', 'il-shortcuts');
    [
      ['open', 'help.shortcut.open', sc.open],
      ['read', 'help.shortcut.read', sc.read],
      ['captions', 'help.shortcut.captions', sc.captions]
    ].forEach(function (item) {
      var rowEl = w.h('div', 'il-shortcut-row');
      rowEl.appendChild(w.h('kbd', 'il-kbd', prettyCombo(item[2])));
      rowEl.appendChild(w.h('span', 'il-shortcut-label', self.i18n.t(item[1])));
      table.appendChild(rowEl);
    });
    sec.body.appendChild(table);

    sec.body.appendChild(w.h('p', 'il-hint', this.i18n.t('help.shareHint')));
    sec.body.appendChild(w.row([
      w.button(this.i18n.t('help.share'), function () { self._copyShareLink(); }),
      w.button(this.i18n.t('help.reset'), function () { self.resetAll(); })
    ]));

    sec.body.appendChild(w.h('p', 'il-version', this.i18n.t('help.version', { v: IL.version })));
    return sec.el;
  };

  Toolbar.prototype._copyShareLink = function () {
    var cfg = this.ctx.config;
    var hash = IL.hash.build({
      preset: this.ctx.currentPreset,
      theme: cfg.visual.theme,
      zoom: cfg.visual.zoom,
      zoomMode: cfg.visual.zoomMode,
      caps: this.c.captions.running,
      size: cfg.captions.fontSize,
      pos: cfg.captions.position,
      transform: cfg.captions.transform,
      display: cfg.captions.displayMode,
      ruler: cfg.visual.readingRuler
    });
    var url = location.href.split('#')[0] + hash;
    copyText(url);
    this.bus.emit('toast', { message: this.i18n.t('toast.shareCopied') });
  };

  /* ---------- 快捷键 / 总线 ---------- */

  Toolbar.prototype._bindShortcuts = function () {
    if (this._shortcuts) this._shortcuts.unbind();
    var self = this;
    this._shortcuts = IL.shortcuts.create(this.ctx.config.shortcuts, {
      open: function () { self.toggle(); },
      read: function () { self.c.reader.state === 'speaking' || self.c.reader.state === 'paused' ? self.c.reader.stop() : self.c.reader.startSequential(); },
      captions: function () { self.c.captions.running ? self.c.captions.stop() : self.c.captions.start(); }
    });
    this._shortcuts.bind();
  };

  Toolbar.prototype._bindBus = function () {
    var self = this;
    this.bus.on('reader:state', function (p) {
      if (!self._progress) return;
      if (p && p.state === 'idle') self._progress.textContent = '';
      else if (p && p.total) self._progress.textContent = self.i18n.t('reader.progress', { index: p.index, total: p.total });
    });
    this.bus.on('reader:advance', function (p) {
      if (!self._progress) return;
      self._progress.textContent = self.i18n.t('reader.progress', { index: p.index, total: p.total });
    });
    this.bus.on('reader:voices', function () {
      if (!self._voiceHost) return;
      var sel = self._voiceHost.querySelector('select');
      if (!sel) return;
      var current = self.c.reader.cfg.voiceURI;
      sel.innerHTML = '';
      self._voiceOptions().forEach(function (o) {
        var opt = document.createElement('option');
        opt.value = o.value; opt.textContent = o.label;
        if (String(o.value) === String(current)) opt.selected = true;
        sel.appendChild(opt);
      });
    });
  };

  /* ---------- 开合 ---------- */

  Toolbar.prototype.openPanel = function () {
    if (!this.panel) return;
    this.render();
    this.panel.hidden = false;
    this.open = true;
    this._setEntryState(true);
    this.bus.emit('toolbar:open', true);
    if (this._closeBtn) {
      try { this._closeBtn.focus(); } catch (e) { /* ignore */ }
    }
  };

  Toolbar.prototype.closePanel = function () {
    if (!this.panel) return;
    this.panel.hidden = true;
    this.open = false;
    this._setEntryState(false);
    this.bus.emit('toolbar:open', false);
    var entry = this._existingEntry || this._floatEntry;
    if (entry) { try { entry.focus(); } catch (e) { /* ignore */ } }
  };

  Toolbar.prototype.toggle = function () {
    this.open ? this.closePanel() : this.openPanel();
  };

  Toolbar.prototype._setEntryState = function (open) {
    [this._existingEntry, this._floatEntry].forEach(function (el) {
      if (el) el.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  };

  Toolbar.prototype._onKey = function (e) {
    if (e.key === 'Escape' && this.open) {
      e.preventDefault();
      this.closePanel();
    }
  };

  /* ---------- 重置与销毁 ---------- */

  Toolbar.prototype.resetAll = function () {
    var d = IL.config.DEFAULTS;
    var cfg = this.ctx.config;
    ['reader', 'visual', 'captions', 'sherpa', 'audit', 'presets', 'shortcuts'].forEach(function (group) {
      if (!d[group]) return;
      Object.keys(d[group]).forEach(function (k) { cfg[group][k] = d[group][k]; });
    });
    cfg.lang = d.lang;
    this.ctx.currentPreset = null;

    this.c.reader.stop();
    this.c.captions.stop();
    this.c.visual.applyAll();
    this.c.captions.refreshChrome();
    this.ctx.store.clear();
    this.ctx.saveConfig();
    this.render();
    this.bus.emit('toast', { message: this.i18n.t('toast.resetDone') });
    this.bus.emit('reset');
  };

  Toolbar.prototype.destroy = function () {
    document.removeEventListener('keydown', this._onKey);
    if (this._shortcuts) this._shortcuts.unbind();
    if (this._floatEntry && this._floatEntry.parentNode) this._floatEntry.parentNode.removeChild(this._floatEntry);
    if (this.panel && this.panel.parentNode) this.panel.parentNode.removeChild(this.panel);
    this.panel = null;
  };

  /* ---------- 工具函数 ---------- */

  function prettyCombo(combo) {
    if (!combo) return '';
    return String(combo).split('+').map(function (p) {
      p = p.trim();
      return p.length === 1 ? p.toUpperCase() : p.charAt(0).toUpperCase() + p.slice(1);
    }).join('+');
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () { fallback(); });
      return;
    }
    fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) { /* ignore */ }
      ta.remove();
    }
  }

  IL.ui = IL.ui || {};
  IL.ui.Toolbar = Toolbar;
})(window.InclusiveLayer = window.InclusiveLayer || {});


/* ===== api.js ===== */
/*!
 * inclusive-layer / api
 * 对外公共 API，挂载到 window.InclusiveLayer。
 */
(function (global, IL) {
  'use strict';

  var zhPromise = null;

  function ensure() {
    if (!IL._instance) IL.init({});
    return IL._instance;
  }

  IL.init = function (config) {
    if (IL._instance) IL.destroy();
    IL._instance = IL._createInstance(config || {});
    return IL.publicAPI();
  };

  IL.open = function () { ensure().toolbar.openPanel(); };
  IL.close = function () { ensure().toolbar.closePanel(); };
  IL.toggle = function () { ensure().toolbar.toggle(); };

  IL.on = function (event, handler) { ensure().ctx.bus.on(event, handler); return IL; };
  IL.off = function (event, handler) { ensure().ctx.bus.off(event, handler); return IL; };

  /** 注册自定义 ASR Provider（本地 sherpa / 私有网关 / 扩展桥），见 docs/asr-guide.md。 */
  IL.registerProvider = function (provider) {
    ensure().registry.register(provider);
    return IL;
  };

  IL.unregisterProvider = function (id) {
    if (IL._instance) IL._instance.registry.unregister(id);
    return IL;
  };

  IL.setTheme = function (theme) { ensure().controllers.visual.setTheme(theme); return IL; };
  IL.setPreset = function (name) {
    var inst = ensure();
    IL.modules.presets.apply(name, inst.ctx, inst.controllers);
    inst.ctx.currentPreset = name;
    inst.toolbar.render();
    return IL;
  };

  IL.reset = function () {
    var inst = ensure();
    inst.toolbar.resetAll();
    return IL;
  };

  IL.destroy = function () {
    if (!IL._instance) return;
    var inst = IL._instance;
    try {
      if (inst.pageWatch) inst.pageWatch.stop();
      inst.controllers.reader.destroy();
      inst.controllers.visual.destroy();
      inst.controllers.captions.destroy();
      inst.toolbar.destroy();
    } catch (e) { IL.logger.error('destroy', e); }
    var host = document.getElementById(IL.dom.HOST_ID);
    if (host && host.parentNode) host.parentNode.removeChild(host);
    IL._instance = null;
  };

  IL.state = function () {
    if (!IL._instance) return { initialized: false };
    var inst = IL._instance;
    var c = inst.controllers;
    return {
      initialized: true,
      panelOpen: inst.toolbar.open,
      reader: c.reader.state,
      readerProgress: { index: c.reader.index, total: c.reader.queue.length },
      captionsRunning: c.captions.running,
      captionsCount: c.captions.entries.length,
      provider: c.captions.provider ? c.captions.provider.id : '',
      theme: c.visual.cfg.theme,
      zoom: c.visual.cfg.zoom,
      zoomMode: c.visual.cfg.zoomMode,
      preset: inst.ctx.currentPreset,
      content: IL.describeContent(),
      scope: c.reader.getScope ? c.reader.getScope() : null,
      bigText: !!(c.reader.cfg && c.reader.cfg.bigText),
      zhPack: !!(IL.zh && IL.zh.ready)
    };
  };

  /** 朗读一段外部文本（不依赖页面 DOM） */
  IL.speak = function (text) { ensure().controllers.reader.readText(text); return IL; };
  IL.stopSpeaking = function () { if (IL._instance) IL._instance.controllers.reader.stop(); return IL; };

  /** 正文识别：返回 { detected, length, tag, reason }，供接入方做埋点/提示 */
  IL.describeContent = function () { return IL.content ? IL.content.describe() : { detected: false, length: 0, tag: 'body', reason: 'no-content-module' }; };
  IL.findMain = function () { return IL.content ? IL.content.findMain(true) : { el: document.body, detected: false, length: 0, reason: 'no-content-module' }; };
  IL.readMain = function () {
    var main = IL.findMain();
    if (main && main.el) ensure().controllers.reader.readElement(main.el);
    return IL;
  };
  IL.setMainContentOnly = function (on) { ensure().controllers.reader.setMainContentOnly(on); return IL; };
  IL.setBigText = function (on) { ensure().controllers.reader.setBigText(on); return IL; };

  /** 页面结构导航：标题 / 地标 / 链接，返回纯数据列表（元素引用供 jump 使用） */
  IL.scanStructure = function () { return IL.structure ? IL.structure.scan() : { headings: [], landmarks: [], links: [], quick: [], counts: { headings: 0, landmarks: 0, links: 0, quick: 0 } }; };
  IL.jumpTo = function (el) { return IL.structure ? IL.structure.jump(el) : false; };

  /** SPA / 长页内容变化后立即刷新正文范围与页面导航；返回是否执行了刷新。 */
  IL.refreshPage = function () {
    var inst = ensure();
    if (inst.pageWatch) return inst.pageWatch.now('manual');
    if (inst.toolbar.open) inst.toolbar.refreshPageViews();
    return false;
  };

  /** 字幕：启动 / 停止（供扩展注入、页面自定义按钮调用） */
  IL.startCaptions = function () { ensure().controllers.captions.start(); return IL; };
  IL.stopCaptions = function () { if (IL._instance) IL._instance.controllers.captions.stop(); return IL; };

  /** 字幕：导出当前记录（不触发下载时可用 plainText） */
  IL.getTranscript = function () {
    if (!IL._instance) return [];
    return IL._instance.controllers.captions.entries.map(function (e) {
      return { text: e.text, speaker: e.speaker, time: e.t };
    });
  };

  /** 页面自检，返回结构化结果（不打开面板也可调用） */
  IL.audit = function () { return IL.modules.audit.run(); };

  /**
   * 加载中文增强包（拼音 / 简繁）。已加载则直接 resolve。
   * 地址优先取 config.zhPackUrl，其次按脚本目录推导。
   */
  IL.loadZhPack = function () {
    if (IL.zh && IL.zh.ready) return Promise.resolve();
    if (zhPromise) return zhPromise;

    var cfg = IL.configNow || {};
    var url = cfg.zhPackUrl;
    if (!url && IL._baseUrl) url = IL._baseUrl + 'inclusive-layer-zh.js';
    if (!url) url = 'inclusive-layer-zh.js';

    zhPromise = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = url;
      script.async = true;
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        script.onload = script.onerror = null;
        if (script.parentNode) script.parentNode.removeChild(script);
        reject(new Error('zh-pack-timeout'));
      }, 8000);
      script.onload = function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (IL.zh && IL.zh.ready) resolve();
        else reject(new Error('zh-pack-empty'));
      };
      script.onerror = function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(new Error('zh-pack-load-failed'));
      };
      document.head.appendChild(script);
    }).catch(function (err) {
      zhPromise = null;
      throw err;
    });

    return zhPromise;
  };

  IL.publicAPI = function () {
    return {
      init: IL.init, open: IL.open, close: IL.close, toggle: IL.toggle,
      on: IL.on, off: IL.off,
      registerProvider: IL.registerProvider, unregisterProvider: IL.unregisterProvider,
      setTheme: IL.setTheme, setPreset: IL.setPreset,
      reset: IL.reset, destroy: IL.destroy, state: IL.state,
      speak: IL.speak, stopSpeaking: IL.stopSpeaking,
      describeContent: IL.describeContent, findMain: IL.findMain, readMain: IL.readMain,
      setMainContentOnly: IL.setMainContentOnly, setBigText: IL.setBigText,
      scanStructure: IL.scanStructure, jumpTo: IL.jumpTo, refreshPage: IL.refreshPage,
      startCaptions: IL.startCaptions, stopCaptions: IL.stopCaptions,
      getTranscript: IL.getTranscript, audit: IL.audit,
      loadZhPack: IL.loadZhPack,
      version: IL.version
    };
  };

  // 自动初始化：页面可通过 window.InclusiveLayerConfig 覆盖默认配置。
  // 若页面已显式调用 init，或同一脚本被重复注入，则跳过，避免重复挂载与状态丢失。
  function autoInit() {
    if (IL._instance) return;
    var cfg = global.InclusiveLayerConfig || {};
    if (cfg.autoInit === false) return;
    IL.init(cfg);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }
})(window, window.InclusiveLayer = window.InclusiveLayer || {});

