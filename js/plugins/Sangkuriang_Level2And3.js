//=============================================================================
// Sangkuriang_Level2And3.js
//=============================================================================

/*:
 * @target MZ
 * @plugindesc [Sangkuriang] Fase 3: Level 2 (Susun Urutan Cerita) dan Level 3 (Puzzle Identitas).
 * @author Tim Pengembang Sangkuriang
 *
 * @param level2Bgm
 * @text BGM Level 2 (Misteri)
 * @type file
 * @dir audio/bgm
 * @default Scene5
 * @desc Musik misteri dramatis untuk mini-game Susun Urutan Cerita.
 *
 * @param level3Bgm
 * @text BGM Level 3 (Pertemuan)
 * @type file
 * @dir audio/bgm
 * @default Scene3
 * @desc Musik misteri emosional untuk Puzzle Identitas Level 3.
 *
 * @command startStoryOrder
 * @text Mulai Level 2: Susun Urutan Cerita
 * @desc Membuka Scene_StoryOrder untuk mengurutkan panel cerita secara kronologis.
 *
 * @command startIdentityPuzzle
 * @text Mulai Puzzle Identitas Level 3
 * @desc Membuka Scene_IdentityPuzzle untuk menemukan bukti bekas luka di kepala Sangkuriang.
 *
 * @help Sangkuriang_Level2And3.js
 *
 * Fitur Fase 3:
 * 1. Scene_StoryOrder (Level 2 - Rahasia Masa Lalu):
 *    - 5 panel cerita diacak; pemain mengurutkannya secara kronologis (1–5)
 *      via drag-and-drop, klik tukar, maupun keyboard (Panah/WASD + Enter).
 *    - Tombol "Periksa Urutan" memberi umpan balik benar/salah per panel,
 *      plus tombol "Petunjuk".
 * 2. Scene_IdentityPuzzle (Level 3 - Pertemuan):
 *    - Layar inspeksi Sangkuriang dewasa dengan 4 titik bukti yang dapat
 *      diklik atau dipilih via keyboard.
 *    - Pemain harus menunjuk "Bekas Luka di Kepala" sebagai bukti identitas.
 */

