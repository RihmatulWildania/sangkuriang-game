//=============================================================================
// Sangkuriang_Core.js
//=============================================================================

/*:
 * @target MZ
 * @plugindesc [Sangkuriang] Inti sistem, tema visual Sunda, UI helper, dan Plugin Commands.
 * @author Tim Pengembang Sangkuriang
 *
 * @help Sangkuriang_Core.js
 *
 * Plugin inti untuk game edukasi "Sangkuriang: The Legend of Tangkuban Perahu".
 * Menyediakan:
 * - Konstanta ID Switch, Variabel, Item, dan Map
 * - Palet warna dan helper gambar canvas (kartu, tombol, teks wrap)
 * - Kelas tombol interaktif SangkuriangButton (mouse/sentuh + fokus keyboard)
 * - Helper slot voiceover aman (tidak error jika file audio belum tersedia)
 * - Fungsi reset progres penuh untuk "Main Lagi"
 * - Plugin Commands alur game
 *
 * @command startProlog
 * @text Mulai Prolog
 * @desc Membuka Scene_Prolog (buku cerita tradisional Sangkuriang).
 *
 * @command resetProgress
 * @text Reset Progres Game
 * @desc Mengatur ulang seluruh switch, variabel, self-switch, dan item petunjuk/material.
 *
 * @command gotoTitle
 * @text Kembali ke Menu Utama
 * @desc Mereset progres, menghentikan timer/audio, dan kembali ke Scene_Title.
 *
 * @param enableButtonAnimations
 * @text Animasi Tombol (Hover/Fokus)
 * @type boolean
 * @default true
 * @desc Aktifkan animasi skala halus + glow emas saat hover/fokus pada tombol.
 *
 * @param enablePageTransitions
 * @text Transisi Halaman Prolog
 * @type boolean
 * @default true
 * @desc Aktifkan animasi slide/fade saat berganti halaman di Scene_Prolog.
 *
 * @param enableTypewriter
 * @text Efek Mengetik (Typewriter)
 * @type boolean
 * @default true
 * @desc Aktifkan efek teks muncul perlahan seperti mesin ketik di prolog.
 *
 * @param typewriterSpeed
 * @text Kecepatan Mengetik (Karakter/Frame)
 * @type number
 * @min 1
 * @max 10
 * @default 2
 * @desc Jumlah karakter teks narasi yang dimunculkan per frame pada efek typewriter.
 *
 * @param enableTitleReveal
 * @text Animasi Muncul Judul Menu
 * @type boolean
 * @default true
 * @desc Aktifkan animasi fade+scale saat judul game muncul di Menu Utama.
 *
 * @param enableSceneTransitions
 * @text Transisi Halus Antar Scene
 * @type boolean
 * @default true
 * @desc Aktifkan efek fade/slide halus saat berpindah antar scene custom.
 *
 * @param enableMapAtmosphere
 * @text Atmosfer & Pencahayaan Map
 * @type boolean
 * @default true
 * @desc Aktifkan vignette, kabut tipis, kunang-kunang, tint senja/malam/fajar, dan urgensi waktu di map.
 */

