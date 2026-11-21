/*!
 * inclusive-layer / core/i18n
 * 界面文案：简体中文 / English。回退顺序：当前语言 -> 英文 -> 键名。
 */
(function (IL) {
  'use strict';

  var dict = {
    'zh-CN': {
      'app.title': '无障碍增强',
      'entry.label': '无障碍',
      'group.read': '朗读',
      'group.visual': '视觉',
      'group.captions': '实时字幕',
      'group.help': '帮助',

      'reader.start': '开始连读',
      'reader.stop': '停止朗读',
      'reader.hover': '悬停指读',
      'reader.rate': '语速',
      'reader.volume': '音量',
      'reader.voice': '语音',
      'reader.voiceDefault': '系统默认',

      'visual.zoomOut': '缩小字体',
      'visual.zoomIn': '放大字体',
      'visual.theme': '配色',
      'visual.theme.default': '默认',
      'visual.theme.contrast': '高对比',
      'visual.theme.dark': '深色',
      'visual.theme.yellow': '黄底',
      'visual.theme.grayscale': '灰度',
      'visual.lineHeight': '行距',
      'visual.crosshair': '十字准线',
      'visual.largeCursor': '放大指针',
      'visual.readingMode': '纯文本模式',

      'captions.start': '开启字幕',
      'captions.stop': '关闭字幕',
      'captions.clear': '清空',
      'captions.copy': '复制',
      'captions.export': '导出 TXT',
      'captions.position': '位置',
      'captions.position.bottom': '底部',
      'captions.position.top': '顶部',
      'captions.fontSize': '字号',
      'captions.unsupported': '当前浏览器不支持语音识别，可接入本地或私有 ASR 服务（见文档）。',
      'captions.error': '识别出错：{message}',
      'captions.noMicrophone': '未获得麦克风权限，无法开启字幕。',
      'captions.empty': '开启后，说话内容将实时显示在这里。',

      'common.reset': '恢复默认',
      'common.close': '关闭',
      'common.on': '开',
      'common.off': '关',

      'help.text':
        '本工具条在不改动原网站的前提下提供增强：朗读页面文字、放大与调整配色、把现场声音转成可见字幕。' +
        '设置仅保存在本机浏览器。朗读与识别能力受浏览器与系统语音包限制，详见文档「能力边界」。',

      'state.opened': '无障碍面板已开启',
      'state.closed': '无障碍面板已关闭',
      'toast.copied': '已复制到剪贴板',
      'toast.exported': '字幕文件已导出',
      'toast.cleared': '字幕已清空'
    },
    en: {
      'app.title': 'Accessibility Layer',
      'entry.label': 'A11Y',
      'group.read': 'Read',
      'group.visual': 'Visual',
      'group.captions': 'Live Captions',
      'group.help': 'Help',

      'reader.start': 'Read aloud',
      'reader.stop': 'Stop',
      'reader.hover': 'Hover to read',
      'reader.rate': 'Rate',
      'reader.volume': 'Volume',
      'reader.voice': 'Voice',
      'reader.voiceDefault': 'System default',

      'visual.zoomOut': 'Smaller text',
      'visual.zoomIn': 'Larger text',
      'visual.theme': 'Theme',
      'visual.theme.default': 'Default',
      'visual.theme.contrast': 'High contrast',
      'visual.theme.dark': 'Dark',
      'visual.theme.yellow': 'Yellow',
      'visual.theme.grayscale': 'Grayscale',
      'visual.lineHeight': 'Line height',
      'visual.crosshair': 'Crosshair',
      'visual.largeCursor': 'Large cursor',
      'visual.readingMode': 'Reading mode',

      'captions.start': 'Start captions',
      'captions.stop': 'Stop captions',
      'captions.clear': 'Clear',
      'captions.copy': 'Copy',
      'captions.export': 'Export TXT',
      'captions.position': 'Position',
      'captions.position.bottom': 'Bottom',
      'captions.position.top': 'Top',
      'captions.fontSize': 'Font size',
      'captions.unsupported': 'Speech recognition is not supported in this browser. A local or private ASR service can be plugged in (see docs).',
      'captions.error': 'Recognition error: {message}',
      'captions.noMicrophone': 'Microphone permission was not granted.',
      'captions.empty': 'When started, speech will appear here in real time.',

      'common.reset': 'Reset',
      'common.close': 'Close',
      'common.on': 'On',
      'common.off': 'Off',

      'help.text':
        'This layer enhances the site without modifying it: read text aloud, adjust size and contrast, and turn speech into visible captions. ' +
        'Settings stay on this device. TTS and recognition depend on browser and system voice packs; see "Limitations" in the docs.',

      'state.opened': 'Accessibility panel opened',
      'state.closed': 'Accessibility panel closed',
      'toast.copied': 'Copied to clipboard',
      'toast.exported': 'Captions exported',
      'toast.cleared': 'Captions cleared'
    }
  };

  function I18n(lang) {
    this.lang = normalize(lang);
  }

  function normalize(lang) {
    if (!lang) return 'zh-CN';
    if (dict[lang]) return lang;
    var base = String(lang).split('-')[0];
    return base === 'zh' ? 'zh-CN' : 'en';
  }

  I18n.prototype.setLang = function (lang) { this.lang = normalize(lang); };

  I18n.prototype.t = function (key, vars) {
    var source = dict[this.lang] || dict['en'];
    var str = source[key] != null ? source[key] : (dict['en'][key] != null ? dict['en'][key] : key);
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
      });
    }
    return str;
  };

  IL.i18n = { create: function (lang) { return new I18n(lang); } };
})(window.InclusiveLayer = window.InclusiveLayer || {});
