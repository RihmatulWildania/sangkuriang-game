//=============================================================================
// SK_AtmosphereLighting.js
//=============================================================================

/*:
 * @target MZ
 * @plugindesc [Sangkuriang] Sistem pencahayaan sinematik, kabut, sinar matahari, obor, dan partikel berbasis pooling per Map ID.
 * @author Tim Pengembang Sangkuriang
 *
 * @help SK_AtmosphereLighting.js
 *
 * Mengatur pencahayaan, kabut, volumetric light, obor hangat, dan partikel
 * atmosfer otomatis berdasarkan Map ID:
 * - Map001 (Prolog)               : Pagi hangat, kabut pegunungan lambat, volumetric light
 * - Map002 (Hutan Sunda)          : Sinar menembus kanopi, dedaunan jatuh perlahan, kabut tipis
 * - Map003 (Pertemuan Dayang Sumbi): Golden hour sore keemasan & bayangan lembut
 * - Map004 (Tepi Sungai Malam)    : Cahaya bulan biru, kabut malam, kunang-kunang, pendar obor
 * - Map005 (Gunung Tangkuban)     : Langit mendung dramatis, kabut tebal, partikel badai/angin
 *
 * Dioptimalkan untuk laptop menengah:
 * - Menggunakan object pooling partikel (tanpa alokasi Sprite/Bitmap tiap frame)
 * - Membersihkan bitmap dinamis saat berganti map dan saat Scene_Map terminate
 *
 * @param enableLighting
 * @text Aktifkan Pencahayaan Map
 * @type boolean
 * @default true
 * @desc Aktifkan tint suasana, volumetric light, bayangan lembut, bulan, dan obor.
 *
 * @param enableParticles
 * @text Aktifkan Partikel Atmosfer
 * @type boolean
 * @default true
 * @desc Aktifkan dedaunan, kunang-kunang, serbuk cahaya, dan partikel badai.
 *
 * @param particleDensity
 * @text Kepadatan Partikel (0.3 - 1.5)
 * @type number
 * @decimals 2
 * @min 0.30
 * @max 1.50
 * @default 1.00
 * @desc Pengali jumlah partikel aktif (turunkan ke 0.5 untuk laptop hemat daya).
 */

