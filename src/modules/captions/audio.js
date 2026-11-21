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
