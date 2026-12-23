//=============================================================================
// SK_SundaAudio.js
//=============================================================================

/*:
 * @target MZ
 * @plugindesc [Sangkuriang] Musik Tradisional Sunda (Kecapi, Suling, Kendang, Gong) & Ambient Alam berbasis WebAudio.
 * @author Tim Pengembang Sangkuriang
 *
 * @param enableSundaMusic
 * @text Aktifkan Musik Tradisional Sunda
 * @type boolean
 * @default true
 * @desc Putar aransemen kecapi-suling Sunda prosedural menggantikan musik MIDI bawaan pada scene Sangkuriang.
 *
 * @param masterMusicGain
 * @text Pengali Volume Musik Sunda
 * @type number
 * @decimals 2
 * @min 0.10
 * @max 1.50
 * @default 0.85
 * @desc Penyesuaian tingkat kenyaringan musik kecapi-suling relatif terhadap pengaturan BGM.
 *
 * @help SK_SundaAudio.js
 *
 * Menghasilkan alunan musik tradisional Sunda (tangga nada Pelog / Degung / Madenda)
 * secara real-time melalui WebAudio API RPG Maker MZ, menggunakan instrumen sintetis:
 * - Kecapi Rincik / Indung (petikan senar hangat ber-reverb)
 * - Suling Bambu Sunda (tiupan lembut dengan vibrato & napas bambu)
 * - Kendang & Gong Tradisional (untuk adegan dinamis Level 4 & klimaks Level 5)
 * - Ambient kicauan burung hutan Parahyangan pada Level 1
 *
 * Sepenuhnya mengikuti pengaturan Volume BGM pada menu Pengaturan game
 * dan mendukung fadeOutBgm / stopBgm / stopAll secara presisi.
 */

