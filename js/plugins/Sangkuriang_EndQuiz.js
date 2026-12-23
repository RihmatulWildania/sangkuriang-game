//=============================================================================
// Sangkuriang_EndQuiz.js
//=============================================================================

/*:
 * @target MZ
 * @plugindesc [Sangkuriang] Fase 5: Ringkasan Edukatif Level 5, Kuis Evaluasi, Layar Hasil/Penghargaan, dan Main Lagi.
 * @author Tim Pengembang Sangkuriang
 *
 * @param passThreshold
 * @text Ambang Nilai Penghargaan
 * @type number
 * @min 0
 * @max 100
 * @default 70
 * @desc Nilai minimum (0-100) untuk memperoleh layar penghargaan pencapaian.
 *
 * @param level4BonusPoints
 * @text Bonus Skor Level 4
 * @type number
 * @min 0
 * @max 30
 * @default 10
 * @desc Tambahan poin bonus apabila pemain menyelesaikan konstruksi Level 4 sebelum fajar.
 *
 * @param quizBgm
 * @text BGM Kuis Evaluasi
 * @type file
 * @dir audio/bgm
 * @default Theme4
 * @desc Musik tradisional bernuansa tenang untuk Kuis Evaluasi.
 *
 * @param victoryMe
 * @text ME Fanfare Kemenangan
 * @type file
 * @dir audio/me
 * @default Victory1
 * @desc Fanfare penghargaan ketika pemain menyelesaikan evaluasi.
 *
 * @command playLevel5Cutscene
 * @text Putar Cutscene Sinematik Level 5
 * @desc Memutar cutscene sinematik Sangkuriang menendang perahu menjadi Gunung Tangkuban Perahu.
 *
 * @command showLevel5Moral
 * @text Tampilkan Edukasi Level 5 & Mulai Kuis
 * @desc Membuka Scene_Level5Summary (asal-usul Tangkuban Perahu & pesan moral) lalu lanjut ke Scene_Quiz.
 *
 * @command startQuiz
 * @text Mulai Kuis Evaluasi Langsung
 * @desc Membuka Scene_Quiz secara langsung.
 *
 * @help Sangkuriang_EndQuiz.js
 *
 * Fitur Fase 5:
 * 1. Scene_Level5Summary: penjelasan edukatif asal-usul Gunung Tangkuban Perahu
 *    dan pesan moral legenda, lalu transisi ke Kuis Evaluasi.
 * 2. Scene_Quiz: kuis pilihan ganda menggunakan window.SangkuriangQuizData,
 *    mendukung mouse/sentuh dan keyboard (Panah/WASD + Enter), dengan SFX benar/salah
 *    serta pembahasan singkat per soal.
 * 3. Scene_FinalResult: menampilkan nilai akhir, status bonus Level 4,
 *    layar pencapaian/penghargaan bila nilai >= passThreshold, dan tombol "Main Lagi"
 *    (reset seluruh switch/variabel/item lalu kembali ke Menu Utama) serta "Keluar".
 */

