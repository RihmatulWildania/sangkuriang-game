//=============================================================================
// SK_NaturalAnimation.js
//=============================================================================

/*:
 * @target MZ
 * @plugindesc [Sangkuriang] Animasi idle bernapas (breathing), skala proporsional sprite $sk_, wind sway foreground dedaunan, & fallback aset aman.
 * @author Tim Pengembang Sangkuriang
 *
 * @help SK_NaturalAnimation.js
 *
 * Fitur Fase 3 & 4:
 * 1. Idle Breathing Animation: animasi bernapas halus pada karakter utama
 *    (Sangkuriang, Dayang Sumbi, Tumang) baik sprite bawaan maupun $sk_*.png.
 * 2. Proportional Scaling: otomatis menyesuaikan skala sprite HD $sk_ (96x96/frame)
 *    agar proporsional di atas tile 48x48 RPG Maker MZ.
 * 3. Foreground Wind Sway: layer siluet dedaunan/ranting tropis di tepi layar
 *    yang berayun lembut mengikuti angin tiap map (tanpa menghalangi area tengah).
 * 4. Map Note Tags:
 *    - <sk_foreground:type> (canopy | bamboo | mountain_boughs | night_reeds | storm_silhouette | none)
 *    - <sk_tone:r,g,b,gray> (tone awal map otomatis saat masuk map)
 * 5. Fallback Aset Aman: mencegah error Failed to load jika aset sk_ belum terisi.
 *
 * @param enableBreathing
 * @text Aktifkan Idle Breathing
 * @type boolean
 * @default true
 *
 * @param enableWindSway
 * @text Aktifkan Wind Sway Foreground
 * @type boolean
 * @default true
 *
 * @param hdSpriteScale
 * @text Skala Sprite HD (96px+)
 * @type number
 * @decimals 2
 * @min 0.50
 * @max 1.20
 * @default 0.78
 * @desc Skala tampilan untuk sprite $sk_ beresolusi tinggi (288x384 / 96px per frame).
 */

