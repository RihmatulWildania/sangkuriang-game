//=============================================================================
// Sangkuriang_Level1Clues.js
//=============================================================================

/*:
 * @target MZ
 * @plugindesc [Sangkuriang] Fase 2: HUD Petunjuk Level 1 (Hutan Sunda) dan Scene_CharacterMatch (Puzzle Pengenalan Tokoh).
 * @author Tim Pengembang Sangkuriang
 *
 * @param clueTotal
 * @text Jumlah Total Clue Level 1
 * @type number
 * @min 1
 * @max 10
 * @default 5
 * @desc Jumlah petunjuk yang harus dikumpulkan di Hutan Sunda.
 *
 * @param puzzleBgm
 * @text BGM Puzzle Tokoh
 * @type file
 * @dir audio/bgm
 * @default Town4
 * @desc Musik latar saat menyelesaikan Puzzle Pengenalan Tokoh.
 *
 * @command startCharacterMatch
 * @text Mulai Puzzle Pengenalan Tokoh
 * @desc Membuka Scene_CharacterMatch untuk mencocokkan 3 tokoh dengan deskripsinya.
 *
 * @help Sangkuriang_Level1Clues.js
 *
 * Fitur Fase 2:
 * 1. HUD penampil jumlah petunjuk terkumpul pada Map Level 1 (Hutan Sunda).
 * 2. Scene_CharacterMatch (subclass Scene_Base):
 *    - Mencocokkan 3 tokoh (Dayang Sumbi, Sangkuriang, Tumang) dengan 3 deskripsi acak.
 *    - Mendukung drag-and-drop garis, klik berurutan untuk menarik garis, dan keyboard.
 *    - SFX klik saat menarik garis, ding (Chime2) jika benar, buzz (Buzzer1) jika salah.
 *    - Tombol "Petunjuk" di bawah layar yang memberi hint edukatif.
 */

