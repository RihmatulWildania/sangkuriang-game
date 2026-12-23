//=============================================================================
// Sangkuriang_Level4Build.js
//=============================================================================

/*:
 * @target MZ
 * @plugindesc [Sangkuriang] Fase 4: Level 4 (Timer Malam, Pengumpulan Material, dan Puzzle Konstruksi Bendungan & Perahu).
 * @author Tim Pengembang Sangkuriang
 *
 * @param level4DurationSeconds
 * @text Durasi Timer Level 4 (Detik)
 * @type number
 * @min 30
 * @max 600
 * @default 150
 * @desc Batas waktu malam hari sebelum fajar untuk mengumpulkan material dan menyusun bendungan + perahu.
 *
 * @param level4Bgm
 * @text BGM Level 4 (Urgensi)
 * @type file
 * @dir audio/bgm
 * @default Battle5
 * @desc Musik bertempo cepat penuh urgensi saat mengejar waktu sebelum fajar.
 *
 * @command startLevel4Timer
 * @text Mulai Timer Level 4
 * @desc Mengaktifkan timer hitung mundur malam hari Level 4 dan detak waktu.
 *
 * @command stopLevel4Timer
 * @text Hentikan Timer Level 4
 * @desc Menghentikan timer hitung mundur Level 4 secara manual.
 *
 * @command startConstructionPuzzle
 * @text Mulai Puzzle Konstruksi Level 4
 * @desc Membuka Scene_ConstructionPuzzle untuk merakit bendungan dan perahu raksasa.
 *
 * @help Sangkuriang_Level4Build.js
 *
 * Fitur Fase 4:
 * 1. HUD Timer Malam & Progres Material pada Map004 (menyembunyikan timer default agar rapi).
 * 2. Timer terus berjalan di Map maupun di Scene_ConstructionPuzzle.
 * 3. Jika waktu habis sebelum selesai, status gagal (V[7]=0) dicatat dan cerita tetap lanjut ke Level 5.
 * 4. Jika selesai lebih cepat, status berhasil (V[7]=1) dan sisa waktu (V[8]) disimpan untuk skor bonus.
 * 5. Scene_ConstructionPuzzle (subclass Scene_Base) mendukung drag-and-drop, klik, dan keyboard.
 */