(() => {
    "use strict";

    const PLUGIN_NAME = "SK_SundaAudio";
    const params = PluginManager.parameters(PLUGIN_NAME);
    const ENABLE_SUNDA_MUSIC = String(params.enableSundaMusic || "true") === "true";
    const MASTER_GAIN = Math.max(0.1, Math.min(1.5, Number(params.masterMusicGain || 0.85)));

    if (!ENABLE_SUNDA_MUSIC) {
        return;
    }

    // Pemetaan nama BGM di Map/Plugin -> Gaya aransemen Sunda
    const BGM_TRACK_MAP = {
        Theme4: "kecapi_title",
        Field1: "hutan_sunda",
        Town4:  "puzzle_tenang",
        Scene5: "misteri_masa_lalu",
        Scene3: "pertemuan_senja",
        Battle5: "malam_urgensi",
        Battle6: "klimaks_legenda"
    };

    // Tangga nada Pelog / Degung & Madenda Sunda (semitone relatif terhadap root)
    const TRACKS = {
        kecapi_title: {
            bpm: 64,
            root: 57, // A3
            scale: [0, 2, 3, 7, 8], // Pelog Degung lembut (La-Ti-Do-Mi-Fa)
            arp: [0, 2, 4, 3, 2, 4, 5, 3],
            melChance: 0.58,
            perc: "gong",
            pad: true,
            birds: false,
            volumeScale: 1.0
        },
        hutan_sunda: {
            bpm: 60,
            root: 55, // G3
            scale: [0, 2, 4, 7, 9], // Salendro / Pentatonik cerah damai
            arp: [0, 2, 4, 5, 4, 2, 1, 2],
            melChance: 0.45,
            perc: null,
            pad: true,
            birds: true,
            volumeScale: 0.95
        },
        puzzle_tenang: {
            bpm: 74,
            root: 60, // C4
            scale: [0, 2, 4, 7, 9],
            arp: [0, 1, 2, 4, 2, 3, 4, 2],
            melChance: 0.40,
            perc: null,
            pad: false,
            birds: false,
            volumeScale: 0.85
        },
        misteri_masa_lalu: {
            bpm: 66,
            root: 52, // E3
            scale: [0, 1, 5, 7, 8], // Madenda misterius
            arp: [0, 2, 4, 3, 1, 3, 2, 0],
            melChance: 0.48,
            perc: "gong",
            pad: true,
            birds: false,
            volumeScale: 0.95
        },
        pertemuan_senja: {
            bpm: 58,
            root: 57, // A3
            scale: [0, 1, 4, 7, 8],
            arp: [0, 2, 3, 5, 4, 2, 3, 1],
            melChance: 0.62,
            perc: "gong",
            pad: true,
            birds: false,
            volumeScale: 1.0
        },
        malam_urgensi: {
            bpm: 118,
            root: 50, // D3
            scale: [0, 2, 3, 7, 8],
            arp: [0, 4, 2, 5, 0, 4, 3, 5],
            melChance: 0.42,
            perc: "kendang_fast",
            pad: true,
            birds: false,
            volumeScale: 1.0
        },
        klimaks_legenda: {
            bpm: 126,
            root: 45, // A2
            scale: [0, 1, 4, 5, 7],
            arp: [0, 2, 4, 2, 3, 1, 4, 2],
            melChance: 0.55,
            perc: "klimaks",
            pad: true,
            birds: false,
            volumeScale: 1.05
        }
    };

    const SundaSynth = {
        _ctx: null,
        _musicBus: null,
        _reverb: null,
        _noiseBuf: null,
        _currentTrack: null,
        _trackBgmVol: 0.85,
        _fadeGain: 1.0,
        _fadingOut: false,
        _fadeStep: 0,
        _timer: null,
        _step: 0,
        _nextTime: 0,
        _phrase: null,
        _paused: false
    };

    const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

    function ensureAudioGraph() {
        if (SundaSynth._ctx) {
            if (SundaSynth._ctx.state === "suspended") {
                SundaSynth._ctx.resume().catch(() => {});
            }
            return true;
        }
        const ctx = WebAudio && WebAudio._context ? WebAudio._context : null;
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return false;
            try {
                SundaSynth._ctx = new AC();
            } catch (_e) {
                return false;
            }
        } else {
            SundaSynth._ctx = ctx;
        }

        const c = SundaSynth._ctx;
        const bus = c.createGain();
        bus.gain.value = computeTargetGain();

        const dest = WebAudio && WebAudio._masterGainNode ? WebAudio._masterGainNode : c.destination;
        bus.connect(dest);
        SundaSynth._musicBus = bus;

        // Reverb lembut ruang pegunungan Parahyangan
        const len = Math.floor(c.sampleRate * 1.6);
        const ir = c.createBuffer(2, len, c.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
            const data = ir.getChannelData(ch);
            for (let i = 0; i < len; i++) {
                data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
            }
        }
        const rev = c.createConvolver();
        rev.buffer = ir;
        const revGain = c.createGain();
        revGain.gain.value = 0.34;
        rev.connect(revGain);
        revGain.connect(bus);
        SundaSynth._reverb = rev;

        // Buffer noise untuk napas suling & kendang
        const nLen = c.sampleRate;
        const nb = c.createBuffer(1, nLen, c.sampleRate);
        const nd = nb.getChannelData(0);
        for (let i = 0; i < nLen; i++) {
            nd[i] = Math.random() * 2 - 1;
        }
        SundaSynth._noiseBuf = nb;

        return true;
    }

    function computeTargetGain() {
        const cfgVol = (typeof ConfigManager !== "undefined" ? ConfigManager.bgmVolume : 90) / 100;
        const trackObj = TRACKS[SundaSynth._currentTrack];
        const tScale = trackObj ? trackObj.volumeScale : 1.0;
        return Math.max(0, Math.min(1, cfgVol * SundaSynth._trackBgmVol * MASTER_GAIN * tScale * SundaSynth._fadeGain * 0.42));
    }

    function syncVolume() {
        if (!SundaSynth._ctx || !SundaSynth._musicBus) return;
        try {
            SundaSynth._musicBus.gain.setTargetAtTime(computeTargetGain(), SundaSynth._ctx.currentTime, 0.04);
        } catch (_e) {
            // abaikan
        }
    }

    function env(gainNode, t, attack, peak, decay) {
        gainNode.gain.setValueAtTime(0.0001, t);
        gainNode.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    }

    function playKecapi(t, midi, vol, dur, useReverb) {
        const c = SundaSynth._ctx;
        const o1 = c.createOscillator();
        const o2 = c.createOscillator();
        const f = c.createBiquadFilter();
        const g = c.createGain();
        const g2 = c.createGain();

        o1.type = "triangle";
        o2.type = "sine";
        o1.frequency.value = mtof(midi);
        o2.frequency.value = mtof(midi + 12);

        f.type = "lowpass";
        f.frequency.setValueAtTime(3800, t);
        f.frequency.exponentialRampToValueAtTime(620, t + dur);

        g2.gain.value = 0.24;
        env(g, t, 0.005, vol, dur);

        o1.connect(f);
        o2.connect(g2);
        g2.connect(f);
        f.connect(g);
        g.connect(SundaSynth._musicBus);
        if (useReverb && SundaSynth._reverb) {
            g.connect(SundaSynth._reverb);
        }

        o1.start(t);
        o2.start(t);
        o1.stop(t + dur + 0.12);
        o2.stop(t + dur + 0.12);
    }

    function playSuling(t, midi, vol, dur) {
        const c = SundaSynth._ctx;
        const o = c.createOscillator();
        const lfo = c.createOscillator();
        const lg = c.createGain();
        const g = c.createGain();

        const freq = mtof(midi);
        o.type = "sine";
        o.frequency.setValueAtTime(freq * 0.975, t);
        o.frequency.exponentialRampToValueAtTime(freq, t + 0.09);

        lfo.frequency.value = 5.0;
        lg.gain.value = freq * 0.0075;
        lfo.connect(lg);
        lg.connect(o.frequency);

        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.10);
        g.gain.setValueAtTime(vol, t + Math.max(0.12, dur - 0.12));
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.26);

        if (SundaSynth._noiseBuf) {
            const n = c.createBufferSource();
            n.buffer = SundaSynth._noiseBuf;
            n.loop = true;
            const nf = c.createBiquadFilter();
            nf.type = "bandpass";
            nf.frequency.value = freq * 2.0;
            nf.Q.value = 3.5;
            const ng = c.createGain();
            ng.gain.setValueAtTime(vol * 0.25, t);
            ng.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.20);
            n.connect(nf);
            nf.connect(ng);
            ng.connect(g);
            n.start(t);
            n.stop(t + dur + 0.35);
        }

        o.connect(g);
        g.connect(SundaSynth._musicBus);
        if (SundaSynth._reverb) {
            g.connect(SundaSynth._reverb);
        }

        o.start(t);
        lfo.start(t);
        o.stop(t + dur + 0.35);
        lfo.stop(t + dur + 0.35);
    }

    function playGong(t, midi, vol) {
        const c = SundaSynth._ctx;
        const o1 = c.createOscillator();
        const o2 = c.createOscillator();
        const g = c.createGain();
        const g2 = c.createGain();
        o1.type = "sine";
        o2.type = "sine";
        o1.frequency.value = mtof(midi);
        o2.frequency.value = mtof(midi) * 2.38;
        g2.gain.value = 0.28;
        env(g, t, 0.015, vol, 2.5);
        o1.connect(g);
        o2.connect(g2);
        g2.connect(g);
        g.connect(SundaSynth._musicBus);
        if (SundaSynth._reverb) {
            g.connect(SundaSynth._reverb);
        }
        o1.start(t);
        o2.start(t);
        o1.stop(t + 2.7);
        o2.stop(t + 2.7);
    }

    function playKendang(t, low, vol) {
        const c = SundaSynth._ctx;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(low ? 132 : 230, t);
        o.frequency.exponentialRampToValueAtTime(low ? 58 : 112, t + 0.13);
        env(g, t, 0.003, vol, low ? 0.22 : 0.11);
        o.connect(g);
        g.connect(SundaSynth._musicBus);
        o.start(t);
        o.stop(t + 0.28);

        if (SundaSynth._noiseBuf) {
            const n = c.createBufferSource();
            n.buffer = SundaSynth._noiseBuf;
            const f = c.createBiquadFilter();
            f.type = "bandpass";
            f.frequency.value = low ? 580 : 1750;
            f.Q.value = 1.2;
            const ng = c.createGain();
            env(ng, t, 0.002, vol * 0.45, 0.06);
            n.connect(f);
            f.connect(ng);
            ng.connect(SundaSynth._musicBus);
            n.start(t);
            n.stop(t + 0.12);
        }
    }

    function playWarmPad(t, midi, vol, dur) {
        const c = SundaSynth._ctx;
        for (const det of [-5, 5]) {
            const o = c.createOscillator();
            const f = c.createBiquadFilter();
            const g = c.createGain();
            o.type = "sawtooth";
            o.frequency.value = mtof(midi);
            o.detune.value = det;
            f.type = "lowpass";
            f.frequency.value = 460;
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(vol, t + dur * 0.35);
            g.gain.linearRampToValueAtTime(0.0001, t + dur);
            o.connect(f);
            f.connect(g);
            g.connect(SundaSynth._musicBus);
            if (SundaSynth._reverb) {
                g.connect(SundaSynth._reverb);
            }
            o.start(t);
            o.stop(t + dur + 0.1);
        }
    }

    function playForestBird(t, vol) {
        const c = SundaSynth._ctx;
        const o = c.createOscillator();
        const g = c.createGain();
        const base = 1800 + Math.random() * 900;
        o.type = "sine";
        o.frequency.setValueAtTime(base, t);
        o.frequency.exponentialRampToValueAtTime(base * 1.35, t + 0.06);
        o.frequency.exponentialRampToValueAtTime(base * 0.92, t + 0.13);
        env(g, t, 0.01, vol, 0.14);
        o.connect(g);
        g.connect(SundaSynth._musicBus);
        if (SundaSynth._reverb) {
            g.connect(SundaSynth._reverb);
        }
        o.start(t);
        o.stop(t + 0.2);
    }

    function degNote(tr, deg) {
        const n = tr.scale.length;
        const oct = Math.floor(deg / n);
        const idx = ((deg % n) + n) % n;
        return tr.root + tr.scale[idx] + 12 * oct;
    }

    function scheduleStep(tr, s, t) {
        const sd = 60 / tr.bpm / 2;
        const bar = Math.floor(s / 8);
        const shift = [0, 0, 2, 1][bar % 4];

        // Petikan Kecapi
        const a = tr.arp[s % tr.arp.length];
        const kVol = tr.perc === "klimaks" ? 0.14 : 0.17;
        playKecapi(t, degNote(tr, a + shift + 5), kVol * (s % 2 ? 0.62 : 1.0), sd * 2.5, true);

        // Bass Kecapi Indung
        if (s % 8 === 0 || (tr.perc === "klimaks" && s % 4 === 0)) {
            playKecapi(t, degNote(tr, [0, 0, 2, 1][bar % 4] - 5), 0.22, sd * 4.8, false);
        }

        // Frasa Melodi Suling Sunda
        if (s % 16 === 0) {
            if (!SundaSynth._phrase || Math.random() < 0.42) {
                SundaSynth._phrase = [];
                let d = 4 + Math.floor(Math.random() * 3);
                for (let i = 0; i < 16; i += 2) {
                    if (Math.random() < tr.melChance) {
                        d += [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)];
                        d = Math.max(2, Math.min(9, d));
                        SundaSynth._phrase.push({ i, d, len: Math.random() < 0.45 ? 3 : 2 });
                    }
                }
            }
        }
        if (SundaSynth._phrase) {
            const note = SundaSynth._phrase.find((p) => p.i === s % 16);
            if (note) {
                playSuling(t, degNote(tr, note.d) + 12, 0.11, sd * note.len);
            }
        }

        // Perkusi Gong / Kendang
        if (tr.perc === "gong" && s % 16 === 0) {
            playGong(t, tr.root - 12, 0.18);
        } else if (tr.perc === "kendang_fast") {
            if (s % 8 === 0) playKendang(t, true, 0.24);
            if (s % 8 === 3 || s % 8 === 6) playKendang(t, false, 0.15);
            if (s % 16 === 0) playGong(t, tr.root - 12, 0.16);
        } else if (tr.perc === "klimaks") {
            if (s % 4 === 0) playKendang(t, true, 0.28);
            if (s % 4 === 2) playKendang(t, false, 0.18);
            if (s % 16 === 0) playGong(t, tr.root - 12, 0.24);
        }

        // Pad hangat
        if (tr.pad && s % 32 === 0) {
            playWarmPad(t, tr.root - 12 + (bar % 8 === 4 ? 3 : 0), 0.045, sd * 32);
        }

        // Kicau burung lembut di Hutan Sunda
        if (tr.birds && s % 16 === 7 && Math.random() < 0.55) {
            playForestBird(t + 0.08, 0.035);
            if (Math.random() < 0.6) {
                playForestBird(t + 0.28, 0.025);
            }
        }
    }

    function pumpAudio() {
        if (!SundaSynth._ctx || !SundaSynth._currentTrack || SundaSynth._paused) {
            return;
        }
        if (SundaSynth._ctx.state === "suspended") {
            return;
        }
        if (SundaSynth._fadingOut) {
            SundaSynth._fadeGain = Math.max(0, SundaSynth._fadeGain - SundaSynth._fadeStep);
            syncVolume();
            if (SundaSynth._fadeGain <= 0.001) {
                stopSundaTrack();
                return;
            }
        }
        const tr = TRACKS[SundaSynth._currentTrack];
        if (!tr) return;
        const sd = 60 / tr.bpm / 2;
        const now = SundaSynth._ctx.currentTime;
        if (SundaSynth._nextTime < now - 0.5) {
            SundaSynth._nextTime = now + 0.05;
        }
        while (SundaSynth._nextTime < now + 0.32) {
            if (SundaSynth._nextTime >= now - 0.05) {
                scheduleStep(tr, SundaSynth._step, SundaSynth._nextTime);
            }
            SundaSynth._nextTime += sd;
            SundaSynth._step++;
        }
    }

    function startSundaTrack(trackKey, volume) {
        if (!ensureAudioGraph()) return;
        const volNorm = Math.max(0, Math.min(1, (volume !== undefined ? volume : 85) / 100));
        SundaSynth._trackBgmVol = volNorm;
        SundaSynth._fadeGain = 1.0;
        SundaSynth._fadingOut = false;

        if (SundaSynth._currentTrack === trackKey && SundaSynth._timer) {
            syncVolume();
            return;
        }
        SundaSynth._currentTrack = trackKey;
        SundaSynth._step = 0;
        SundaSynth._phrase = null;
        SundaSynth._nextTime = SundaSynth._ctx.currentTime + 0.1;
        syncVolume();

        if (!SundaSynth._timer) {
            SundaSynth._timer = setInterval(pumpAudio, 75);
        }
        pumpAudio();
    }

    function stopSundaTrack() {
        SundaSynth._currentTrack = null;
        SundaSynth._fadingOut = false;
        SundaSynth._fadeGain = 1.0;
        if (SundaSynth._timer) {
            clearInterval(SundaSynth._timer);
            SundaSynth._timer = null;
        }
    }

    // Resume WebAudio saat interaksi pertama pengguna
    const resumeHandler = () => {
        if (SundaSynth._ctx && SundaSynth._ctx.state === "suspended") {
            SundaSynth._ctx.resume().catch(() => {});
        }
    };
    document.addEventListener("pointerdown", resumeHandler, { passive: true });
    document.addEventListener("keydown", resumeHandler, { passive: true });

    //=========================================================================
    // INTEGRASI DENGAN AudioManager RPG MAKER MZ
    //=========================================================================
    const _AudioManager_isCurrentBgm = AudioManager.isCurrentBgm;
    AudioManager.isCurrentBgm = function(bgm) {
        if (
            bgm &&
            bgm.name &&
            BGM_TRACK_MAP[bgm.name] &&
            this._currentBgm &&
            this._currentBgm.name === bgm.name &&
            SundaSynth._currentTrack === BGM_TRACK_MAP[bgm.name] &&
            !SundaSynth._fadingOut
        ) {
            return true;
        }
        return _AudioManager_isCurrentBgm.call(this, bgm);
    };

    const _AudioManager_playBgm = AudioManager.playBgm;
    AudioManager.playBgm = function(bgm, pos) {
        if (bgm && bgm.name && BGM_TRACK_MAP[bgm.name]) {
            const trackKey = BGM_TRACK_MAP[bgm.name];
            if (this.isCurrentBgm(bgm)) {
                this.updateBgmParameters(bgm);
                SundaSynth._trackBgmVol = (bgm.volume || 90) / 100;
                syncVolume();
                return;
            }
            this.stopBgm();
            this.updateCurrentBgm(bgm, pos || 0);
            startSundaTrack(trackKey, bgm.volume);
            return;
        }
        stopSundaTrack();
        _AudioManager_playBgm.call(this, bgm, pos);
    };

    const _AudioManager_updateBgmParameters = AudioManager.updateBgmParameters;
    AudioManager.updateBgmParameters = function(bgm) {
        _AudioManager_updateBgmParameters.call(this, bgm);
        if (SundaSynth._currentTrack && bgm) {
            SundaSynth._trackBgmVol = (bgm.volume || 90) / 100;
            syncVolume();
        }
    };

    const _AudioManager_stopBgm = AudioManager.stopBgm;
    AudioManager.stopBgm = function() {
        const hadSunda = Boolean(SundaSynth._currentTrack);
        stopSundaTrack();
        _AudioManager_stopBgm.call(this);
        if (hadSunda) {
            this._currentBgm = null;
        }
    };

    const _AudioManager_fadeOutBgm = AudioManager.fadeOutBgm;
    AudioManager.fadeOutBgm = function(duration) {
        if (SundaSynth._currentTrack) {
            const durSec = Math.max(0.2, Number(duration || 1));
            SundaSynth._fadingOut = true;
            SundaSynth._fadeStep = 0.075 / durSec;
            this._currentBgm = null;
        }
        _AudioManager_fadeOutBgm.call(this, duration);
    };

    const _AudioManager_stopAll = AudioManager.stopAll;
    AudioManager.stopAll = function() {
        stopSundaTrack();
        _AudioManager_stopAll.call(this);
    };

    // Sinkronkan volume bila pemain mengubah slider di Scene_Options
    const _ConfigManager_applyData = ConfigManager.applyData;
    ConfigManager.applyData = function(config) {
        _ConfigManager_applyData.call(this, config);
        syncVolume();
    };

    window.SKSundaAudio = {
        SundaSynth,
        BGM_TRACK_MAP,
        syncVolume
    };
})();