(() => {
    "use strict";

    const PLUGIN_NAME = "Sangkuriang_Level1Clues";
    const params = PluginManager.parameters(PLUGIN_NAME);
    const CLUE_TOTAL = Number(params.clueTotal || 5);
    const PUZZLE_BGM = String(params.puzzleBgm || "Town4");

    const Core = () => window.SangkuriangCore;

    //=========================================================================
    // 1. HUD PETUNJUK DI MAP LEVEL 1
    //=========================================================================
    class Sprite_Level1Hud extends Sprite {
        constructor() {
            super(new Bitmap(330, 86));
            this.x = 14;
            this.y = 14;
            this._lastCount = -1;
            this.visible = false;
            this.refresh();
        }

        isActiveLevel1() {
            if (!$gameMap || !$gameSwitches || !$gameVariables) {
                return false;
            }
            return (
                $gameMap.mapId() === Core().MAPS.LEVEL1_FOREST &&
                !$gameSwitches.value(Core().SWITCHES.L1_PUZZLE_DONE)
            );
        }

        update() {
            super.update();
            const active = this.isActiveLevel1();
            this.visible = active;
            if (!active) {
                return;
            }
            const count = $gameVariables.value(Core().VARS.L1_CLUE_COUNT);
            if (count !== this._lastCount) {
                this._lastCount = count;
                this.refresh();
            }
        }

        refresh() {
            const bmp = this.bitmap;
            const p = Core().PALETTE;
            const mood = Core().MOODS.hutan;
            const count = $gameVariables ? $gameVariables.value(Core().VARS.L1_CLUE_COUNT) : 0;
            bmp.clear();

            Core().drawSundaPanel(bmp, 0, 0, 326, 86, {
                fill: mood.panel,
                border: mood.border,
                accent: mood.accent,
                cut: 8,
                shadow: false
            });
            Core().drawIcon(bmp, "petunjuk", 12, 10, 24);
            bmp.fontFace = $gameSystem ? $gameSystem.mainFontFace() : "rmmz-mainfont";
            bmp.outlineColor = "rgba(18,12,8,0.9)";
            bmp.outlineWidth = 3;

            bmp.fontSize = 17;
            bmp.textColor = p.aksenKuning;
            bmp.drawText("Level 1: Hutan Sunda", 42, 10, 270, 24, "left");

            bmp.fontSize = 17;
            bmp.textColor = p.lontar;
            bmp.drawText("Petunjuk: " + count + " / " + CLUE_TOTAL, 14, 38, 150, 22, "left");

            // Bilah progres 5 segmen petunjuk
            for (let i = 0; i < CLUE_TOTAL; i++) {
                const bx = 172 + i * 28;
                const filled = i < count;
                bmp.fillRect(bx, 42, 22, 12, filled ? p.aksenKuning : "rgba(234,219,192,0.18)");
            }

            bmp.fontSize = 12;
            bmp.outlineWidth = 2;
            bmp.textColor = "#D4C2A0";
            bmp.drawText("Dekati kilauan lalu tekan Spasi/Enter atau Klik", 14, 62, 298, 18, "left");
        }
    }

    const _Scene_Map_createDisplayObjects = Scene_Map.prototype.createDisplayObjects;
    Scene_Map.prototype.createDisplayObjects = function() {
        _Scene_Map_createDisplayObjects.call(this);
        this._sangkuriangL1Hud = new Sprite_Level1Hud();
        this.addChild(this._sangkuriangL1Hud);
    };

    //=========================================================================
    // 2. DATA PUZZLE PENGENALAN TOKOH
    //=========================================================================
    const CHARACTER_PAIRS = [
        {
            id: "dayang_sumbi",
            name: "Dayang Sumbi",
            role: "Ibu Sangkuriang",
            picture: "sk_bust_dayang_sumbi",
            description:
                "Putri cantik dan bijaksana di Tanah Parahyangan yang gemar menenun kain. Ia teguh menepati janjinya dan menjunjung kejujuran.",
            hint: "Petunjuk: Tokoh perempuan penenun di Tanah Parahyangan yang sangat teguh memegang janjinya."
        },
        {
            id: "sangkuriang",
            name: "Sangkuriang",
            role: "Pemuda Pemburu",
            picture: "sk_bust_sangkuriang",
            description:
                "Pemuda pemburu yang pemberani dan tangkas di hutan Parahyangan. Ia belum mengetahui rahasia asal-usul keluarganya.",
            hint: "Petunjuk: Pemuda pemburu pemberani yang sedang mencari jati dirinya di hutan Sunda."
        },
        {
            id: "tumang",
            name: "Tumang",
            role: "Anjing Sakti",
            picture: "sk_bust_tumang",
            description:
                "Anjing sakti titisan dewa yang setia menemani berburu di rimba Sunda. Ia menyimpan rahasia sebagai ayah kandung sang pemuda.",
            hint: "Petunjuk: Anjing setia titisan dewa yang sebenarnya adalah ayah kandung Sangkuriang."
        }
    ];

    function shuffleCopy(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy;
    }

    //=========================================================================
    // 3. SCENE PUZZLE PENGENALAN TOKOH (Drag-and-Drop / Klik / Keyboard)
    //=========================================================================
    class Scene_CharacterMatch extends Scene_Base {
        initialize() {
            super.initialize();
            this._leftItems = CHARACTER_PAIRS.slice();
            this._rightItems = shuffleCopy(CHARACTER_PAIRS);
            // Pastikan susunan kanan tidak identik 100% jika memungkinkan
            if (this._rightItems.every((item, i) => item.id === this._leftItems[i].id)) {
                const first = this._rightItems.shift();
                this._rightItems.push(first);
            }
            this._matchedIds = new Set();
            this._matchedLines = []; // { leftIdx, rightIdx }
            this._selectedLeft = -1;
            this._selectedRight = -1;
            this._dragging = false;
            this._dragFromSide = null; // "left" | "right"
            this._dragFromIndex = -1;
            this._flashLine = null; // { leftIdx, rightIdx, timer, color }

            // Fokus keyboard: column "left" | "right" | "bottom"
            this._kbCol = "left";
            this._kbLeftIdx = 0;
            this._kbRightIdx = 0;
            this._hasWrongAttempt = false;
            this._completed = false;
            this._feedbackText = "Tarik garis (seret atau klik) untuk mencocokkan tokoh dengan deskripsinya!";
            this._feedbackColor = Core().THEME.cream;
            this._bitmaps = [];
        }

        create() {
            super.create();
            for (const item of CHARACTER_PAIRS) {
                this._bitmaps.push(ImageManager.loadPicture(item.picture));
            }
            this._bgBmp = ImageManager.loadParallax("sk_parallax_map002");
            this._bitmaps.push(this._bgBmp);

            this.computeLayout();
            this.createBackgroundLayer();
            this.createBoardLayer();
            this.createLineLayer();
            this.createBottomControls();
        }

        isReady() {
            return super.isReady() && this._bitmaps.every(b => b.isReady());
        }

        start() {
            super.start();
            AudioManager.playBgm({
                name: PUZZLE_BGM,
                volume: 75,
                pitch: 100,
                pan: 0
            });
            this.redrawBoard();
            this.redrawLines();
            this.startFadeIn(this.fadeSpeed(), false);
        }

        computeLayout() {
            this._leftRects = [];
            this._rightRects = [];
            const startY = 128;
            const gapY = 18;
            const cardH = 112;
            const leftX = 36;
            const leftW = 280;
            const rightX = 418;
            const rightW = 362;

            for (let i = 0; i < 3; i++) {
                const y = startY + i * (cardH + gapY);
                this._leftRects.push(new Rectangle(leftX, y, leftW, cardH));
                this._rightRects.push(new Rectangle(rightX, y, rightW, cardH));
            }
        }

        createBackgroundLayer() {
            this._bgSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            const bmp = this._bgSprite.bitmap;
            Core().drawScaledImage(bmp, this._bgBmp, 0, 0, Graphics.width, Graphics.height, "cover");
            bmp.fillRect(0, 0, Graphics.width, Graphics.height, "rgba(23, 41, 29, 0.84)");
            Core().drawBatikKawung(bmp, 0, 0, Graphics.width, Graphics.height, "rgba(216, 156, 56, 0.06)", 44);
            this.addChild(this._bgSprite);
        }

        createBoardLayer() {
            this._boardSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            this.addChild(this._boardSprite);
        }

        createLineLayer() {
            this._lineSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            this.addChild(this._lineSprite);
        }

        createBottomControls() {
            const Button = Core().Button;
            this._helpBtn = new Button("? Bantuan", 124, 34, {
                variant: "secondary",
                fontSize: 15,
                onClick: () => this.showHelpGuide()
            });
            this._helpBtn.x = Graphics.width - 36 - 124;
            this._helpBtn.y = 20;
            this.addChild(this._helpBtn);

            this._hintBtn = new Button("Petunjuk", 170, 44, {
                variant: "accent",
                fontSize: 20,
                onClick: () => this.showHint()
            });
            this._hintBtn.x = 36;
            this._hintBtn.y = 556;
            this.addChild(this._hintBtn);

            this._continueBtn = new Button("Lanjut ke Level 2", 230, 44, {
                variant: "primary",
                fontSize: 20,
                onClick: () => this.finishPuzzle()
            });
            this._continueBtn.x = Graphics.width - 36 - 230;
            this._continueBtn.y = 556;
            this._continueBtn.visible = false;
            this.addChild(this._continueBtn);
        }

        getLeftAnchor(idx) {
            const r = this._leftRects[idx];
            return { x: r.x + r.width + 6, y: r.y + r.height / 2 };
        }

        getRightAnchor(idx) {
            const r = this._rightRects[idx];
            return { x: r.x - 6, y: r.y + r.height / 2 };
        }

        redrawBoard() {
            const bmp = this._boardSprite.bitmap;
            const c = Core().THEME;
            const p = Core().PALETTE;
            const mood = Core().MOODS.hutan;
            const w = Graphics.width;
            bmp.clear();

            // Header bernuansa Rimba Sunda + indikator progres
            Core().drawSundaPanel(bmp, 24, 14, w - 48, 88, {
                fill: mood.panel,
                border: mood.border,
                accent: mood.accent,
                cut: 10
            });
            bmp.fontFace = $gameSystem.mainFontFace();
            bmp.outlineColor = "rgba(18,12,8,0.9)";
            bmp.outlineWidth = 4;
            bmp.fontSize = 25;
            bmp.textColor = p.aksenKuning;
            bmp.drawText("Puzzle Pengenalan Tokoh", 40, 20, w - 220, 32, "left");

            bmp.outlineWidth = 2;
            bmp.fontSize = 15;
            bmp.textColor = p.lontar;
            bmp.drawText(`Pasangan: ${this._matchedIds.size} / 3`, w - 310, 26, 134, 24, "right");

            bmp.fontSize = 16;
            bmp.textColor = this._feedbackColor;
            bmp.drawText(this._feedbackText, 40, 60, w - 80, 28, "left");

            // Label kolom
            bmp.fontSize = 15;
            bmp.textColor = "#D8C6A2";
            bmp.drawText("TOKOH CERITA", 36, 106, 280, 20, "center");
            bmp.drawText("DESKRIPSI KARAKTER", 418, 106, 362, 20, "center");

            // Kartu Tokoh (Kiri)
            for (let i = 0; i < this._leftItems.length; i++) {
                const item = this._leftItems[i];
                const r = this._leftRects[i];
                const matched = this._matchedIds.has(item.id);
                const isSelected = this._selectedLeft === i || (this._dragging && this._dragFromSide === "left" && this._dragFromIndex === i);
                const isKbFocus = !this._completed && this._kbCol === "left" && this._kbLeftIdx === i;

                let fill = "rgba(48, 30, 18, 0.92)";
                let stroke = c.gold;
                if (matched) {
                    fill = "rgba(34, 82, 50, 0.92)";
                    stroke = "#6BE08E";
                } else if (isSelected || isKbFocus) {
                    fill = "rgba(74, 52, 26, 0.95)";
                    stroke = c.goldBright;
                }

                Core().drawRoundedRect(bmp, r.x, r.y, r.width, r.height, 12, fill, stroke, isKbFocus || isSelected ? 3 : 2);

                // Foto placeholder
                Core().drawRoundedRect(bmp, r.x + 10, r.y + 12, 84, 88, 8, "#20130C", c.parchmentBorder, 1.5);
                const picBmp = ImageManager.loadPicture(item.picture);
                Core().drawScaledImage(bmp, picBmp, r.x + 12, r.y + 14, 80, 84, "contain");

                bmp.outlineWidth = 3;
                bmp.fontSize = 21;
                bmp.textColor = matched ? "#B9F6CA" : c.goldBright;
                bmp.drawText(item.name, r.x + 106, r.y + 20, r.width - 122, 28, "left");

                bmp.outlineWidth = 2;
                bmp.fontSize = 15;
                bmp.textColor = c.cream;
                bmp.drawText(item.role, r.x + 106, r.y + 50, r.width - 122, 24, "left");

                if (matched) {
                    Core().drawIcon(bmp, "benar", r.x + 104, r.y + 78, 20);
                    bmp.fontSize = 14;
                    bmp.textColor = "#7CF29C";
                    bmp.drawText("Cocok", r.x + 128, r.y + 78, r.width - 144, 22, "left");
                }

                // Titik simpul koneksi kanan
                this.drawNodeDot(bmp, r.x + r.width + 6, r.y + r.height / 2, matched ? "#6BE08E" : isSelected ? c.goldBright : c.gold);
            }

            // Kartu Deskripsi (Kanan)
            for (let j = 0; j < this._rightItems.length; j++) {
                const item = this._rightItems[j];
                const r = this._rightRects[j];
                const matched = this._matchedIds.has(item.id);
                const isSelected = this._selectedRight === j || (this._dragging && this._dragFromSide === "right" && this._dragFromIndex === j);
                const isKbFocus = !this._completed && this._kbCol === "right" && this._kbRightIdx === j;

                let fill = "rgba(243, 229, 195, 0.96)";
                let stroke = c.parchmentBorder;
                if (matched) {
                    fill = "rgba(210, 242, 218, 0.96)";
                    stroke = "#2D8A4E";
                } else if (isSelected || isKbFocus) {
                    fill = "#FFF8E3";
                    stroke = c.goldBright;
                }

                Core().drawRoundedRect(bmp, r.x, r.y, r.width, r.height, 12, fill, stroke, isKbFocus || isSelected ? 3 : 2);

                bmp.outlineWidth = 0;
                bmp.fontSize = 16;
                bmp.textColor = c.inkDark;
                Core().drawWrappedText(bmp, item.description, r.x + 16, r.y + 14, r.width - 28, 22, "left");

                this.drawNodeDot(bmp, r.x - 6, r.y + r.height / 2, matched ? "#6BE08E" : isSelected ? c.goldBright : c.gold);
            }

            // Bar bantuan kontrol bawah
            Core().drawRoundedRect(bmp, 24, 544, w - 48, 66, 12, "rgba(32, 20, 12, 0.9)", c.gold, 2);
            bmp.outlineWidth = 2;
            bmp.fontSize = 14;
            bmp.textColor = "#E6D4B0";
            if (!this._completed) {
                bmp.drawText(
                    "Mouse/Sentuh: Seret atau klik kiri→kanan | Keyboard: Panah/WASD + Enter, H: Petunjuk",
                    220,
                    558,
                    340,
                    38,
                    "center"
                );
            } else {
                bmp.textColor = "#9BF0B4";
                bmp.fontSize = 16;
                bmp.drawText("Semua tokoh berhasil dicocokkan! Tekan Lanjut untuk ke Level 2.", 220, 566, 320, 28, "center");
            }

            this._hintBtn.setFocused(!this._completed && this._kbCol === "bottom");
            this._continueBtn.setFocused(this._completed);
        }

        drawNodeDot(bmp, cx, cy, color) {
            const ctx = bmp.context;
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, 8, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = "#24160E";
            ctx.stroke();
            ctx.restore();
            bmp._baseTexture.update();
        }

        drawConnectionLine(bmp, x1, y1, x2, y2, color, width = 5, dashed = false) {
            const ctx = bmp.context;
            ctx.save();
            ctx.beginPath();
            if (dashed) {
                ctx.setLineDash([8, 6]);
            }
            const midX = (x1 + x2) / 2;
            ctx.moveTo(x1, y1);
            ctx.bezierCurveTo(midX, y1, midX, y2, x2, y2);
            ctx.strokeStyle = "rgba(0,0,0,0.45)";
            ctx.lineWidth = width + 3;
            ctx.stroke();

            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.stroke();
            ctx.restore();
            bmp._baseTexture.update();
        }

        redrawLines(pointerX = null, pointerY = null) {
            const bmp = this._lineSprite.bitmap;
            bmp.clear();

            // Garis pasangan benar permanen
            for (const pair of this._matchedLines) {
                const a = this.getLeftAnchor(pair.leftIdx);
                const b = this.getRightAnchor(pair.rightIdx);
                this.drawConnectionLine(bmp, a.x, a.y, b.x, b.y, "#55DF84", 5, false);
            }

            // Garis flash jika baru salah
            if (this._flashLine && this._flashLine.timer > 0) {
                const a = this.getLeftAnchor(this._flashLine.leftIdx);
                const b = this.getRightAnchor(this._flashLine.rightIdx);
                this.drawConnectionLine(bmp, a.x, a.y, b.x, b.y, "#E74C3C", 5, true);
            }

            // Garis aktif saat drag atau saat memilih satu sisi (mouse/keyboard)
            if (this._dragging && pointerX !== null && pointerY !== null) {
                const start = this._dragFromSide === "left"
                    ? this.getLeftAnchor(this._dragFromIndex)
                    : this.getRightAnchor(this._dragFromIndex);
                this.drawConnectionLine(bmp, start.x, start.y, pointerX, pointerY, "#F7D372", 4, true);
            } else if (this._selectedLeft >= 0) {
                const a = this.getLeftAnchor(this._selectedLeft);
                let tx = TouchInput.x || (a.x + 80);
                let ty = TouchInput.y || a.y;
                if (this._kbCol === "right") {
                    const b = this.getRightAnchor(this._kbRightIdx);
                    tx = b.x;
                    ty = b.y;
                }
                this.drawConnectionLine(bmp, a.x, a.y, tx, ty, "#F7D372", 4, true);
            } else if (this._selectedRight >= 0) {
                const b = this.getRightAnchor(this._selectedRight);
                const tx = TouchInput.x || (b.x - 80);
                const ty = TouchInput.y || b.y;
                this.drawConnectionLine(bmp, b.x, b.y, tx, ty, "#F7D372", 4, true);
            }
        }

        hitTestCard(x, y) {
            for (let i = 0; i < this._leftRects.length; i++) {
                const r = this._leftRects[i];
                if (x >= r.x && x <= r.x + r.width + 18 && y >= r.y && y <= r.y + r.height) {
                    return { side: "left", index: i };
                }
            }
            for (let j = 0; j < this._rightRects.length; j++) {
                const r = this._rightRects[j];
                if (x >= r.x - 18 && x <= r.x + r.width && y >= r.y && y <= r.y + r.height) {
                    return { side: "right", index: j };
                }
            }
            return null;
        }

        tryMatch(leftIdx, rightIdx) {
            const leftItem = this._leftItems[leftIdx];
            const rightItem = this._rightItems[rightIdx];
            if (!leftItem || !rightItem) {
                return;
            }
            if (this._matchedIds.has(leftItem.id) || this._matchedIds.has(rightItem.id)) {
                return;
            }
            if (leftItem.id === rightItem.id) {
                AudioManager.playSe({ name: "Chime2", volume: 90, pitch: 100, pan: 0 });
                this._matchedIds.add(leftItem.id);
                this._matchedLines.push({ leftIdx, rightIdx });
                this._selectedLeft = -1;
                this._selectedRight = -1;
                this._feedbackText = "Benar! " + leftItem.name + " berhasil dicocokkan.";
                this._feedbackColor = "#8CF5A8";

                if (this._matchedIds.size >= CHARACTER_PAIRS.length) {
                    this._completed = true;
                    this._continueBtn.visible = true;
                    this._hintBtn.setEnabled(false);
                    this._feedbackText = "Selamat! Semua 3 tokoh cerita telah kamu kenali.";
                    this._feedbackColor = "#F7D372";
                    AudioManager.playMe({ name: "Item", volume: 85, pitch: 100, pan: 0 });
                } else {
                    // Geser fokus keyboard ke item kiri yang belum cocok
                    this._kbCol = "left";
                    const nextIdx = this._leftItems.findIndex(it => !this._matchedIds.has(it.id));
                    if (nextIdx >= 0) {
                        this._kbLeftIdx = nextIdx;
                    }
                }
            } else {
                AudioManager.playSe({ name: "Buzzer1", volume: 85, pitch: 100, pan: 0 });
                this._hasWrongAttempt = true;
                this._flashLine = { leftIdx, rightIdx, timer: 32 };
                this._selectedLeft = -1;
                this._selectedRight = -1;
                this._kbCol = "left";
                this._feedbackText = "Belum tepat! Klik tombol 'Petunjuk' di bawah jika butuh bantuan.";
                this._feedbackColor = "#FF9B8E";
            }
            this.redrawBoard();
            this.redrawLines();
        }

        showHelpGuide() {
            SoundManager.playOk();
            this._feedbackText =
                "Cara Bermain: Seret atau klik kartu Tokoh di kiri lalu sambungkan ke Deskripsi yang sesuai di kanan!";
            this._feedbackColor = "#AED6F1";
            this.redrawBoard();
        }

        showHint() {
            SoundManager.playOk();
            const unmatched = this._leftItems.find(it => !this._matchedIds.has(it.id));
            if (unmatched) {
                this._feedbackText = unmatched.hint;
                this._feedbackColor = "#FFE082";
            } else {
                this._feedbackText = "Semua pasangan sudah benar! Tekan 'Lanjut ke Level 2'.";
            }
            this.redrawBoard();
        }

        finishPuzzle() {
            SoundManager.playOk();
            if ($gameSwitches) {
                $gameSwitches.setValue(Core().SWITCHES.L1_PUZZLE_DONE, true);
            }
            if ($gameVariables) {
                $gameVariables.setValue(Core().VARS.PROGRESS_LEVEL, 2);
            }
            this.popScene();
        }

        updatePointerInteraction() {
            if (this._completed) {
                return;
            }
            const x = TouchInput.x;
            const y = TouchInput.y;

            if (TouchInput.isTriggered()) {
                const hit = this.hitTestCard(x, y);
                if (hit) {
                    const item = hit.side === "left" ? this._leftItems[hit.index] : this._rightItems[hit.index];
                    if (this._matchedIds.has(item.id)) {
                        return;
                    }
                    // Jika klik pasangan sisi berlawanan dari seleksi klik sebelumnya
                    if (hit.side === "right" && this._selectedLeft >= 0) {
                        AudioManager.playSe({ name: "Decision1", volume: 80, pitch: 110, pan: 0 });
                        this.tryMatch(this._selectedLeft, hit.index);
                        return;
                    }
                    if (hit.side === "left" && this._selectedRight >= 0) {
                        AudioManager.playSe({ name: "Decision1", volume: 80, pitch: 110, pan: 0 });
                        this.tryMatch(hit.index, this._selectedRight);
                        return;
                    }

                    // Mulai tarik garis (drag atau seleksi awal)
                    AudioManager.playSe({ name: "Cursor2", volume: 85, pitch: 105, pan: 0 });
                    this._dragging = true;
                    this._dragFromSide = hit.side;
                    this._dragFromIndex = hit.index;
                    if (hit.side === "left") {
                        this._selectedLeft = hit.index;
                        this._selectedRight = -1;
                        this._kbLeftIdx = hit.index;
                    } else {
                        this._selectedRight = hit.index;
                        this._selectedLeft = -1;
                        this._kbRightIdx = hit.index;
                    }
                    this.redrawBoard();
                    this.redrawLines(x, y);
                }
            } else if (this._dragging && TouchInput.isPressed()) {
                this.redrawLines(x, y);
            } else if (this._dragging && TouchInput.isReleased()) {
                const hit = this.hitTestCard(x, y);
                const fromSide = this._dragFromSide;
                const fromIdx = this._dragFromIndex;
                this._dragging = false;
                this._dragFromSide = null;
                this._dragFromIndex = -1;

                if (hit && hit.side !== fromSide) {
                    AudioManager.playSe({ name: "Decision1", volume: 80, pitch: 110, pan: 0 });
                    if (fromSide === "left") {
                        this.tryMatch(fromIdx, hit.index);
                    } else {
                        this.tryMatch(hit.index, fromIdx);
                    }
                } else {
                    // Tetap simpan seleksi klik agar user bisa klik kartu pasangan tanpa harus drag
                    this.redrawBoard();
                    this.redrawLines();
                }
            } else if (this._selectedLeft >= 0 || this._selectedRight >= 0) {
                if (TouchInput.isMoved()) {
                    this.redrawLines(x, y);
                }
            }
        }

        updateKeyboardInteraction() {
            if (this._completed) {
                if (Input.isTriggered("ok")) {
                    this.finishPuzzle();
                }
                return;
            }

            if (Input.isTriggered("up")) {
                SoundManager.playCursor();
                if (this._kbCol === "bottom") {
                    this._kbCol = "left";
                } else if (this._kbCol === "left") {
                    this._kbLeftIdx = (this._kbLeftIdx + 2) % 3;
                } else {
                    this._kbRightIdx = (this._kbRightIdx + 2) % 3;
                }
                this.redrawBoard();
                this.redrawLines();
            } else if (Input.isTriggered("down")) {
                SoundManager.playCursor();
                if (this._kbCol === "left") {
                    if (this._kbLeftIdx === 2) {
                        this._kbCol = "bottom";
                    } else {
                        this._kbLeftIdx = (this._kbLeftIdx + 1) % 3;
                    }
                } else if (this._kbCol === "right") {
                    this._kbRightIdx = (this._kbRightIdx + 1) % 3;
                } else {
                    this._kbCol = "left";
                    this._kbLeftIdx = 0;
                }
                this.redrawBoard();
                this.redrawLines();
            } else if (Input.isTriggered("right")) {
                if (this._kbCol === "left") {
                    const leftItem = this._leftItems[this._kbLeftIdx];
                    if (!this._matchedIds.has(leftItem.id)) {
                        AudioManager.playSe({ name: "Cursor2", volume: 85, pitch: 105, pan: 0 });
                        this._selectedLeft = this._kbLeftIdx;
                        this._kbCol = "right";
                        this.redrawBoard();
                        this.redrawLines();
                    }
                }
            } else if (Input.isTriggered("left")) {
                if (this._kbCol === "right") {
                    SoundManager.playCancel();
                    this._selectedLeft = -1;
                    this._kbCol = "left";
                    this.redrawBoard();
                    this.redrawLines();
                }
            } else if (Input.isTriggered("ok")) {
                if (this._kbCol === "bottom") {
                    this.showHint();
                } else if (this._kbCol === "left") {
                    const leftItem = this._leftItems[this._kbLeftIdx];
                    if (!this._matchedIds.has(leftItem.id)) {
                        AudioManager.playSe({ name: "Cursor2", volume: 85, pitch: 105, pan: 0 });
                        this._selectedLeft = this._kbLeftIdx;
                        this._kbCol = "right";
                        this.redrawBoard();
                        this.redrawLines();
                    }
                } else if (this._kbCol === "right" && this._selectedLeft >= 0) {
                    AudioManager.playSe({ name: "Decision1", volume: 80, pitch: 110, pan: 0 });
                    this.tryMatch(this._selectedLeft, this._kbRightIdx);
                }
            } else if (Input.isTriggered("cancel")) {
                if (this._selectedLeft >= 0 || this._selectedRight >= 0 || this._kbCol === "right") {
                    SoundManager.playCancel();
                    this._selectedLeft = -1;
                    this._selectedRight = -1;
                    this._kbCol = "left";
                    this.redrawBoard();
                    this.redrawLines();
                }
            }
        }

        update() {
            super.update();
            if (!this.isActive()) {
                return;
            }
            if (this._flashLine && this._flashLine.timer > 0) {
                this._flashLine.timer--;
                if (this._flashLine.timer === 0) {
                    this._flashLine = null;
                    this.redrawLines();
                }
            }
            this.updatePointerInteraction();
            this.updateKeyboardInteraction();
        }
    }

    window.Scene_CharacterMatch = Scene_CharacterMatch;

    PluginManager.registerCommand(PLUGIN_NAME, "startCharacterMatch", () => {
        SceneManager.push(Scene_CharacterMatch);
    });
})();