(() => {
    "use strict";

    const PLUGIN_NAME = "Sangkuriang_Level4Build";
    const params = PluginManager.parameters(PLUGIN_NAME);
    const DURATION_SEC = Number(params.level4DurationSeconds || 150);
    const LEVEL4_BGM = String(params.level4Bgm || "Battle5");

    const Core = () => window.SangkuriangCore;

    function formatTime(sec) {
        const s = Math.max(0, Math.floor(sec));
        const m = Math.floor(s / 60);
        const r = s % 60;
        return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
    }

    // Sembunyikan Sprite_Timer bawaan saat HUD Level 4 aktif agar tidak bertumpuk
    const _Sprite_Timer_updateVisibility = Sprite_Timer.prototype.updateVisibility;
    Sprite_Timer.prototype.updateVisibility = function() {
        if ($gameSwitches && $gameSwitches.value(Core().SWITCHES.L4_TIMER_ACTIVE)) {
            this.visible = false;
            return;
        }
        _Sprite_Timer_updateVisibility.call(this);
    };

    // Tangani waktu habis dari $gameTimer agar menandai fajar tiba
    const _Game_Timer_onExpire = Game_Timer.prototype.onExpire;
    Game_Timer.prototype.onExpire = function() {
        _Game_Timer_onExpire.call(this);
        if ($gameSwitches && $gameSwitches.value(Core().SWITCHES.L4_TIMER_ACTIVE)) {
            $gameSwitches.setValue(Core().SWITCHES.L4_TIMER_ACTIVE, false);
            $gameSwitches.setValue(Core().SWITCHES.L4_DAWN_FAILED, true);
            $gameVariables.setValue(Core().VARS.L4_STATUS_SUCCESS, 0);
            $gameVariables.setValue(Core().VARS.L4_REMAINING_SEC, 0);
            AudioManager.stopBgs();
            AudioManager.playSe({ name: "Chicken", volume: 95, pitch: 100, pan: 0 });
        }
    };

    //=========================================================================
    // 1. HUD TIMER & MATERIAL LEVEL 4 DI MAP
    //=========================================================================
    class Sprite_Level4Hud extends Sprite {
        constructor() {
            super(new Bitmap(360, 118));
            this.x = 14;
            this.y = 14;
            this._lastKey = "";
            this.visible = false;
        }

        isActiveLevel4() {
            if (!$gameMap || !$gameSwitches) {
                return false;
            }
            return (
                $gameMap.mapId() === Core().MAPS.LEVEL4_RIVER_NIGHT &&
                $gameSwitches.value(Core().SWITCHES.L4_TIMER_ACTIVE)
            );
        }

        update() {
            super.update();
            const active = this.isActiveLevel4();
            this.visible = active;
            if (!active) {
                return;
            }
            const sec = $gameTimer ? $gameTimer.seconds() : 0;
            const wood = $gameVariables.value(Core().VARS.L4_WOOD);
            const stone = $gameVariables.value(Core().VARS.L4_STONE);
            const bamboo = $gameVariables.value(Core().VARS.L4_BAMBOO);
            const total = $gameVariables.value(Core().VARS.L4_TOTAL_MATERIAL);
            const key = `${sec}_${wood}_${stone}_${bamboo}_${total}`;
            if (key !== this._lastKey) {
                this._lastKey = key;
                this.refresh(sec, wood, stone, bamboo, total);
                // Detak makin cepat saat < 30 detik
                if (sec > 0 && sec <= 15) {
                    AudioManager.playSe({ name: "Cursor1", volume: 65, pitch: 135, pan: 0 });
                } else if (sec > 15 && sec < 30 && sec % 2 === 0) {
                    AudioManager.playSe({ name: "Cursor1", volume: 45, pitch: 112, pan: 0 });
                }
            }
        }

        refresh(sec, wood, stone, bamboo, total) {
            const bmp = this.bitmap;
            const p = Core().PALETTE;
            const mood = Core().MOODS.malam;
            const urgent = sec < 30;
            bmp.clear();

            Core().drawSundaPanel(bmp, 0, 0, 356, 114, {
                fill: urgent ? "rgba(68, 18, 16, 0.92)" : mood.panel,
                border: urgent ? "#FF6B5B" : mood.border,
                accent: urgent ? "#FF6B5B" : mood.accent,
                cut: 8,
                shadow: false
            });
            bmp.fontFace = $gameSystem ? $gameSystem.mainFontFace() : "rmmz-mainfont";
            bmp.outlineColor = "rgba(18,12,8,0.9)";
            bmp.outlineWidth = 3;

            bmp.fontSize = 17;
            bmp.textColor = p.aksenKuning;
            bmp.drawText("Level 4: Malam Sebelum Fajar", 14, 8, 220, 24, "left");

            bmp.fontSize = 22;
            bmp.textColor = urgent ? "#FF8A7A" : "#9BE7FF";
            bmp.drawText(formatTime(sec), 220, 6, 122, 28, "right");

            // Ikon material + jumlah
            Core().drawIcon(bmp, "kayu", 14, 41, 20);
            Core().drawIcon(bmp, "batu", 122, 41, 20);
            Core().drawIcon(bmp, "bambu", 230, 41, 20);
            bmp.fontSize = 15;
            bmp.textColor = p.lontar;
            bmp.drawText(`${wood}/2`, 40, 40, 68, 22, "left");
            bmp.drawText(`${stone}/2`, 148, 40, 68, 22, "left");
            bmp.drawText(`${bamboo}/2`, 256, 40, 76, 22, "left");

            bmp.fontSize = 14;
            bmp.textColor = total >= 6 ? "#8CF5A8" : "#D4C2A0";
            const msg = total >= 6
                ? "Material lengkap! Periksa titik tepi sungai!"
                : `Kumpulkan 6 material (${total}/6) sebelum fajar.`;
            bmp.drawText(msg, 14, 74, 328, 24, "left");
        }
    }

    const _Scene_Map_createDisplayObjects = Scene_Map.prototype.createDisplayObjects;
    Scene_Map.prototype.createDisplayObjects = function() {
        _Scene_Map_createDisplayObjects.call(this);
        this._sangkuriangL4Hud = new Sprite_Level4Hud();
        this.addChild(this._sangkuriangL4Hud);
    };

    //=========================================================================
    // 2. DATA PUZZLE KONSTRUKSI BENDUNGAN & PERAHU
    //=========================================================================
    const CONSTRUCTION_PARTS = [
        {
            id: "dam_base",
            group: "bendungan",
            name: "Pondasi Batu Kali",
            matHint: "Material: Batu",
            sfx: "Earth1",
            slotRect: { x: 340, y: 158, w: 185, h: 46 },
            color: "#7F8C8D"
        },
        {
            id: "dam_wall",
            group: "bendungan",
            name: "Dinding Bendungan",
            matHint: "Material: Batu & Tanah",
            sfx: "Earth1",
            slotRect: { x: 535, y: 158, w: 185, h: 46 },
            color: "#95A5A6"
        },
        {
            id: "dam_lock",
            group: "bendungan",
            name: "Pengunci Bambu & Air",
            matHint: "Material: Bambu & Rotan",
            sfx: "Equip1",
            slotRect: { x: 438, y: 106, w: 190, h: 44 },
            color: "#C49A45"
        },
        {
            id: "boat_keel",
            group: "perahu",
            name: "Lunas & Rangka Perahu",
            matHint: "Material: Kayu Jati",
            sfx: "Equip1",
            slotRect: { x: 350, y: 400, w: 360, h: 48 },
            color: "#7A4B2A"
        },
        {
            id: "boat_hull",
            group: "perahu",
            name: "Lambung Perahu Besar",
            matHint: "Material: Kayu & Rotan",
            sfx: "Equip1",
            slotRect: { x: 376, y: 342, w: 308, h: 48 },
            color: "#9C6137"
        },
        {
            id: "boat_deck",
            group: "perahu",
            name: "Anjungan & Dayung",
            matHint: "Material: Kayu & Bambu",
            sfx: "Equip1",
            slotRect: { x: 420, y: 286, w: 220, h: 46 },
            color: "#BA7B49"
        }
    ];

    function shuffleParts(list) {
        const arr = list.slice();
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;
        }
        return arr;
    }

    //=========================================================================
    // 3. SCENE PUZZLE KONSTRUKSI (Scene_ConstructionPuzzle)
    //=========================================================================
    class Scene_ConstructionPuzzle extends Scene_Base {
        initialize() {
            super.initialize();
            this._trayParts = shuffleParts(CONSTRUCTION_PARTS);
            this._placedIds = new Set();
            this._trayRects = [];
            this._selectedTrayIdx = -1;
            this._dragging = false;
            this._dragTrayIdx = -1;
            this._kbZone = "tray"; // "tray" | "slot"
            this._kbTrayIdx = 0;
            this._kbSlotIdx = 0;
            this._lastSec = -1;
            this._completed = false;
            this._failedByDawn = false;
            this._feedbackText = "Seret (drag-and-drop) atau klik komponen di kiri lalu pasang ke cetak biru sungai & tepian!";
            this._feedbackColor = Core().THEME.cream;
            this._bitmaps = [];
        }

        create() {
            super.create();
            this._bgBmp = ImageManager.loadParallax("sk_parallax_map004");
            this._boatBmp = ImageManager.loadPicture("sk_cutscene_perahu");
            this._bitmaps.push(this._bgBmp, this._boatBmp);
            this.computeLayout();
            this.createBackgroundLayer();
            this.createBoardLayer();
            this.createDragGhostLayer();
            this.createActionButton();
        }

        isReady() {
            return super.isReady() && this._bitmaps.every(b => b.isReady());
        }

        start() {
            super.start();
            AudioManager.playBgm({
                name: LEVEL4_BGM,
                volume: 80,
                pitch: 100,
                pan: 0
            });
            AudioManager.playBgs({
                name: "Clock",
                volume: 45,
                pitch: 100,
                pan: 0
            });
            this.redrawBoard();
            this.startFadeIn(this.fadeSpeed(), false);
        }

        computeLayout() {
            this._trayRects = [];
            const startY = 128;
            const h = 58;
            const gap = 10;
            for (let i = 0; i < this._trayParts.length; i++) {
                this._trayRects.push(new Rectangle(26, startY + i * (h + gap), 264, h));
            }
        }

        createBackgroundLayer() {
            this._bgSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            const bmp = this._bgSprite.bitmap;
            Core().drawScaledImage(bmp, this._bgBmp, 0, 0, Graphics.width, Graphics.height, "cover");
            bmp.fillRect(0, 0, Graphics.width, Graphics.height, "rgba(10, 14, 28, 0.72)");
            this.addChild(this._bgSprite);
        }

        createBoardLayer() {
            this._boardSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            this.addChild(this._boardSprite);
        }

        createDragGhostLayer() {
            this._ghostSprite = new Sprite(new Bitmap(220, 52));
            this._ghostSprite.visible = false;
            this._ghostSprite.opacity = 225;
            this.addChild(this._ghostSprite);
        }

        createActionButton() {
            const Button = Core().Button;
            this._proceedBtn = new Button("Lanjut ke Level 5", 220, 44, {
                variant: "primary",
                fontSize: 20,
                onClick: () => this.finishScene()
            });
            this._proceedBtn.x = Graphics.width - 28 - 220;
            this._proceedBtn.y = 556;
            this._proceedBtn.visible = false;
            this.addChild(this._proceedBtn);
        }

        redrawBoard() {
            const bmp = this._boardSprite.bitmap;
            const c = Core().THEME;
            const w = Graphics.width;
            const sec = $gameTimer ? $gameTimer.seconds() : 0;
            const urgent = sec <= 25 && !this._completed;
            bmp.clear();

            // Header + Timer besar bernuansa Malam Nila
            const p = Core().PALETTE;
            const mood = Core().MOODS.malam;
            Core().drawSundaPanel(bmp, 22, 14, w - 44, 74, {
                fill: this._failedByDawn ? "rgba(110, 44, 22, 0.94)" : mood.panel,
                border: urgent ? "#FF6B5B" : mood.border,
                accent: urgent ? "#FF6B5B" : mood.accent,
                cut: 10
            });
            bmp.fontFace = $gameSystem.mainFontFace();
            bmp.outlineColor = "rgba(12,16,24,0.9)";
            bmp.outlineWidth = 4;
            bmp.fontSize = 23;
            bmp.textColor = p.aksenKuning;
            bmp.drawText("Level 4: Konstruksi Bendungan & Perahu Besar", 38, 20, 520, 30, "left");

            bmp.fontSize = 27;
            bmp.textColor = this._completed ? "#8CF5A8" : urgent ? "#FF8A7A" : "#9BE7FF";
            bmp.drawText(formatTime(sec), w - 210, 24, 170, 34, "right");

            bmp.outlineWidth = 2;
            bmp.fontSize = 15;
            bmp.textColor = c.parchment;
            bmp.drawText(
                `Komponen Terpasang: ${this._placedIds.size} / ${CONSTRUCTION_PARTS.length}`,
                38,
                54,
                340,
                24,
                "left"
            );

            // Kolom Kiri: Tray Material
            Core().drawRoundedRect(bmp, 20, 96, 276, 438, 12, "rgba(32, 22, 16, 0.88)", c.parchmentBorder, 2);
            bmp.fontSize = 15;
            bmp.textColor = c.goldBright;
            bmp.drawText("KOMPONEN KONSTRUKSI", 26, 102, 264, 22, "center");

            for (let i = 0; i < this._trayParts.length; i++) {
                const part = this._trayParts[i];
                const r = this._trayRects[i];
                const placed = this._placedIds.has(part.id);
                const selected = this._selectedTrayIdx === i;
                const isKb = !this._completed && !this._failedByDawn && this._kbZone === "tray" && this._kbTrayIdx === i;

                let fill = "rgba(56, 36, 22, 0.95)";
                let stroke = c.gold;
                if (placed) {
                    fill = "rgba(30, 62, 42, 0.72)";
                    stroke = "#55DF84";
                } else if (selected || isKb) {
                    fill = "rgba(92, 62, 28, 0.96)";
                    stroke = c.goldBright;
                }

                Core().drawRoundedRect(bmp, r.x, r.y, r.width, r.height, 10, fill, stroke, isKb || selected ? 3 : 1.5);
                bmp.outlineWidth = 2;
                bmp.fontSize = 17;
                bmp.textColor = placed ? "#98F5B4" : c.cream;
                if (placed) {
                    Core().drawIcon(bmp, "benar", r.x + 10, r.y + 7, 20);
                }
                bmp.drawText(part.name, r.x + (placed ? 34 : 12), r.y + 6, r.width - (placed ? 46 : 24), 24, "left");

                bmp.outlineWidth = 0;
                bmp.fontSize = 13;
                bmp.textColor = placed ? "#A5D6B7" : "#D8C6A2";
                bmp.drawText(
                    placed ? "Terpasang" : part.matHint + " (" + part.group.toUpperCase() + ")",
                    r.x + 12,
                    r.y + 32,
                    r.width - 24,
                    20,
                    "left"
                );
            }

            // Area Kanan: Cetak Biru Sungai & Tepian
            Core().drawRoundedRect(bmp, 308, 96, 486, 438, 12, "rgba(18, 28, 42, 0.92)", c.gold, 2);

            // Zona Sungai (atas) — gambar visual sungai & bendungan bertahap
            Core().drawRoundedRect(bmp, 320, 102, 462, 146, 10, "rgba(20, 56, 92, 0.80)", "#5DADE2", 1.5);
            const damCount = ["dam_base", "dam_wall", "dam_lock"].filter(id => this._placedIds.has(id)).length;
            const ctxRiver = bmp.context;
            ctxRiver.save();
            // Aliran air berkilau
            ctxRiver.strokeStyle = "rgba(135, 206, 250, 0.25)";
            ctxRiver.lineWidth = 3;
            for (let wy = 122; wy <= 210; wy += 24) {
                ctxRiver.beginPath();
                ctxRiver.moveTo(334, wy);
                ctxRiver.bezierCurveTo(450, wy - 8, 620, wy + 8, 768, wy);
                ctxRiver.stroke();
            }
            if (damCount > 0) {
                // Visual struktur bendungan batu & pancang kayu di tengah sungai
                ctxRiver.fillStyle = "rgba(128, 138, 145, " + (0.25 + damCount * 0.22) + ")";
                ctxRiver.fillRect(342, 152, 418, 52);
            }
            ctxRiver.restore();
            bmp._baseTexture.update();
            bmp.outlineWidth = 2;
            bmp.fontSize = 15;
            bmp.textColor = "#AED6F1";
            bmp.drawText("ZONA 1: BENDUNGAN SUNGAI CITARUM", 332, 224, 438, 22, "center");

            // Zona Tepian (bawah) — pratinjau visual Perahu Raksasa HD bertahap
            Core().drawRoundedRect(bmp, 320, 260, 462, 262, 10, "rgba(38, 28, 20, 0.84)", "#A47B46", 1.5);
            const boatCount = ["boat_keel", "boat_hull", "boat_deck"].filter(id => this._placedIds.has(id)).length;
            if (this._boatBmp && this._boatBmp.isReady()) {
                const ctxBoat = bmp.context;
                ctxBoat.save();
                ctxBoat.globalAlpha = 0.16 + boatCount * 0.26;
                Core().drawScaledImage(bmp, this._boatBmp, 344, 282, 414, 188, "contain");
                ctxBoat.restore();
                bmp._baseTexture.update();
            }
            bmp.fontSize = 15;
            bmp.textColor = "#F5CBA7";
            bmp.drawText("ZONA 2: GALANGAN PERAHU RAKSASA", 332, 488, 438, 22, "center");

            // Gambar setiap slot target di blueprint
            for (let s = 0; s < CONSTRUCTION_PARTS.length; s++) {
                const part = CONSTRUCTION_PARTS[s];
                const sr = part.slotRect;
                const placed = this._placedIds.has(part.id);
                const isKbSlot = !this._completed && !this._failedByDawn && this._kbZone === "slot" && this._kbSlotIdx === s;

                if (placed) {
                    Core().drawRoundedRect(bmp, sr.x, sr.y, sr.w, sr.h, 8, part.color, "#7CF29C", 2.5);
                    Core().drawIcon(bmp, "benar", sr.x + 8, sr.y + 8, 20);
                    bmp.outlineWidth = 2;
                    bmp.fontSize = 15;
                    bmp.textColor = "#FFFFFF";
                    bmp.drawText(part.name, sr.x + 30, sr.y + 10, sr.w - 38, sr.h - 16, "center");
                } else {
                    const ctx = bmp.context;
                    ctx.save();
                    ctx.setLineDash([6, 4]);
                    ctx.strokeStyle = isKbSlot ? "#FFFFFF" : "#F7D372";
                    ctx.lineWidth = isKbSlot ? 3 : 2;
                    ctx.fillStyle = isKbSlot ? "rgba(247, 211, 114, 0.24)" : "rgba(255, 255, 255, 0.08)";
                    ctx.fillRect(sr.x, sr.y, sr.w, sr.h);
                    ctx.strokeRect(sr.x, sr.y, sr.w, sr.h);
                    ctx.restore();
                    bmp._baseTexture.update();

                    bmp.outlineWidth = 2;
                    bmp.fontSize = 14;
                    bmp.textColor = isKbSlot ? "#FFFFFF" : "#E8D5A7";
                    bmp.drawText("Pasang: " + part.name, sr.x + 6, sr.y + 10, sr.w - 12, sr.h - 16, "center");
                }
            }

            // Footer umpan balik
            Core().drawRoundedRect(bmp, 22, 544, w - 44, 66, 12, "rgba(26, 18, 14, 0.94)", c.gold, 2);
            bmp.outlineWidth = 2;
            bmp.fontSize = 16;
            bmp.textColor = this._feedbackColor;
            const fbW = this._proceedBtn.visible ? w - 300 : w - 76;
            Core().drawWrappedText(bmp, this._feedbackText, 38, 554, fbW, 24, "left");

            this._proceedBtn.setFocused(this._proceedBtn.visible);
        }

        drawGhost(part) {
            const bmp = this._ghostSprite.bitmap;
            bmp.clear();
            Core().drawRoundedRect(bmp, 0, 0, bmp.width, bmp.height, 8, part.color, Core().THEME.goldBright, 2.5);
            bmp.fontFace = $gameSystem.mainFontFace();
            bmp.outlineWidth = 2;
            bmp.fontSize = 16;
            bmp.textColor = "#FFFFFF";
            bmp.drawText(part.name, 8, 12, bmp.width - 16, 28, "center");
        }

        tryPlacePart(trayIdx, slotIdx) {
            if (this._completed || this._failedByDawn) {
                return;
            }
            const trayPart = this._trayParts[trayIdx];
            const slotPart = CONSTRUCTION_PARTS[slotIdx];
            if (!trayPart || !slotPart || this._placedIds.has(trayPart.id)) {
                return;
            }
            if (trayPart.id === slotPart.id) {
                this._placedIds.add(trayPart.id);
                this._selectedTrayIdx = -1;
                AudioManager.playSe({ name: trayPart.sfx, volume: 90, pitch: 100, pan: 0 });
                this._feedbackText = `${trayPart.name} terpasang kokoh! (${this._placedIds.size}/6)`;
                this._feedbackColor = "#8CF5A8";

                if (this._placedIds.size >= CONSTRUCTION_PARTS.length) {
                    this.onConstructionCompleted();
                } else {
                    this._kbZone = "tray";
                    const nextIdx = this._trayParts.findIndex(p => !this._placedIds.has(p.id));
                    if (nextIdx >= 0) {
                        this._kbTrayIdx = nextIdx;
                    }
                }
            } else {
                AudioManager.playSe({ name: "Buzzer1", volume: 85, pitch: 100, pan: 0 });
                this._feedbackText = `Posisi kurang tepat! Cocokkan "${trayPart.name}" dengan slot bertuliskan namanya.`;
                this._feedbackColor = "#FF9B8E";
            }
            this.redrawBoard();
        }

        onConstructionCompleted() {
            this._completed = true;
            const remaining = $gameTimer ? $gameTimer.seconds() : 0;
            if ($gameTimer) {
                $gameTimer.stop();
            }
            AudioManager.stopBgs();
            if ($gameSwitches) {
                $gameSwitches.setValue(Core().SWITCHES.L4_TIMER_ACTIVE, false);
                $gameSwitches.setValue(Core().SWITCHES.L4_CONSTRUCTION_DONE, true);
                $gameSwitches.setValue(Core().SWITCHES.L4_DAWN_FAILED, false);
            }
            if ($gameVariables) {
                $gameVariables.setValue(Core().VARS.L4_STATUS_SUCCESS, 1);
                $gameVariables.setValue(Core().VARS.L4_REMAINING_SEC, remaining);
                $gameVariables.setValue(Core().VARS.PROGRESS_LEVEL, 5);
            }
            AudioManager.playSe({ name: "Chime2", volume: 90, pitch: 100, pan: 0 });
            AudioManager.playMe({ name: "Victory1", volume: 80, pitch: 100, pan: 0 });
            this._feedbackText = `Luar biasa! Bendungan & perahu selesai dengan sisa waktu ${formatTime(remaining)}! (+Skor Bonus)`;
            this._feedbackColor = "#F7D372";
            this._proceedBtn.visible = true;
        }

        onTimerExpiredInsideScene() {
            this._failedByDawn = true;
            this._dragging = false;
            this._ghostSprite.visible = false;
            if ($gameVariables) {
                $gameVariables.setValue(Core().VARS.PROGRESS_LEVEL, 5);
            }
            this._feedbackText = "Fajar menyingsing! Waktu habis sebelum konstruksi rampung. Cerita tetap berlanjut ke Level 5.";
            this._feedbackColor = "#FFB38A";
            this._proceedBtn.visible = true;
            this.redrawBoard();
        }

        finishScene() {
            SoundManager.playOk();
            AudioManager.stopBgs();
            this.popScene();
        }

        hitTestTray(x, y) {
            for (let i = 0; i < this._trayRects.length; i++) {
                const r = this._trayRects[i];
                if (x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height) {
                    return i;
                }
            }
            return -1;
        }

        hitTestSlot(x, y) {
            for (let i = 0; i < CONSTRUCTION_PARTS.length; i++) {
                const sr = CONSTRUCTION_PARTS[i].slotRect;
                if (x >= sr.x && x <= sr.x + sr.w && y >= sr.y && y <= sr.y + sr.h) {
                    return i;
                }
            }
            return -1;
        }

        updatePointer() {
            if (this._completed || this._failedByDawn) {
                return;
            }
            const x = TouchInput.x;
            const y = TouchInput.y;

            if (TouchInput.isTriggered()) {
                const trayIdx = this.hitTestTray(x, y);
                if (trayIdx >= 0 && !this._placedIds.has(this._trayParts[trayIdx].id)) {
                    AudioManager.playSe({ name: "Cursor2", volume: 85, pitch: 105, pan: 0 });
                    this._selectedTrayIdx = trayIdx;
                    this._kbTrayIdx = trayIdx;
                    this._dragging = true;
                    this._dragTrayIdx = trayIdx;
                    this._dragStartX = x;
                    this._dragStartY = y;
                    this.drawGhost(this._trayParts[trayIdx]);
                    this._ghostSprite.visible = false;
                    this.redrawBoard();
                    return;
                }
                const slotIdx = this.hitTestSlot(x, y);
                if (slotIdx >= 0 && this._selectedTrayIdx >= 0) {
                    this.tryPlacePart(this._selectedTrayIdx, slotIdx);
                }
            } else if (this._dragging && TouchInput.isPressed()) {
                if (Math.hypot(x - this._dragStartX, y - this._dragStartY) > 6) {
                    this._ghostSprite.visible = true;
                    this._ghostSprite.x = x - this._ghostSprite.width / 2;
                    this._ghostSprite.y = y - this._ghostSprite.height / 2;
                }
            } else if (this._dragging && TouchInput.isReleased()) {
                const fromTray = this._dragTrayIdx;
                const wasDragged = this._ghostSprite.visible;
                this._dragging = false;
                this._dragTrayIdx = -1;
                this._ghostSprite.visible = false;

                if (wasDragged) {
                    const slotIdx = this.hitTestSlot(x, y);
                    if (slotIdx >= 0) {
                        this.tryPlacePart(fromTray, slotIdx);
                    } else {
                        this.redrawBoard();
                    }
                }
            }
        }

        updateKeyboard() {
            if (this._completed || this._failedByDawn) {
                if (Input.isTriggered("ok")) {
                    this.finishScene();
                }
                return;
            }
            if (Input.isTriggered("up")) {
                SoundManager.playCursor();
                if (this._kbZone === "tray") {
                    this._kbTrayIdx = (this._kbTrayIdx + 5) % 6;
                } else {
                    this._kbSlotIdx = (this._kbSlotIdx + 5) % 6;
                }
                this.redrawBoard();
            } else if (Input.isTriggered("down")) {
                SoundManager.playCursor();
                if (this._kbZone === "tray") {
                    this._kbTrayIdx = (this._kbTrayIdx + 1) % 6;
                } else {
                    this._kbSlotIdx = (this._kbSlotIdx + 1) % 6;
                }
                this.redrawBoard();
            } else if (Input.isTriggered("right")) {
                if (this._kbZone === "tray" && !this._placedIds.has(this._trayParts[this._kbTrayIdx].id)) {
                    AudioManager.playSe({ name: "Cursor2", volume: 85, pitch: 105, pan: 0 });
                    this._selectedTrayIdx = this._kbTrayIdx;
                    this._kbZone = "slot";
                    this.redrawBoard();
                } else if (this._kbZone === "slot") {
                    SoundManager.playCursor();
                    this._kbSlotIdx = (this._kbSlotIdx + 1) % 6;
                    this.redrawBoard();
                }
            } else if (Input.isTriggered("left")) {
                if (this._kbZone === "slot") {
                    SoundManager.playCancel();
                    this._kbZone = "tray";
                    this.redrawBoard();
                }
            } else if (Input.isTriggered("ok")) {
                if (this._kbZone === "tray") {
                    if (!this._placedIds.has(this._trayParts[this._kbTrayIdx].id)) {
                        AudioManager.playSe({ name: "Cursor2", volume: 85, pitch: 105, pan: 0 });
                        this._selectedTrayIdx = this._kbTrayIdx;
                        this._kbZone = "slot";
                        this.redrawBoard();
                    }
                } else if (this._selectedTrayIdx >= 0) {
                    this.tryPlacePart(this._selectedTrayIdx, this._kbSlotIdx);
                }
            } else if (Input.isTriggered("cancel")) {
                if (this._kbZone === "slot" || this._selectedTrayIdx >= 0) {
                    SoundManager.playCancel();
                    this._kbZone = "tray";
                    this._selectedTrayIdx = -1;
                    this.redrawBoard();
                }
            }
        }

        update() {
            super.update();
            if (!this.isActive()) {
                return;
            }
            // Jalankan timer level 4 secara real-time di dalam Scene_ConstructionPuzzle
            if (!this._completed && !this._failedByDawn && $gameTimer) {
                $gameTimer.update(true);
                if ($gameSwitches && $gameSwitches.value(Core().SWITCHES.L4_DAWN_FAILED)) {
                    this.onTimerExpiredInsideScene();
                    return;
                }
                const sec = $gameTimer.seconds();
                if (sec !== this._lastSec) {
                    this._lastSec = sec;
                    this.redrawBoard();
                }
            }
            this.updatePointer();
            this.updateKeyboard();
        }
    }

    window.Scene_ConstructionPuzzle = Scene_ConstructionPuzzle;

    PluginManager.registerCommand(PLUGIN_NAME, "startLevel4Timer", () => {
        if ($gameSwitches) {
            $gameSwitches.setValue(Core().SWITCHES.L4_TIMER_ACTIVE, true);
            $gameSwitches.setValue(Core().SWITCHES.L4_DAWN_FAILED, false);
            $gameSwitches.setValue(Core().SWITCHES.L4_CONSTRUCTION_DONE, false);
        }
        if ($gameTimer) {
            $gameTimer.start(DURATION_SEC * 60);
        }
        AudioManager.playBgs({ name: "Clock", volume: 40, pitch: 100, pan: 0 });
    });

    PluginManager.registerCommand(PLUGIN_NAME, "stopLevel4Timer", () => {
        if ($gameSwitches) {
            $gameSwitches.setValue(Core().SWITCHES.L4_TIMER_ACTIVE, false);
        }
        if ($gameTimer) {
            $gameTimer.stop();
        }
        AudioManager.stopBgs();
    });

    PluginManager.registerCommand(PLUGIN_NAME, "startConstructionPuzzle", () => {
        SceneManager.push(Scene_ConstructionPuzzle);
    });
})();
