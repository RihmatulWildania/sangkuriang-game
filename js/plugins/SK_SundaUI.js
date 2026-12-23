//=============================================================================
// SK_SundaUI.js
//=============================================================================

/*:
 * @target MZ
 * @plugindesc [Sangkuriang] Perombakan UI Budaya Sunda: panel kayu gelap semi-transparan, bingkai emas #D4AF37, ornamen sudut batik prosedural, HUD Quest Tracker, & transisi halus.
 * @author Tim Pengembang Sangkuriang
 *
 * @help SK_SundaUI.js
 *
 * Memperbarui tampilan antarmuka game secara prosedural (Canvas/Bitmap) agar
 * selaras dengan gaya Cinematic Semi-Realistic 2D Fantasy Nusantara:
 * - Main Menu (Scene_Title, Window_TitleCommand, Modal Panduan/Tentang)
 * - Jendela Dialog & Pilihan (Window_Message, Window_NameBox, Window_ChoiceList)
 * - Seluruh Jendela Standar MZ (Window_Base)
 * - HUD / Quest Tracker interaktif di Map (klik/sentuh atau tombol Q untuk lipat)
 * - Panel Kuis & Puzzle (SangkuriangCore.drawSundaPanel, drawRoundedRect, Button)
 *
 * Tetap responsif penuh untuk mouse, keyboard, dan layar sentuh.
 *
 * @param enableQuestTracker
 * @text Aktifkan HUD Quest Tracker
 * @type boolean
 * @default true
 * @desc Tampilkan panel pelacak misi aktif di pojok kanan atas map.
 *
 * @param enableWindowTransitions
 * @text Aktifkan Transisi Buka-Tutup Halus
 * @type boolean
 * @default true
 * @desc Aktifkan animasi buka-tutup halus pada jendela dialog, modal, dan menu.
 *
 * @param goldFrameColor
 * @text Warna Bingkai Emas
 * @type string
 * @default #D4AF37
 * @desc Warna hex utama bingkai emas hangat (default #D4AF37).
 */

