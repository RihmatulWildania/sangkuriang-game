//=============================================================================
// SK_CinematicCutscene.js
//=============================================================================

/*:
 * @target MZ
 * @plugindesc [Sangkuriang] Plugin Cutscene & Efek Kamera Sinematik: Letterbox, Smooth Camera Pan/Zoom, dan Earthquake + Dust Burst.
 * @author Tim Pengembang Sangkuriang
 *
 * @help SK_CinematicCutscene.js
 *
 * Menyediakan Plugin Commands ringan untuk cutscene sinematik di map:
 * 1. showLetterbox       : Memunculkan bilah hitam bioskop atas-bawah secara halus.
 * 2. hideLetterbox       : Menghilangkan bilah hitam bioskop secara halus.
 * 3. cameraPanZoom       : Pan & zoom kamera halus menuju karakter, event, atau koordinat tile.
 * 4. resetCamera         : Mengembalikan zoom ke 1.0 dan fokus kamera ke pemain.
 * 5. earthquakeDustBurst : Menggabungkan screen shake, screen flash, dan burst partikel debu/asap.
 *
 * @command showLetterbox
 * @text Tampilkan Letterbox Sinematik
 * @desc Memunculkan bilah hitam bioskop di atas dan bawah layar dengan transisi halus.
 *
 * @arg height
 * @text Tinggi Bilah (px)
 * @type number
 * @min 24
 * @max 120
 * @default 62
 *
 * @arg duration
 * @text Durasi Transisi (frame)
 * @type number
 * @min 1
 * @max 120
 * @default 24
 *
 * @arg wait
 * @text Tunggu Selesai
 * @type boolean
 * @default false
 *
 * @command hideLetterbox
 * @text Sembunyikan Letterbox Sinematik
 * @desc Menghilangkan bilah hitam bioskop dengan transisi halus.
 *
 * @arg duration
 * @text Durasi Transisi (frame)
 * @type number
 * @min 1
 * @max 120
 * @default 24
 *
 * @arg wait
 * @text Tunggu Selesai
 * @type boolean
 * @default false
 *
 * @command cameraPanZoom
 * @text Smooth Camera Pan & Zoom
 * @desc Menggerakkan dan melakukan zoom kamera secara halus ke target tertentu.
 *
 * @arg targetType
 * @text Jenis Target
 * @type select
 * @option Event
 * @value event
 * @option Player
 * @value player
 * @option Koordinat Tile
 * @value coords
 * @option Tengah Map
 * @value center
 * @default player
 *
 * @arg eventId
 * @text ID Event (jika target Event)
 * @type number
 * @min 0
 * @default 1
 *
 * @arg tileX
 * @text Tile X (jika Koordinat Tile)
 * @type number
 * @min 0
 * @default 0
 *
 * @arg tileY
 * @text Tile Y (jika Koordinat Tile)
 * @type number
 * @min 0
 * @default 0
 *
 * @arg scale
 * @text Skala Zoom (1.0 - 2.2)
 * @type number
 * @decimals 2
 * @min 1.00
 * @max 2.20
 * @default 1.35
 *
 * @arg duration
 * @text Durasi (frame)
 * @type number
 * @min 1
 * @max 240
 * @default 45
 *
 * @arg wait
 * @text Tunggu Selesai
 * @type boolean
 * @default true
 *
 * @command resetCamera
 * @text Reset Kamera ke Normal
 * @desc Mengembalikan skala zoom ke 1.0 dan memusatkan kamera ke pemain secara halus.
 *
 * @arg duration
 * @text Durasi (frame)
 * @type number
 * @min 1
 * @max 180
 * @default 30
 *
 * @arg wait
 * @text Tunggu Selesai
 * @type boolean
 * @default false
 *
 * @command earthquakeDustBurst
 * @text Earthquake & Dust Burst
 * @desc Menggabungkan screen shake, screen flash, efek suara benturan, dan semburan partikel debu tebal.
 *
 * @arg shakePower
 * @text Kekuatan Getaran
 * @type number
 * @min 1
 * @max 15
 * @default 9
 *
 * @arg shakeSpeed
 * @text Kecepatan Getaran
 * @type number
 * @min 1
 * @max 10
 * @default 7
 *
 * @arg shakeDuration
 * @text Durasi Gempa (frame)
 * @type number
 * @min 10
 * @max 180
 * @default 50
 *
 * @arg flashAlpha
 * @text Opasitas Flash (0-255)
 * @type number
 * @min 0
 * @max 255
 * @default 210
 *
 * @arg flashDuration
 * @text Durasi Flash (frame)
 * @type number
 * @min 1
 * @max 90
 * @default 24
 *
 * @arg dustCount
 * @text Jumlah Partikel Debu
 * @type number
 * @min 6
 * @max 40
 * @default 34
 *
 * @arg originType
 * @text Pusat Semburan
 * @type select
 * @option Event
 * @value event
 * @option Player
 * @value player
 * @option Layar Tengah
 * @value center
 * @default center
 *
 * @arg eventId
 * @text ID Event Pusat Semburan
 * @type number
 * @min 0
 * @default 1
 *
 * @arg playSe
 * @text Putar SFX Gempa/Benturan
 * @type boolean
 * @default true
 *
 * @arg wait
 * @text Tunggu Selesai
 * @type boolean
 * @default true
 */