(() => {
    "use strict";

    const PLUGIN_NAME = "Sangkuriang_Core";
    const _coreParams = PluginManager.parameters(PLUGIN_NAME);

    // -------------------------------------------------------------------------
    // FX — Toggle efek visual P1 (bisa dimatikan via parameter plugin)
    // -------------------------------------------------------------------------
    const FX = {
        buttonAnim:      String(_coreParams.enableButtonAnimations || "true") === "true",
        pageTransition:  String(_coreParams.enablePageTransitions  || "true") === "true",
        typewriter:      String(_coreParams.enableTypewriter       || "true") === "true",
        typewriterSpeed: Math.max(1, Number(_coreParams.typewriterSpeed || 2)),
        titleReveal:     String(_coreParams.enableTitleReveal      || "true") === "true",
        sceneTransition: String(_coreParams.enableSceneTransitions || "true") === "true",
        mapAtmosphere:   String(_coreParams.enableMapAtmosphere    || "true") === "true"
    };

    const SangkuriangCore = {
        SWITCHES: {
            PROLOG_DONE: 1,
            L1_CLUE1: 2,
            L1_CLUE2: 3,
            L1_CLUE3: 4,
            L1_CLUE4: 5,
            L1_CLUE5: 6,
            L1_PUZZLE_DONE: 7,
            L2_STORY_DONE: 8,
            L3_DIALOG_DONE: 9,
            L3_IDENTITY_DONE: 10,
            L4_TIMER_ACTIVE: 11,
            L4_MATERIALS_DONE: 12,
            L4_CONSTRUCTION_DONE: 13,
            L4_DAWN_FAILED: 14,
            L5_CUTSCENE_DONE: 15
        },

        VARS: {
            PROGRESS_LEVEL: 1,
            L1_CLUE_COUNT: 2,
            L4_WOOD: 3,
            L4_STONE: 4,
            L4_BAMBOO: 5,
            L4_TOTAL_MATERIAL: 6,
            L4_STATUS_SUCCESS: 7,
            L4_REMAINING_SEC: 8,
            QUIZ_CORRECT: 9,
            QUIZ_FINAL_SCORE: 10,
            L3_EVIDENCE_SCORE: 11
        },

        ITEMS: {
            CLUE_BOAR_TRACK: 31,
            CLUE_SHAWL: 32,
            CLUE_COLLAR: 33,
            CLUE_ARROW: 34,
            CLUE_WHETSTONE: 35,
            MAT_WOOD: 36,
            MAT_STONE: 37,
            MAT_BAMBOO: 38
        },

        MAPS: {
            BOOTSTRAP: 1,
            LEVEL1_FOREST: 2,
            LEVEL3_MEETING: 3,
            LEVEL4_RIVER_NIGHT: 4,
            LEVEL5_ENDING: 5
        },

        // Palet terbatas khas Sunda Priangan: 6 warna utama + 2 aksen
        PALETTE: {
            tanahGelap: "#1B1410",
            kayuJati: "#4A2D1B",
            terakota: "#8C4B2B",
            lontar: "#EADBC0",
            rimba: "#264A32",
            nila: "#1E3348",
            aksenKuning: "#D89C38",
            aksenSenja: "#C85A32"
        },

        // Variasi suasana per level/scene dari palet yang sama
        MOODS: {
            hutan: { bg: "#17291D", panel: "rgba(27, 20, 16, 0.90)", border: "#8C4B2B", accent: "#D89C38", tint: "rgba(38, 74, 50, 0.22)" },
            senja: { bg: "#2A1A14", panel: "rgba(32, 20, 15, 0.92)", border: "#C85A32", accent: "#D89C38", tint: "rgba(200, 90, 50, 0.20)" },
            malam: { bg: "#121E2B", panel: "rgba(18, 28, 40, 0.92)", border: "#5E7B96", accent: "#D89C38", tint: "rgba(30, 51, 72, 0.34)" },
            fajar: { bg: "#2B1C16", panel: "rgba(34, 22, 16, 0.90)", border: "#C85A32", accent: "#EADBC0", tint: "rgba(216, 156, 56, 0.16)" },
            sogan: { bg: "#1B1410", panel: "rgba(34, 22, 16, 0.94)", border: "#8C4B2B", accent: "#D89C38", tint: "rgba(74, 45, 27, 0.25)" }
        },

        THEME: {
            woodDark: "#1B1410",
            woodMid: "#4A2D1B",
            woodLight: "#6B4127",
            gold: "#D89C38",
            goldBright: "#EADBC0",
            cream: "#EADBC0",
            parchment: "#EADBC0",
            parchmentBorder: "#8C4B2B",
            forestDark: "#1B3323",
            forestMid: "#264A32",
            forestLight: "#366947",
            inkDark: "#1B1410",
            inkMuted: "#5E4332",
            success: "#2D8A4E",
            danger: "#B9382C",
            overlay: "rgba(20, 14, 10, 0.78)"
        }
    };

    /**
     * Menggambar persegi panjang sudut membulat menggunakan Canvas 2D context.
     */
    SangkuriangCore.drawRoundedRect = function(
        bitmap,
        x,
        y,
        width,
        height,
        radius,
        fillStyle,
        strokeStyle,
        lineWidth = 2
    ) {
        const ctx = bitmap.context;
        const r = Math.min(radius, width / 2, height / 2);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + width, y, x + width, y + height, r);
        ctx.arcTo(x + width, y + height, x, y + height, r);
        ctx.arcTo(x, y + height, x, y, r);
        ctx.arcTo(x, y, x + width, y, r);
        ctx.closePath();
        if (fillStyle) {
            ctx.fillStyle = fillStyle;
            ctx.fill();
        }
        if (strokeStyle && lineWidth > 0) {
            ctx.lineWidth = lineWidth;
            ctx.strokeStyle = strokeStyle;
            ctx.stroke();
        }
        ctx.restore();
        bitmap._baseTexture.update();
    };

    /**
     * Menggambar panel bentuk papan ukir / gunungan wayang bersudut serong (beveled)
     * agar tidak terlihat seperti kartu rounded generik.
     */
    SangkuriangCore.drawGununganPlaque = function(
        bitmap,
        x,
        y,
        width,
        height,
        bevel = 10,
        fillStyle,
        strokeStyle,
        lineWidth = 2
    ) {
        const ctx = bitmap.context;
        const b = Math.min(bevel, width / 4, height / 2);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x + b, y);
        ctx.lineTo(x + width - b, y);
        ctx.lineTo(x + width, y + height / 2);
        ctx.lineTo(x + width - b, y + height);
        ctx.lineTo(x + b, y + height);
        ctx.lineTo(x, y + height / 2);
        ctx.closePath();
        if (fillStyle) {
            ctx.fillStyle = fillStyle;
            ctx.fill();
        }
        if (strokeStyle && lineWidth > 0) {
            ctx.lineWidth = lineWidth;
            ctx.strokeStyle = strokeStyle;
            ctx.stroke();
        }
        ctx.restore();
        bitmap._baseTexture.update();
    };

    /**
     * Menggambar ornamen motif batik kawung tipis pada area tertentu (dipakai saat render statis).
     */
    SangkuriangCore.drawBatikKawung = function(
        bitmap,
        x,
        y,
        width,
        height,
        color = "rgba(216, 156, 56, 0.14)",
        step = 34
    ) {
        const ctx = bitmap.context;
        const r = step * 0.36;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, width, height);
        ctx.clip();
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 1;
        for (let py = y + step / 2; py < y + height; py += step) {
            for (let px = x + step / 2; px < x + width; px += step) {
                for (let a = 45; a < 360; a += 90) {
                    const rad = (a * Math.PI) / 180;
                    const cx = px + Math.cos(rad) * (r * 0.55);
                    const cy = py + Math.sin(rad) * (r * 0.55);
                    ctx.beginPath();
                    ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
                    ctx.stroke();
                }
                ctx.beginPath();
                ctx.arc(px, py, 1.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
        bitmap._baseTexture.update();
    };

    /**
     * Menggambar papan kayu/lontar bertekstur serat halus dan bingkai sudut batik.
     */
    SangkuriangCore.drawSundaPanel = function(
        bitmap,
        x,
        y,
        width,
        height,
        options = {}
    ) {
        const fill = options.fill || "rgba(27, 20, 16, 0.92)";
        const border = options.border || SangkuriangCore.PALETTE.terakota;
        const accent = options.accent || SangkuriangCore.PALETTE.aksenKuning;
        const cut = options.cut || 10;
        const ctx = bitmap.context;
        ctx.save();
        // Bayangan lembut di bawah panel
        if (options.shadow !== false) {
            ctx.fillStyle = "rgba(10, 7, 5, 0.42)";
            ctx.beginPath();
            ctx.moveTo(x + cut + 4, y + 5);
            ctx.lineTo(x + width - cut + 4, y + 5);
            ctx.lineTo(x + width + 4, y + cut + 5);
            ctx.lineTo(x + width + 4, y + height - cut + 5);
            ctx.lineTo(x + width - cut + 4, y + height + 5);
            ctx.lineTo(x + cut + 4, y + height + 5);
            ctx.lineTo(x + 4, y + height - cut + 5);
            ctx.lineTo(x + 4, y + cut + 5);
            ctx.closePath();
            ctx.fill();
        }
        // Badan papan sudut serong (chamfered)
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
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = options.lineWidth || 2;
        ctx.strokeStyle = border;
        ctx.stroke();

        // Garis serat kayu / kertas halus
        ctx.clip();
        ctx.strokeStyle = options.grainColor || "rgba(234, 219, 192, 0.04)";
        ctx.lineWidth = 1;
        for (let gy = y + 10; gy < y + height; gy += 14) {
            ctx.beginPath();
            ctx.moveTo(x, gy);
            ctx.lineTo(x + width, gy);
            ctx.stroke();
        }
        // Garis aksen dalam tipis
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.28;
        ctx.strokeRect(x + 5, y + 5, width - 10, height - 10);
        ctx.restore();
        bitmap._baseTexture.update();
    };

    /**
     * Memecah teks menjadi beberapa baris sesuai maxWidth (mendukung \n).
     */
    SangkuriangCore.wrapText = function(bitmap, text, maxWidth) {
        const paragraphs = String(text || "").split("\n");
        const lines = [];
        for (const para of paragraphs) {
            const words = para.split(/\s+/).filter(Boolean);
            if (words.length === 0) {
                lines.push("");
                continue;
            }
            let current = words[0];
            for (let i = 1; i < words.length; i++) {
                const candidate = current + " " + words[i];
                if (bitmap.measureTextWidth(candidate) <= maxWidth) {
                    current = candidate;
                } else {
                    lines.push(current);
                    current = words[i];
                }
            }
            lines.push(current);
        }
        return lines;
    };

    /**
     * Menggambar teks multi-baris dengan word wrap.
     */
    SangkuriangCore.drawWrappedText = function(
        bitmap,
        text,
        x,
        y,
        maxWidth,
        lineHeight,
        align = "left"
    ) {
        const lines = this.wrapText(bitmap, text, maxWidth);
        for (let i = 0; i < lines.length; i++) {
            bitmap.drawText(
                lines[i],
                x,
                y + i * lineHeight,
                maxWidth,
                lineHeight,
                align
            );
        }
        return lines.length;
    };

    /**
     * Menggambar gambar sumber secara proporsional (cover atau contain) ke bitmap target.
     */
    SangkuriangCore.drawScaledImage = function(
        targetBitmap,
        sourceBitmap,
        dx,
        dy,
        dw,
        dh,
        mode = "cover"
    ) {
        if (!sourceBitmap || !sourceBitmap.isReady() || sourceBitmap.width <= 0) {
            return;
        }
        const sw = sourceBitmap.width;
        const sh = sourceBitmap.height;
        const scaleX = dw / sw;
        const scaleY = dh / sh;
        const scale = mode === "contain"
            ? Math.min(scaleX, scaleY)
            : Math.max(scaleX, scaleY);
        const rw = sw * scale;
        const rh = sh * scale;
        const rx = dx + (dw - rw) / 2;
        const ry = dy + (dh - rh) / 2;

        const ctx = targetBitmap.context;
        ctx.save();
        ctx.beginPath();
        ctx.rect(dx, dy, dw, dh);
        ctx.clip();
        targetBitmap.blt(sourceBitmap, 0, 0, sw, sh, rx, ry, rw, rh);
        ctx.restore();
    };

    /**
     * Memutar slot voiceover secara aman tanpa memicu LoadError bila file belum ada.
     * File opsional dapat ditempatkan di audio/voiceover/<name>.ogg atau audio/se/<name>.ogg.
     */
    SangkuriangCore.playVoiceoverSlot = function(slotName, enabled = false) {
        this.stopVoiceoverSlot();
        if (!enabled || !slotName) {
            return false;
        }
        const candidates = [
            "audio/voiceover/" + slotName + AudioManager.audioFileExt(),
            "audio/se/" + slotName + AudioManager.audioFileExt()
        ];
        let targetUrl = null;
        if (Utils.isNwjs()) {
            const fs = require("fs");
            const path = require("path");
            const baseDir = path.dirname(process.mainModule.filename);
            for (const rel of candidates) {
                const full = path.join(baseDir, rel);
                if (fs.existsSync(full)) {
                    targetUrl = rel;
                    break;
                }
            }
        } else {
            targetUrl = candidates[0];
        }
        if (!targetUrl) {
            return false;
        }
        try {
            const buffer = new WebAudio(targetUrl);
            buffer.volume = (ConfigManager.seVolume || 90) / 100;
            buffer.play(false);
            this._activeVoBuffer = buffer;
            return true;
        } catch (_e) {
            return false;
        }
    };

    SangkuriangCore.stopVoiceoverSlot = function() {
        if (this._activeVoBuffer) {
            try {
                this._activeVoBuffer.destroy();
            } catch (_e) {
                // abaikan error cleanup
            }
            this._activeVoBuffer = null;
        }
    };

    /**
     * Mereset seluruh status permainan (Switch, Variabel, SelfSwitch, Key Items, Timer).
     */
    SangkuriangCore.resetAllProgress = function() {
        this.stopVoiceoverSlot();
        if ($gameSwitches) {
            for (let i = 1; i <= 20; i++) {
                $gameSwitches.setValue(i, false);
            }
        }
        if ($gameVariables) {
            for (let i = 1; i <= 20; i++) {
                $gameVariables.setValue(i, 0);
            }
        }
        if ($gameSelfSwitches) {
            $gameSelfSwitches.clear();
        }
        if ($gameParty && $dataItems) {
            const itemIds = Object.values(this.ITEMS);
            for (const id of itemIds) {
                const item = $dataItems[id];
                if (item) {
                    $gameParty.loseItem(item, $gameParty.numItems(item), false);
                }
            }
            // Pastikan hanya Sangkuriang (Actor 1) yang berada dalam party
            const members = $gameParty.members().map(a => a.actorId());
            for (const actorId of members) {
                if (actorId !== 1) {
                    $gameParty.removeActor(actorId);
                }
            }
            if (!$gameParty.members().some(a => a.actorId() === 1)) {
                $gameParty.addActor(1);
            }
        }
        if ($gameTimer) {
            $gameTimer.stop();
        }
        if ($gameScreen) {
            $gameScreen.clear();
        }
    };

    /**
     * Tombol interaktif universal untuk Scene custom (mendukung mouse, sentuh, dan fokus keyboard).
     * P1: Smooth scale lerp + gold glow sprite saat hover/fokus (bisa dimatikan via FX.buttonAnim).
     */
    class SangkuriangButton extends Sprite_Clickable {
        constructor(label, width, height, options = {}) {
            super();
            this._label = label;
            this._btnWidth = width;
            this._btnHeight = height;
            this._options = options;
            this._focused = false;
            this._enabled = options.enabled !== false;
            this._onClickHandler = options.onClick || null;
            // Skala animasi
            this._targetScale = 1.0;
            this._currentScale = 1.0;
            // Glow opacity animasi
            this._glowAlpha = 0;
            this._targetGlowAlpha = 0;

            this.bitmap = new Bitmap(width, height);
            this._createGlowSprite(width, height);
            this.redraw();
        }

        /** Membuat sprite aksen cahaya hangat tipis di belakang tombol papan kayu (bukan neon glow). */
        _createGlowSprite(w, h) {
            const pad = 6;
            const gBmp = new Bitmap(w + pad * 2, h + pad * 2);
            SangkuriangCore.drawGununganPlaque(
                gBmp,
                2,
                2,
                w + pad * 2 - 4,
                h + pad * 2 - 4,
                Math.min(12, Math.floor(h / 2)),
                "rgba(216, 156, 56, 0.20)",
                "rgba(216, 156, 56, 0.65)",
                1.5
            );

            this._glowSprite = new Sprite(gBmp);
            this._glowSprite.anchor.set(0.5, 0.5);
            this._glowSprite.x = w / 2;
            this._glowSprite.y = h / 2;
            this._glowSprite.opacity = 0;
            this.addChildAt(this._glowSprite, 0);
        }

        setLabel(label) {
            if (this._label !== label) {
                this._label = label;
                this.redraw();
            }
        }

        setFocused(focused) {
            if (this._focused !== focused) {
                this._focused = focused;
                this.redraw();
            }
        }

        setEnabled(enabled) {
            if (this._enabled !== enabled) {
                this._enabled = enabled;
                this.opacity = enabled ? 255 : 150;
                this.redraw();
            }
        }

        setClickHandler(fn) {
            this._onClickHandler = fn;
        }

        isClickEnabled() {
            return this._enabled && this.visible && this.worldVisible;
        }

        onMouseEnter() {
            if (this._enabled) {
                SoundManager.playCursor();
                this.redraw();
            }
        }

        onMouseExit() {
            this.redraw();
        }

        onPress() {
            if (this._enabled) {
                this._targetScale = 0.95;
                this.redraw();
            }
        }

        onClick() {
            this._targetScale = 1.0;
            if (this._enabled && this._onClickHandler) {
                this._onClickHandler(this);
            }
        }

        update() {
            super.update();
            const isHot = this._hovered || this._focused;
            const isPress = this._pressed;

            if (FX.buttonAnim) {
                // Target skala
                if (isPress) {
                    this._targetScale = 0.95;
                } else if (isHot) {
                    this._targetScale = 1.06;
                } else {
                    this._targetScale = 1.0;
                }
                // Lerp skala halus (faktor 0.18 → ~11 frame untuk konvergen)
                this._currentScale += (this._targetScale - this._currentScale) * 0.18;
                this.scale.set(this._currentScale, this._currentScale);

                // Target glow alpha (0–255)
                this._targetGlowAlpha = isHot ? 255 : 0;
                this._glowAlpha += (this._targetGlowAlpha - this._glowAlpha) * 0.14;
                // Denyut halus saat hover aktif
                const pulse = isHot
                    ? Math.sin(Graphics.frameCount * 0.07) * 28
                    : 0;
                this._glowSprite.opacity = Math.max(0, Math.min(255, this._glowAlpha + pulse));
            } else {
                // Tanpa animasi: snap langsung
                if (!isPress) {
                    this.scale.set(1, 1);
                }
                this._glowSprite.opacity = isHot ? 180 : 0;
            }
        }

        redraw() {
            const w = this._btnWidth;
            const h = this._btnHeight;
            const opt = this._options;
            const isHot = this._hovered || this._focused;
            const variant = opt.variant || "primary";

            let bg     = SangkuriangCore.PALETTE.kayuJati;
            let bgHot  = "#633D25";
            let border = SangkuriangCore.PALETTE.terakota;
            const textColor = SangkuriangCore.PALETTE.lontar;

            if (variant === "primary") {
                bg     = SangkuriangCore.PALETTE.rimba;
                bgHot  = "#346343";
                border = SangkuriangCore.PALETTE.aksenKuning;
            } else if (variant === "secondary") {
                bg     = "#3A2518";
                bgHot  = "#543624";
                border = SangkuriangCore.PALETTE.terakota;
            } else if (variant === "accent") {
                bg     = "#7D3E20";
                bgHot  = SangkuriangCore.PALETTE.aksenSenja;
                border = SangkuriangCore.PALETTE.aksenKuning;
            }

            this.bitmap.clear();
            // Papan kayu ukir bersudut gunungan (bukan rounded rect generik)
            SangkuriangCore.drawGununganPlaque(
                this.bitmap,
                2, 2, w - 4, h - 4,
                Math.min(11, Math.floor(h / 2) - 2),
                isHot ? bgHot : bg,
                this._focused ? SangkuriangCore.PALETTE.aksenKuning : border,
                this._focused ? 2.5 : 1.5
            );
            // Garis serat kayu tipis
            const ctx = this.bitmap.context;
            ctx.save();
            ctx.strokeStyle = "rgba(234, 219, 192, 0.08)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(16, 8);
            ctx.lineTo(w - 16, 8);
            ctx.moveTo(16, h - 8);
            ctx.lineTo(w - 16, h - 8);
            ctx.stroke();
            ctx.restore();
            this.bitmap._baseTexture.update();

            this.bitmap.fontFace = $gameSystem ? $gameSystem.mainFontFace() : "rmmz-mainfont";
            this.bitmap.fontSize = opt.fontSize || 21;
            this.bitmap.textColor = textColor;
            this.bitmap.outlineColor = "rgba(18,12,8,0.85)";
            this.bitmap.outlineWidth = 4;
            this.bitmap.drawText(this._label, 12, 0, w - 24, h, "center");
        }
    }

    /**
     * Helper efek mengetik (typewriter) ringan untuk teks prolog dan panel dialog.
     */
    class SangkuriangTypewriter {
        constructor(speed = FX.typewriterSpeed) {
            this._fullText = "";
            this._pos = 0;
            this._speed = Math.max(1, speed);
        }

        setText(text) {
            this._fullText = String(text || "");
            this._pos = FX.typewriter ? 0 : this._fullText.length;
        }

        isComplete() {
            return this._pos >= this._fullText.length;
        }

        complete() {
            this._pos = this._fullText.length;
        }

        update() {
            if (this._pos >= this._fullText.length) {
                return false;
            }
            this._pos = Math.min(this._fullText.length, this._pos + this._speed);
            return true;
        }

        visibleText() {
            return this._fullText.slice(0, this._pos);
        }
    }

    SangkuriangCore.Typewriter = SangkuriangTypewriter;
    SangkuriangCore.Button = SangkuriangButton;
    SangkuriangCore.FX     = FX;

    /**
     * Memuat & menggambar ikon PNG kustom dari img/pictures/sk_icon_<name>.png.
     * Tidak error apabila file belum siap atau tidak ada.
     */
    SangkuriangCore.loadIcon = function(name) {
        return ImageManager.loadPicture("sk_icon_" + name);
    };

    SangkuriangCore.drawIcon = function(bitmap, name, x, y, size = 24) {
        const iconBmp = this.loadIcon(name);
        if (iconBmp && iconBmp.isReady() && iconBmp.width > 0) {
            bitmap.blt(iconBmp, 0, 0, iconBmp.width, iconBmp.height, x, y, size, size);
            return true;
        }
        return false;
    };

    // Gunakan sk_Window.png & sk_IconSet.png tanpa menimpa file bawaan MZ
    const _ImageManager_loadSystem = ImageManager.loadSystem;
    ImageManager.loadSystem = function(filename) {
        if (filename === "Window") {
            return _ImageManager_loadSystem.call(this, "sk_Window");
        }
        if (filename === "IconSet") {
            return _ImageManager_loadSystem.call(this, "sk_IconSet");
        }
        return _ImageManager_loadSystem.call(this, filename);
    };

    // Sesuaikan padding & warna teks dialog agar serasi dengan sk_Window.png
    const _Window_Message_resetFontSettings = Window_Message.prototype.resetFontSettings;
    Window_Message.prototype.resetFontSettings = function() {
        _Window_Message_resetFontSettings.call(this);
        this.changeTextColor(SangkuriangCore.PALETTE.lontar);
    };

    const _Window_Base_updatePadding = Window_Base.prototype.updatePadding;
    Window_Base.prototype.updatePadding = function() {
        _Window_Base_updatePadding.call(this);
        this.padding = 14;
    };

    //=========================================================================
    // ATMOSFER MAP PER LEVEL (Vignette, Kabut, Kunang-kunang, Senja/Malam/Fajar)
    //=========================================================================
    class Sprite_MapAtmosphere extends Sprite {
        constructor() {
            super();
            this._mapId = -1;
            this._motes = [];
            this._createLayers();
        }

        _createLayers() {
            const w = Graphics.width;
            const h = Graphics.height;

            // Layer tint suasana
            this._tintSprite = new Sprite(new Bitmap(w, h));
            this.addChild(this._tintSprite);

            // Layer kabut tipis (Level 1)
            this._mistSprite = new TilingSprite(ImageManager.loadParallax("sk_mist"));
            this._mistSprite.move(0, 0, w, h);
            this._mistSprite.opacity = 0;
            this.addChild(this._mistSprite);

            // Layer kunang-kunang / partikel ringan (Level 1)
            this._moteLayer = new Sprite();
            const moteBmp = new Bitmap(14, 14);
            const mctx = moteBmp.context;
            const grd = mctx.createRadialGradient(7, 7, 1, 7, 7, 7);
            grd.addColorStop(0, "rgba(234, 219, 192, 0.95)");
            grd.addColorStop(0.5, "rgba(216, 156, 56, 0.45)");
            grd.addColorStop(1, "rgba(216, 156, 56, 0)");
            mctx.fillStyle = grd;
            mctx.fillRect(0, 0, 14, 14);
            moteBmp._baseTexture.update();

            for (let i = 0; i < 10; i++) {
                const sp = new Sprite(moteBmp);
                sp.anchor.set(0.5, 0.5);
                sp.x = Math.random() * w;
                sp.y = Math.random() * h;
                sp._vx = (Math.random() - 0.5) * 0.35;
                sp._vy = -0.15 - Math.random() * 0.25;
                sp._phase = Math.random() * Math.PI * 2;
                this._moteLayer.addChild(sp);
                this._motes.push(sp);
            }
            this._moteLayer.visible = false;
            this.addChild(this._moteLayer);

            // Layer vignette tepi (pre-rendered sekali)
            this._vignetteSprite = new Sprite(new Bitmap(w, h));
            const vctx = this._vignetteSprite.bitmap.context;
            const vgrd = vctx.createRadialGradient(w / 2, h / 2, h * 0.30, w / 2, h / 2, w * 0.68);
            vgrd.addColorStop(0, "rgba(0, 0, 0, 0)");
            vgrd.addColorStop(1, "rgba(14, 10, 8, 0.52)");
            vctx.fillStyle = vgrd;
            vctx.fillRect(0, 0, w, h);
            this._vignetteSprite.bitmap._baseTexture.update();
            this.addChild(this._vignetteSprite);

            // Layer denyut merah urgensi Level 4 (< 30 detik)
            this._urgencySprite = new Sprite(new Bitmap(w, h));
            const uctx = this._urgencySprite.bitmap.context;
            const ugrd = uctx.createRadialGradient(w / 2, h / 2, h * 0.28, w / 2, h / 2, w * 0.68);
            ugrd.addColorStop(0, "rgba(185, 56, 44, 0)");
            ugrd.addColorStop(1, "rgba(185, 56, 44, 0.55)");
            uctx.fillStyle = ugrd;
            uctx.fillRect(0, 0, w, h);
            this._urgencySprite.bitmap._baseTexture.update();
            this._urgencySprite.opacity = 0;
            this.addChild(this._urgencySprite);
        }

        _setupForMap(mapId) {
            this._mapId = mapId;
            const bmp = this._tintSprite.bitmap;
            const w = Graphics.width;
            const h = Graphics.height;
            bmp.clear();

            this._mistSprite.opacity = 0;
            this._moteLayer.visible = false;
            this._vignetteSprite.opacity = 210;

            if (mapId === SangkuriangCore.MAPS.LEVEL1_FOREST) {
                bmp.fillRect(0, 0, w, h, "rgba(26, 48, 32, 0.16)");
                this._mistSprite.opacity = 36;
                this._moteLayer.visible = true;
            } else if (mapId === SangkuriangCore.MAPS.LEVEL3_MEETING) {
                const grad = bmp.context.createLinearGradient(0, 0, 0, h);
                grad.addColorStop(0, "rgba(200, 90, 50, 0.22)");
                grad.addColorStop(1, "rgba(42, 24, 18, 0.18)");
                bmp.context.fillStyle = grad;
                bmp.context.fillRect(0, 0, w, h);
                bmp._baseTexture.update();
            } else if (mapId === SangkuriangCore.MAPS.LEVEL4_RIVER_NIGHT) {
                bmp.fillRect(0, 0, w, h, "rgba(20, 34, 54, 0.34)");
                this._vignetteSprite.opacity = 235;
            } else if (mapId === SangkuriangCore.MAPS.LEVEL5_ENDING) {
                const grad = bmp.context.createLinearGradient(0, 0, 0, h);
                grad.addColorStop(0, "rgba(216, 156, 56, 0.18)");
                grad.addColorStop(1, "rgba(140, 75, 43, 0.14)");
                bmp.context.fillStyle = grad;
                bmp.context.fillRect(0, 0, w, h);
                bmp._baseTexture.update();
            } else {
                this._vignetteSprite.opacity = 0;
            }
        }

        update() {
            super.update();
            if (!FX.mapAtmosphere || !$gameMap) {
                this.visible = false;
                return;
            }
            this.visible = true;
            const mapId = $gameMap.mapId();
            if (mapId !== this._mapId) {
                this._setupForMap(mapId);
            }

            if (mapId === SangkuriangCore.MAPS.LEVEL1_FOREST) {
                this._mistSprite.origin.x += 0.25;
                for (const sp of this._motes) {
                    sp.x += sp._vx;
                    sp.y += sp._vy;
                    sp.opacity = Math.round(90 + Math.sin(Graphics.frameCount * 0.06 + sp._phase) * 80);
                    if (sp.y < -10) sp.y = Graphics.height + 10;
                    if (sp.x < -10) sp.x = Graphics.width + 10;
                    if (sp.x > Graphics.width + 10) sp.x = -10;
                }
            }

            if (mapId === SangkuriangCore.MAPS.LEVEL4_RIVER_NIGHT && $gameSwitches && $gameTimer) {
                const dawnFailed = $gameSwitches.value(SangkuriangCore.SWITCHES.L4_DAWN_FAILED);
                const timerActive = $gameSwitches.value(SangkuriangCore.SWITCHES.L4_TIMER_ACTIVE);
                const sec = $gameTimer.seconds();
                if (dawnFailed) {
                    // Efek fajar menyingsing saat waktu habis
                    this._urgencySprite.opacity = 0;
                    if (!this._dawnApplied) {
                        this._dawnApplied = true;
                        const bmp = this._tintSprite.bitmap;
                        bmp.clear();
                        bmp.fillRect(0, 0, Graphics.width, Graphics.height, "rgba(216, 140, 64, 0.24)");
                    }
                } else if (timerActive && sec > 0 && sec < 30) {
                    const pulse = (Math.sin(Graphics.frameCount * 0.16) + 1) * 0.5;
                    this._urgencySprite.opacity = Math.round(80 + pulse * 135);
                } else {
                    this._urgencySprite.opacity = 0;
                    this._dawnApplied = false;
                }
            } else {
                this._urgencySprite.opacity = 0;
            }
        }
    }

    const _Scene_Map_createDisplayObjects_Atm = Scene_Map.prototype.createDisplayObjects;
    Scene_Map.prototype.createDisplayObjects = function() {
        _Scene_Map_createDisplayObjects_Atm.call(this);
        this._skAtmosphere = new Sprite_MapAtmosphere();
        this.addChild(this._skAtmosphere);
    };

    window.SangkuriangCore  = SangkuriangCore;

    // Nonaktifkan pertarungan acak agar fokus pada game edukasi puzzle-adventure
    Game_Player.prototype.encounterProgressValue = function() {
        return 0;
    };

    // Dukung kontrol WASD selain tombol arah standar
    Input.keyMapper[87] = "up";    // W
    Input.keyMapper[65] = "left";  // A
    Input.keyMapper[83] = "down";  // S
    Input.keyMapper[68] = "right"; // D

    // Plugin Commands
    PluginManager.registerCommand(PLUGIN_NAME, "startProlog", () => {
        if (window.Scene_Prolog) {
            SceneManager.push(window.Scene_Prolog);
        }
    });

    PluginManager.registerCommand(PLUGIN_NAME, "resetProgress", () => {
        SangkuriangCore.resetAllProgress();
    });

    PluginManager.registerCommand(PLUGIN_NAME, "gotoTitle", () => {
        SangkuriangCore.resetAllProgress();
        AudioManager.stopBgs();
        AudioManager.stopMe();
        SceneManager.goto(Scene_Title);
    });
})();