(() => {
    "use strict";

    const PLUGIN_NAME = "Sangkuriang_Level2And3";
    const params = PluginManager.parameters(PLUGIN_NAME);
    const LEVEL2_BGM = String(params.level2Bgm || "Scene5");
    const LEVEL3_BGM = String(params.level3Bgm || "Scene3");

    const Core = () => window.SangkuriangCore;

    function shuffleGuaranteedDifferent(items) {
        const arr = items.slice();
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;
        }
        if (arr.every((it, idx) => it.order === idx + 1) && arr.length > 1) {
            const first = arr.shift();
            arr.push(first);
        }
        return arr;
    }

    //=========================================================================
    // 1. LEVEL 2: SCENE SUSUN URUTAN CERITA (Scene_StoryOrder)
    //=========================================================================
    const STORY_PANELS = [
        {
            order: 1,
            picture: "sk_story_01",
            title: "Masa Kecil Bersama Tumang",
            summary: "Dayang Sumbi membesarkan Sangkuriang di Parahyangan ditemani Tumang yang setia berburu."
        },
        {
            order: 2,
            picture: "sk_story_02",
            title: "Tragedi Perburuan di Hutan",
            summary: "Gagal mendapat rusa dan tak tahu Tumang ayahnya, Sangkuriang memanah Tumang dan menyerahkan hatinya."
        },
        {
            order: 3,
            picture: "sk_story_03",
            title: "Kemarahan dan Bekas Luka",
            summary: "Tahu hati itu milik Tumang, Dayang Sumbi murka dan memukul kepala Sangkuriang hingga berbekas luka."
        },
        {
            order: 4,
            picture: "sk_story_04",
            title: "Mengembara Meninggalkan Rumah",
            summary: "Merasa sedih dan terluka, Sangkuriang pergi mengembara jauh meninggalkan Parahyangan bertahun-tahun."
        },
        {
            order: 5,
            picture: "sk_story_05",
            title: "Pertemuan Kembali Setelah Dewasa",
            summary: "Setelah dewasa, Sangkuriang kembali ke tanah kelahirannya dan bertemu wanita jelita yang awet muda."
        }
    ];

    class Scene_StoryOrder extends Scene_Base {
        initialize() {
            super.initialize();
            this._panels = shuffleGuaranteedDifferent(STORY_PANELS);
            this._slotRects = [];
            this._selectedIdx = -1;
            this._kbFocusIdx = 0; // 0..4 = panel, 5 = Petunjuk, 6 = Periksa/Lanjut
            this._dragging = false;
            this._dragIdx = -1;
            this._dragX = 0;
            this._dragY = 0;
            this._checkedStates = null; // array boolean per slot setelah validasi
            this._completed = false;
            this._feedbackText = "Seret (drag-and-drop) atau klik dua panel untuk menukar posisinya sesuai urutan waktu (1 → 5).";
            this._feedbackColor = Core().THEME.cream;
            this._bitmaps = [];
        }

        create() {
            super.create();
            this._bgBmp = ImageManager.loadParallax("sk_parallax_map003");
            this._bitmaps.push(this._bgBmp);
            for (const sp of STORY_PANELS) {
                this._bitmaps.push(ImageManager.loadPicture(sp.picture));
            }
            this.computeLayout();
            this.createBackgroundLayer();
            this.createBoardLayer();
            this.createDragPreviewLayer();
            this.createButtons();
        }

        isReady() {
            return super.isReady() && this._bitmaps.every(b => b.isReady());
        }

        start() {
            super.start();
            AudioManager.playBgm({
                name: LEVEL2_BGM,
                volume: 75,
                pitch: 100,
                pan: 0
            });
            this.redrawBoard();
            this.startFadeIn(this.fadeSpeed(), false);
        }

        computeLayout() {
            this._slotRects = [];
            const startY = 114;
            const slotH = 74;
            const gap = 10;
            for (let i = 0; i < 5; i++) {
                this._slotRects.push(new Rectangle(36, startY + i * (slotH + gap), Graphics.width - 72, slotH));
            }
        }

        createBackgroundLayer() {
            this._bgSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            const bmp = this._bgSprite.bitmap;
            Core().drawScaledImage(bmp, this._bgBmp, 0, 0, Graphics.width, Graphics.height, "cover");
            bmp.fillRect(0, 0, Graphics.width, Graphics.height, "rgba(42, 26, 20, 0.84)");
            Core().drawBatikKawung(bmp, 0, 0, Graphics.width, Graphics.height, "rgba(200, 90, 50, 0.08)", 44);
            this.addChild(this._bgSprite);
        }

        createBoardLayer() {
            this._boardSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            this.addChild(this._boardSprite);
        }

        createDragPreviewLayer() {
            this._dragSprite = new Sprite(new Bitmap(Graphics.width - 72, 74));
            this._dragSprite.visible = false;
            this._dragSprite.opacity = 225;
            this.addChild(this._dragSprite);
        }

        createButtons() {
            const Button = Core().Button;
            this._hintBtn = new Button("Petunjuk", 160, 44, {
                variant: "secondary",
                fontSize: 19,
                onClick: () => this.showHint()
            });
            this._hintBtn.x = 36;
            this._hintBtn.y = 556;

            this._checkBtn = new Button("Periksa Urutan", 220, 44, {
                variant: "accent",
                fontSize: 20,
                onClick: () => this.validateOrder()
            });
            this._checkBtn.x = Graphics.width - 36 - 220;
            this._checkBtn.y = 556;

            this._nextBtn = new Button("Lanjut ke Level 3", 220, 44, {
                variant: "primary",
                fontSize: 20,
                onClick: () => this.finishStoryOrder()
            });
            this._nextBtn.x = Graphics.width - 36 - 220;
            this._nextBtn.y = 556;
            this._nextBtn.visible = false;

            this.addChild(this._hintBtn);
            this.addChild(this._checkBtn);
            this.addChild(this._nextBtn);
        }

        redrawBoard() {
            const bmp = this._boardSprite.bitmap;
            const c = Core().THEME;
            const p = Core().PALETTE;
            const mood = Core().MOODS.senja;
            const w = Graphics.width;
            bmp.clear();

            // Header bernuansa Senja Terakota
            Core().drawSundaPanel(bmp, 24, 14, w - 48, 86, {
                fill: mood.panel,
                border: mood.border,
                accent: mood.accent,
                cut: 10
            });
            bmp.fontFace = $gameSystem.mainFontFace();
            bmp.outlineColor = "rgba(18,12,8,0.9)";
            bmp.outlineWidth = 4;
            bmp.fontSize = 24;
            bmp.textColor = p.aksenKuning;
            bmp.drawText("Level 2: Rahasia Masa Lalu — Susun Urutan Cerita", 36, 20, w - 72, 30, "center");

            bmp.outlineWidth = 2;
            bmp.fontSize = 16;
            bmp.textColor = this._feedbackColor;
            bmp.drawText(this._feedbackText, 40, 56, w - 80, 34, "center");

            // Garis alur kronologi vertikal menghubungkan slot 1 -> 5
            bmp.fillRect(69, 145, 4, 340, "rgba(216, 156, 56, 0.45)");

            // Slot 1..5
            for (let i = 0; i < this._panels.length; i++) {
                const panel = this._panels[i];
                const r = this._slotRects[i];
                const isSelected = this._selectedIdx === i;
                const isDragged = this._dragging && this._dragIdx === i;
                const isKb = !this._completed && this._kbFocusIdx === i;

                let fill = p.lontar;
                let stroke = p.terakota;
                let numBg = p.kayuJati;

                if (this._checkedStates) {
                    if (this._checkedStates[i]) {
                        fill = "rgba(216, 246, 224, 0.96)";
                        stroke = "#2D8A4E";
                        numBg = "#2D8A4E";
                    } else {
                        fill = "rgba(255, 224, 220, 0.96)";
                        stroke = "#C0392B";
                        numBg = "#C0392B";
                    }
                }
                if (isSelected || isKb) {
                    fill = "#FFF6E3";
                    stroke = p.aksenKuning;
                }
                if (isDragged) {
                    fill = "rgba(234, 219, 192, 0.42)";
                }

                Core().drawSundaPanel(bmp, r.x, r.y, r.width, r.height, {
                    fill: fill,
                    border: stroke,
                    accent: p.aksenKuning,
                    cut: 8,
                    lineWidth: isKb || isSelected ? 3 : 2,
                    grainColor: "rgba(74, 45, 27, 0.04)"
                });

                // Badge nomor urutan bergaya gunungan
                Core().drawGununganPlaque(bmp, r.x + 10, r.y + 12, 50, 50, 10, numBg, p.aksenKuning, 2);
                bmp.outlineWidth = 3;
                bmp.fontSize = 24;
                bmp.textColor = c.goldBright;
                bmp.drawText(String(i + 1), r.x + 10, r.y + 18, 50, 38, "center");

                // Judul, ilustrasi adegan HD, & ringkasan panel
                if (!isDragged) {
                    Core().drawRoundedRect(bmp, r.x + 68, r.y + 8, 94, 58, 6, "#1B1410", p.terakota, 1.5);
                    const thumbBmp = ImageManager.loadPicture(panel.picture);
                    Core().drawScaledImage(bmp, thumbBmp, r.x + 70, r.y + 10, 90, 54, "cover");

                    bmp.outlineWidth = 0;
                    bmp.fontSize = 17;
                    bmp.textColor = c.woodDark;
                    bmp.drawText(panel.title, r.x + 172, r.y + 6, r.width - 248, 22, "left");

                    bmp.fontSize = 14;
                    bmp.textColor = c.inkDark;
                    Core().drawWrappedText(bmp, panel.summary, r.x + 172, r.y + 28, r.width - 248, 19, "left");

                    // Ikon pegangan geser di kanan
                    bmp.fontSize = 15;
                    bmp.textColor = isSelected ? "#9E6418" : c.inkMuted;
                    const tag = isSelected ? "Dipilih" : "≡ Geser";
                    bmp.drawText(tag, r.x + r.width - 74, r.y + 24, 64, 24, "center");
                }
            }

            // Footer bar
            Core().drawRoundedRect(bmp, 24, 544, w - 48, 66, 12, "rgba(32, 20, 14, 0.9)", c.gold, 2);
            bmp.outlineWidth = 2;
            bmp.fontSize = 14;
            bmp.textColor = "#E6D4B0";
            bmp.drawText(
                "Keyboard: Panah/WASD pindah, Enter pilih/tukar | Mouse: Seret atau klik 2 panel",
                210,
                558,
                350,
                38,
                "center"
            );

            this._hintBtn.setFocused(!this._completed && this._kbFocusIdx === 5);
            this._checkBtn.setFocused(!this._completed && this._kbFocusIdx === 6);
            this._nextBtn.setFocused(this._completed);
        }

        drawDragPreview(panel) {
            const bmp = this._dragSprite.bitmap;
            const c = Core().THEME;
            const w = bmp.width;
            const h = bmp.height;
            bmp.clear();
            Core().drawRoundedRect(bmp, 0, 0, w, h, 10, "#FFF6DA", c.goldBright, 3);
            Core().drawRoundedRect(bmp, 10, 12, 50, 50, 10, c.forestMid, c.gold, 2);
            bmp.fontFace = $gameSystem.mainFontFace();
            bmp.textColor = c.goldBright;
            bmp.fontSize = 22;
            bmp.drawText("⇄", 10, 18, 50, 38, "center");
            Core().drawRoundedRect(bmp, 68, 8, 94, 58, 6, "#1B1410", c.gold, 1.5);
            const thumbBmp = ImageManager.loadPicture(panel.picture);
            Core().drawScaledImage(bmp, thumbBmp, 70, 10, 90, 54, "cover");
            bmp.outlineWidth = 0;
            bmp.fontSize = 17;
            bmp.textColor = c.woodDark;
            bmp.drawText(panel.title, 172, 6, w - 188, 22, "left");
            bmp.fontSize = 14;
            bmp.textColor = c.inkDark;
            Core().drawWrappedText(bmp, panel.summary, 172, 28, w - 188, 19, "left");
        }

        swapPanels(idxA, idxB) {
            if (idxA === idxB || idxA < 0 || idxB < 0) {
                return;
            }
            const tmp = this._panels[idxA];
            this._panels[idxA] = this._panels[idxB];
            this._panels[idxB] = tmp;
            this._checkedStates = null;
            this._selectedIdx = -1;
            AudioManager.playSe({ name: "Book1", volume: 85, pitch: 105, pan: 0 });
            this._feedbackText = "Panel ditukar. Tekan 'Periksa Urutan' jika susunan dirasa sudah benar.";
            this._feedbackColor = Core().THEME.cream;
            this.redrawBoard();
        }

        validateOrder() {
            if (this._completed) {
                return;
            }
            this._checkedStates = this._panels.map((p, idx) => p.order === idx + 1);
            const correctCount = this._checkedStates.filter(Boolean).length;

            if (correctCount === this._panels.length) {
                this._completed = true;
                this._selectedIdx = -1;
                this._checkBtn.visible = false;
                this._hintBtn.setEnabled(false);
                this._nextBtn.visible = true;
                this._feedbackText = "Tepat sekali! Seluruh peristiwa tersusun secara kronologis.";
                this._feedbackColor = "#8CF5A8";
                AudioManager.playSe({ name: "Chime2", volume: 90, pitch: 100, pan: 0 });
                AudioManager.playMe({ name: "Item", volume: 85, pitch: 100, pan: 0 });
            } else {
                AudioManager.playSe({ name: "Buzzer1", volume: 85, pitch: 100, pan: 0 });
                this._feedbackText =
                    correctCount + " dari 5 panel sudah tepat (hijau). Perbaiki panel berwarna merah!";
                this._feedbackColor = "#FF9B8E";
            }
            this.redrawBoard();
        }

        showHint() {
            SoundManager.playOk();
            const wrongIdx = this._panels.findIndex((p, idx) => p.order !== idx + 1);
            if (wrongIdx === -1) {
                this._feedbackText = "Urutan sudah tepat! Tekan 'Periksa Urutan' untuk melanjutkan.";
                this._feedbackColor = "#8CF5A8";
            } else {
                const neededOrder = wrongIdx + 1;
                const neededPanel = STORY_PANELS.find(p => p.order === neededOrder);
                this._feedbackText =
                    "Petunjuk Posisi " + neededOrder + ": Cari peristiwa \"" + neededPanel.title + "\".";
                this._feedbackColor = "#FFE082";
            }
            this.redrawBoard();
        }

        finishStoryOrder() {
            SoundManager.playOk();
            if ($gameSwitches) {
                $gameSwitches.setValue(Core().SWITCHES.L2_STORY_DONE, true);
            }
            if ($gameVariables) {
                $gameVariables.setValue(Core().VARS.PROGRESS_LEVEL, 3);
            }
            this.popScene();
        }

        hitTestSlot(x, y) {
            for (let i = 0; i < this._slotRects.length; i++) {
                const r = this._slotRects[i];
                if (x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height) {
                    return i;
                }
            }
            return -1;
        }

        updatePointer() {
            if (this._completed) {
                return;
            }
            const x = TouchInput.x;
            const y = TouchInput.y;

            if (TouchInput.isTriggered()) {
                const hit = this.hitTestSlot(x, y);
                if (hit >= 0) {
                    this._kbFocusIdx = hit;
                    if (this._selectedIdx >= 0 && this._selectedIdx !== hit) {
                        this.swapPanels(this._selectedIdx, hit);
                        return;
                    }
                    AudioManager.playSe({ name: "Cursor2", volume: 80, pitch: 105, pan: 0 });
                    this._dragging = true;
                    this._dragIdx = hit;
                    this._dragOffsetX = x - this._slotRects[hit].x;
                    this._dragOffsetY = y - this._slotRects[hit].y;
                    this._dragStartX = x;
                    this._dragStartY = y;
                    this.drawDragPreview(this._panels[hit]);
                    this._dragSprite.x = this._slotRects[hit].x;
                    this._dragSprite.y = this._slotRects[hit].y;
                    this._dragSprite.visible = false;
                    this.redrawBoard();
                }
            } else if (this._dragging && TouchInput.isPressed()) {
                const dist = Math.hypot(x - this._dragStartX, y - this._dragStartY);
                if (dist > 8) {
                    this._dragSprite.visible = true;
                    this._dragSprite.x = Math.max(12, Math.min(Graphics.width - this._dragSprite.width - 12, x - this._dragOffsetX));
                    this._dragSprite.y = Math.max(100, Math.min(530, y - this._dragOffsetY));
                    this.redrawBoard();
                }
            } else if (this._dragging && TouchInput.isReleased()) {
                const hit = this.hitTestSlot(x, y);
                const fromIdx = this._dragIdx;
                const moved = this._dragSprite.visible;
                this._dragging = false;
                this._dragIdx = -1;
                this._dragSprite.visible = false;

                if (moved && hit >= 0 && hit !== fromIdx) {
                    this.swapPanels(fromIdx, hit);
                } else if (!moved && hit === fromIdx) {
                    // Klik tunggal: toggle pilih untuk ditukar dengan klik berikutnya
                    this._selectedIdx = this._selectedIdx === fromIdx ? -1 : fromIdx;
                    this.redrawBoard();
                } else {
                    this.redrawBoard();
                }
            }
        }

        updateKeyboard() {
            if (this._completed) {
                if (Input.isTriggered("ok")) {
                    this.finishStoryOrder();
                }
                return;
            }
            if (Input.isTriggered("up")) {
                SoundManager.playCursor();
                if (this._kbFocusIdx >= 5) {
                    this._kbFocusIdx = 4;
                } else {
                    this._kbFocusIdx = (this._kbFocusIdx + 4) % 5;
                }
                this.redrawBoard();
            } else if (Input.isTriggered("down")) {
                SoundManager.playCursor();
                if (this._kbFocusIdx < 4) {
                    this._kbFocusIdx++;
                } else if (this._kbFocusIdx === 4) {
                    this._kbFocusIdx = 6; // Ke Periksa Urutan
                } else {
                    this._kbFocusIdx = 0;
                }
                this.redrawBoard();
            } else if (Input.isTriggered("left") && this._kbFocusIdx >= 5) {
                SoundManager.playCursor();
                this._kbFocusIdx = 5;
                this.redrawBoard();
            } else if (Input.isTriggered("right") && this._kbFocusIdx >= 5) {
                SoundManager.playCursor();
                this._kbFocusIdx = 6;
                this.redrawBoard();
            } else if (Input.isTriggered("ok")) {
                if (this._kbFocusIdx === 5) {
                    this.showHint();
                } else if (this._kbFocusIdx === 6) {
                    this.validateOrder();
                } else {
                    if (this._selectedIdx === -1) {
                        AudioManager.playSe({ name: "Cursor2", volume: 85, pitch: 105, pan: 0 });
                        this._selectedIdx = this._kbFocusIdx;
                        this._feedbackText = "Panel " + (this._selectedIdx + 1) + " dipilih. Pilih panel tujuan untuk menukar.";
                        this._feedbackColor = Core().THEME.goldBright;
                        this.redrawBoard();
                    } else if (this._selectedIdx === this._kbFocusIdx) {
                        SoundManager.playCancel();
                        this._selectedIdx = -1;
                        this.redrawBoard();
                    } else {
                        this.swapPanels(this._selectedIdx, this._kbFocusIdx);
                    }
                }
            } else if (Input.isTriggered("cancel")) {
                if (this._selectedIdx >= 0) {
                    SoundManager.playCancel();
                    this._selectedIdx = -1;
                    this._feedbackText = "Pilihan dibatalkan.";
                    this.redrawBoard();
                }
            }
        }

        update() {
            super.update();
            if (!this.isActive()) {
                return;
            }
            this.updatePointer();
            this.updateKeyboard();
        }
    }

    //=========================================================================
    // 2. LEVEL 3: PUZZLE IDENTITAS (Scene_IdentityPuzzle)
    //=========================================================================
    const IDENTITY_HOTSPOTS = [
        {
            id: "scar",
            label: "Bekas Luka di Kepala",
            cx: 218,
            cy: 196,
            radius: 28,
            isCorrect: true,
            feedback:
                "BENAR! Bekas luka di kepala akibat pukulan sendok kayu Dayang Sumbi membuktikan bahwa pemuda ini adalah Sangkuriang, putranya sendiri!"
        },
        {
            id: "face",
            label: "Sorot Mata & Wajah",
            cx: 226,
            cy: 254,
            radius: 30,
            isCorrect: false,
            feedback:
                "Wajah Sangkuriang memang sudah berubah menjadi pemuda gagah dewasa. Cari tanda fisik permanen dari masa kecilnya!"
        },
        {
            id: "bow",
            label: "Busur & Perlengkapan Berburu",
            cx: 118,
            cy: 232,
            radius: 30,
            isCorrect: false,
            feedback:
                "Banyak pemburu di Tanah Parahyangan membawa busur. Ini belum cukup menjadi bukti tunggal hubungan ibu dan anak."
        },
        {
            id: "clothes",
            label: "Kain Tenun Pengembara",
            cx: 252,
            cy: 425,
            radius: 34,
            isCorrect: false,
            feedback:
                "Pakaian pengembara sudah berganti selama bertahun-tahun merantau. Periksa bagian tubuh yang menyimpan kenangan masa lalu!"
        }
    ];

    class Scene_IdentityPuzzle extends Scene_Base {
        initialize() {
            super.initialize();
            this._focusIdx = 0;
            this._inspectedWrong = new Set();
            this._completed = false;
            this._feedbackText =
                "Dayang Sumbi teringat pukulan sendok kayu di masa lalu. Klik atau pilih tanda bukti identitas pada Sangkuriang!";
            this._feedbackColor = Core().THEME.cream;
            this._tagRects = [];
            this._bitmaps = [];
            this._feedbackTypewriter = null;
            this._lastFeedbackLen = -1;
            this._enterTimer = 0;
            this._enterDone = true;
        }

        create() {
            super.create();
            this._feedbackTypewriter = new (Core().Typewriter)(Math.max(2, Core().FX.typewriterSpeed));
            this._bgBmp = ImageManager.loadParallax("sk_parallax_map003");
            this._charBmp = ImageManager.loadPicture("sk_bust_sangkuriang_luka");
            this._bitmaps.push(this._bgBmp, this._charBmp);

            this.computeLayout();
            this.createBackgroundLayer();
            this.createBoardLayer();
            this.createContinueButton();
        }

        isReady() {
            return super.isReady() && this._bitmaps.every(b => b.isReady());
        }

        start() {
            super.start();
            AudioManager.playBgm({
                name: LEVEL3_BGM,
                volume: 75,
                pitch: 100,
                pan: 0
            });
            this._feedbackTypewriter.setText(this._feedbackText);
            this._lastFeedbackLen = -1;
            this.redrawBoard();
            if (Core().FX.sceneTransition) {
                this._enterDone = false;
                this._enterTimer = 0;
                this._boardSprite.x = 36;
                this._boardSprite.opacity = 0;
                this._feedbackSprite.x = 36;
                this._feedbackSprite.opacity = 0;
            }
            this.startFadeIn(this.fadeSpeed(), false);
        }

        computeLayout() {
            this._tagRects = [];
            const startY = 236;
            const gap = 12;
            const h = 52;
            for (let i = 0; i < IDENTITY_HOTSPOTS.length; i++) {
                this._tagRects.push(new Rectangle(414, startY + i * (h + gap), 354, h));
            }
        }

        createBackgroundLayer() {
            this._bgSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            const bmp = this._bgSprite.bitmap;
            Core().drawScaledImage(bmp, this._bgBmp, 0, 0, Graphics.width, Graphics.height, "cover");
            bmp.fillRect(0, 0, Graphics.width, Graphics.height, "rgba(18, 16, 26, 0.80)");
            this.addChild(this._bgSprite);
        }

        createBoardLayer() {
            this._boardSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            this._feedbackSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            this.addChild(this._boardSprite);
            this.addChild(this._feedbackSprite);
        }

        createContinueButton() {
            const Button = Core().Button;
            this._continueBtn = new Button("Lanjut ke Level 4", 240, 46, {
                variant: "primary",
                fontSize: 20,
                onClick: () => this.finishPuzzle()
            });
            this._continueBtn.x = Graphics.width - 36 - 240;
            this._continueBtn.y = 550;
            this._continueBtn.visible = false;
            this.addChild(this._continueBtn);
        }

        redrawBoard() {
            const bmp = this._boardSprite.bitmap;
            const c = Core().THEME;
            const w = Graphics.width;
            bmp.clear();

            // Header
            Core().drawRoundedRect(bmp, 24, 16, w - 48, 76, 12, "rgba(38, 23, 14, 0.92)", c.gold, 2);
            bmp.fontFace = $gameSystem.mainFontFace();
            bmp.outlineColor = "rgba(0,0,0,0.85)";
            bmp.outlineWidth = 4;
            bmp.fontSize = 25;
            bmp.textColor = c.goldBright;
            bmp.drawText("Level 3: Puzzle Identitas — Ungkap Bukti Masa Lalu", 36, 22, w - 72, 30, "center");

            bmp.outlineWidth = 2;
            bmp.fontSize = 15;
            bmp.textColor = c.parchment;
            bmp.drawText("Klik titik inspeksi pada gambar Sangkuriang atau pilih opsi bukti di sebelah kanan", 36, 56, w - 72, 26, "center");

            // Frame potret kiri
            Core().drawRoundedRect(bmp, 36, 108, 356, 420, 14, "rgba(28, 18, 12, 0.94)", c.gold, 2.5);
            Core().drawScaledImage(bmp, this._charBmp, 54, 126, 320, 384, "contain");

            // Gambar penanda titik inspeksi (hotspot) pada potret
            const ctx = bmp.context;
            for (let i = 0; i < IDENTITY_HOTSPOTS.length; i++) {
                const hs = IDENTITY_HOTSPOTS[i];
                const isFocused = this._focusIdx === i;
                const isSolvedSpot = this._completed && hs.isCorrect;
                const isWrong = this._inspectedWrong.has(hs.id);

                let ringColor = c.goldBright;
                let fill = "rgba(247, 211, 114, 0.20)";
                if (isSolvedSpot) {
                    ringColor = "#55DF84";
                    fill = "rgba(85, 223, 132, 0.32)";
                } else if (isWrong) {
                    ringColor = "#E74C3C";
                    fill = "rgba(231, 76, 60, 0.22)";
                } else if (isFocused) {
                    ringColor = "#FFFFFF";
                    fill = "rgba(255, 255, 255, 0.25)";
                }

                ctx.save();
                ctx.beginPath();
                ctx.arc(hs.cx, hs.cy, hs.radius, 0, Math.PI * 2);
                ctx.fillStyle = fill;
                ctx.fill();
                ctx.lineWidth = isFocused || isSolvedSpot ? 4 : 2.5;
                ctx.strokeStyle = ringColor;
                ctx.stroke();

                // Nomor hotspot
                ctx.beginPath();
                ctx.arc(hs.cx + hs.radius - 6, hs.cy - hs.radius + 6, 12, 0, Math.PI * 2);
                ctx.fillStyle = isSolvedSpot ? "#2D8A4E" : isWrong ? "#C0392B" : c.woodDark;
                ctx.fill();
                ctx.lineWidth = 1.5;
                ctx.strokeStyle = c.goldBright;
                ctx.stroke();
                ctx.restore();
                bmp._baseTexture.update();

                bmp.outlineWidth = 2;
                bmp.fontSize = 14;
                bmp.textColor = c.cream;
                bmp.drawText(String(i + 1), hs.cx + hs.radius - 18, hs.cy - hs.radius - 5, 24, 22, "center");
            }

            // Panel analisis kanan
            Core().drawRoundedRect(bmp, 404, 108, 376, 116, 12, "rgba(243, 229, 195, 0.96)", c.parchmentBorder, 2);
            bmp.outlineWidth = 0;
            bmp.fontSize = 17;
            bmp.textColor = c.woodDark;
            bmp.drawText("Catatan Dayang Sumbi:", 420, 116, 344, 24, "left");
            bmp.fontSize = 15;
            bmp.textColor = c.inkDark;
            Core().drawWrappedText(
                bmp,
                "\"Sebelum berpisah dulu, aku pernah memukul kepala anakku dalam kemarahan sehingga membekas seumur hidup. Aku harus memastikan apakah ia benar-benar Sangkuriang!\"",
                420,
                142,
                344,
                21,
                "left"
            );

            // Daftar tombol bukti kanan
            for (let i = 0; i < IDENTITY_HOTSPOTS.length; i++) {
                const hs = IDENTITY_HOTSPOTS[i];
                const r = this._tagRects[i];
                const isFocused = !this._completed && this._focusIdx === i;
                const isSolved = this._completed && hs.isCorrect;
                const isWrong = this._inspectedWrong.has(hs.id);

                let fill = "rgba(48, 30, 18, 0.92)";
                let stroke = c.gold;
                if (isSolved) {
                    fill = "rgba(34, 82, 50, 0.95)";
                    stroke = "#6BE08E";
                } else if (isWrong) {
                    fill = "rgba(92, 32, 28, 0.90)";
                    stroke = "#E74C3C";
                } else if (isFocused) {
                    fill = "rgba(76, 54, 28, 0.96)";
                    stroke = c.goldBright;
                }

                Core().drawRoundedRect(bmp, r.x, r.y, r.width, r.height, 10, fill, stroke, isFocused || isSolved ? 3 : 2);
                bmp.outlineWidth = 2;
                bmp.fontSize = 18;
                bmp.textColor = isSolved ? "#B9F6CA" : c.cream;
                bmp.drawText((i + 1) + ". " + hs.label, r.x + 16, r.y + 11, r.width - 32, 28, "left");
            }

            // Kotak umpan balik bawah (bingkai statis, teks digambar oleh _feedbackSprite via Typewriter)
            Core().drawRoundedRect(bmp, 24, 538, w - 48, 70, 12, "rgba(30, 18, 12, 0.94)", c.gold, 2);
            this.redrawFeedbackText();

            this._continueBtn.setFocused(this._completed);
        }

        redrawFeedbackText() {
            const visible = this._feedbackTypewriter ? this._feedbackTypewriter.visibleText() : this._feedbackText;
            if (visible.length === this._lastFeedbackLen) {
                return;
            }
            this._lastFeedbackLen = visible.length;
            const bmp = this._feedbackSprite.bitmap;
            const w = Graphics.width;
            bmp.clear();
            bmp.fontFace = $gameSystem.mainFontFace();
            bmp.outlineWidth = 2;
            bmp.fontSize = 16;
            bmp.textColor = this._feedbackColor;
            const fbWidth = this._completed ? w - 320 : w - 80;
            Core().drawWrappedText(bmp, visible, 40, 548, fbWidth, 24, "left");
        }

        inspectHotspot(index) {
            if (this._completed) {
                return;
            }
            const hs = IDENTITY_HOTSPOTS[index];
            if (!hs) {
                return;
            }
            this._focusIdx = index;
            if (hs.isCorrect) {
                this._completed = true;
                this._feedbackText = hs.feedback;
                this._feedbackColor = "#8CF5A8";
                this._continueBtn.visible = true;
                AudioManager.playSe({ name: "Chime2", volume: 90, pitch: 100, pan: 0 });
                AudioManager.playMe({ name: "Shock1", volume: 80, pitch: 100, pan: 0 });
            } else {
                this._inspectedWrong.add(hs.id);
                this._feedbackText = hs.feedback;
                this._feedbackColor = "#FF9B8E";
                AudioManager.playSe({ name: "Buzzer1", volume: 85, pitch: 100, pan: 0 });
            }
            this._feedbackTypewriter.setText(this._feedbackText);
            this._lastFeedbackLen = -1;
            this.redrawBoard();
        }

        finishPuzzle() {
            SoundManager.playOk();
            if ($gameSwitches) {
                $gameSwitches.setValue(Core().SWITCHES.L3_IDENTITY_DONE, true);
            }
            if ($gameVariables) {
                $gameVariables.setValue(Core().VARS.PROGRESS_LEVEL, 4);
            }
            this.popScene();
        }

        updatePointer() {
            if (this._completed || !TouchInput.isTriggered()) {
                return;
            }
            const x = TouchInput.x;
            const y = TouchInput.y;

            for (let i = 0; i < IDENTITY_HOTSPOTS.length; i++) {
                const hs = IDENTITY_HOTSPOTS[i];
                if (Math.hypot(x - hs.cx, y - hs.cy) <= hs.radius + 8) {
                    AudioManager.playSe({ name: "Decision1", volume: 80, pitch: 105, pan: 0 });
                    this.inspectHotspot(i);
                    return;
                }
                const r = this._tagRects[i];
                if (x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height) {
                    AudioManager.playSe({ name: "Decision1", volume: 80, pitch: 105, pan: 0 });
                    this.inspectHotspot(i);
                    return;
                }
            }
        }

        updateKeyboard() {
            if (this._completed) {
                if (Input.isTriggered("ok")) {
                    this.finishPuzzle();
                }
                return;
            }
            if (Input.isTriggered("up") || Input.isTriggered("left")) {
                SoundManager.playCursor();
                this._focusIdx = (this._focusIdx + IDENTITY_HOTSPOTS.length - 1) % IDENTITY_HOTSPOTS.length;
                this.redrawBoard();
            } else if (Input.isTriggered("down") || Input.isTriggered("right")) {
                SoundManager.playCursor();
                this._focusIdx = (this._focusIdx + 1) % IDENTITY_HOTSPOTS.length;
                this.redrawBoard();
            } else if (Input.isTriggered("ok")) {
                AudioManager.playSe({ name: "Decision1", volume: 80, pitch: 105, pan: 0 });
                this.inspectHotspot(this._focusIdx);
            }
        }

        update() {
            super.update();
            if (!this._enterDone) {
                this._enterTimer++;
                const t = Math.min(1, this._enterTimer / 16);
                const ease = 1 - Math.pow(1 - t, 3);
                const ox = Math.round(36 * (1 - ease));
                const alpha = Math.round(255 * ease);
                this._boardSprite.x = ox;
                this._boardSprite.opacity = alpha;
                this._feedbackSprite.x = ox;
                this._feedbackSprite.opacity = alpha;
                if (t >= 1) {
                    this._enterDone = true;
                }
            }
            if (this._feedbackTypewriter && this._feedbackTypewriter.update()) {
                this.redrawFeedbackText();
            }
            if (!this.isActive()) {
                return;
            }
            this.updatePointer();
            this.updateKeyboard();
        }
    }

    window.Scene_StoryOrder = Scene_StoryOrder;
    window.Scene_IdentityPuzzle = Scene_IdentityPuzzle;

    PluginManager.registerCommand(PLUGIN_NAME, "startStoryOrder", () => {
        SceneManager.push(Scene_StoryOrder);
    });

    PluginManager.registerCommand(PLUGIN_NAME, "startIdentityPuzzle", () => {
        SceneManager.push(Scene_IdentityPuzzle);
    });
})();