(() => {
    "use strict";

    const PLUGIN_NAME = "SK_CinematicCutscene";
    const DUST_POOL_SIZE = 40;
    const GOLD_TRIM = "rgba(212, 175, 55, 0.55)";

    function easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function createDustPuffBitmap() {
        const size = 96;
        const bmp = new Bitmap(size, size);
        const ctx = bmp.context;
        const r = size / 2;
        const grd = ctx.createRadialGradient(r, r, 4, r, r, r);
        grd.addColorStop(0, "rgba(224, 206, 178, 0.78)");
        grd.addColorStop(0.45, "rgba(168, 146, 120, 0.44)");
        grd.addColorStop(1, "rgba(110, 92, 74, 0)");
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, size, size);
        bmp._baseTexture.update();
        return bmp;
    }

    // State global kamera & letterbox per sesi map (direset saat pindah map)
    const camState = {
        active: false,
        timer: 0,
        duration: 1,
        startDispX: 0,
        startDispY: 0,
        targetDispX: 0,
        targetDispY: 0,
        startZoomX: 408,
        startZoomY: 312,
        targetZoomX: 408,
        targetZoomY: 312,
        startScale: 1,
        targetScale: 1,
        locked: false
    };

    const letterboxState = {
        currentH: 0,
        startH: 0,
        targetH: 0,
        timer: 0,
        duration: 1,
        animating: false
    };

    function resetCutsceneStates() {
        camState.active = false;
        camState.locked = false;
        camState.startScale = 1;
        camState.targetScale = 1;
        letterboxState.currentH = 0;
        letterboxState.startH = 0;
        letterboxState.targetH = 0;
        letterboxState.animating = false;
        if ($gameScreen) {
            $gameScreen.setZoom(Graphics.width / 2, Graphics.height / 2, 1.0);
        }
    }

    function resolveTargetTile(targetType, eventId, tileX, tileY) {
        if (!$gameMap) {
            return { tx: 0, ty: 0 };
        }
        if (targetType === "event") {
            const ev = $gameMap.event(Number(eventId || 0));
            if (ev) {
                return { tx: ev._realX, ty: ev._realY };
            }
        } else if (targetType === "coords") {
            return { tx: Number(tileX || 0), ty: Number(tileY || 0) };
        } else if (targetType === "center") {
            return {
                tx: ($gameMap.width() - 1) / 2,
                ty: ($gameMap.height() - 1) / 2
            };
        }
        if ($gamePlayer) {
            return { tx: $gamePlayer._realX, ty: $gamePlayer._realY };
        }
        return { tx: 0, ty: 0 };
    }

    function computeClampedDisplay(tx, ty) {
        const screenTilesX = Graphics.width / $gameMap.tileWidth();
        const screenTilesY = Graphics.height / $gameMap.tileHeight();
        const maxDispX = Math.max(0, $gameMap.width() - screenTilesX);
        const maxDispY = Math.max(0, $gameMap.height() - screenTilesY);
        const dx = Math.max(0, Math.min(maxDispX, tx - (screenTilesX - 1) / 2));
        const dy = Math.max(0, Math.min(maxDispY, ty - (screenTilesY - 1) / 2));
        return { dx, dy };
    }

    function startCameraPanZoom(targetType, eventId, tileX, tileY, scale, duration) {
        if (!$gameMap || !$gameScreen) return;
        const { tx, ty } = resolveTargetTile(targetType, eventId, tileX, tileY);
        const { dx, dy } = computeClampedDisplay(tx, ty);
        const clampedScale = Math.max(1.0, Math.min(2.2, Number(scale || 1.0)));

        // Titik zoom layar mengarah ke koordinat target pada posisi display akhir
        const tw = $gameMap.tileWidth();
        const th = $gameMap.tileHeight();
        const targetScreenX = Math.max(60, Math.min(Graphics.width - 60, (tx - dx + 0.5) * tw));
        const targetScreenY = Math.max(60, Math.min(Graphics.height - 60, (ty - dy + 0.5) * th));

        camState.active = true;
        camState.locked = clampedScale > 1.01 || targetType !== "player";
        camState.timer = 0;
        camState.duration = Math.max(1, Number(duration || 45));
        camState.startDispX = $gameMap.displayX();
        camState.startDispY = $gameMap.displayY();
        camState.targetDispX = dx;
        camState.targetDispY = dy;
        camState.startZoomX = $gameScreen.zoomX() || Graphics.width / 2;
        camState.startZoomY = $gameScreen.zoomY() || Graphics.height / 2;
        camState.targetZoomX = clampedScale <= 1.01 ? Graphics.width / 2 : targetScreenX;
        camState.targetZoomY = clampedScale <= 1.01 ? Graphics.height / 2 : targetScreenY;
        camState.startScale = $gameScreen.zoomScale() || 1.0;
        camState.targetScale = clampedScale;
    }

    function updateCameraAnimation() {
        if (!camState.active || !$gameMap || !$gameScreen) return;
        camState.timer++;
        const t = Math.min(1, camState.timer / camState.duration);
        const k = easeInOutCubic(t);

        const dx = camState.startDispX + (camState.targetDispX - camState.startDispX) * k;
        const dy = camState.startDispY + (camState.targetDispY - camState.startDispY) * k;
        const zx = camState.startZoomX + (camState.targetZoomX - camState.startZoomX) * k;
        const zy = camState.startZoomY + (camState.targetZoomY - camState.startZoomY) * k;
        const sc = camState.startScale + (camState.targetScale - camState.startScale) * k;

        $gameMap.setDisplayPos(dx, dy);
        $gameScreen.setZoom(zx, zy, sc);

        if (t >= 1) {
            camState.active = false;
            if (camState.targetScale <= 1.01 && camState.locked) {
                camState.locked = false;
            }
        }
    }

    // Cegah Game_Player menggeser displayPos secara tiba-tiba saat cutscene kamera aktif
    const _Game_Player_updateScroll = Game_Player.prototype.updateScroll;
    Game_Player.prototype.updateScroll = function(lastScrolledX, lastScrolledY) {
        if (camState.active || camState.locked) {
            return;
        }
        _Game_Player_updateScroll.call(this, lastScrolledX, lastScrolledY);
    };

    //=========================================================================
    // SPRITE LAYER SINEMATIK (Letterbox + Pooled Dust Burst)
    //=========================================================================
    class Sprite_SKCinematicLayer extends Sprite {
        constructor() {
            super();
            this._dustBitmap = createDustPuffBitmap();
            this._dustPool = [];
            this._createLetterboxBars();
            this._createDustPool();
        }

        _createLetterboxBars() {
            const w = Graphics.width;
            const maxBarH = 124;

            this._barTop = new Sprite(new Bitmap(w, maxBarH));
            this._barTop.bitmap.fillAll("#0A0807");
            this._barTop.bitmap.fillRect(0, maxBarH - 2, w, 2, GOLD_TRIM);
            this._barTop.y = -maxBarH;
            this._barTop.visible = false;
            this._maxBarH = maxBarH;

            this._barBot = new Sprite(new Bitmap(w, maxBarH));
            this._barBot.bitmap.fillAll("#0A0807");
            this._barBot.bitmap.fillRect(0, 0, w, 2, GOLD_TRIM);
            this._barBot.y = Graphics.height;
            this._barBot.visible = false;

            this.addChild(this._barTop);
            this.addChild(this._barBot);
        }

        _createDustPool() {
            this._dustLayer = new Sprite();
            this.addChild(this._dustLayer);
            for (let i = 0; i < DUST_POOL_SIZE; i++) {
                const sp = new Sprite(this._dustBitmap);
                sp.anchor.set(0.5, 0.5);
                sp.visible = false;
                sp._life = 0;
                sp._maxLife = 1;
                sp._vx = 0;
                sp._vy = 0;
                sp._rot = 0;
                sp._startScale = 0.5;
                sp._endScale = 1.6;
                this._dustLayer.addChild(sp);
                this._dustPool.push(sp);
            }
        }

        triggerDustBurst(originX, originY, count) {
            const total = Math.min(DUST_POOL_SIZE, Math.max(6, Number(count || 30)));
            let spawned = 0;
            for (const sp of this._dustPool) {
                if (spawned >= total) break;
                if (sp._life > 0) continue;

                const angle = Math.random() * Math.PI * 2;
                const speed = 1.2 + Math.random() * 4.4;
                sp.x = originX + (Math.random() - 0.5) * 80;
                sp.y = originY + (Math.random() - 0.5) * 44;
                sp._vx = Math.cos(angle) * speed;
                sp._vy = Math.sin(angle) * speed * 0.65 - 1.1;
                sp._rot = (Math.random() - 0.5) * 0.05;
                sp._startScale = 0.45 + Math.random() * 0.45;
                sp._endScale = 1.45 + Math.random() * 1.1;
                sp._maxLife = 40 + Math.floor(Math.random() * 32);
                sp._life = sp._maxLife;
                sp.scale.set(sp._startScale, sp._startScale);
                sp.opacity = 215;
                sp.visible = true;
                spawned++;
            }
        }

        update() {
            super.update();
            updateCameraAnimation();
            this._updateLetterbox();
            this._updateDust();
        }

        _updateLetterbox() {
            if (letterboxState.animating) {
                letterboxState.timer++;
                const t = Math.min(1, letterboxState.timer / letterboxState.duration);
                const k = easeInOutCubic(t);
                letterboxState.currentH =
                    letterboxState.startH + (letterboxState.targetH - letterboxState.startH) * k;
                if (t >= 1) {
                    letterboxState.animating = false;
                }
            }

            const h = letterboxState.currentH;
            if (h <= 0.5) {
                this._barTop.visible = false;
                this._barBot.visible = false;
                return;
            }
            this._barTop.visible = true;
            this._barBot.visible = true;
            this._barTop.y = Math.round(h - this._maxBarH);
            this._barBot.y = Math.round(Graphics.height - h);
        }

        _updateDust() {
            for (const sp of this._dustPool) {
                if (sp._life <= 0) continue;
                sp._life--;
                const progress = 1 - sp._life / sp._maxLife;
                sp.x += sp._vx;
                sp.y += sp._vy;
                sp._vx *= 0.96;
                sp._vy *= 0.96;
                sp.rotation += sp._rot;
                const sc = sp._startScale + (sp._endScale - sp._startScale) * progress;
                sp.scale.set(sc, sc);
                sp.opacity = Math.round(215 * (1 - Math.pow(progress, 1.5)));
                if (sp._life <= 0) {
                    sp.visible = false;
                }
            }
        }

        destroy() {
            for (const sp of this._dustPool) {
                sp.bitmap = null;
            }
            if (this._dustBitmap && this._dustBitmap._baseTexture) {
                this._dustBitmap.destroy();
                this._dustBitmap = null;
            }
            if (this._barTop && this._barTop.bitmap && this._barTop.bitmap._baseTexture) {
                this._barTop.bitmap.destroy();
                this._barTop.bitmap = null;
            }
            if (this._barBot && this._barBot.bitmap && this._barBot.bitmap._baseTexture) {
                this._barBot.bitmap.destroy();
                this._barBot.bitmap = null;
            }
            super.destroy();
        }
    }

    const _Scene_Map_createDisplayObjects = Scene_Map.prototype.createDisplayObjects;
    Scene_Map.prototype.createDisplayObjects = function() {
        _Scene_Map_createDisplayObjects.call(this);
        this._skCinematicLayer = new Sprite_SKCinematicLayer();
        const winIdx = this._windowLayer ? this.children.indexOf(this._windowLayer) : -1;
        if (winIdx >= 0) {
            this.addChildAt(this._skCinematicLayer, winIdx);
        } else {
            this.addChild(this._skCinematicLayer);
        }
    };

    const _Scene_Map_terminate = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function() {
        if (this._skCinematicLayer) {
            this._skCinematicLayer.destroy();
            this._skCinematicLayer = null;
        }
        _Scene_Map_terminate.call(this);
    };

    const _Game_Player_performTransfer = Game_Player.prototype.performTransfer;
    Game_Player.prototype.performTransfer = function() {
        if (this.isTransferring()) {
            resetCutsceneStates();
        }
        _Game_Player_performTransfer.call(this);
    };

    //=========================================================================
    // PLUGIN COMMANDS
    //=========================================================================
    PluginManager.registerCommand(PLUGIN_NAME, "showLetterbox", function(args) {
        const height = Math.max(24, Math.min(120, Number(args.height || 62)));
        const duration = Math.max(1, Number(args.duration || 24));
        const wait = String(args.wait || "false") === "true";

        letterboxState.startH = letterboxState.currentH;
        letterboxState.targetH = height;
        letterboxState.timer = 0;
        letterboxState.duration = duration;
        letterboxState.animating = true;

        if (wait && this && this.wait) {
            this.wait(duration);
        }
    });

    PluginManager.registerCommand(PLUGIN_NAME, "hideLetterbox", function(args) {
        const duration = Math.max(1, Number(args.duration || 24));
        const wait = String(args.wait || "false") === "true";

        letterboxState.startH = letterboxState.currentH;
        letterboxState.targetH = 0;
        letterboxState.timer = 0;
        letterboxState.duration = duration;
        letterboxState.animating = true;

        if (wait && this && this.wait) {
            this.wait(duration);
        }
    });

    PluginManager.registerCommand(PLUGIN_NAME, "cameraPanZoom", function(args) {
        const targetType = String(args.targetType || "player");
        const eventId = Number(args.eventId || 0);
        const tileX = Number(args.tileX || 0);
        const tileY = Number(args.tileY || 0);
        const scale = Number(args.scale || 1.35);
        const duration = Math.max(1, Number(args.duration || 45));
        const wait = String(args.wait || "true") === "true";

        startCameraPanZoom(targetType, eventId, tileX, tileY, scale, duration);
        if (wait && this && this.wait) {
            this.wait(duration);
        }
    });

    PluginManager.registerCommand(PLUGIN_NAME, "resetCamera", function(args) {
        const duration = Math.max(1, Number(args.duration || 30));
        const wait = String(args.wait || "false") === "true";

        startCameraPanZoom("player", 0, 0, 0, 1.0, duration);
        if (wait && this && this.wait) {
            this.wait(duration);
        }
    });

    PluginManager.registerCommand(PLUGIN_NAME, "earthquakeDustBurst", function(args) {
        const power = Math.max(1, Math.min(15, Number(args.shakePower || 9)));
        const speed = Math.max(1, Math.min(10, Number(args.shakeSpeed || 7)));
        const duration = Math.max(10, Number(args.shakeDuration || 50));
        const flashAlpha = Math.max(0, Math.min(255, Number(args.flashAlpha || 210)));
        const flashDuration = Math.max(1, Number(args.flashDuration || 24));
        const dustCount = Math.max(6, Math.min(DUST_POOL_SIZE, Number(args.dustCount || 34)));
        const originType = String(args.originType || "center");
        const eventId = Number(args.eventId || 1);
        const playSe = String(args.playSe || "true") === "true";
        const wait = String(args.wait || "true") === "true";

        if ($gameScreen) {
            $gameScreen.startShake(power, speed, duration);
            if (flashAlpha > 0) {
                $gameScreen.startFlash([255, 232, 198, flashAlpha], flashDuration);
            }
        }

        if (playSe) {
            AudioManager.playSe({ name: "Crash", volume: 90, pitch: 92, pan: 0 });
            AudioManager.playSe({ name: "Earth4", volume: 90, pitch: 95, pan: 0 });
        }

        let ox = Graphics.width / 2;
        let oy = Graphics.height / 2;
        if (originType === "event" && $gameMap) {
            const ev = $gameMap.event(eventId);
            if (ev) {
                ox = ev.screenX();
                oy = ev.screenY() - 24;
            }
        } else if (originType === "player" && $gamePlayer) {
            ox = $gamePlayer.screenX();
            oy = $gamePlayer.screenY() - 24;
        }

        const scene = SceneManager._scene;
        if (scene && scene._skCinematicLayer) {
            scene._skCinematicLayer.triggerDustBurst(ox, oy, dustCount);
        }

        if (wait && this && this.wait) {
            this.wait(duration);
        }
    });

    window.SKCinematicCutscene = {
        Sprite_SKCinematicLayer,
        resetCutsceneStates
    };
})();