(() => {
    "use strict";

    const PLUGIN_NAME = "SK_NaturalAnimation";
    const params = PluginManager.parameters(PLUGIN_NAME);
    const ENABLE_BREATHING = String(params.enableBreathing || "true") === "true";
    const ENABLE_WIND_SWAY = String(params.enableWindSway || "true") === "true";
    const HD_SPRITE_SCALE = Math.max(0.5, Math.min(1.2, Number(params.hdSpriteScale || 0.78)));

    // Peta fallback aman jika file sk_* belum ada di folder
    const ASSET_FALLBACKS = {
        characters: {
            "$sk_sangkuriang_muda": "Actor1",
            "$sk_sangkuriang_dewasa": "Actor1",
            "$sk_dayang_sumbi": "People1",
            "$sk_tumang": "Nature"
        },
        faces: {
            "sk_face_sangkuriang": "Actor1",
            "sk_face_sangkuriang_muda": "Actor1",
            "sk_face_dayang_sumbi": "People1",
            "sk_face_tumang": "Nature"
        },
        pictures: {
            "sk_bust_sangkuriang": "Actor1_1",
            "sk_bust_sangkuriang_luka": "Actor1_1",
            "sk_bust_dayang_sumbi": "People1_6",
            "sk_bust_tumang": "Nature_1",
            "sk_cutscene_dayang": "People1_6",
            "sk_medal_award": "sk_icon_bintang"
        },
        parallaxes: {
            "sk_parallax_map001": "Mountains1",
            "sk_parallax_map002": "Forest",
            "sk_parallax_map003": "Mountains2",
            "sk_parallax_map004": "StarlitSky",
            "sk_parallax_map005": "Mountains1"
        }
    };

    const FOREGROUND_BY_MAP = {
        1: "mountain_boughs",
        2: "canopy",
        3: "bamboo",
        4: "night_reeds",
        5: "storm_silhouette"
    };

    //=========================================================================
    // 1. FALLBACK LOADER AMAN UNTUK ASET sk_*
    //=========================================================================
    function installSafeFallback(loaderName, folder, table) {
        const orig = ImageManager[loaderName];
        if (typeof orig !== "function") return;
        ImageManager[loaderName] = function(filename) {
            const bmp = orig.call(this, filename);
            const fb = table[filename];
            if (bmp && fb && !bmp._skFallbackBound) {
                bmp._skFallbackBound = true;
                bmp.addLoadListener(() => {});
                const origOnError = bmp._onError ? bmp._onError.bind(bmp) : null;
                bmp._onError = function() {
                    const fbUrl = ImageManager._encodeUrl
                        ? ImageManager._encodeUrl("img/" + folder + "/" + fb + ".png")
                        : "img/" + folder + "/" + encodeURIComponent(fb) + ".png";
                    if (this._url !== fbUrl) {
                        this._loadingState = "none";
                        this._url = fbUrl;
                        this._startLoading();
                        return;
                    }
                    if (origOnError) origOnError();
                };
            }
            return bmp;
        };
    }

    installSafeFallback("loadCharacter", "characters", ASSET_FALLBACKS.characters);
    installSafeFallback("loadFace", "faces", ASSET_FALLBACKS.faces);
    installSafeFallback("loadPicture", "pictures", ASSET_FALLBACKS.pictures);
    installSafeFallback("loadParallax", "parallaxes", ASSET_FALLBACKS.parallaxes);

    //=========================================================================
    // 2. TRANSISI SPRITE SANGKURIANG MUDA (LVL 1-2) <-> DEWASA (LVL 3-5)
    //=========================================================================
    const _Scene_Map_onMapLoaded = Scene_Map.prototype.onMapLoaded;
    Scene_Map.prototype.onMapLoaded = function() {
        if ($gameMap && $gameParty && $gameActors) {
            const leader = $gameParty.leader();
            if (leader && leader.actorId() === 1) {
                const cur = leader.characterName();
                if (cur === "$sk_sangkuriang_muda" || cur === "$sk_sangkuriang_dewasa") {
                    const target = $gameMap.mapId() >= 3 ? "$sk_sangkuriang_dewasa" : "$sk_sangkuriang_muda";
                    const targetFace = $gameMap.mapId() >= 3 ? "sk_face_sangkuriang" : "sk_face_sangkuriang_muda";
                    if (cur !== target) {
                        leader.setCharacterImage(target, 0);
                        leader.setFaceImage(targetFace, 0);
                        $gamePlayer.refresh();
                    }
                }
            }
        }
        _Scene_Map_onMapLoaded.call(this);
        this._applySKMapToneFromNote();
    };

    Scene_Map.prototype._applySKMapToneFromNote = function() {
        if (!$dataMap || !$gameScreen || !$dataMap.note) return;
        const m = $dataMap.note.match(/<sk_tone:\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(\d+)\s*>/i);
        if (m) {
            const tone = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
            $gameScreen.startTone(tone, 1);
        }
    };

    //=========================================================================
    // 3. ANIMASI IDLE BREATHING & SKALA PROPORSIONAL KARAKTER
    //=========================================================================
    function isMainCharacterSprite(character) {
        if (!character) return false;
        if (character === $gamePlayer) return true;
        const cname = character.characterName ? character.characterName() : "";
        if (/^\$sk_(sangkuriang|dayang_sumbi|tumang)/i.test(cname)) {
            return true;
        }
        if (character instanceof Game_Event) {
            const evData = character.event();
            const ename = evData ? evData.name : "";
            if (/sangkuriang|dayang_sumbi|tumang/i.test(ename)) {
                return true;
            }
        }
        return false;
    }

    const _Sprite_Character_initMembers = Sprite_Character.prototype.initMembers;
    Sprite_Character.prototype.initMembers = function() {
        _Sprite_Character_initMembers.call(this);
        this._skBreathBlend = 1.0;
        this._skPhase = Math.random() * Math.PI * 2;
    };

    const _Sprite_Character_update = Sprite_Character.prototype.update;
    Sprite_Character.prototype.update = function() {
        _Sprite_Character_update.call(this);
        this._updateSKNaturalMotion();
    };

    Sprite_Character.prototype._getSKBaseScale = function() {
        const cname = this._character ? this._character.characterName() : "";
        if (cname && cname.startsWith("$sk_") && this.patternHeight() >= 80) {
            return HD_SPRITE_SCALE;
        }
        return 1.0;
    };

    Sprite_Character.prototype._updateSKNaturalMotion = function() {
        const baseScale = this._getSKBaseScale();
        if (!ENABLE_BREATHING || !this._character || !isMainCharacterSprite(this._character)) {
            if (this.scale.x !== baseScale || this.scale.y !== baseScale) {
                this.scale.set(baseScale, baseScale);
            }
            return;
        }

        const moving = this._character.isMoving() || this._character.isJumping();
        const targetBlend = moving ? 0.0 : 1.0;
        this._skBreathBlend += (targetBlend - this._skBreathBlend) * 0.14;

        const t = Graphics.frameCount * 0.055 + this._skPhase;
        const breath = Math.sin(t) * this._skBreathBlend;
        const sx = baseScale * (1.0 - breath * 0.012);
        const sy = baseScale * (1.0 + breath * 0.026);
        this.scale.set(sx, sy);
    };

    //=========================================================================
    // 4. LAYER FOREGROUND WIND SWAY (DEDAUNAN & RANTING BERAYUN LEMBUT)
    //=========================================================================
    function drawTropicalCluster(ctx, cx, cy, count, radiusX, radiusY, fillColor, highlightColor) {
        for (let i = 0; i < count; i++) {
            const ang = (i / count) * Math.PI * 2;
            const ox = cx + Math.cos(ang) * radiusX * 0.65;
            const oy = cy + Math.sin(ang) * radiusY * 0.55;
            ctx.save();
            ctx.translate(ox, oy);
            ctx.rotate(ang * 0.5);
            ctx.beginPath();
            ctx.moveTo(-radiusX * 0.45, 0);
            ctx.quadraticCurveTo(0, -radiusY * 0.48, radiusX * 0.45, 0);
            ctx.quadraticCurveTo(0, radiusY * 0.48, -radiusX * 0.45, 0);
            ctx.closePath();
            ctx.fillStyle = i % 2 === 0 ? fillColor : highlightColor;
            ctx.fill();
            ctx.restore();
        }
    }

    function createForegroundBoughBitmap(style, side) {
        const w = 240;
        const h = 190;
        const bmp = new Bitmap(w, h);
        const ctx = bmp.context;

        let leafDark = "rgba(18, 36, 22, 0.72)";
        let leafLight = "rgba(38, 74, 46, 0.56)";
        if (style === "bamboo") {
            leafDark = "rgba(38, 36, 20, 0.65)";
            leafLight = "rgba(92, 74, 34, 0.48)";
        } else if (style === "night_reeds") {
            leafDark = "rgba(12, 22, 36, 0.72)";
            leafLight = "rgba(28, 52, 78, 0.52)";
        } else if (style === "storm_silhouette") {
            leafDark = "rgba(14, 16, 22, 0.76)";
            leafLight = "rgba(34, 38, 48, 0.54)";
        } else if (style === "mountain_boughs") {
            leafDark = "rgba(22, 34, 28, 0.66)";
            leafLight = "rgba(58, 76, 52, 0.44)";
        }

        ctx.save();
        if (side === "right") {
            ctx.translate(w, 0);
            ctx.scale(-1, 1);
        }

        // Batang ranting dari sudut atas
        ctx.strokeStyle = leafDark;
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-8, -6);
        ctx.quadraticCurveTo(72, 26, 168, 68);
        ctx.moveTo(28, 12);
        ctx.quadraticCurveTo(54, 62, 108, 114);
        ctx.stroke();

        drawTropicalCluster(ctx, 52, 28, 7, 46, 24, leafDark, leafLight);
        drawTropicalCluster(ctx, 116, 52, 6, 42, 22, leafDark, leafLight);
        drawTropicalCluster(ctx, 168, 68, 5, 34, 18, leafDark, leafLight);
        drawTropicalCluster(ctx, 88, 96, 5, 36, 20, leafDark, leafLight);

        ctx.restore();
        bmp._baseTexture.update();
        return bmp;
    }

    function createBottomReedBitmap(style) {
        const w = 220;
        const h = 96;
        const bmp = new Bitmap(w, h);
        const ctx = bmp.context;

        const col =
            style === "night_reeds"
                ? "rgba(14, 24, 40, 0.78)"
                : style === "storm_silhouette"
                ? "rgba(16, 18, 24, 0.78)"
                : "rgba(18, 34, 22, 0.68)";

        ctx.fillStyle = col;
        for (let i = 0; i < 9; i++) {
            const bx = 12 + i * 22;
            const bladeH = 42 + ((i * 19) % 44);
            const lean = ((i % 3) - 1) * 14;
            ctx.beginPath();
            ctx.moveTo(bx - 5, h + 4);
            ctx.quadraticCurveTo(bx + lean * 0.5, h - bladeH * 0.6, bx + lean, h - bladeH);
            ctx.quadraticCurveTo(bx + 7 + lean * 0.5, h - bladeH * 0.5, bx + 5, h + 4);
            ctx.closePath();
            ctx.fill();
        }
        bmp._baseTexture.update();
        return bmp;
    }

    class Sprite_SKForegroundSway extends Sprite {
        constructor() {
            super();
            this._mapId = -1;
            this._style = "none";
            this._windSpeed = 0.022;
            this._windAmp = 0.045;
            this._bitmaps = [];
            this._boughs = [];
            this._reeds = [];
        }

        _clearSprites() {
            for (const sp of this._boughs) this.removeChild(sp);
            for (const sp of this._reeds) this.removeChild(sp);
            this._boughs = [];
            this._reeds = [];
            for (const bmp of this._bitmaps) {
                if (bmp && bmp._baseTexture) {
                    bmp.destroy();
                }
            }
            this._bitmaps = [];
        }

        _resolveStyle(mapId) {
            if ($dataMap && $dataMap.note) {
                const m = $dataMap.note.match(/<sk_foreground:\s*([a-z0-9_]+)\s*>/i);
                if (m) return m[1].toLowerCase();
            }
            return FOREGROUND_BY_MAP[mapId] || "none";
        }

        _setupForMap(mapId) {
            this._mapId = mapId;
            this._clearSprites();
            this._style = this._resolveStyle(mapId);

            if (!ENABLE_WIND_SWAY || this._style === "none") {
                return;
            }

            this._windSpeed = mapId === 5 ? 0.055 : mapId === 4 ? 0.018 : 0.026;
            this._windAmp = mapId === 5 ? 0.085 : 0.045;

            const leftBmp = createForegroundBoughBitmap(this._style, "left");
            const rightBmp = createForegroundBoughBitmap(this._style, "right");
            const reedBmp = createBottomReedBitmap(this._style);
            this._bitmaps.push(leftBmp, rightBmp, reedBmp);

            const bLeft = new Sprite(leftBmp);
            bLeft.anchor.set(0, 0);
            bLeft.x = -12;
            bLeft.y = -10;
            bLeft.opacity = 215;
            bLeft._phase = 0;

            const bRight = new Sprite(rightBmp);
            bRight.anchor.set(1, 0);
            bRight.x = Graphics.width + 12;
            bRight.y = -10;
            bRight.opacity = 215;
            bRight._phase = 1.6;

            this.addChild(bLeft);
            this.addChild(bRight);
            this._boughs.push(bLeft, bRight);

            const rLeft = new Sprite(reedBmp);
            rLeft.anchor.set(0.5, 1);
            rLeft.x = 100;
            rLeft.y = Graphics.height + 6;
            rLeft.opacity = 185;
            rLeft._phase = 0.8;

            const rRight = new Sprite(reedBmp);
            rRight.anchor.set(0.5, 1);
            rRight.x = Graphics.width - 100;
            rRight.y = Graphics.height + 6;
            rRight.scale.x = -1;
            rRight.opacity = 185;
            rRight._phase = 2.4;

            this.addChild(rLeft);
            this.addChild(rRight);
            this._reeds.push(rLeft, rRight);
        }

        update() {
            super.update();
            if (!ENABLE_WIND_SWAY || !$gameMap) {
                this.visible = false;
                return;
            }
            const mapId = $gameMap.mapId();
            if (mapId !== this._mapId) {
                this._setupForMap(mapId);
            }
            this.visible = this._style !== "none";
            if (!this.visible) return;

            const t = Graphics.frameCount * this._windSpeed;
            for (const sp of this._boughs) {
                const sway = Math.sin(t + sp._phase) + Math.sin(t * 1.7 + sp._phase) * 0.35;
                sp.rotation = sway * this._windAmp * 0.55;
                sp.skew.x = sway * this._windAmp * 0.35;
            }
            for (const sp of this._reeds) {
                const sway = Math.sin(t * 1.15 + sp._phase) + Math.cos(t * 0.7 + sp._phase) * 0.25;
                sp.skew.x = sway * this._windAmp * 1.15;
            }
        }

        destroy() {
            this._clearSprites();
            super.destroy();
        }
    }

    const _Scene_Map_createDisplayObjects = Scene_Map.prototype.createDisplayObjects;
    Scene_Map.prototype.createDisplayObjects = function() {
        _Scene_Map_createDisplayObjects.call(this);
        this._skForegroundSway = new Sprite_SKForegroundSway();
        // Letakkan tepat di atas pencahayaan map & di bawah cinematics/windowLayer
        const targetIdx = this._skCinematicLayer
            ? this.children.indexOf(this._skCinematicLayer)
            : this._windowLayer
            ? this.children.indexOf(this._windowLayer)
            : -1;
        if (targetIdx >= 0) {
            this.addChildAt(this._skForegroundSway, targetIdx);
        } else {
            this.addChild(this._skForegroundSway);
        }
    };

    const _Scene_Map_terminate = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function() {
        if (this._skForegroundSway) {
            this._skForegroundSway.destroy();
            this._skForegroundSway = null;
        }
        _Scene_Map_terminate.call(this);
    };

    window.SKNaturalAnimation = {
        ASSET_FALLBACKS,
        Sprite_SKForegroundSway
    };
})();
