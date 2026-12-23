//=============================================================================
// SK_PerformanceOptimizer.js
//=============================================================================

/*:
 * @target MZ
 * @plugindesc [Sangkuriang] Optimasi performa laptop menengah: pembersihan cache ImageManager saat pindah map & pembatasan partikel otomatis di bawah 45 FPS.
 * @author Tim Pengembang Sangkuriang
 *
 * @help SK_PerformanceOptimizer.js
 *
 * Fitur Fase 10:
 * 1. Pembersihan Cache Bitmap (ImageManager._cache) aman saat perpindahan map
 *    dan transisi scene berat agar penggunaan RAM/VRAM tetap rendah.
 * 2. Pemantauan FPS bergulir (rolling FPS): jika FPS turun di bawah ambang
 *    (default 45 FPS), jumlah partikel atmosfer aktif di SK_AtmosphereLighting
 *    otomatis diturunkan bertahap, lalu dipulihkan perlahan saat FPS stabil >= 52.
 *
 * @param fpsThreshold
 * @text Ambang Minimum FPS
 * @type number
 * @min 20
 * @max 58
 * @default 45
 * @desc Jika FPS rata-rata turun di bawah nilai ini, partikel otomatis dibatasi.
 *
 * @param minParticleScale
 * @text Skala Minimum Partikel (0.15 - 0.80)
 * @type number
 * @decimals 2
 * @min 0.15
 * @max 0.80
 * @default 0.30
 * @desc Proporsi minimum partikel yang dipertahankan saat mode hemat FPS aktif.
 *
 * @param clearCacheOnTransfer
 * @text Bersihkan Cache saat Pindah Map
 * @type boolean
 * @default true
 * @desc Bersihkan ImageManager._cache dan EffectManager saat transfer antar map.
 */