(() => {
    "use strict";

    const PLUGIN_NAME = "Sangkuriang_EndQuiz";
    const params = PluginManager.parameters(PLUGIN_NAME);
    const PASS_THRESHOLD = Number(params.passThreshold || 70);
    const LEVEL4_BONUS = Number(params.level4BonusPoints || 10);
    const QUIZ_BGM = String(params.quizBgm || "Theme4");
    const VICTORY_ME = String(params.victoryMe || "Victory1");

    const Core = () => window.SangkuriangCore;

    //=========================================================================
    // 1. SCENE EDUKASI ASAL-USUL TANGKUBAN PERAHU & PESAN MORAL
    //=========================================================================
    class Scene_Level5Summary extends Scene_Base {
        initialize() {
            super.initialize();
            this._bitmaps = [];
        }

        create() {
            super.create();
            this._bgBmp = ImageManager.loadTitle1("sk_title_bg");
            this._bitmaps.push(this._bgBmp);
            this.createBackgroundLayer();
            this.createContentLayer();
            this.createActionButton();
        }

        isReady() {
            return super.isReady() && this._bitmaps.every(b => b.isReady());
        }

        start() {
            super.start();
            AudioManager.stopBgs();
            AudioManager.playBgm({
                name: QUIZ_BGM,
                volume: 75,
                pitch: 100,
                pan: 0
            });
            this.drawContent();
            this.startFadeIn(this.fadeSpeed(), false);
        }

        createBackgroundLayer() {
            this._bgSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            const bmp = this._bgSprite.bitmap;
            Core().drawScaledImage(bmp, this._bgBmp, 0, 0, Graphics.width, Graphics.height, "cover");
            bmp.fillRect(0, 0, Graphics.width, Graphics.height, "rgba(18, 22, 18, 0.78)");
            this.addChild(this._bgSprite);
        }

        createContentLayer() {
            this._contentSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            this.addChild(this._contentSprite);
        }

        createActionButton() {
            const Button = Core().Button;
            this._quizBtn = new Button("Mulai Kuis Evaluasi", 260, 46, {
                variant: "primary",
                fontSize: 20,
                onClick: () => this.gotoQuiz()
            });
            this._quizBtn.x = (Graphics.width - 260) / 2;
            this._quizBtn.y = 550;
            this._quizBtn.setFocused(true);
            this.addChild(this._quizBtn);
        }

        drawContent() {
            const bmp = this._contentSprite.bitmap;
            const c = Core().THEME;
            const w = Graphics.width;
            bmp.clear();

            // Header bernuansa Fajar Parahyangan
            const p = Core().PALETTE;
            const mood = Core().MOODS.fajar;
            Core().drawSundaPanel(bmp, 30, 20, w - 60, 68, {
                fill: mood.panel,
                border: mood.border,
                accent: mood.accent,
                cut: 10
            });
            bmp.fontFace = $gameSystem.mainFontFace();
            bmp.outlineColor = "rgba(18,12,8,0.9)";
            bmp.outlineWidth = 4;
            bmp.fontSize = 26;
            bmp.textColor = p.aksenKuning;
            bmp.drawText("Makna Legenda Gunung Tangkuban Perahu", 44, 28, w - 88, 34, "center");

            // Komposisi 2 Kolom Berdampingan (variasi layout dari kartu bertumpuk)
            const colW = (w - 92) / 2;
            // Kolom Kiri: Asal-usul (Lontar hangat)
            Core().drawSundaPanel(bmp, 34, 106, colW, 424, {
                fill: p.lontar,
                border: p.terakota,
                accent: p.aksenKuning,
                cut: 12
            });
            Core().drawBatikKawung(bmp, 40, 112, colW - 12, 46, "rgba(140, 75, 43, 0.12)", 28);
            bmp.outlineWidth = 0;
            bmp.fontSize = 19;
            bmp.textColor = p.tanahGelap;
            bmp.drawText("1. Asal-Usul & Geografi Sunda", 50, 120, colW - 32, 28, "left");
            bmp.fontSize = 17;
            bmp.textColor = p.tanahGelap;
            Core().drawWrappedText(
                bmp,
                "Dalam bahasa Sunda, 'tangkuban' berarti tertelungkup/terbalik dan 'parahu' berarti perahu.\n\n" +
                "Perahu raksasa yang ditendang Sangkuriang dipercaya berubah menjadi Gunung Tangkuban Perahu di utara Cekungan Bandung, Jawa Barat.\n\n" +
                "Legenda ini juga merekam ingatan budaya masyarakat Sunda tentang terbentuk dan surutnya Danau Bandung Purba akibat aktivitas alam Parahyangan.",
                50,
                164,
                colW - 32,
                25,
                "left"
            );

            // Kolom Kanan: Pesan Moral (Kayu gelap kontras)
            const rightX = 34 + colW + 24;
            Core().drawSundaPanel(bmp, rightX, 106, colW, 424, {
                fill: "rgba(32, 22, 16, 0.94)",
                border: p.aksenKuning,
                accent: p.aksenSenja,
                cut: 12
            });
            bmp.outlineWidth = 2;
            bmp.fontSize = 19;
            bmp.textColor = p.aksenKuning;
            bmp.drawText("2. Nilai Edukasi & Pesan Moral", rightX + 16, 120, colW - 32, 28, "left");
            bmp.outlineWidth = 0;
            bmp.fontSize = 17;
            bmp.textColor = p.lontar;
            Core().drawWrappedText(
                bmp,
                "• Tanggung Jawab: Seperti Dayang Sumbi yang menepati ucapannya, setiap janji dan tugas harus dijalankan dengan penuh tanggung jawab.\n\n" +
                "• Kejujuran & Keterbukaan: Berkomunikasi jujur mencegah kesalahpahaman dan tragedi di masa depan.\n\n" +
                "• Pengendalian Emosi: Amarah yang tidak terkendali membuat Sangkuriang bertindak gegabah dan menanggung penyesalan.",
                rightX + 16,
                164,
                colW - 32,
                25,
                "left"
            );
        }

        gotoQuiz() {
            SoundManager.playOk();
            SceneManager.goto(Scene_Quiz);
        }

        update() {
            super.update();
            if (this.isActive() && Input.isTriggered("ok")) {
                this.gotoQuiz();
            }
        }
    }

    //=========================================================================
    // 2. SCENE KUIS EVALUASI (Scene_Quiz)
    //=========================================================================
    class Scene_Quiz extends Scene_Base {
        initialize() {
            super.initialize();
            this._questions = (window.SangkuriangQuizData || []).slice();
            this._qIndex = 0;
            this._correctCount = 0;
            this._focusOptIdx = 0;
            this._answered = false;
            this._chosenIdx = -1;
            this._optionRects = [];
            this._bitmaps = [];
        }

        create() {
            super.create();
            this._bgBmp = ImageManager.loadTitle1("sk_title_bg");
            this._bitmaps.push(this._bgBmp);
            this.computeLayout();
            this.createBackgroundLayer();
            this.createBoardLayer();
            this.createNextButton();
        }

        isReady() {
            return super.isReady() && this._bitmaps.every(b => b.isReady());
        }

        start() {
            super.start();
            AudioManager.playBgm({
                name: QUIZ_BGM,
                volume: 75,
                pitch: 100,
                pan: 0
            });
            if ($gameVariables) {
                $gameVariables.setValue(Core().VARS.PROGRESS_LEVEL, 6);
            }
            this.redrawBoard();
            this.startFadeIn(this.fadeSpeed(), false);
        }

        computeLayout() {
            this._optionRects = [];
            const startY = 248;
            const h = 52;
            const gap = 10;
            for (let i = 0; i < 4; i++) {
                this._optionRects.push(new Rectangle(40, startY + i * (h + gap), Graphics.width - 80, h));
            }
        }

        createBackgroundLayer() {
            this._bgSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            const bmp = this._bgSprite.bitmap;
            Core().drawScaledImage(bmp, this._bgBmp, 0, 0, Graphics.width, Graphics.height, "cover");
            bmp.fillRect(0, 0, Graphics.width, Graphics.height, "rgba(18, 22, 20, 0.80)");
            this.addChild(this._bgSprite);
        }

        createBoardLayer() {
            this._boardSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            this.addChild(this._boardSprite);
        }

        createNextButton() {
            const Button = Core().Button;
            this._nextBtn = new Button("Soal Berikutnya", 220, 44, {
                variant: "primary",
                fontSize: 19,
                onClick: () => this.nextQuestion()
            });
            this._nextBtn.x = Graphics.width - 40 - 220;
            this._nextBtn.y = 556;
            this._nextBtn.visible = false;
            this.addChild(this._nextBtn);
        }

        redrawBoard() {
            const bmp = this._boardSprite.bitmap;
            const c = Core().THEME;
            const w = Graphics.width;
            const q = this._questions[this._qIndex];
            bmp.clear();

            if (!q) {
                return;
            }

            // Header skor & bilah progres kuis
            const p = Core().PALETTE;
            Core().drawSundaPanel(bmp, 30, 14, w - 60, 62, {
                fill: Core().MOODS.sogan.panel,
                border: p.terakota,
                accent: p.aksenKuning,
                cut: 8
            });
            bmp.fontFace = $gameSystem.mainFontFace();
            bmp.outlineColor = "rgba(18,12,8,0.9)";
            bmp.outlineWidth = 3;
            bmp.fontSize = 21;
            bmp.textColor = p.aksenKuning;
            bmp.drawText(`Kuis Evaluasi — Soal ${this._qIndex + 1} / ${this._questions.length}`, 48, 20, 420, 30, "left");

            bmp.fontSize = 18;
            bmp.textColor = "#A8F0BE";
            const currentScore = Math.round((this._correctCount / Math.max(1, this._questions.length)) * 100);
            bmp.drawText(`Skor: ${currentScore}  (${this._correctCount} Benar)`, w - 280, 22, 232, 26, "right");

            // Bilah progres soal
            const barW = w - 96;
            bmp.fillRect(48, 56, barW, 8, "rgba(234,219,192,0.18)");
            const fillW = Math.round((barW * (this._qIndex + 1)) / Math.max(1, this._questions.length));
            bmp.fillRect(48, 56, fillW, 8, p.aksenKuning);

            // Kotak pertanyaan lontar
            Core().drawSundaPanel(bmp, 30, 86, w - 60, 148, {
                fill: p.lontar,
                border: p.terakota,
                accent: p.aksenKuning,
                cut: 10
            });
            bmp.outlineWidth = 0;
            bmp.fontSize = 15;
            bmp.textColor = p.rimba;
            bmp.drawText("Kategori: " + q.category, 50, 96, w - 100, 22, "left");

            bmp.fontSize = 21;
            bmp.textColor = p.tanahGelap;
            Core().drawWrappedText(bmp, q.question, 50, 126, w - 100, 28, "left");

            // 4 Pilihan jawaban A-D
            const letters = ["A", "B", "C", "D"];
            for (let i = 0; i < 4; i++) {
                const r = this._optionRects[i];
                const isFocused = !this._answered && this._focusOptIdx === i;
                const isCorrectOpt = i === q.correctIndex;
                const isChosen = this._chosenIdx === i;

                let fill = "rgba(48, 30, 18, 0.94)";
                let stroke = c.gold;
                let txtColor = c.cream;

                if (this._answered) {
                    if (isCorrectOpt) {
                        fill = "rgba(32, 92, 54, 0.96)";
                        stroke = "#6BE08E";
                        txtColor = "#D8FFE3";
                    } else if (isChosen && !isCorrectOpt) {
                        fill = "rgba(112, 34, 28, 0.96)";
                        stroke = "#FF6B5B";
                        txtColor = "#FFD8D4";
                    } else {
                        fill = "rgba(38, 24, 16, 0.72)";
                        stroke = "#785D3E";
                    }
                } else if (isFocused) {
                    fill = "rgba(78, 54, 26, 0.98)";
                    stroke = c.goldBright;
                }

                Core().drawRoundedRect(bmp, r.x, r.y, r.width, r.height, 10, fill, stroke, isFocused || (this._answered && isCorrectOpt) ? 3 : 1.5);
                bmp.outlineWidth = 2;
                bmp.fontSize = 18;
                bmp.textColor = txtColor;
                bmp.drawText(`${letters[i]}.  ${q.options[i] || ""}`, r.x + 18, r.y + 10, r.width - 36, 32, "left");
            }

            // Panel pembahasan bawah
            Core().drawRoundedRect(bmp, 30, 498, w - 60, 110, 12, "rgba(26, 18, 12, 0.94)", c.gold, 2);
            bmp.outlineWidth = 2;
            if (this._answered) {
                const isRight = this._chosenIdx === q.correctIndex;
                Core().drawIcon(bmp, isRight ? "benar" : "salah", 48, 507, 22);
                bmp.fontSize = 17;
                bmp.textColor = isRight ? "#8CF5A8" : "#FF9B8E";
                bmp.drawText(
                    isRight ? "Jawaban Benar!" : `Jawaban Kurang Tepat (Benar: ${letters[q.correctIndex]})`,
                    76,
                    506,
                    w - 124,
                    24,
                    "left"
                );
                bmp.fontSize = 15;
                bmp.textColor = c.cream;
                Core().drawWrappedText(bmp, q.explanation, 48, 532, w - 300, 22, "left");
            } else {
                bmp.fontSize = 16;
                bmp.textColor = "#E6D4B0";
                bmp.drawText(
                    "Pilih salah satu jawaban (A, B, C, atau D) dengan klik atau tombol Panah + Enter.",
                    48,
                    536,
                    w - 96,
                    28,
                    "center"
                );
            }

            this._nextBtn.setLabel(
                this._qIndex >= this._questions.length - 1 ? "Lihat Hasil Akhir" : "Soal Berikutnya"
            );
            this._nextBtn.setFocused(this._answered);
        }

        selectOption(optIdx) {
            if (this._answered) {
                return;
            }
            const q = this._questions[this._qIndex];
            if (!q) {
                return;
            }
            this._answered = true;
            this._chosenIdx = optIdx;
            this._focusOptIdx = optIdx;

            if (optIdx === q.correctIndex) {
                this._correctCount++;
                AudioManager.playSe({ name: "Chime2", volume: 90, pitch: 100, pan: 0 });
            } else {
                AudioManager.playSe({ name: "Buzzer1", volume: 85, pitch: 100, pan: 0 });
            }
            this._nextBtn.visible = true;
            this.redrawBoard();
        }

        nextQuestion() {
            if (!this._answered) {
                return;
            }
            SoundManager.playOk();
            if (this._qIndex < this._questions.length - 1) {
                this._qIndex++;
                this._answered = false;
                this._chosenIdx = -1;
                this._focusOptIdx = 0;
                this._nextBtn.visible = false;
                this.redrawBoard();
            } else {
                this.finishQuiz();
            }
        }

        finishQuiz() {
            const total = Math.max(1, this._questions.length);
            const rawQuizScore = Math.round((this._correctCount / total) * 100);
            const l4Success = $gameVariables ? $gameVariables.value(Core().VARS.L4_STATUS_SUCCESS) === 1 : false;
            const bonus = l4Success ? LEVEL4_BONUS : 0;
            const finalScore = Math.min(100, rawQuizScore + bonus);

            if ($gameVariables) {
                $gameVariables.setValue(Core().VARS.QUIZ_CORRECT, this._correctCount);
                $gameVariables.setValue(Core().VARS.QUIZ_FINAL_SCORE, finalScore);
            }
            SceneManager.goto(Scene_FinalResult);
        }

        updatePointer() {
            if (this._answered || !TouchInput.isTriggered()) {
                return;
            }
            const x = TouchInput.x;
            const y = TouchInput.y;
            for (let i = 0; i < this._optionRects.length; i++) {
                const r = this._optionRects[i];
                if (x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height) {
                    this.selectOption(i);
                    return;
                }
            }
        }

        updateKeyboard() {
            if (this._answered) {
                if (Input.isTriggered("ok")) {
                    this.nextQuestion();
                }
                return;
            }
            if (Input.isTriggered("up")) {
                SoundManager.playCursor();
                this._focusOptIdx = (this._focusOptIdx + 3) % 4;
                this.redrawBoard();
            } else if (Input.isTriggered("down")) {
                SoundManager.playCursor();
                this._focusOptIdx = (this._focusOptIdx + 1) % 4;
                this.redrawBoard();
            } else if (Input.isTriggered("ok")) {
                this.selectOption(this._focusOptIdx);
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
    // 3. SCENE HASIL AKHIR & PENGHARGAAN (Scene_FinalResult)
    //=========================================================================
    class Scene_FinalResult extends Scene_Base {
        initialize() {
            super.initialize();
            this._focusBtnIdx = 0; // 0: Main Lagi, 1: Keluar
            this._bitmaps = [];
            this._targetScore = 0;
            this._displayScore = 0;
            this._lastDrawnScore = -1;
            this._scoreTimer = 0;
        }

        create() {
            super.create();
            this._bgBmp = ImageManager.loadTitle1("sk_title_bg");
            this._medalBmp = ImageManager.loadPicture("sk_medal_award");
            this._bitmaps.push(this._bgBmp, this._medalBmp);
            this.createBackgroundLayer();
            this.createResultLayer();
            this.createExitOverlay();
            this.createButtons();
        }

        isReady() {
            return super.isReady() && this._bitmaps.every(b => b.isReady());
        }

        start() {
            super.start();
            const finalScore = $gameVariables ? $gameVariables.value(Core().VARS.QUIZ_FINAL_SCORE) : 0;
            const passed = finalScore >= PASS_THRESHOLD;
            AudioManager.stopBgm();
            AudioManager.stopBgs();
            AudioManager.playMe({
                name: passed ? VICTORY_ME : "Item",
                volume: 85,
                pitch: 100,
                pan: 0
            });
            this.drawResult();
            this.startFadeIn(this.fadeSpeed(), false);
        }

        createBackgroundLayer() {
            this._bgSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            const bmp = this._bgSprite.bitmap;
            Core().drawScaledImage(bmp, this._bgBmp, 0, 0, Graphics.width, Graphics.height, "cover");
            bmp.fillRect(0, 0, Graphics.width, Graphics.height, "rgba(18, 20, 18, 0.80)");
            this.addChild(this._bgSprite);
        }

        createResultLayer() {
            this._resultSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            this._scoreSprite = new Sprite(new Bitmap(Graphics.width, 68));
            this._scoreSprite.y = 196;
            this.addChild(this._resultSprite);
            this.addChild(this._scoreSprite);
        }

        createExitOverlay() {
            this._exitNotice = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            this._exitNotice.visible = false;
            const bmp = this._exitNotice.bitmap;
            bmp.fillAll("rgba(14, 10, 8, 0.92)");
            Core().drawRoundedRect(bmp, 148, 220, Graphics.width - 296, 170, 14, "#2E1A0F", "#E0AD45", 2);
            bmp.fontSize = 24;
            bmp.textColor = "#F7D372";
            bmp.drawText("Terima Kasih Telah Bermain!", 160, 250, Graphics.width - 320, 36, "center");
            bmp.fontSize = 18;
            bmp.textColor = "#FBF4E2";
            bmp.drawText("Anda dapat menutup jendela atau tab browser ini.", 160, 305, Graphics.width - 320, 32, "center");
            this.addChild(this._exitNotice);
        }

        createButtons() {
            const Button = Core().Button;
            this._replayBtn = new Button("Main Lagi", 210, 48, {
                variant: "primary",
                fontSize: 21,
                onClick: () => this.onReplay()
            });
            this._replayBtn.x = Graphics.width / 2 - 225;
            this._replayBtn.y = 536;

            this._exitBtn = new Button("Keluar", 210, 48, {
                variant: "secondary",
                fontSize: 21,
                onClick: () => this.onExit()
            });
            this._exitBtn.x = Graphics.width / 2 + 15;
            this._exitBtn.y = 536;

            this.addChild(this._replayBtn);
            this.addChild(this._exitBtn);
            this.updateButtonFocus();
        }

        updateButtonFocus() {
            this._replayBtn.setFocused(this._focusBtnIdx === 0);
            this._exitBtn.setFocused(this._focusBtnIdx === 1);
        }

        drawResult() {
            const bmp = this._resultSprite.bitmap;
            const c = Core().THEME;
            const w = Graphics.width;
            const totalQ = (window.SangkuriangQuizData || []).length || 10;
            const correct = $gameVariables ? $gameVariables.value(Core().VARS.QUIZ_CORRECT) : 0;
            const finalScore = $gameVariables ? $gameVariables.value(Core().VARS.QUIZ_FINAL_SCORE) : 0;
            const l4Success = $gameVariables ? $gameVariables.value(Core().VARS.L4_STATUS_SUCCESS) === 1 : false;
            const l4Rem = $gameVariables ? $gameVariables.value(Core().VARS.L4_REMAINING_SEC) : 0;
            const passed = finalScore >= PASS_THRESHOLD;
            const rawQuizScore = Math.round((correct / totalQ) * 100);

            const p = Core().PALETTE;
            const mood = Core().MOODS.fajar;
            this._targetScore = finalScore;
            this._displayScore = 0;
            this._lastDrawnScore = -1;
            this._scoreTimer = 0;

            bmp.clear();

            // Bingkai sertifikat / hasil akhir bernuansa Fajar Parahyangan
            Core().drawSundaPanel(bmp, 56, 22, w - 112, 494, {
                fill: mood.panel,
                border: passed ? p.aksenKuning : p.terakota,
                accent: p.aksenSenja,
                cut: 16,
                lineWidth: 3
            });
            Core().drawBatikKawung(bmp, 68, 34, w - 136, 48, "rgba(216, 156, 56, 0.12)", 30);

            bmp.fontFace = $gameSystem.mainFontFace();
            bmp.outlineColor = "rgba(18,12,8,0.9)";
            bmp.outlineWidth = 4;

            bmp.fontSize = 30;
            bmp.textColor = p.aksenKuning;
            bmp.drawText(passed ? "SELAMAT! EVALUASI TUNTAS" : "HASIL AKHIR EVALUASI", 84, 34, w - 168, 38, "center");

            // Medali penghargaan HD di tengah atas (sesuai storyboard)
            if (this._medalBmp && this._medalBmp.isReady()) {
                Core().drawScaledImage(bmp, this._medalBmp, (w - 122) / 2, 76, 122, 122, "contain");
            }

            bmp.outlineWidth = 2;
            bmp.fontSize = 15;
            bmp.textColor = "#D8C6A2";
            bmp.drawText("SKOR AKHIR (Skala 0–100)", 84, 266, w - 168, 22, "center");

            // Lencana Penghargaan
            Core().drawSundaPanel(bmp, 96, 294, w - 192, 62, {
                fill: passed ? "rgba(38, 74, 50, 0.94)" : "rgba(74, 45, 27, 0.90)",
                border: passed ? "#7CF29C" : p.aksenKuning,
                accent: p.lontar,
                cut: 10
            });
            bmp.fontSize = 19;
            bmp.textColor = passed ? "#B9F6CA" : p.lontar;
            if (passed) {
                Core().drawIcon(bmp, "bintang", 112, 302, 24);
                Core().drawIcon(bmp, "bintang", w - 136, 302, 24);
            }
            bmp.drawText(
                passed ? "PENGHARGAAN: PENJAGA LEGENDA PARAHYANGAN" : "TERUS SEMANGAT MEMPELAJARI KISAH NUSANTARA",
                142,
                299,
                w - 284,
                28,
                "center"
            );
            bmp.outlineWidth = 2;
            bmp.fontSize = 15;
            bmp.textColor = p.lontar;
            bmp.drawText(
                passed
                    ? `Selamat! Nilaimu memenuhi target pencapaian (>= ${PASS_THRESHOLD}).`
                    : `Target pencapaian adalah ${PASS_THRESHOLD}. Coba main lagi untuk hasil lebih tinggi!`,
                110,
                326,
                w - 220,
                24,
                "center"
            );

            // Rincian skor (lontar hangat)
            Core().drawSundaPanel(bmp, 96, 366, w - 192, 134, {
                fill: p.lontar,
                border: p.terakota,
                accent: p.aksenKuning,
                cut: 10
            });
            this.redrawAnimatedScore(passed);
            bmp.outlineWidth = 0;
            bmp.fontSize = 17;
            bmp.textColor = c.inkDark;
            bmp.drawText(`• Jawaban Kuis Benar :  ${correct} / ${totalQ} soal (Skor Dasar: ${rawQuizScore})`, 118, 378, w - 236, 26, "left");
            bmp.drawText(
                l4Success
                    ? `• Bonus Level 4 (Selesai Sebelum Fajar, sisa ${l4Rem} dtk) :  +${LEVEL4_BONUS} poin`
                    : "• Status Level 4 :  Fajar menyingsing lebih dulu (+0 bonus)",
                118,
                412,
                w - 236,
                26,
                "left"
            );
            bmp.textColor = c.forestDark;
            bmp.drawText(
                "• Pesan Penutup :  Jaga kejujuran, kendalikan amarah, dan tepati tanggung jawab.",
                118,
                446,
                w - 236,
                26,
                "left"
            );
        }

        onReplay() {
            SoundManager.playOk();
            AudioManager.stopAll();
            DataManager.setupNewGame();
            Core().resetAllProgress();
            this.fadeOutAll();
            SceneManager.goto(Scene_Title);
        }

        onExit() {
            SoundManager.playCancel();
            this.fadeOutAll();
            if (Utils.isNwjs()) {
                SceneManager.exit();
            } else {
                this._exitNotice.visible = true;
                try {
                    window.close();
                } catch (_e) {
                    // Tampilkan layar terima kasih
                }
            }
        }

        redrawAnimatedScore(passed) {
            const val = Math.round(this._displayScore);
            if (val === this._lastDrawnScore) {
                return;
            }
            this._lastDrawnScore = val;
            const bmp = this._scoreSprite.bitmap;
            const w = Graphics.width;
            bmp.clear();
            bmp.fontFace = $gameSystem.mainFontFace();
            bmp.outlineColor = "rgba(18,12,8,0.92)";
            bmp.outlineWidth = 5;
            bmp.fontSize = 52;
            bmp.textColor = passed ? "#8CF5A8" : Core().PALETTE.aksenKuning;
            bmp.drawText(String(val), 84, 4, w - 168, 60, "center");
        }

        update() {
            super.update();
            if (this._displayScore < this._targetScore) {
                this._scoreTimer++;
                const t = Math.min(1, this._scoreTimer / 36);
                const ease = 1 - Math.pow(1 - t, 3);
                this._displayScore = this._targetScore * ease;
                this.redrawAnimatedScore(this._targetScore >= PASS_THRESHOLD);
            }
            if (!this.isActive()) {
                return;
            }
            if (Input.isTriggered("left") || Input.isTriggered("up")) {
                SoundManager.playCursor();
                this._focusBtnIdx = 0;
                this.updateButtonFocus();
            } else if (Input.isTriggered("right") || Input.isTriggered("down")) {
                SoundManager.playCursor();
                this._focusBtnIdx = 1;
                this.updateButtonFocus();
            } else if (Input.isTriggered("ok")) {
                if (this._focusBtnIdx === 0) {
                    this.onReplay();
                } else {
                    this.onExit();
                }
            }
        }
    }

    //=========================================================================
    // 0. CUTSCENE SINEMATIK LEVEL 5 (Scene_Level5Cutscene)
    //=========================================================================
    class Scene_Level5Cutscene extends Scene_Base {
        initialize() {
            super.initialize();
            this._timer = 0;
            this._stage = 0;
            this._bitmaps = [];
            this._shakeFrames = 0;
            this._shakePower = 0;
        }

        create() {
            super.create();
            this._skyBmp = ImageManager.loadTitle1("sk_title_bg");
            this._sangBmp = ImageManager.loadPicture("sk_cutscene_sangkuriang");
            this._dayangBmp = ImageManager.loadPicture("sk_cutscene_dayang");
            this._boatBmp = ImageManager.loadPicture("sk_cutscene_perahu");
            this._mtnBmp = ImageManager.loadPicture("sk_cutscene_gunung");
            this._bitmaps.push(this._skyBmp, this._sangBmp, this._dayangBmp, this._boatBmp, this._mtnBmp);

            this.createLayers();
        }

        isReady() {
            return super.isReady() && this._bitmaps.every(b => b.isReady());
        }

        createLayers() {
            const w = Graphics.width;
            const h = Graphics.height;

            // Container kamera untuk pan/zoom/goyangan
            this._camLayer = new Sprite();
            this._camLayer.anchor.set(0.5, 0.5);
            this._camLayer.x = w / 2;
            this._camLayer.y = h / 2;
            this.addChild(this._camLayer);

            // Latar langit fajar
            this._bgSprite = new Sprite(new Bitmap(w, h));
            Core().drawScaledImage(this._bgSprite.bitmap, this._skyBmp, 0, 0, w, h, "cover");
            this._bgSprite.bitmap.fillRect(0, 0, w, h, "rgba(28, 16, 12, 0.36)");
            this._bgSprite.anchor.set(0.5, 0.5);
            this._camLayer.addChild(this._bgSprite);

            // Perahu raksasa HD (900x420 -> skala ~0.50 agar proporsional)
            this._boatSprite = new Sprite(this._boatBmp);
            this._boatSprite.anchor.set(0.5, 0.5);
            this._boatSprite.x = 60;
            this._boatSprite.y = 46;
            this._boatSprite.scale.set(0.50, 0.50);
            this._camLayer.addChild(this._boatSprite);

            // Dayang Sumbi terkejut/cemas di tebing kanan (sesuai storyboard)
            this._dayangSprite = new Sprite(this._dayangBmp);
            this._dayangSprite.anchor.set(0.5, 0.5);
            this._dayangSprite.x = w / 2 - 96;
            this._dayangSprite.y = 56;
            this._dayangSprite.scale.set(0.54, 0.54);
            this._camLayer.addChild(this._dayangSprite);

            // Gunung Tangkuban Perahu (cross-fade penuh setelah perahu terbalik)
            this._mtnSprite = new Sprite(new Bitmap(w, h));
            Core().drawScaledImage(this._mtnSprite.bitmap, this._mtnBmp, 0, 0, w, h, "cover");
            this._mtnSprite.anchor.set(0.5, 0.5);
            this._mtnSprite.x = 0;
            this._mtnSprite.y = 0;
            this._mtnSprite.opacity = 0;
            this._camLayer.addChild(this._mtnSprite);

            // Sangkuriang dewasa penuh amarah masuk dari kiri (460x560 -> skala ~0.68)
            this._sangSprite = new Sprite(this._sangBmp);
            this._sangSprite.anchor.set(0.5, 0.5);
            this._sangSprite.x = -w / 2 - 160;
            this._sangSprite.y = 46;
            this._sangSprite.scale.set(0.68, 0.68);
            this._camLayer.addChild(this._sangSprite);

            // Flash overlay
            this._flashSprite = new Sprite(new Bitmap(w, h));
            this._flashSprite.bitmap.fillAll("#EADBC0");
            this._flashSprite.opacity = 0;
            this.addChild(this._flashSprite);

            // Letterbox sinematik atas-bawah
            this._letterTop = new Sprite(new Bitmap(w, 68));
            this._letterTop.bitmap.fillAll("#0F0B09");
            this._letterBot = new Sprite(new Bitmap(w, 86));
            this._letterBot.bitmap.fillAll("#0F0B09");
            this._letterBot.y = h - 86;
            this.addChild(this._letterTop);
            this.addChild(this._letterBot);

            // Subtitle & Judul Gunung Tangkuban Perahu
            this._captionSprite = new Sprite(new Bitmap(w, 86));
            this._captionSprite.y = h - 86;
            this.addChild(this._captionSprite);

            this._titleSprite = new Sprite(new Bitmap(w, 120));
            this._titleSprite.y = 92;
            this._titleSprite.opacity = 0;
            this.addChild(this._titleSprite);
            this.drawMountainTitle();
        }

        drawMountainTitle() {
            const bmp = this._titleSprite.bitmap;
            const w = Graphics.width;
            const p = Core().PALETTE;
            bmp.fontFace = $gameSystem.mainFontFace();
            bmp.outlineColor = "rgba(18, 12, 8, 0.95)";
            bmp.outlineWidth = 6;
            bmp.fontSize = 36;
            bmp.textColor = p.lontar;
            bmp.drawText("GUNUNG TANGKUBAN PERAHU", 40, 12, w - 80, 44, "center");
            bmp.outlineWidth = 3;
            bmp.fontSize = 18;
            bmp.textColor = p.aksenKuning;
            bmp.drawText("Legenda Tanah Parahyangan", 40, 62, w - 80, 26, "center");
        }

        setCaption(text) {
            const bmp = this._captionSprite.bitmap;
            const w = Graphics.width;
            bmp.clear();
            if (!text) return;
            bmp.fontFace = $gameSystem.mainFontFace();
            bmp.outlineColor = "rgba(0,0,0,0.9)";
            bmp.outlineWidth = 3;
            bmp.fontSize = 19;
            bmp.textColor = Core().PALETTE.lontar;
            bmp.drawText(text, 44, 24, w - 88, 36, "center");
        }

        start() {
            super.start();
            AudioManager.playBgm({ name: "Battle6", volume: 80, pitch: 100, pan: 0 });
            AudioManager.playBgs({ name: "Storm1", volume: 55, pitch: 100, pan: 0 });
            this.setCaption("Fajar menyingsing... Usaha Sangkuriang gagal sebelum waktunya.");
            this.startFadeIn(20, false);
        }

        update() {
            super.update();
            this._timer++;
            const t = this._timer;

            // Pan & zoom kamera perlahan
            const zoom = 1.0 + Math.min(0.08, t * 0.00022);
            this._camLayer.scale.set(zoom, zoom);

            // Goyangan kamera saat tendangan
            if (this._shakeFrames > 0) {
                this._shakeFrames--;
                this._camLayer.x = Graphics.width / 2 + (Math.random() - 0.5) * this._shakePower;
                this._camLayer.y = Graphics.height / 2 + (Math.random() - 0.5) * this._shakePower;
            } else {
                this._camLayer.x = Graphics.width / 2;
                this._camLayer.y = Graphics.height / 2;
            }

            if (this._flashSprite.opacity > 0) {
                this._flashSprite.opacity = Math.max(0, this._flashSprite.opacity - 12);
            }

            // Tahap 0 (0..90): Sangkuriang bergerak masuk dari kiri
            if (t <= 90) {
                const k = 1 - Math.pow(1 - t / 90, 3);
                this._sangSprite.x = -Graphics.width / 2 - 160 + k * 255;
            }
            // Tahap 1 (95): Jeda dramatis + dialog amarah
            if (t === 95) {
                AudioManager.playSe({ name: "Scream", volume: 90, pitch: 95, pan: 0 });
                this.setCaption("\"Usahaku sia-sia! Hancurlah perahu dan bendungan ini!\"");
            }
            // Tahap 2 (165): Tendangan + Flash + Goyangan + SE Crash/Earth4
            if (t === 165) {
                AudioManager.playSe({ name: "Crash", volume: 95, pitch: 90, pan: 0 });
                AudioManager.playSe({ name: "Earth4", volume: 90, pitch: 95, pan: 0 });
                this._flashSprite.opacity = 235;
                this._shakeFrames = 46;
                this._shakePower = 18;
                this._sangSprite.x += 26;
                this.setCaption("Tendangan amarah Sangkuriang melontarkan perahu raksasa!");
            }
            // Tahap 3 (165..245): Perahu melayang dan berputar terbalik
            if (t > 165 && t <= 245) {
                const p = (t - 165) / 80;
                this._boatSprite.rotation = p * Math.PI; // terbalik 180 derajat
                this._boatSprite.y = 46 - Math.sin(p * Math.PI) * 115;
                this._boatSprite.x = 60 - p * 60;
                const bsc = 0.50 - p * 0.10;
                this._boatSprite.scale.set(bsc, bsc);
            }
            // Tahap 4 (245..325): Cross-fade perahu terbalik -> Gunung Tangkuban Perahu
            if (t === 245) {
                AudioManager.playSe({ name: "Collapse4", volume: 90, pitch: 90, pan: 0 });
                this.setCaption("Perahu terbalik itu pun menjelma menjadi Gunung Tangkuban Perahu...");
            }
            if (t > 245 && t <= 325) {
                const cf = (t - 245) / 80;
                this._boatSprite.opacity = Math.round(255 * (1 - cf));
                this._sangSprite.opacity = Math.round(255 * (1 - cf));
                this._dayangSprite.opacity = Math.round(255 * (1 - cf));
                this._mtnSprite.opacity = Math.round(255 * cf);
            }
            // Tahap 5 (325..420): Muncul teks judul "GUNUNG TANGKUBAN PERAHU"
            if (t > 325 && t <= 375) {
                const tf = (t - 325) / 50;
                this._titleSprite.opacity = Math.round(255 * tf);
            }
            if (t === 340) {
                AudioManager.fadeOutBgm(2);
                AudioManager.fadeOutBgs(2);
            }
            // Selesai otomatis atau bisa dipercepat setelah t > 180
            if (t >= 450 || (t > 260 && Input.isTriggered("ok"))) {
                this.finishCutscene();
            }
        }

        finishCutscene() {
            if (this._done) return;
            this._done = true;
            if ($gameSwitches) {
                $gameSwitches.setValue(Core().SWITCHES.L5_CUTSCENE_DONE, true);
            }
            AudioManager.stopBgs();
            SceneManager.goto(Scene_Level5Summary);
        }
    }

    window.Scene_Level5Cutscene = Scene_Level5Cutscene;

    window.Scene_Level5Summary = Scene_Level5Summary;
    window.Scene_Quiz = Scene_Quiz;
    window.Scene_FinalResult = Scene_FinalResult;

    PluginManager.registerCommand(PLUGIN_NAME, "playLevel5Cutscene", () => {
        SceneManager.goto(Scene_Level5Cutscene);
    });

    PluginManager.registerCommand(PLUGIN_NAME, "showLevel5Moral", () => {
        SceneManager.goto(Scene_Level5Summary);
    });

    PluginManager.registerCommand(PLUGIN_NAME, "startQuiz", () => {
        SceneManager.goto(Scene_Quiz);
    });
})();