(() => {
    "use strict";

    const PLUGIN_NAME = "SK_SundaUI";
    const params = PluginManager.parameters(PLUGIN_NAME);
    const ENABLE_QUEST_TRACKER = String(params.enableQuestTracker || "true") === "true";
    const ENABLE_TRANSITIONS = String(params.enableWindowTransitions || "true") === "true";
    const GOLD_HEX = String(params.goldFrameColor || "#D4AF37");

    const UI_COLORS = {
        woodTop: "rgba(22, 15, 10, 0.90)",
        woodBot: "rgba(42, 27, 17, 0.92)",
        woodSelectedTop: "rgba(32, 64, 42, 0.94)",
        woodSelectedBot: "rgba(22, 46, 30, 0.95)",
        gold: GOLD_HEX,
        goldLight: "#F2D27A",
        goldSoft: "rgba(212, 175, 55, 0.36)",
        lontar: "#F5E9D3",
        creamMuted: "#D4C2A0",
        shadow: "rgba(8, 5, 3, 0.48)"
    };

    // Daftarkan tombol Q untuk toggle Quest Tracker tanpa mengganggu kontrol utama
    if (!Input.keyMapper[81]) {
        Input.keyMapper[81] = "skQuestToggle";
    }

    function isLightFill(fill) {
        if (!fill || typeof fill !== "string") return false;
        const f = fill.toLowerCase().trim();
        return (
            f === "#eadbc0" ||
            f === "#fff6e3" ||
            f === "#fff6da" ||
            f.startsWith("rgba(216, 246") ||
            f.startsWith("rgba(255, 224")
        );
    }

    function isSemanticBorder(border) {
        if (!border || typeof border !== "string") return false;
        const b = border.toLowerCase().trim();
        return (
            b === "#2d8a4e" ||
            b === "#6be08e" ||
            b === "#c0392b" ||
            b === "#ff6b5b" ||
            b === "#ff9b8e"
        );
    }

    /**
     * Menggambar ornamen sudut motif batik Sunda (Kawung + sulur Mega Mendung) secara prosedural.
     */
    function drawBatikCorner(ctx, cx, cy, sx, sy, size, color, accentColor) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(sx, sy);

        // Siku bingkai terukir
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(2, size);
        ctx.lineTo(2, 2);
        ctx.lineTo(size, 2);
        ctx.stroke();

        // Sulur lengkung Mega Mendung di tepi horizontal & vertikal
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(8, 6);
        ctx.bezierCurveTo(13, 3, 17, 9, 22, 5);
        ctx.moveTo(6, 8);
        ctx.bezierCurveTo(3, 13, 9, 17, 5, 22);
        ctx.stroke();

        // Kelopak Batik Kawung mini di sudut
        const kx = 9;
        const ky = 9;
        const r = 3.2;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        for (let a = 45; a < 360; a += 90) {
            const rad = (a * Math.PI) / 180;
            ctx.beginPath();
            ctx.ellipse(
                kx + Math.cos(rad) * 2.4,
                ky + Math.sin(rad) * 2.4,
                r,
                r * 0.56,
                rad,
                0,
                Math.PI * 2
            );
            ctx.stroke();
        }

        // Titik mutiara tengah
        ctx.fillStyle = UI_COLORS.lontar;
        ctx.beginPath();
        ctx.arc(kx, ky, 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    /**
     * Menggambar panel kayu gelap semi-transparan, bingkai emas #D4AF37,
     * garis serat kayu halus, dan 4 sudut ornamen batik Sunda.
     */
    function drawSundaFrame(bitmap, x, y, width, height, options = {}) {
        if (!bitmap || width <= 4 || height <= 4) return;
        const ctx = bitmap.context;
        const cut = Math.min(options.cut !== undefined ? options.cut : 10, width / 4, height / 4);
        const borderColor = options.border || UI_COLORS.gold;
        const accentColor = options.accent || UI_COLORS.goldLight;
        const lineWidth = options.lineWidth || 2;
        const lightMode = isLightFill(options.fill);

        ctx.save();

        // Bayangan lembut luar
        if (options.shadow !== false) {
            ctx.fillStyle = UI_COLORS.shadow;
            ctx.beginPath();
            ctx.moveTo(x + cut + 3, y + 4);
            ctx.lineTo(x + width - cut + 3, y + 4);
            ctx.lineTo(x + width + 3, y + cut + 4);
            ctx.lineTo(x + width + 3, y + height - cut + 4);
            ctx.lineTo(x + width - cut + 3, y + height + 4);
            ctx.lineTo(x + cut + 3, y + height + 4);
            ctx.lineTo(x + 3, y + height - cut + 4);
            ctx.lineTo(x + 3, y + cut + 4);
            ctx.closePath();
            ctx.fill();
        }

        // Bentuk badan panel bersudut serong (beveled)
        ctx.beginPath();
        ctx.moveTo(x + cut, y);
        ctx.lineTo(x + width - cut, y);
        ctx.lineTo(x + width, y + cut);
        ctx.lineTo(x + width, y + height - cut);
        ctx.lineTo(x + width - cut, y + height);
        ctx.lineTo(x + cut, y + height);
        ctx.lineTo(x, y + height - cut);
        ctx.lineTo(x, y + cut);
        ctx.closePath();

        if (options.fill && (lightMode || options.preserveFill)) {
            ctx.fillStyle = options.fill;
        } else {
            const grad = ctx.createLinearGradient(x, y, x, y + height);
            grad.addColorStop(0, options.fillTop || UI_COLORS.woodTop);
            grad.addColorStop(1, options.fillBottom || UI_COLORS.woodBot);
            ctx.fillStyle = grad;
        }
        ctx.fill();

        // Serat kayu halus di dalam klip badan
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = lightMode ? "rgba(74, 45, 27, 0.045)" : "rgba(234, 219, 192, 0.038)";
        ctx.lineWidth = 1;
        for (let gy = y + 9; gy < y + height; gy += 12) {
            ctx.beginPath();
            ctx.moveTo(x, gy);
            ctx.lineTo(x + width, gy);
            ctx.stroke();
        }
        // Kilau tepi atas halus
        if (!lightMode) {
            ctx.fillStyle = "rgba(242, 210, 122, 0.055)";
            ctx.fillRect(x, y, width, Math.min(18, height * 0.25));
        }
        ctx.restore();

        // Garis bingkai emas luar
        ctx.lineWidth = lineWidth;
        ctx.strokeStyle = borderColor;
        ctx.stroke();

        // Garis bingkai dalam tipis
        if (width > 24 && height > 24) {
            const inset = 4;
            const icut = Math.max(2, cut - 3);
            ctx.beginPath();
            ctx.moveTo(x + inset + icut, y + inset);
            ctx.lineTo(x + width - inset - icut, y + inset);
            ctx.lineTo(x + width - inset, y + inset + icut);
            ctx.lineTo(x + width - inset, y + height - inset - icut);
            ctx.lineTo(x + width - inset - icut, y + height - inset);
            ctx.lineTo(x + inset + icut, y + height - inset);
            ctx.lineTo(x + inset, y + height - inset - icut);
            ctx.lineTo(x + inset, y + inset + icut);
            ctx.closePath();
            ctx.lineWidth = 1;
            ctx.strokeStyle = lightMode ? "rgba(140, 75, 43, 0.35)" : UI_COLORS.goldSoft;
            ctx.stroke();
        }

        // Ornamen batik Sunda di 4 sudut panel
        if (options.ornaments !== false && width >= 64 && height >= 42) {
            const ornSize = Math.min(20, Math.floor(Math.min(width, height) * 0.26));
            const ornColor = lightMode ? "#8C4B2B" : borderColor;
            const ornAccent = lightMode ? "#B88428" : accentColor;
            drawBatikCorner(ctx, x + 5, y + 5, 1, 1, ornSize, ornColor, ornAccent);
            drawBatikCorner(ctx, x + width - 5, y + 5, -1, 1, ornSize, ornColor, ornAccent);
            drawBatikCorner(ctx, x + 5, y + height - 5, 1, -1, ornSize, ornColor, ornAccent);
            drawBatikCorner(ctx, x + width - 5, y + height - 5, -1, -1, ornSize, ornColor, ornAccent);
        }

        ctx.restore();
        bitmap._baseTexture.update();
    }

    //=========================================================================
    // 1. INTEGRASI HELPER SANGKURIANG_CORE (Panel Kuis, Puzzle, HUD, Tombol)
    //=========================================================================
    const Core = window.SangkuriangCore;
    if (Core) {
        const _origDrawRoundedRect = Core.drawRoundedRect;
        Core.drawSundaPanel = function(bitmap, x, y, width, height, options = {}) {
            const border = isSemanticBorder(options.border) ? options.border : UI_COLORS.gold;
            const merged = Object.assign({}, options, {
                border,
                accent: options.accent || UI_COLORS.goldLight,
                preserveFill: Boolean(options.fill && (isLightFill(options.fill) || options.fill.includes("68, 18, 16") || options.fill.includes("110, 44, 22")))
            });
            drawSundaFrame(bitmap, x, y, width, height, merged);
        };

        Core.drawRoundedRect = function(bitmap, x, y, width, height, radius, fillStyle, strokeStyle, lineWidth = 2) {
            // Upgrade panel UI besar (kartu kuis, modal, tray, footer) ke bingkai Sunda berornamen
            if (width >= 100 && height >= 42) {
                const border = isSemanticBorder(strokeStyle) ? strokeStyle : UI_COLORS.gold;
                const preserve = Boolean(fillStyle && (isLightFill(fillStyle) || fillStyle.includes("34, 82") || fillStyle.includes("32, 92") || fillStyle.includes("112, 34") || fillStyle.includes("78, 54")));
                drawSundaFrame(bitmap, x, y, width, height, {
                    fill: fillStyle,
                    preserveFill: preserve,
                    border,
                    lineWidth,
                    cut: Math.min(10, radius || 8),
                    shadow: false
                });
                return;
            }
            _origDrawRoundedRect.call(this, bitmap, x, y, width, height, radius, fillStyle, strokeStyle, lineWidth);
        };

        if (Core.Button && Core.Button.prototype) {
            Core.Button.prototype.refresh = function() {
                const bmp = this.bitmap;
                const w = this._btnWidth;
                const h = this._btnHeight;
                const opt = this._options;
                bmp.clear();

                let fillTop = "rgba(44, 27, 17, 0.94)";
                let fillBot = "rgba(24, 15, 10, 0.96)";
                let border = UI_COLORS.gold;
                let textCol = UI_COLORS.lontar;

                if (!this._enabled) {
                    fillTop = "rgba(38, 30, 24, 0.72)";
                    fillBot = "rgba(26, 20, 16, 0.72)";
                    border = "#6E5A44";
                    textCol = "#9E8E78";
                } else if (opt.variant === "primary") {
                    fillTop = this._focused ? "rgba(42, 86, 56, 0.96)" : "rgba(30, 62, 40, 0.94)";
                    fillBot = "rgba(18, 38, 25, 0.96)";
                    border = this._focused ? UI_COLORS.goldLight : UI_COLORS.gold;
                    textCol = this._focused ? "#FFF4D0" : UI_COLORS.lontar;
                } else if (opt.variant === "accent") {
                    fillTop = this._focused ? "rgba(116, 66, 28, 0.96)" : "rgba(86, 46, 22, 0.94)";
                    fillBot = "rgba(48, 25, 13, 0.96)";
                    border = this._focused ? UI_COLORS.goldLight : UI_COLORS.gold;
                    textCol = "#FFF2CF";
                } else if (this._focused) {
                    fillTop = "rgba(68, 42, 24, 0.96)";
                    fillBot = "rgba(34, 21, 13, 0.96)";
                    border = UI_COLORS.goldLight;
                    textCol = "#FFF2CF";
                }

                drawSundaFrame(bmp, 3, 3, w - 6, h - 6, {
                    fillTop,
                    fillBottom: fillBot,
                    border,
                    accent: UI_COLORS.goldLight,
                    cut: 9,
                    lineWidth: this._focused ? 2.4 : 1.6,
                    ornaments: h >= 40,
                    shadow: false
                });

                bmp.fontFace = $gameSystem ? $gameSystem.mainFontFace() : "rmmz-mainfont";
                bmp.fontSize = opt.fontSize || 20;
                bmp.outlineColor = "rgba(12, 8, 5, 0.92)";
                bmp.outlineWidth = 3;
                bmp.textColor = textCol;
                bmp.drawText(this._label, 10, 3, w - 20, h - 6, "center");
            };
        }
    }

    //=========================================================================
    // 2. OVERHAUL WINDOW STANDAR, DIALOG, NAMEBOX, CHOICE & MODAL
    //=========================================================================
    const _Window_Base_initialize = Window_Base.prototype.initialize;
    Window_Base.prototype.initialize = function(rect) {
        _Window_Base_initialize.call(this, rect);
        this._skLastW = 0;
        this._skLastH = 0;
        this._skLastBgType = -1;
        this._skFrameSprite = new Sprite();
        // Sisipkan di container window tepat di bawah _clientArea (di atas _backSprite/_frameSprite)
        if (this._container) {
            const clientIdx = this._clientArea ? this._container.children.indexOf(this._clientArea) : -1;
            if (clientIdx >= 0) {
                this._container.addChildAt(this._skFrameSprite, clientIdx);
            } else {
                this._container.addChildAt(this._skFrameSprite, Math.min(2, this._container.children.length));
            }
        }
        this._refreshSKFrame();
    };

    const _Window_Base_refreshBack = Window_Base.prototype._refreshBack;
    Window_Base.prototype._refreshBack = function() {
        _Window_Base_refreshBack.call(this);
        if (this._backSprite && this._skFrameSprite) {
            this._backSprite.visible = false;
        }
    };

    const _Window_Base_refreshFrame = Window_Base.prototype._refreshFrame;
    Window_Base.prototype._refreshFrame = function() {
        _Window_Base_refreshFrame.call(this);
        if (this._frameSprite && this._skFrameSprite) {
            this._frameSprite.visible = false;
        }
    };

    Window_Base.prototype._refreshSKFrame = function() {
        if (!this._skFrameSprite) return;
        const bgType = this._backgroundType !== undefined ? this._backgroundType : 0;
        if (bgType === 2 || this.width <= 0 || this.height <= 0) {
            this._skFrameSprite.visible = false;
            if (this._backSprite) this._backSprite.visible = false;
            if (this._frameSprite) this._frameSprite.visible = false;
            return;
        }

        if (this._backSprite) this._backSprite.visible = false;
        if (this._frameSprite) this._frameSprite.visible = false;
        this._skFrameSprite.visible = true;

        if (
            this._skLastW === this.width &&
            this._skLastH === this.height &&
            this._skLastBgType === bgType &&
            this._skFrameSprite.bitmap
        ) {
            return;
        }
        this._skLastW = this.width;
        this._skLastH = this.height;
        this._skLastBgType = bgType;

        if (this._skFrameSprite.bitmap && this._skFrameSprite.bitmap._baseTexture) {
            this._skFrameSprite.bitmap.destroy();
        }
        const bmp = new Bitmap(this.width, this.height);
        const dimMode = bgType === 1;
        drawSundaFrame(bmp, 2, 2, this.width - 4, this.height - 4, {
            fillTop: dimMode ? "rgba(18, 12, 8, 0.72)" : UI_COLORS.woodTop,
            fillBottom: dimMode ? "rgba(28, 18, 12, 0.76)" : UI_COLORS.woodBot,
            border: UI_COLORS.gold,
            accent: UI_COLORS.goldLight,
            cut: 10,
            lineWidth: 2,
            ornaments: !dimMode,
            shadow: false
        });
        this._skFrameSprite.bitmap = bmp;
    };

    const _Window_Base_setBackgroundType = Window_Base.prototype.setBackgroundType;
    Window_Base.prototype.setBackgroundType = function(type) {
        _Window_Base_setBackgroundType.call(this, type);
        this._refreshSKFrame();
    };

    const _Window_Base_move = Window_Base.prototype.move;
    Window_Base.prototype.move = function(x, y, width, height) {
        _Window_Base_move.call(this, x, y, width, height);
        this._refreshSKFrame();
    };

    const _Window_Base_destroy = Window_Base.prototype.destroy;
    Window_Base.prototype.destroy = function(options) {
        if (this._skFrameSprite && this._skFrameSprite.bitmap && this._skFrameSprite.bitmap._baseTexture) {
            this._skFrameSprite.bitmap.destroy();
            this._skFrameSprite.bitmap = null;
        }
        _Window_Base_destroy.call(this, options);
    };

    // Transisi buka-tutup jendela halus (easeOutQuad pada alpha & skala tanpa mengganggu logika open/close MZ)
    if (ENABLE_TRANSITIONS) {
        const _Window_Base_update = Window_Base.prototype.update;
        Window_Base.prototype.update = function() {
            _Window_Base_update.call(this);
            if (this._container && (this._opening || this._closing || this.openness < 255)) {
                const t = Math.max(0, Math.min(1, this.openness / 255));
                const ease = 1 - Math.pow(1 - t, 2);
                this.alpha = ease;
            } else if (this.openness >= 255 && this.alpha !== 1) {
                this.alpha = 1;
            }
        };
    }

    // Warna teks & kursor pilihan bergaya emas Sunda
    const _Window_Base_resetTextColor = Window_Base.prototype.resetTextColor;
    Window_Base.prototype.resetTextColor = function() {
        _Window_Base_resetTextColor.call(this);
        this.changeTextColor(UI_COLORS.lontar);
    };

    const _Window_Selectable_drawItemBackground = Window_Selectable.prototype.drawItemBackground;
    Window_Selectable.prototype.drawItemBackground = function(index) {
        if (this instanceof Window_TitleCommand) {
            return;
        }
        _Window_Selectable_drawItemBackground.call(this, index);
        if (this.index() === index && this.active) {
            const rect = this.itemRect(index);
            const ctx = this.contentsBack.context;
            ctx.save();
            ctx.fillStyle = "rgba(212, 175, 55, 0.14)";
            ctx.fillRect(rect.x + 2, rect.y + 2, rect.width - 4, rect.height - 4);
            ctx.strokeStyle = UI_COLORS.gold;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(rect.x + 2.5, rect.y + 2.5, rect.width - 5, rect.height - 5);
            ctx.restore();
            this.contentsBack._baseTexture.update();
        }
    };

    const _Window_Selectable_select = Window_Selectable.prototype.select;
    Window_Selectable.prototype.select = function(index) {
        const prev = this.index();
        _Window_Selectable_select.call(this, index);
        if (prev !== this.index() && this.contentsBack && !(this instanceof Window_TitleCommand)) {
            this.contentsBack.clear();
            const max = this.maxItems ? this.maxItems() : 0;
            for (let i = 0; i < max; i++) {
                this.drawItemBackground(i);
            }
        }
    };

    // Perhalus Window_NameBox (papan nama pembicara dialog)
    const _Window_NameBox_refresh = Window_NameBox.prototype.refresh;
    Window_NameBox.prototype.refresh = function() {
        _Window_NameBox_refresh.call(this);
        this._refreshSKFrame();
    };

    const _Window_NameBox_resetFontSettings = Window_NameBox.prototype.resetFontSettings;
    Window_NameBox.prototype.resetFontSettings = function() {
        _Window_NameBox_resetFontSettings.call(this);
        this.changeTextColor(UI_COLORS.goldLight);
    };

    //=========================================================================
    // 3. OVERHAUL MAIN MENU (Scene_Title & Window_TitleCommand)
    //=========================================================================
    const _Scene_Title_createCommandWindow = Scene_Title.prototype.createCommandWindow;
    Scene_Title.prototype.createCommandWindow = function() {
        _Scene_Title_createCommandWindow.call(this);

        // Panel bingkai utama pembungkus 4 tombol menu di Scene_Title
        if (this._commandWindow) {
            const r = this.commandWindowRect();
            const pad = 16;
            const frameSprite = new Sprite(new Bitmap(r.width + pad * 2, r.height + pad * 2));
            drawSundaFrame(frameSprite.bitmap, 2, 2, frameSprite.bitmap.width - 4, frameSprite.bitmap.height - 4, {
                fillTop: "rgba(20, 14, 10, 0.84)",
                fillBottom: "rgba(34, 22, 14, 0.88)",
                border: UI_COLORS.gold,
                accent: UI_COLORS.goldLight,
                cut: 12,
                lineWidth: 2.2
            });
            frameSprite.x = r.x - pad;
            frameSprite.y = r.y - pad;
            this._skMenuFrame = frameSprite;

            const winLayerIdx = this._windowLayer ? this.children.indexOf(this._windowLayer) : -1;
            if (winLayerIdx >= 0) {
                this.addChildAt(frameSprite, winLayerIdx);
            } else {
                this.addChild(frameSprite);
            }

            if (ENABLE_TRANSITIONS) {
                this._commandWindow.openness = 0;
                this._commandWindow.open();
            }
        }
    };

    const _Scene_Title_update = Scene_Title.prototype.update;
    Scene_Title.prototype.update = function() {
        _Scene_Title_update.call(this);
        if (this._skMenuFrame && this._commandWindow) {
            this._skMenuFrame.alpha = this._commandWindow.alpha;
            this._skMenuFrame.visible = this._commandWindow.visible;
        }
    };

    const _Scene_Title_terminate = Scene_Title.prototype.terminate;
    Scene_Title.prototype.terminate = function() {
        if (this._skMenuFrame && this._skMenuFrame.bitmap && this._skMenuFrame.bitmap._baseTexture) {
            this._skMenuFrame.bitmap.destroy();
            this._skMenuFrame.bitmap = null;
        }
        _Scene_Title_terminate.call(this);
    };

    Window_TitleCommand.prototype.drawItemBackground = function(index) {
        const rect = this.itemRect(index);
        const isSelected = this.index() === index;
        drawSundaFrame(this.contentsBack, rect.x + 6, rect.y + 3, rect.width - 12, rect.height - 6, {
            fillTop: isSelected ? UI_COLORS.woodSelectedTop : "rgba(32, 21, 14, 0.90)",
            fillBottom: isSelected ? UI_COLORS.woodSelectedBot : "rgba(19, 13, 9, 0.92)",
            border: isSelected ? UI_COLORS.goldLight : UI_COLORS.gold,
            accent: UI_COLORS.goldLight,
            cut: 9,
            lineWidth: isSelected ? 2.2 : 1.5,
            ornaments: false,
            shadow: false
        });
    };

    //=========================================================================
    // 4. HUD QUEST TRACKER INTERAKTIF (Pojok Kanan Atas Map)
    //=========================================================================
    class Sprite_SKQuestTracker extends Sprite {
        constructor() {
            super(new Bitmap(256, 108));
            this.x = Graphics.width - 256 - 14;
            this.y = 14;
            this._collapsed = false;
            this._lastStateKey = "";
            this._animProgress = 1; // 1 = terbuka, 0 = terlipat
            this.visible = false;
            this.refresh();
        }

        _getQuestInfo() {
            if (!$gameMap || !$gameSwitches || !$gameVariables || !Core) {
                return null;
            }
            const mapId = $gameMap.mapId();
            const SW = Core.SWITCHES;
            const V = Core.VARS;

            if (mapId === Core.MAPS.BOOTSTRAP) {
                return null;
            }
            if (mapId === Core.MAPS.LEVEL1_FOREST) {
                const clues = $gameVariables.value(V.L1_CLUE_COUNT);
                const puzzleDone = $gameSwitches.value(SW.L1_PUZZLE_DONE);
                return {
                    tag: "BABAK I • RIMBA SUNDA",
                    title: puzzleDone ? "Menuju Parahyangan" : "Temukan Jejak Masa Lalu",
                    detail: puzzleDone
                        ? "Melangkah ke pertemuan dengan Dayang Sumbi."
                        : `Kumpulkan 5 petunjuk berkilau di hutan (${clues}/5).`,
                    progress: Math.min(1, clues / 5)
                };
            }
            if (mapId === Core.MAPS.LEVEL3_MEETING) {
                const dlgDone = $gameSwitches.value(SW.L3_DIALOG_DONE);
                return {
                    tag: "BABAK III • PARAHYANGAN",
                    title: "Pertemuan Tak Terduga",
                    detail: dlgDone
                        ? "Bukti identitas telah terungkap."
                        : "Temui Dayang Sumbi & buktikan identitas.",
                    progress: dlgDone ? 1 : 0.4
                };
            }
            if (mapId === Core.MAPS.LEVEL4_RIVER_NIGHT) {
                const total = $gameVariables.value(V.L4_TOTAL_MATERIAL);
                const built = $gameSwitches.value(SW.L4_CONSTRUCTION_DONE);
                const dawn = $gameSwitches.value(SW.L4_DAWN_FAILED);
                const matDone = total >= 6;
                let detail = `[${matDone ? "x" : " "}] Kumpulkan material (${total}/6)\n[${built ? "x" : " "}] Rakit Bendungan & Perahu!`;
                if (dawn) detail = "[!] Fajar menyingsing!\n[x] Lanjutkan ke Level 5.";
                return {
                    tag: "TASK CHECK-LIST • BABAK IV",
                    title: "Bendungan & Perahu Sebelum Fajar",
                    detail,
                    progress: built ? 1 : Math.min(0.9, total / 6)
                };
            }
            if (mapId === Core.MAPS.LEVEL5_ENDING) {
                return {
                    tag: "BABAK V • PUNCAK GUNUNG",
                    title: "Legenda Tangkuban Perahu",
                    detail: "Saksikan klimaks cerita & ikuti kuis evaluasi.",
                    progress: 1
                };
            }
            return null;
        }

        _toggleCollapse() {
            this._collapsed = !this._collapsed;
            this._lastStateKey = "";
            if (SoundManager) SoundManager.playCursor();
            this.refresh();
        }

        update() {
            super.update();
            if (!ENABLE_QUEST_TRACKER || !$gameMap) {
                this.visible = false;
                return;
            }
            const info = this._getQuestInfo();
            const hideInMsg = $gameMessage && $gameMessage.isBusy();
            if (!info || hideInMsg) {
                this.visible = false;
                return;
            }
            this.visible = true;

            // Tombol Q atau klik/sentuh header untuk melipat/membuka tracker
            if (Input.isTriggered("skQuestToggle")) {
                this._toggleCollapse();
            } else if (TouchInput.isTriggered()) {
                const tx = TouchInput.x;
                const ty = TouchInput.y;
                const activeH = this._collapsed ? 36 : 108;
                if (tx >= this.x && tx <= this.x + 256 && ty >= this.y && ty <= this.y + activeH) {
                    this._toggleCollapse();
                }
            }

            const key = `${info.tag}|${info.title}|${info.detail}|${this._collapsed}`;
            if (key !== this._lastStateKey) {
                this._lastStateKey = key;
                this.refresh(info);
            }
        }

        refresh(cachedInfo) {
            const info = cachedInfo || this._getQuestInfo();
            const bmp = this.bitmap;
            bmp.clear();
            if (!info) return;

            const w = 254;
            const h = this._collapsed ? 34 : 104;

            drawSundaFrame(bmp, 0, 0, w, h, {
                fillTop: UI_COLORS.woodTop,
                fillBottom: UI_COLORS.woodBot,
                border: UI_COLORS.gold,
                accent: UI_COLORS.goldLight,
                cut: 8,
                lineWidth: 1.8,
                ornaments: !this._collapsed,
                shadow: false
            });

            bmp.fontFace = $gameSystem ? $gameSystem.mainFontFace() : "rmmz-mainfont";
            bmp.outlineColor = "rgba(10, 7, 4, 0.9)";
            bmp.outlineWidth = 3;

            // Header bar
            bmp.fontSize = 12;
            bmp.textColor = UI_COLORS.goldLight;
            bmp.drawText(info.tag, 12, 7, w - 58, 18, "left");

            bmp.fontSize = 11;
            bmp.textColor = UI_COLORS.creamMuted;
            bmp.drawText(this._collapsed ? "[Q] +" : "[Q] -", w - 52, 7, 40, 18, "right");

            if (this._collapsed) {
                return;
            }

            bmp.fontSize = 15;
            bmp.textColor = UI_COLORS.lontar;
            bmp.drawText(info.title, 12, 28, w - 24, 22, "left");

            bmp.outlineWidth = 2;
            bmp.fontSize = 12;
            bmp.textColor = UI_COLORS.creamMuted;
            if (Core && Core.drawWrappedText) {
                Core.drawWrappedText(bmp, info.detail, 12, 50, w - 24, 16, "left");
            } else {
                bmp.drawText(info.detail, 12, 52, w - 24, 20, "left");
            }

            // Bilah progres emas di dasar panel
            const barW = w - 24;
            bmp.fillRect(12, h - 13, barW, 5, "rgba(234, 219, 192, 0.16)");
            bmp.fillRect(12, h - 13, Math.round(barW * Math.max(0.05, info.progress)), 5, UI_COLORS.gold);
        }

        destroy() {
            if (this.bitmap && this.bitmap._baseTexture) {
                this.bitmap.destroy();
                this.bitmap = null;
            }
            super.destroy();
        }
    }

    const _Scene_Map_createDisplayObjects = Scene_Map.prototype.createDisplayObjects;
    Scene_Map.prototype.createDisplayObjects = function() {
        _Scene_Map_createDisplayObjects.call(this);
        this._skQuestTracker = new Sprite_SKQuestTracker();
        this.addChild(this._skQuestTracker);
    };

    const _Scene_Map_terminate = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function() {
        if (this._skQuestTracker) {
            this._skQuestTracker.destroy();
            this._skQuestTracker = null;
        }
        _Scene_Map_terminate.call(this);
    };

    window.SKSundaUI = {
        COLORS: UI_COLORS,
        drawSundaFrame,
        drawBatikCorner,
        Sprite_SKQuestTracker
    };
})();