(() => {
    "use strict";

    const PLUGIN_NAME = "SK_PerformanceOptimizer";
    const params = PluginManager.parameters(PLUGIN_NAME);
    const FPS_THRESHOLD = Math.max(20, Math.min(58, Number(params.fpsThreshold || 45)));
    const MIN_SCALE = Math.max(0.15, Math.min(0.8, Number(params.minParticleScale || 0.3)));
    const CLEAR_ON_TRANSFER = String(params.clearCacheOnTransfer || "true") === "true";

    const nowMs = () => (typeof performance !== "undefined" && performance.now ? performance.now() : Date.now());

    const state = {
        lastTickMs: nowMs(),
        frameAccum: 0,
        rollingFps: 60,
        lowWindows: 0,
        highWindows: 0,
        particleMultiplier: 1.0,
        baseParticleCounts: new WeakMap(),
        prunedCount: 0
    };

    function updateFpsMonitor() {
        state.frameAccum++;
        if (state.frameAccum < 24) {
            return;
        }
        const cur = nowMs();
        const elapsed = cur - state.lastTickMs;
        state.lastTickMs = cur;
        const frames = state.frameAccum;
        state.frameAccum = 0;

        if (elapsed <= 0) return;
        const instantFps = Math.min(120, (frames * 1000) / elapsed);
        state.rollingFps = state.rollingFps * 0.65 + instantFps * 0.35;

        if (state.rollingFps < FPS_THRESHOLD) {
            state.lowWindows++;
            state.highWindows = 0;
            if (state.lowWindows >= 2) {
                state.particleMultiplier = Math.max(MIN_SCALE, state.particleMultiplier - 0.25);
            }
        } else if (state.rollingFps >= FPS_THRESHOLD + 7) {
            state.highWindows++;
            state.lowWindows = 0;
            if (state.highWindows >= 4 && state.particleMultiplier < 1.0) {
                state.particleMultiplier = Math.min(1.0, state.particleMultiplier + 0.15);
            }
        } else {
            state.lowWindows = 0;
            state.highWindows = 0;
        }
    }

    function safePruneImageCache() {
        if (!ImageManager || !ImageManager._cache) return;
        const keys = Object.keys(ImageManager._cache);
        let cleared = 0;
        for (const url of keys) {
            const bmp = ImageManager._cache[url];
            if (bmp && typeof bmp.destroy === "function") {
                bmp.destroy();
            }
            delete ImageManager._cache[url];
            cleared++;
        }
        state.prunedCount += cleared;
        if (typeof EffectManager !== "undefined" && EffectManager && typeof EffectManager.clear === "function") {
            EffectManager.clear();
        }
    }

    // 1. Bersihkan cache bitmap aman saat transfer antar map
    const _Scene_Map_onTransfer = Scene_Map.prototype.onTransfer;
    Scene_Map.prototype.onTransfer = function() {
        _Scene_Map_onTransfer.call(this);
        if (CLEAR_ON_TRANSFER) {
            safePruneImageCache();
        }
    };

    // Bersihkan cache hanya saat berpindah scene penuh via goto (bukan pop kembali ke Scene_Map yang sedang aktif)
    const _SceneManager_goto = SceneManager.goto;
    SceneManager.goto = function(sceneClass) {
        if (
            CLEAR_ON_TRANSFER &&
            this._scene &&
            !(this._scene instanceof Scene_Boot) &&
            !(this._scene instanceof Scene_Splash) &&
            this._stack &&
            this._stack.length === 0 &&
            (sceneClass === Scene_Title || sceneClass === Scene_Map)
        ) {
            safePruneImageCache();
        }
        _SceneManager_goto.call(this, sceneClass);
    };

    // 2. Pantau FPS tiap frame di Scene_Base.update & terapkan pembatasan partikel adaptif
    const _Scene_Base_update = Scene_Base.prototype.update;
    Scene_Base.prototype.update = function() {
        updateFpsMonitor();
        _Scene_Base_update.call(this);
    };

    // Terapkan pengali partikel dinamis ke SK_AtmosphereLighting tanpa alokasi baru
    if (window.SKAtmosphereLighting && window.SKAtmosphereLighting.Sprite_SKAtmosphereLighting) {
        const AtmProto = window.SKAtmosphereLighting.Sprite_SKAtmosphereLighting.prototype;
        const _origConfigureParticles = AtmProto._configureParticles;
        AtmProto._configureParticles = function(mode, count) {
            _origConfigureParticles.call(this, mode, count);
            state.baseParticleCounts.set(this, this._activeParticleCount);
            this._applySKParticleBudget();
        };

        AtmProto._applySKParticleBudget = function() {
            const base = state.baseParticleCounts.get(this);
            if (base === undefined || !this._particlePool) return;
            const target = base > 0 ? Math.max(1, Math.round(base * state.particleMultiplier)) : 0;
            if (target !== this._activeParticleCount) {
                this._activeParticleCount = target;
                for (let i = 0; i < this._particlePool.length; i++) {
                    this._particlePool[i].visible = i < target;
                }
            }
        };

        const _origAtmUpdate = AtmProto.update;
        AtmProto.update = function() {
            if (this._applySKParticleBudget) {
                this._applySKParticleBudget();
            }
            _origAtmUpdate.call(this);
        };
    }

    // Kurangi frekuensi update wind-sway saat FPS rendah
    if (window.SKNaturalAnimation && window.SKNaturalAnimation.Sprite_SKForegroundSway) {
        const SwayProto = window.SKNaturalAnimation.Sprite_SKForegroundSway.prototype;
        const _origSwayUpdate = SwayProto.update;
        SwayProto.update = function() {
            if (state.particleMultiplier < 0.7 && Graphics.frameCount % 2 === 1) {
                return;
            }
            _origSwayUpdate.call(this);
        };
    }

    window.SKPerformanceOptimizer = {
        getMetrics() {
            return {
                rollingFps: Math.round(state.rollingFps * 10) / 10,
                fpsThreshold: FPS_THRESHOLD,
                particleMultiplier: Math.round(state.particleMultiplier * 100) / 100,
                cachedBitmaps: ImageManager && ImageManager._cache ? Object.keys(ImageManager._cache).length : 0,
                totalPrunedBitmaps: state.prunedCount
            };
        },
        pruneCacheNow: safePruneImageCache
    };
})();