(() => {
    "use strict";

    // Pengaman global: cegah TypeError jika plugin lain memanggil $gameScreen.startTone
    if (typeof Game_Screen !== "undefined" && typeof Game_Screen.prototype.startTone !== "function") {
        Game_Screen.prototype.startTone = function(tone, duration) {
            if (typeof this.startTint === "function") {
                this.startTint(tone, duration);
            }
        };
    }

    const PLUGIN_NAME = "SK_AtmosphereLighting";
    const params = PluginManager.parameters(PLUGIN_NAME);
    const ENABLE_LIGHTING = String(params.enableLighting || "true") === "true";
    const ENABLE_PARTICLES = String(params.enableParticles || "true") === "true";
    const DENSITY = Math.max(0.3, Math.min(1.5, Number(params.particleDensity || 1.0)));

    const POOL_SIZE = 28;
    const ADD_BLEND = typeof PIXI !== "undefined" && PIXI.BLEND_MODES ? PIXI.BLEND_MODES.ADD : 1;

    // Konfigurasi atmosfer seragam per Map ID (data-driven)
    const MAP_PRESETS = {
        1: {
            name: "Prolog Pagi",
            tintTop: "rgba(255, 220, 160, 0.18)",
            tintBottom: "rgba(216, 156, 56, 0.08)",
            mistOpacity: 54,
            mistSpeedX: 0.16,
            mistSpeedY: 0.02,
            mistTint: 0xFFF2D6,
            mist2Opacity: 28,
            mist2SpeedX: -0.09,
            rays: { color: "rgba(255, 232, 174, 0.24)", opacity: 115, shift: 0.08 },
            shadowOpacity: 0,
            moonOpacity: 0,
            torches: [],
            particleMode: "mote",
            particleCount: 14,
            vignetteOpacity: 145
        },
        2: {
            name: "Hutan Sunda",
            tintTop: "rgba(24, 58, 36, 0.18)",
            tintBottom: "rgba(18, 38, 22, 0.12)",
            mistOpacity: 36,
            mistSpeedX: 0.24,
            mistSpeedY: 0.01,
            mistTint: 0xDCF0DA,
            mist2Opacity: 0,
            mist2SpeedX: 0,
            rays: { color: "rgba(248, 226, 152, 0.22)", opacity: 130, shift: 0.16 },
            shadowOpacity: 36,
            moonOpacity: 0,
            torches: [],
            particleMode: "leaf",
            particleCount: 16,
            vignetteOpacity: 185
        },
        3: {
            name: "Golden Hour Parahyangan",
            tintTop: "rgba(232, 142, 54, 0.25)",
            tintBottom: "rgba(68, 30, 20, 0.20)",
            mistOpacity: 22,
            mistSpeedX: 0.14,
            mistSpeedY: 0,
            mistTint: 0xFFD8A4,
            mist2Opacity: 0,
            mist2SpeedX: 0,
            rays: { color: "rgba(255, 190, 96, 0.24)", opacity: 100, shift: 0.26 },
            shadowOpacity: 105,
            moonOpacity: 0,
            torches: [],
            particleMode: "mote",
            particleCount: 12,
            vignetteOpacity: 195
        },
        4: {
            name: "Malam Tepi Sungai",
            tintTop: "rgba(12, 24, 52, 0.44)",
            tintBottom: "rgba(18, 34, 62, 0.36)",
            mistOpacity: 50,
            mistSpeedX: 0.22,
            mistSpeedY: 0.03,
            mistTint: 0x8CB6E0,
            mist2Opacity: 24,
            mist2SpeedX: -0.12,
            rays: null,
            shadowOpacity: 40,
            moonOpacity: 115,
            torches: [
                { tx: 12, ty: 7 },
                { tx: 8, ty: 13 },
                { tx: 16, ty: 13 }
            ],
            particleMode: "firefly",
            particleCount: 22,
            vignetteOpacity: 225
        },
        5: {
            name: "Badai Tangkuban Perahu",
            tintTop: "rgba(22, 26, 36, 0.42)",
            tintBottom: "rgba(44, 34, 38, 0.34)",
            mistOpacity: 112,
            mistSpeedX: 0.92,
            mistSpeedY: 0.08,
            mistTint: 0xB8C4D4,
            mist2Opacity: 72,
            mist2SpeedX: -0.52,
            rays: null,
            shadowOpacity: 70,
            moonOpacity: 0,
            torches: [],
            particleMode: "storm",
            particleCount: 26,
            vignetteOpacity: 235
        }
    };

    function createRadialBitmap(size, stops) {
        const bmp = new Bitmap(size, size);
        const ctx = bmp.context;
        const r = size / 2;
        const grd = ctx.createRadialGradient(r, r, 1, r, r, r);
        for (const [offset, color] of stops) {
            grd.addColorStop(offset, color);
        }
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, size, size);
        bmp._baseTexture.update();
        return bmp;
    }

    function createLeafBitmap() {
        const bmp = new Bitmap(16, 16);
        const ctx = bmp.context;
        ctx.save();
        ctx.translate(8, 8);
        ctx.rotate(-0.45);
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.quadraticCurveTo(0, -5, 6, 0);
        ctx.quadraticCurveTo(0, 5, -6, 0);
        ctx.closePath();
        ctx.fillStyle = "#7BA852";
        ctx.fill();
        ctx.strokeStyle = "#486B2E";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
        bmp._baseTexture.update();
        return bmp;
    }

    function createStormStreakBitmap() {
        const bmp = new Bitmap(30, 4);
        const ctx = bmp.context;
        const grd = ctx.createLinearGradient(0, 0, 30, 0);
        grd.addColorStop(0, "rgba(216, 228, 244, 0)");
        grd.addColorStop(0.5, "rgba(226, 236, 250, 0.65)");
        grd.addColorStop(1, "rgba(216, 228, 244, 0)");
        ctx.fillStyle = grd;
        ctx.fillRect(0, 1, 30, 2);
        bmp._baseTexture.update();
        return bmp;
    }

    class Sprite_SKAtmosphereLighting extends Sprite {
        constructor() {
            super();
            this._mapId = -1;
            this._preset = null;
            this._dawnApplied = false;
            this._activeParticleCount = 0;
            this._particlePool = [];
            this._torchSprites = [];
            this._sharedBitmaps = {};
            this._dynamicBitmaps = [];

            this._initSharedBitmaps();
            this._initLayers();
            this._initParticlePool();
        }

        _initSharedBitmaps() {
            this._sharedBitmaps.mote = createRadialBitmap(14, [
                [0, "rgba(255, 244, 206, 0.95)"],
                [0.45, "rgba(232, 184, 84, 0.45)"],
                [1, "rgba(232, 184, 84, 0)"]
            ]);
            this._sharedBitmaps.firefly = createRadialBitmap(18, [
                [0, "rgba(244, 255, 178, 1)"],
                [0.35, "rgba(212, 240, 96, 0.65)"],
                [1, "rgba(180, 220, 60, 0)"]
            ]);
            this._sharedBitmaps.leaf = createLeafBitmap();
            this._sharedBitmaps.storm = createStormStreakBitmap();
            this._sharedBitmaps.torch = createRadialBitmap(192, [
                [0, "rgba(255, 198, 112, 0.55)"],
                [0.4, "rgba(232, 120, 44, 0.25)"],
                [1, "rgba(200, 80, 24, 0)"]
            ]);
        }

        _initLayers() {
            const w = Graphics.width;
            const h = Graphics.height;

            // 1. Tint suasana map
            this._tintSprite = new Sprite();
            this.addChild(this._tintSprite);

            // 2. Bayangan lembut & cahaya bulan
            this._shadowSprite = new Sprite();
            this.addChild(this._shadowSprite);

            this._moonSprite = new Sprite();
            this._moonSprite.blendMode = ADD_BLEND;
            this.addChild(this._moonSprite);

            // 3. Volumetric sun rays (additive)
            this._raySprite = new Sprite();
            this._raySprite.blendMode = ADD_BLEND;
            this.addChild(this._raySprite);

            // 4. Kabut parallax 2 lapis
            const mistBmp = ImageManager.loadParallax("sk_mist");
            this._mistSprite2 = new TilingSprite(mistBmp);
            this._mistSprite2.move(0, 0, w, h);
            this._mistSprite2.origin.x = 320;
            this._mistSprite2.opacity = 0;
            this.addChild(this._mistSprite2);

            this._mistSprite = new TilingSprite(mistBmp);
            this._mistSprite.move(0, 0, w, h);
            this._mistSprite.opacity = 0;
            this.addChild(this._mistSprite);

            // 5. Layer obor (Map004)
            this._torchLayer = new Sprite();
            this.addChild(this._torchLayer);
            for (let i = 0; i < 4; i++) {
                const ts = new Sprite(this._sharedBitmaps.torch);
                ts.anchor.set(0.5, 0.5);
                ts.blendMode = ADD_BLEND;
                ts.visible = false;
                ts._tx = 0;
                ts._ty = 0;
                ts._phase = i * 1.7;
                this._torchLayer.addChild(ts);
                this._torchSprites.push(ts);
            }

            // 6. Layer partikel pooled
            this._particleLayer = new Sprite();
            this.addChild(this._particleLayer);

            // 7. Vignette tepi & denyut urgensi merah Level 4
            this._vignetteSprite = new Sprite(this._createVignetteBitmap(w, h, "rgba(12, 8, 6, 0.52)", 0.30));
            this.addChild(this._vignetteSprite);

            this._urgencySprite = new Sprite(this._createVignetteBitmap(w, h, "rgba(185, 56, 44, 0.58)", 0.28));
            this._urgencySprite.opacity = 0;
            this.addChild(this._urgencySprite);
        }

        _createVignetteBitmap(w, h, edgeColor, innerRatio) {
            const bmp = new Bitmap(w, h);
            const ctx = bmp.context;
            const grd = ctx.createRadialGradient(w / 2, h / 2, h * innerRatio, w / 2, h / 2, w * 0.68);
            grd.addColorStop(0, "rgba(0, 0, 0, 0)");
            grd.addColorStop(1, edgeColor);
            ctx.fillStyle = grd;
            ctx.fillRect(0, 0, w, h);
            bmp._baseTexture.update();
            return bmp;
        }

        _initParticlePool() {
            for (let i = 0; i < POOL_SIZE; i++) {
                const sp = new Sprite(this._sharedBitmaps.mote);
                sp.anchor.set(0.5, 0.5);
                sp.visible = false;
                sp._vx = 0;
                sp._vy = 0;
                sp._phase = (i * 0.63) % (Math.PI * 2);
                sp._rotSpeed = 0;
                sp._baseScale = 1;
                this._particleLayer.addChild(sp);
                this._particlePool.push(sp);
            }
        }

        _clearDynamicBitmaps() {
            for (const bmp of this._dynamicBitmaps) {
                if (bmp && bmp._baseTexture && typeof bmp.destroy === "function") {
                    bmp.destroy();
                }
            }
            this._dynamicBitmaps = [];
            this._tintSprite.bitmap = null;
            this._shadowSprite.bitmap = null;
            this._moonSprite.bitmap = null;
            this._raySprite.bitmap = null;
        }

        _trackBitmap(bmp) {
            this._dynamicBitmaps.push(bmp);
            return bmp;
        }

        _buildTintBitmap(preset) {
            const w = Graphics.width;
            const h = Graphics.height;
            const bmp = this._trackBitmap(new Bitmap(w, h));
            const ctx = bmp.context;
            const grd = ctx.createLinearGradient(0, 0, 0, h);
            grd.addColorStop(0, preset.tintTop);
            grd.addColorStop(1, preset.tintBottom);
            ctx.fillStyle = grd;
            ctx.fillRect(0, 0, w, h);
            bmp._baseTexture.update();
            return bmp;
        }

        _buildRayBitmap(raysCfg) {
            const w = Graphics.width;
            const h = Graphics.height;
            const bmp = this._trackBitmap(new Bitmap(w, h));
            const ctx = bmp.context;
            const origins = [0.16, 0.44, 0.72];
            for (let i = 0; i < origins.length; i++) {
                const x0 = w * origins[i];
                const topW = 48 + i * 16;
                const botW = 140 + i * 32;
                const shiftX = w * (raysCfg.shift || 0.14);
                const grd = ctx.createLinearGradient(x0, 0, x0 + shiftX, h * 0.85);
                grd.addColorStop(0, raysCfg.color);
                grd.addColorStop(0.65, raysCfg.color.replace(/[\d.]+\)$/, "0.08)"));
                grd.addColorStop(1, "rgba(255, 220, 140, 0)");
                ctx.fillStyle = grd;
                ctx.beginPath();
                ctx.moveTo(x0 - topW / 2, 0);
                ctx.lineTo(x0 + topW / 2, 0);
                ctx.lineTo(x0 + shiftX + botW / 2, h * 0.88);
                ctx.lineTo(x0 + shiftX - botW / 2, h * 0.88);
                ctx.closePath();
                ctx.fill();
            }
            bmp._baseTexture.update();
            return bmp;
        }

        _buildSoftShadowBitmap() {
            const w = Graphics.width;
            const h = Graphics.height;
            const bmp = this._trackBitmap(new Bitmap(w, h));
            const ctx = bmp.context;
            const grd = ctx.createLinearGradient(0, h * 0.45, 0, h);
            grd.addColorStop(0, "rgba(18, 10, 6, 0)");
            grd.addColorStop(1, "rgba(18, 10, 6, 0.45)");
            ctx.fillStyle = grd;
            ctx.fillRect(0, 0, w, h);
            bmp._baseTexture.update();
            return bmp;
        }

        _buildMoonBitmap() {
            const w = Graphics.width;
            const h = Graphics.height;
            const bmp = this._trackBitmap(new Bitmap(w, h));
            const ctx = bmp.context;
            const grd = ctx.createRadialGradient(w * 0.82, h * 0.12, 20, w * 0.82, h * 0.12, w * 0.65);
            grd.addColorStop(0, "rgba(165, 210, 255, 0.34)");
            grd.addColorStop(0.5, "rgba(110, 165, 230, 0.14)");
            grd.addColorStop(1, "rgba(60, 110, 180, 0)");
            ctx.fillStyle = grd;
            ctx.fillRect(0, 0, w, h);
            bmp._baseTexture.update();
            return bmp;
        }

        _configureParticles(mode, count) {
            const target = ENABLE_PARTICLES ? Math.min(POOL_SIZE, Math.round(count * DENSITY)) : 0;
            this._activeParticleCount = target;
            const w = Graphics.width;
            const h = Graphics.height;
            const bmp = this._sharedBitmaps[mode] || this._sharedBitmaps.mote;

            for (let i = 0; i < POOL_SIZE; i++) {
                const sp = this._particlePool[i];
                if (i >= target) {
                    sp.visible = false;
                    continue;
                }
                sp.bitmap = bmp;
                sp.visible = true;
                sp.x = Math.random() * w;
                sp.y = Math.random() * h;
                sp.rotation = 0;
                sp.blendMode = mode === "firefly" || mode === "mote" ? ADD_BLEND : 0;

                if (mode === "leaf") {
                    sp._vx = 0.35 + Math.random() * 0.45;
                    sp._vy = 0.45 + Math.random() * 0.55;
                    sp._rotSpeed = (Math.random() - 0.5) * 0.04;
                    sp._baseScale = 0.75 + Math.random() * 0.45;
                    sp.scale.set(sp._baseScale, sp._baseScale);
                    sp.opacity = 185;
                } else if (mode === "firefly") {
                    sp._vx = (Math.random() - 0.5) * 0.45;
                    sp._vy = (Math.random() - 0.5) * 0.35;
                    sp._rotSpeed = 0;
                    sp._baseScale = 0.7 + Math.random() * 0.6;
                    sp.scale.set(sp._baseScale, sp._baseScale);
                    sp.opacity = 160;
                } else if (mode === "storm") {
                    sp._vx = 6.5 + Math.random() * 3.5;
                    sp._vy = 2.6 + Math.random() * 1.4;
                    sp._rotSpeed = 0;
                    sp.rotation = 0.38;
                    sp._baseScale = 0.8 + Math.random() * 0.6;
                    sp.scale.set(sp._baseScale, 1);
                    sp.opacity = 140;
                } else {
                    // mote (prolog pagi / golden hour)
                    sp._vx = (Math.random() - 0.5) * 0.28;
                    sp._vy = -0.14 - Math.random() * 0.22;
                    sp._rotSpeed = 0;
                    sp._baseScale = 0.65 + Math.random() * 0.55;
                    sp.scale.set(sp._baseScale, sp._baseScale);
                    sp.opacity = 135;
                }
            }
        }

        _setupForMap(mapId) {
            this._mapId = mapId;
            this._dawnApplied = false;
            this._clearDynamicBitmaps();

            const preset = MAP_PRESETS[mapId] || null;
            this._preset = preset;

            if (!preset) {
                this._mistSprite.opacity = 0;
                this._mistSprite2.opacity = 0;
                this._vignetteSprite.opacity = 0;
                this._activeParticleCount = 0;
                for (const sp of this._particlePool) sp.visible = false;
                for (const ts of this._torchSprites) ts.visible = false;
                return;
            }

            if (ENABLE_LIGHTING) {
                this._tintSprite.bitmap = this._buildTintBitmap(preset);
                if (preset.rays) {
                    this._raySprite.bitmap = this._buildRayBitmap(preset.rays);
                    this._raySprite.opacity = preset.rays.opacity;
                }
                if (preset.shadowOpacity > 0) {
                    this._shadowSprite.bitmap = this._buildSoftShadowBitmap();
                    this._shadowSprite.opacity = preset.shadowOpacity;
                }
                if (preset.moonOpacity > 0) {
                    this._moonSprite.bitmap = this._buildMoonBitmap();
                    this._moonSprite.opacity = preset.moonOpacity;
                }
                this._vignetteSprite.opacity = preset.vignetteOpacity;
            } else {
                this._vignetteSprite.opacity = 0;
            }

            this._mistSprite.opacity = preset.mistOpacity;
            this._mistSprite.tint = preset.mistTint || 0xFFFFFF;
            this._mistSprite2.opacity = preset.mist2Opacity || 0;
            this._mistSprite2.tint = preset.mistTint || 0xFFFFFF;

            // Obor Map004
            const torches = preset.torches || [];
            for (let i = 0; i < this._torchSprites.length; i++) {
                const ts = this._torchSprites[i];
                if (ENABLE_LIGHTING && i < torches.length) {
                    ts.visible = true;
                    ts._tx = torches[i].tx;
                    ts._ty = torches[i].ty;
                } else {
                    ts.visible = false;
                }
            }

            this._configureParticles(preset.particleMode, preset.particleCount);
        }

        update() {
            super.update();
            if (!$gameMap) {
                this.visible = false;
                return;
            }
            this.visible = true;
            const mapId = $gameMap.mapId();
            if (mapId !== this._mapId) {
                this._setupForMap(mapId);
            }

            const preset = this._preset;
            if (!preset) {
                return;
            }

            const t = Graphics.frameCount;

            // Kabut bergerak
            if (this._mistSprite.opacity > 0) {
                this._mistSprite.origin.x += preset.mistSpeedX;
                this._mistSprite.origin.y += preset.mistSpeedY;
            }
            if (this._mistSprite2.opacity > 0) {
                this._mistSprite2.origin.x += preset.mist2SpeedX;
            }

            // Denyut halus volumetric sun rays
            if (ENABLE_LIGHTING && preset.rays && this._raySprite.bitmap) {
                this._raySprite.opacity = Math.round(
                    preset.rays.opacity + Math.sin(t * 0.025) * 18
                );
            }

            // Posisi & kedipan obor Map004 mengikuti kamera map
            if (ENABLE_LIGHTING && preset.torches && preset.torches.length > 0) {
                const tw = $gameMap.tileWidth();
                const th = $gameMap.tileHeight();
                for (const ts of this._torchSprites) {
                    if (!ts.visible) continue;
                    ts.x = Math.round(($gameMap.adjustX(ts._tx) + 0.5) * tw);
                    ts.y = Math.round(($gameMap.adjustY(ts._ty) + 0.5) * th);
                    const flicker = 0.92 + Math.sin(t * 0.14 + ts._phase) * 0.08 + Math.sin(t * 0.31 + ts._phase) * 0.04;
                    ts.scale.set(flicker, flicker);
                    ts.opacity = Math.round(185 + Math.sin(t * 0.19 + ts._phase) * 35);
                }
            }

            // Update partikel pooled
            if (ENABLE_PARTICLES && this._activeParticleCount > 0) {
                this._updateParticles(preset.particleMode, t);
            }

            // Status timer & fajar Map004 (kompatibel dengan Sangkuriang_Core / Level4Build)
            this._updateLevel4Status(mapId, t);
        }

        _updateParticles(mode, t) {
            const w = Graphics.width;
            const h = Graphics.height;
            for (let i = 0; i < this._activeParticleCount; i++) {
                const sp = this._particlePool[i];
                if (mode === "leaf") {
                    sp.x += sp._vx + Math.sin(t * 0.03 + sp._phase) * 0.35;
                    sp.y += sp._vy;
                    sp.rotation += sp._rotSpeed;
                } else if (mode === "firefly") {
                    sp.x += sp._vx + Math.sin(t * 0.025 + sp._phase) * 0.25;
                    sp.y += sp._vy + Math.cos(t * 0.03 + sp._phase) * 0.22;
                    sp.opacity = Math.round(95 + Math.sin(t * 0.08 + sp._phase) * 115);
                } else if (mode === "storm") {
                    sp.x += sp._vx;
                    sp.y += sp._vy;
                } else {
                    sp.x += sp._vx + Math.sin(t * 0.02 + sp._phase) * 0.15;
                    sp.y += sp._vy;
                    sp.opacity = Math.round(80 + Math.sin(t * 0.045 + sp._phase) * 65);
                }

                if (sp.y > h + 14) sp.y = -12;
                else if (sp.y < -14) sp.y = h + 12;
                if (sp.x > w + 18) sp.x = -14;
                else if (sp.x < -18) sp.x = w + 14;
            }
        }

        _updateLevel4Status(mapId, t) {
            const Core = window.SangkuriangCore;
            if (!Core || mapId !== Core.MAPS.LEVEL4_RIVER_NIGHT || !$gameSwitches || !$gameTimer) {
                this._urgencySprite.opacity = 0;
                return;
            }
            const dawnFailed = $gameSwitches.value(Core.SWITCHES.L4_DAWN_FAILED);
            const timerActive = $gameSwitches.value(Core.SWITCHES.L4_TIMER_ACTIVE);
            const sec = $gameTimer.seconds();
            if (dawnFailed) {
                this._urgencySprite.opacity = 0;
                if (!this._dawnApplied && ENABLE_LIGHTING) {
                    this._dawnApplied = true;
                    this._clearDynamicBitmaps();
                    const bmp = this._trackBitmap(new Bitmap(Graphics.width, Graphics.height));
                    bmp.fillRect(0, 0, Graphics.width, Graphics.height, "rgba(216, 140, 64, 0.26)");
                    this._tintSprite.bitmap = bmp;
                }
            } else if (timerActive && sec > 0 && sec < 30) {
                const pulse = (Math.sin(t * 0.16) + 1) * 0.5;
                this._urgencySprite.opacity = Math.round(80 + pulse * 135);
            } else {
                this._urgencySprite.opacity = 0;
            }
        }

        destroy() {
            this._clearDynamicBitmaps();
            if (this._mistSprite) this._mistSprite.bitmap = null;
            if (this._mistSprite2) this._mistSprite2.bitmap = null;
            for (const sp of this._particlePool) sp.bitmap = null;
            for (const ts of this._torchSprites) ts.bitmap = null;
            for (const key of Object.keys(this._sharedBitmaps)) {
                const bmp = this._sharedBitmaps[key];
                if (bmp && bmp._baseTexture && typeof bmp.destroy === "function") {
                    bmp.destroy();
                }
            }
            this._sharedBitmaps = {};
            if (this._vignetteSprite && this._vignetteSprite.bitmap && this._vignetteSprite.bitmap._baseTexture) {
                this._vignetteSprite.bitmap.destroy();
                this._vignetteSprite.bitmap = null;
            }
            if (this._urgencySprite && this._urgencySprite.bitmap && this._urgencySprite.bitmap._baseTexture) {
                this._urgencySprite.bitmap.destroy();
                this._urgencySprite.bitmap = null;
            }
            super.destroy();
        }
    }

    // Sisipkan di bawah WindowLayer agar pencahayaan mempengaruhi map tanpa menutupi dialog/HUD
    const _Scene_Map_createDisplayObjects = Scene_Map.prototype.createDisplayObjects;
    Scene_Map.prototype.createDisplayObjects = function() {
        _Scene_Map_createDisplayObjects.call(this);

        // Nonaktifkan layer atmosfer bawaan Sangkuriang_Core agar tidak dobel render
        if (this._skAtmosphere) {
            this._skAtmosphere.visible = false;
            this._skAtmosphere.update = () => {};
        }

        this._skLightingOverlay = new Sprite_SKAtmosphereLighting();
        const winIdx = this._windowLayer ? this.children.indexOf(this._windowLayer) : -1;
        if (winIdx >= 0) {
            this.addChildAt(this._skLightingOverlay, winIdx);
        } else {
            this.addChild(this._skLightingOverlay);
        }
    };

    const _Scene_Map_terminate = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function() {
        if (this._skLightingOverlay) {
            this._skLightingOverlay.destroy();
            this._skLightingOverlay = null;
        }
        _Scene_Map_terminate.call(this);
    };

    window.SKAtmosphereLighting = {
        MAP_PRESETS,
        Sprite_SKAtmosphereLighting
    };
})();