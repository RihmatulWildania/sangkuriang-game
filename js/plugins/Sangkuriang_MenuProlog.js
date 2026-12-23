//=============================================================================
// Sangkuriang_MenuProlog.js
//=============================================================================

/*:
 * @target MZ
 * @plugindesc [Sangkuriang] Fase 1: Splash Screen, Menu Utama Parahyangan (4 tombol), Panduan, Tentang, dan Prolog Cerita.
 * @author Tim Pengembang Sangkuriang
 *
 * @param splashDuration
 * @text Durasi Splash (Frame)
 * @type number
 * @min 60
 * @max 600
 * @default 150
 * @desc Lama tampilan splash screen dalam frame (60 frame = 1 detik).
 *
 * @param menuBgm
 * @text BGM Menu & Prolog
 * @type file
 * @dir audio/bgm
 * @default Theme4
 * @desc Placeholder musik kecapi suling Sunda untuk Menu Utama dan Prolog.
 *
 * @param menuBgImage
 * @text Gambar Latar Menu
 * @type file
 * @dir img/titles1
 * @default sk_title_bg
 * @desc Gambar pemandangan alam Parahyangan pada Menu Utama.
 *
 * @param enableVoiceover
 * @text Aktifkan Slot Voiceover Prolog
 * @type boolean
 * @default false
 * @desc Aktifkan bila file vo_prolog_01.ogg .. vo_prolog_04.ogg sudah ditambahkan di audio/voiceover/.
 *
 * @param devTeamInfo
 * @text Info Tim Pengembang
 * @type string
 * @default Tim Pengembang Game Edukasi Nusantara
 * @desc Teks informasi pembuat/tim di halaman Tentang.
 *
 * @command openProlog
 * @text Buka Scene Prolog
 * @desc Membuka buku cerita prolog Sangkuriang secara langsung.
 *
 * @help Sangkuriang_MenuProlog.js
 *
 * Mengatur:
 * 1. Scene_Splash (layar pembuka game edukasi Nusantara, bisa dilewati klik/tombol)
 * 2. Scene_Title (latar Parahyangan + 4 tombol: Mulai Game, Panduan, Tentang, Keluar)
 * 3. Modal Panduan & Tentang (mouse/sentuh + keyboard)
 * 4. Scene_Prolog (buku cerita tradisional multi-halaman dengan tombol Lanjut & Lewati + slot voiceover)
 */

(() => {
    "use strict";

    const PLUGIN_NAME = "Sangkuriang_MenuProlog";
    const params = PluginManager.parameters(PLUGIN_NAME);
    const SPLASH_DURATION  = Number(params.splashDuration || 150);
    const MENU_BGM_NAME    = String(params.menuBgm        || "Theme4");
    const MENU_BG_IMAGE    = String(params.menuBgImage     || "sk_title_bg");
    const ENABLE_VOICEOVER = String(params.enableVoiceover || "false") === "true";
    const DEV_TEAM_INFO    = String(params.devTeamInfo || "Tim Pengembang Game Edukasi Nusantara");

    const Core = () => window.SangkuriangCore;

    //=========================================================================
    // 1. SPLASH SCREEN (Override Scene_Splash)
    //=========================================================================
    Scene_Splash.prototype.isEnabled = function() {
        return true;
    };

    const _Scene_Splash_initWaitCount = Scene_Splash.prototype.initWaitCount;
    Scene_Splash.prototype.initWaitCount = function() {
        _Scene_Splash_initWaitCount.call(this);
        this._waitCount = SPLASH_DURATION;
    };

    Scene_Splash.prototype.createBackground = function() {
        // Gunakan kartu judul buatan sendiri (sk_Splash.png), tanpa logo RPG Maker
        this._backSprite = new Sprite();
        this._backSprite.bitmap = ImageManager.loadSystem("sk_Splash");
        this._backSprite.opacity = 255;
        this.addChild(this._backSprite);
    };

    const _Scene_Splash_checkSkip = Scene_Splash.prototype.checkSkip;
    Scene_Splash.prototype.checkSkip = function() {
        _Scene_Splash_checkSkip.call(this);
        if (Input.isTriggered("cancel")) {
            this._waitCount = 0;
        }
    };

    //=========================================================================
    // 2. WINDOW COMMAND MENU UTAMA (4 Tombol: Mulai Game, Panduan, Tentang, Keluar)
    //=========================================================================
    Window_TitleCommand.prototype.makeCommandList = function() {
        this.addCommand("Mulai Game", "mulai");
        this.addCommand("Panduan", "panduan");
        this.addCommand("Tentang", "tentang");
        this.addCommand("Keluar", "keluar");
    };

    Window_TitleCommand.prototype.maxCols = function() {
        return 1;
    };

    Window_TitleCommand.prototype.itemHeight = function() {
        return 48;
    };

    const _Window_TitleCommand_select = Window_TitleCommand.prototype.select;
    Window_TitleCommand.prototype.select = function(index) {
        const prev = this.index();
        _Window_TitleCommand_select.call(this, index);
        if (prev !== this.index() && this.contents) {
            this.refresh();
        }
    };

    const _Window_TitleCommand_initialize = Window_TitleCommand.prototype.initialize;
    Window_TitleCommand.prototype.initialize = function(rect) {
        _Window_TitleCommand_initialize.call(this, rect);
        this._selGlow = new Sprite();
        const gw = rect.width;
        const gh = this.itemHeight();
        const bmp = new Bitmap(gw, gh);
        Core().drawGununganPlaque(
            bmp,
            2,
            1,
            gw - 4,
            gh - 2,
            12,
            "rgba(216, 156, 56, 0.16)",
            "rgba(216, 156, 56, 0.70)",
            1.5
        );
        this._selGlow.bitmap = bmp;
        this._selGlow.opacity = 0;
        this.addChildAt(this._selGlow, 0);
    };

    const _Window_TitleCommand_update = Window_TitleCommand.prototype.update;
    Window_TitleCommand.prototype.update = function() {
        _Window_TitleCommand_update.call(this);
        if (!this._selGlow) {
            return;
        }
        const FX = Core().FX;
        if (FX && FX.buttonAnim && this.active && this.index() >= 0) {
            const rect = this.itemRect(this.index());
            this._selGlow.x = this.padding + rect.x;
            this._selGlow.y = this.padding + rect.y;
            this._selGlow.opacity = Math.round(135 + Math.sin(Graphics.frameCount * 0.08) * 65);
        } else {
            this._selGlow.opacity = 0;
        }
    };

    Window_TitleCommand.prototype.drawItem = function(index) {
        const rect = this.itemLineRect(index);
        const name = this.commandName(index);
        const isSelected = this.index() === index;
        this.resetTextColor();
        this.changePaintOpacity(this.isCommandEnabled(index));
        this.contents.fontSize = 23;
        this.changeTextColor(isSelected ? Core().THEME.goldBright : Core().THEME.cream);
        this.drawText(name, rect.x, rect.y, rect.width, "center");
    };

    Window_TitleCommand.prototype.drawItemBackground = function(index) {
        const rect = this.itemRect(index);
        const isSelected = this.index() === index;
        const p = Core().PALETTE;
        Core().drawGununganPlaque(
            this.contentsBack,
            rect.x + 6,
            rect.y + 3,
            rect.width - 12,
            rect.height - 6,
            11,
            isSelected ? "rgba(38, 74, 50, 0.94)" : "rgba(27, 20, 16, 0.88)",
            isSelected ? p.aksenKuning : p.terakota,
            isSelected ? 2 : 1.5
        );
    };

    //=========================================================================
    // 3. WINDOW MODAL PANDUAN & TENTANG
    //=========================================================================
    class Window_SangkuriangModal extends Window_Base {
        constructor(rect) {
            super(rect);
            this._title = "";
            this._bodyText = "";
            this._footerHint = "Tekan Enter / Esc atau klik tombol Tutup untuk kembali";
            this.openness = 0;
            this.deactivate();
        }

        setContent(title, bodyText) {
            this._title = title;
            this._bodyText = bodyText;
            this.refresh();
        }

        refresh() {
            this.contents.clear();
            this.contentsBack.clear();
            const w = this.innerWidth;
            const h = this.innerHeight;
            const c = Core().THEME;

            Core().drawRoundedRect(
                this.contentsBack,
                0,
                0,
                w,
                h,
                14,
                "rgba(36, 22, 14, 0.95)",
                c.gold,
                2.5
            );

            this.contents.fontSize = 28;
            this.changeTextColor(c.goldBright);
            this.drawText(this._title, 16, 10, w - 32, "center");

            this.contents.fillRect(28, 52, w - 56, 2, c.gold);

            this.contents.fontSize = 19;
            this.changeTextColor(c.cream);
            Core().drawWrappedText(this.contents, this._bodyText, 28, 68, w - 56, 28, "left");

            this.contents.fontSize = 16;
            this.changeTextColor("#CBB896");
            this.drawText(this._footerHint, 16, h - 38, w - 32, "center");
        }
    }

    //=========================================================================
    // 4. MAIN MENU (Override Scene_Title)
    //=========================================================================
    Scene_Title.prototype.createBackground = function() {
        this._backSprite1 = new Sprite(ImageManager.loadTitle1(MENU_BG_IMAGE));
        this._backSprite2 = new Sprite(ImageManager.loadTitle2($dataSystem.title2Name));

        // Mist layer 1 — lebih cepat, lebih pekat (pakai sk_mist.png)
        this._mistSprite = new TilingSprite(ImageManager.loadParallax("sk_mist"));
        this._mistSprite.move(0, 0, Graphics.width, Graphics.height);
        this._mistSprite.opacity = 72;

        // Mist layer 2 — lebih lambat, lebih transparan (efek kedalaman parallax)
        this._mistSprite2 = new TilingSprite(ImageManager.loadParallax("sk_mist"));
        this._mistSprite2.move(0, 0, Graphics.width, Graphics.height);
        this._mistSprite2.opacity = 38;
        this._mistSprite2.origin.x = 400; // offset awal agar tidak persis sama

        this._tintOverlay = new Sprite(new Bitmap(Graphics.width, Graphics.height));
        const grad = this._tintOverlay.bitmap.context.createLinearGradient(0, 0, 0, Graphics.height);
        grad.addColorStop(0, "rgba(18, 28, 22, 0.38)");
        grad.addColorStop(0.55, "rgba(24, 18, 12, 0.18)");
        grad.addColorStop(1, "rgba(22, 14, 8, 0.72)");
        this._tintOverlay.bitmap.context.fillStyle = grad;
        this._tintOverlay.bitmap.context.fillRect(0, 0, Graphics.width, Graphics.height);
        this._tintOverlay.bitmap._baseTexture.update();

        this.addChild(this._backSprite1);
        this.addChild(this._mistSprite2); // layer dalam (lebih lambat)
        this.addChild(this._mistSprite);  // layer luar (lebih cepat)
        this.addChild(this._backSprite2);
        this.addChild(this._tintOverlay);
    };

    Scene_Title.prototype.adjustBackground = function() {
        if (this._backSprite1 && this._backSprite1.bitmap && this._backSprite1.bitmap.width > 0) {
            this.scaleSprite(this._backSprite1);
            this.centerSprite(this._backSprite1);
        }
        if (this._backSprite2 && this._backSprite2.bitmap && this._backSprite2.bitmap.width > 0) {
            this.scaleSprite(this._backSprite2);
            this.centerSprite(this._backSprite2);
        }
    };

    Scene_Title.prototype.drawGameTitle = function() {
        const bmp = this._gameTitleSprite.bitmap;
        const w = Graphics.width;
        const cx = w / 2;
        const p = Core().PALETTE;
        const ctx = bmp.context;

        // Pita siluet gelap halus di belakang tipografi agar kontras WCAG AA di atas langit fajar
        ctx.save();
        const band = ctx.createRadialGradient(cx, 128, 30, cx, 128, 330);
        band.addColorStop(0, "rgba(27, 20, 16, 0.72)");
        band.addColorStop(0.7, "rgba(27, 20, 16, 0.36)");
        band.addColorStop(1, "rgba(27, 20, 16, 0)");
        ctx.fillStyle = band;
        ctx.fillRect(60, 28, w - 120, 200);

        // Ornamen puncak gunungan kecil di atas judul
        ctx.beginPath();
        ctx.moveTo(cx, 38);
        ctx.lineTo(cx + 18, 56);
        ctx.lineTo(cx, 64);
        ctx.lineTo(cx - 18, 56);
        ctx.closePath();
        ctx.fillStyle = p.aksenKuning;
        ctx.fill();
        ctx.strokeStyle = p.tanahGelap;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Garis pembatas ornamen Sunda di bawah judul utama
        ctx.strokeStyle = p.aksenKuning;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - 180, 146);
        ctx.lineTo(cx - 14, 146);
        ctx.moveTo(cx + 14, 146);
        ctx.lineTo(cx + 180, 146);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, 140);
        ctx.lineTo(cx + 7, 146);
        ctx.lineTo(cx, 152);
        ctx.lineTo(cx - 7, 146);
        ctx.closePath();
        ctx.fillStyle = p.lontar;
        ctx.fill();
        ctx.restore();
        bmp._baseTexture.update();

        bmp.fontFace = $gameSystem.mainFontFace();
        bmp.outlineColor = "rgba(18, 12, 8, 0.95)";
        bmp.outlineWidth = 7;
        bmp.textColor = p.lontar;
        bmp.fontSize = 56;
        bmp.drawText("SANGKURIANG", 80, 68, w - 160, 68, "center");

        bmp.outlineWidth = 4;
        bmp.textColor = p.aksenKuning;
        bmp.fontSize = 23;
        bmp.drawText("The Legend of Tangkuban Perahu", 80, 156, w - 160, 30, "center");

        bmp.outlineWidth = 3;
        bmp.textColor = "#EADBC0";
        bmp.fontSize = 15;
        bmp.drawText("PETUALANGAN EDUKASI TANAH PARAHYANGAN", 80, 188, w - 160, 24, "center");

        // P1: Inisialisasi state animasi reveal judul (anchor di tengah banner judul)
        this._gameTitleSprite.anchor.set(0.5, 0.21);
        this._gameTitleSprite.x = Graphics.width / 2;
        this._gameTitleSprite.y = Math.round(Graphics.height * 0.21);

        const FX = Core().FX;
        if (FX && FX.titleReveal) {
            this._gameTitleSprite.opacity = 0;
            this._gameTitleSprite.scale.set(0.88, 0.88);
            this._titleRevealDone = false;
        } else {
            this._gameTitleSprite.opacity = 255;
            this._gameTitleSprite.scale.set(1, 1);
            this._titleRevealDone = true;
        }
        this._titleRevealTimer = 0;
    };

    Scene_Title.prototype.commandWindowRect = function() {
        const ww = 310;
        const wh = 4 * 48 + 28;
        const wx = (Graphics.boxWidth - ww) / 2;
        const wy = 312;
        return new Rectangle(wx, wy, ww, wh);
    };

    const _Scene_Title_createCommandWindow = Scene_Title.prototype.createCommandWindow;
    Scene_Title.prototype.createCommandWindow = function() {
        _Scene_Title_createCommandWindow.call(this);
        this._commandWindow.setBackgroundType(2); // Transparan karena background tombol digambar custom
        this._commandWindow.setHandler("mulai", this.commandNewGame.bind(this));
        this._commandWindow.setHandler("panduan", this.commandPanduan.bind(this));
        this._commandWindow.setHandler("tentang", this.commandTentang.bind(this));
        this._commandWindow.setHandler("keluar", this.commandKeluar.bind(this));

        this.createInfoModal();
        this.createExitMessageSprite();
    };

    Scene_Title.prototype.createInfoModal = function() {
        const mw = 680;
        const mh = 468;
        const mx = (Graphics.boxWidth - mw) / 2;
        const my = (Graphics.boxHeight - mh) / 2;
        this._infoModal = new Window_SangkuriangModal(new Rectangle(mx, my, mw, mh));
        this._infoModal.setBackgroundType(2);
        this.addWindow(this._infoModal);

        const Button = Core().Button;
        this._modalCloseBtn = new Button("Tutup", 140, 42, {
            variant: "accent",
            fontSize: 20,
            onClick: () => this.closeInfoModal()
        });
        this._modalCloseBtn.x = mx + mw - 164;
        this._modalCloseBtn.y = my + mh - 56;
        this._modalCloseBtn.visible = false;
        this._modalCloseBtn.setFocused(true);
        this.addChild(this._modalCloseBtn);
    };

    Scene_Title.prototype.createExitMessageSprite = function() {
        this._exitNotice = new Sprite(new Bitmap(Graphics.width, Graphics.height));
        this._exitNotice.visible = false;
        const bmp = this._exitNotice.bitmap;
        bmp.fillAll("rgba(15, 10, 8, 0.92)");
        Core().drawRoundedRect(bmp, 148, 220, Graphics.width - 296, 170, 14, "#2E1A0F", "#E0AD45", 2);
        bmp.fontSize = 24;
        bmp.textColor = "#F7D372";
        bmp.drawText("Terima Kasih Telah Bermain!", 160, 250, Graphics.width - 320, 36, "center");
        bmp.fontSize = 18;
        bmp.textColor = "#FBF4E2";
        bmp.drawText("Anda dapat menutup jendela atau tab browser ini.", 160, 305, Graphics.width - 320, 32, "center");
        this.addChild(this._exitNotice);
    };

    const _Scene_Title_update = Scene_Title.prototype.update;
    Scene_Title.prototype.update = function() {
        _Scene_Title_update.call(this);
        // P1: Kabut parallax bergerak pelan (2 layer) + denyut halus
        if (this._mistSprite) {
            this._mistSprite.origin.x += 0.35;
            this._mistSprite.opacity = 50 + Math.sin(Graphics.frameCount * 0.02) * 14;
        }
        if (this._mistSprite2) {
            this._mistSprite2.origin.x += 0.16;
            this._mistSprite2.origin.y += 0.04;
        }
        // P1: Animasi judul muncul fade + scale
        if (this._gameTitleSprite && !this._titleRevealDone) {
            this._titleRevealTimer++;
            const t = Math.min(1, this._titleRevealTimer / 36);
            const ease = 1 - Math.pow(1 - t, 3); // easeOutCubic
            this._gameTitleSprite.opacity = Math.round(255 * ease);
            const sc = 0.88 + 0.12 * ease;
            this._gameTitleSprite.scale.set(sc, sc);
            if (t >= 1) {
                this._titleRevealDone = true;
            }
        }
        if (this._infoModal && this._infoModal.isOpen()) {
            if (Input.isTriggered("ok") || Input.isTriggered("cancel")) {
                SoundManager.playCancel();
                this.closeInfoModal();
            }
        }
    };

    Scene_Title.prototype.playTitleMusic = function() {
        AudioManager.playBgm({
            name: MENU_BGM_NAME,
            volume: 85,
            pitch: 100,
            pan: 0
        });
        AudioManager.stopBgs();
        AudioManager.stopMe();
    };

    Scene_Title.prototype.commandNewGame = function() {
        DataManager.setupNewGame();
        Core().resetAllProgress();
        this._commandWindow.close();
        this.fadeOutAll();
        SceneManager.goto(Scene_Prolog);
    };

    Scene_Title.prototype.commandPanduan = function() {
        this._commandWindow.deactivate();
        const panduanText =
            "Selamat datang di petualangan edukasi Sangkuriang!\n\n" +
            "KONTROL PERMAINAN:\n" +
            "• Mouse / Sentuh: Klik tombol menu, pilih dialog, klik/seret benda pada mini-game puzzle.\n" +
            "• Keyboard: Tombol Arah / WASD untuk bergerak dan memilih opsi, Enter / Spasi / Z untuk memeriksa atau konfirmasi, Esc / X untuk membatalkan atau melewati.\n\n" +
            "ALUR PERJALANAN:\n" +
            "1. Prolog: Ikuti kisah awal Dayang Sumbi & Tumang di Tanah Parahyangan.\n" +
            "2. Level 1–3: Kumpulkan petunjuk di hutan, cocokkan tokoh, susun urutan cerita, dan ungkap identitas masa lalu.\n" +
            "3. Level 4–5 & Kuis: Kumpulkan material bendungan sebelum fajar, saksikan akhir legenda Tangkuban Perahu, dan jawab Kuis Evaluasi!";
        this._infoModal.setContent("Panduan Bermain", panduanText);
        this._infoModal.open();
        this._modalCloseBtn.visible = true;
    };

    Scene_Title.prototype.commandTentang = function() {
        this._commandWindow.deactivate();
        const tentangText =
            "Judul: Sangkuriang: The Legend of Tangkuban Perahu\n" +
            "Genre: Game Edukasi Puzzle-Adventure 2D  |  Target: SMP–SMA & Umum\n\n" +
            "TUJUAN PEMBELAJARAN:\n" +
            "• Mengenal legenda rakyat Sunda (Jawa Barat) beserta tokoh, alur, latar, dan konfliknya.\n" +
            "• Memahami asal-usul Gunung Tangkuban Perahu dan kearifan budaya Parahyangan.\n" +
            "• Menanamkan nilai tanggung jawab, kejujuran, pengendalian emosi, serta konsekuensi tindakan.\n\n" +
            "TIM PENGEMBANG:\n" +
            "• M. Fadli Muharrom (2024010025) — Game Designer / Project Manager\n" +
            "• Wahyu Rizky Saputra (2024010038) — Game Programmer / Developer\n" +
            "• Rihmatul Wildania (2024010035) — UI/UX Designer / Asset Creator / Tester";
        this._infoModal.setContent("Tentang Game", tentangText);
        this._infoModal.open();
        this._modalCloseBtn.visible = true;
    };

    Scene_Title.prototype.closeInfoModal = function() {
        this._infoModal.close();
        this._modalCloseBtn.visible = false;
        this._commandWindow.activate();
    };

    Scene_Title.prototype.commandKeluar = function() {
        this._commandWindow.close();
        this.fadeOutAll();
        if (Utils.isNwjs()) {
            SceneManager.exit();
        } else {
            // Browser modern memblokir window.close() pada tab yang tidak dibuka via skrip
            if (this._exitNotice) {
                this._exitNotice.visible = true;
            }
            try {
                window.close();
            } catch (_e) {
                // Tampilkan pesan terima kasih di layar
            }
        }
    };

    //=========================================================================
    // 5. SCENE PROLOG CERITA (Buku Cerita Tradisional Multi-Halaman)
    //=========================================================================
    const PROLOG_PAGES = [
        {
            title: "Bagian I — Tanah Parahyangan yang Damai",
            bgParallax: "sk_parallax_map001",
            charPicture: "sk_prolog_01",
            illustrationNote: "Dayang Sumbi menenun kain di beranda pondok Parahyangan",
            voiceoverSlot: "vo_prolog_01",
            text:
                "Dahulu kala di Tanah Parahyangan, Jawa Barat, hiduplah seorang putri nan elok, lembut tutur katanya, dan bijaksana bernama Dayang Sumbi. " +
                "Ia memilih tinggal tenang di sebuah rumah panggung di pinggir perbukitan berkabut sambil menenun kain tradisional boeh rarang."
        },
        {
            title: "Bagian II — Toropong Jatuh dan Janji Suci",
            bgParallax: "sk_parallax_map002",
            charPicture: "sk_prolog_02",
            illustrationNote: "Toropong terjatuh dan Tumang mengambilkannya dengan setia",
            voiceoverSlot: "vo_prolog_02",
            text:
                "Suatu siang, alat tenun kayunya (toropong) terjatuh ke bawah kolong balai-balai. Karena lelah, Dayang Sumbi bersumpah siapa pun yang mengambilkannya akan diangkat sebagai saudara bila perempuan, atau suami bila laki-laki. " +
                "Tak disangka, seekor anjing sakti bernama Tumang datang mengambilkannya. Demi menjunjung tinggi janji dan tanggung jawab, Dayang Sumbi menepati ucapannya."
        },
        {
            title: "Bagian III — Lahirnya Sangkuriang Kecil",
            bgParallax: "sk_parallax_map003",
            charPicture: "sk_prolog_03",
            illustrationNote: "Dayang Sumbi menyaksikan Sangkuriang kecil bermain bersama Tumang",
            voiceoverSlot: "vo_prolog_03",
            text:
                "Dari ikatan takdir itu, lahirlah seorang anak laki-laki yang tampan, cerdas, dan pemberani bernama Sangkuriang. " +
                "Ia tumbuh riang di alam Parahyangan ditemani Tumang yang selalu setia menemaninya berburu di hutan—tanpa pernah mengetahui bahwa Tumang sebenarnya adalah ayahnya sendiri."
        },
        {
            title: "Bagian IV — Awal Langkah ke Rimba Sunda",
            bgParallax: "sk_parallax_map002",
            charPicture: "sk_prolog_04",
            illustrationNote: "Sangkuriang melangkah menuju hutan belantara Tanah Sunda",
            voiceoverSlot: "vo_prolog_04",
            text:
                "Kini berbekal busur dan anak panah, Sangkuriang melangkah jauh ke dalam hutan rimba Sunda. Di balik pepohonan purba dan aliran sungai, tersimpan jejak masa lalu yang akan menguji kejujuran, kendali diri, dan tanggung jawabnya. " +
                "Ikutilah perjalanan Sangkuriang dan temukan seluruh petunjuknya!"
        }
    ];

    class Scene_Prolog extends Scene_Base {
        initialize() {
            super.initialize();
            this._pageIndex = 0;
            this._focusBtnIndex = 1; // 0: Lewati, 1: Lanjut (default fokus Lanjut)
            this._bitmapsToLoad = [];
            this._drawnPageIndex = -1;
            this._transitioning = false;
            this._transTimer = 0;
            this._sceneEnterDone = true;
            this._sceneEnterTimer = 0;
            this._typewriter = null;
            this._lastTypedLen = -1;
        }

        create() {
            super.create();
            this._typewriter = new (Core().Typewriter)();
            this.preloadAssets();
            this.createBackground();
            this.createBookFrame();
            this.createButtons();
        }

        preloadAssets() {
            for (const page of PROLOG_PAGES) {
                const bg = ImageManager.loadParallax(page.bgParallax);
                const pic = ImageManager.loadPicture(page.charPicture);
                this._bitmapsToLoad.push(bg, pic);
            }
        }

        isReady() {
            if (!super.isReady()) {
                return false;
            }
            return this._bitmapsToLoad.every(bmp => bmp.isReady());
        }

        start() {
            super.start();
            AudioManager.playBgm({
                name: MENU_BGM_NAME,
                volume: 75,
                pitch: 100,
                pan: 0
            });
            this.renderPage(0);
            if (Core().FX.sceneTransition) {
                this._sceneEnterDone = false;
                this._sceneEnterTimer = 0;
                this._bookSprite.x = 64;
                this._bookSprite.opacity = 0;
                this._textSprite.x = 64;
                this._textSprite.opacity = 0;
            }
            this.startFadeIn(this.fadeSpeed(), false);
        }

        createBackground() {
            this._bgSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            const bmp = this._bgSprite.bitmap;
            const grad = bmp.context.createLinearGradient(0, 0, 0, Graphics.height);
            grad.addColorStop(0, "#23170F");
            grad.addColorStop(1, "#142218");
            bmp.context.fillStyle = grad;
            bmp.context.fillRect(0, 0, Graphics.width, Graphics.height);
            bmp._baseTexture.update();
            this.addChild(this._bgSprite);
        }

        createBookFrame() {
            this._prevBookSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            this._prevBookSprite.visible = false;
            this._bookSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            this._textSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
            this.addChild(this._prevBookSprite);
            this.addChild(this._bookSprite);
            this.addChild(this._textSprite);
        }

        createButtons() {
            const Button = Core().Button;
            this._skipBtn = new Button("Lewati", 160, 46, {
                variant: "secondary",
                fontSize: 20,
                onClick: () => this.finishProlog()
            });
            this._skipBtn.x = 58;
            this._skipBtn.y = 548;

            this._nextBtn = new Button("Lanjut", 190, 46, {
                variant: "primary",
                fontSize: 20,
                onClick: () => this.onNextOrComplete()
            });
            this._nextBtn.x = Graphics.width - 58 - 190;
            this._nextBtn.y = 548;

            this.addChild(this._skipBtn);
            this.addChild(this._nextBtn);
            this.updateButtonFocus();
        }

        updateButtonFocus() {
            this._skipBtn.setFocused(this._focusBtnIndex === 0);
            this._nextBtn.setFocused(this._focusBtnIndex === 1);
        }

        renderPage(index) {
            this._pageIndex = index;
            this._drawnPageIndex = index;
            const page = PROLOG_PAGES[index];
            const bmp = this._bookSprite.bitmap;
            const w = Graphics.width;
            const c = Core().THEME;

            const p = Core().PALETTE;
            bmp.clear();

            // Bingkai kitab lontar / buku cerita tradisional Sunda
            Core().drawSundaPanel(bmp, 34, 24, w - 68, 508, {
                fill: p.lontar,
                border: p.terakota,
                accent: p.aksenKuning,
                cut: 14,
                lineWidth: 3,
                grainColor: "rgba(74, 45, 27, 0.05)"
            });
            Core().drawBatikKawung(bmp, 42, 32, w - 84, 52, "rgba(140, 75, 43, 0.12)", 32);

            // Header judul bagian & halaman
            bmp.fontFace = $gameSystem.mainFontFace();
            bmp.outlineWidth = 0;
            bmp.textColor = p.tanahGelap;
            bmp.fontSize = 22;
            bmp.drawText(page.title, 64, 44, w - 230, 32, "left");

            bmp.fontSize = 17;
            bmp.textColor = p.kayuJati;
            bmp.drawText(
                "Halaman " + (index + 1) + " / " + PROLOG_PAGES.length,
                w - 200,
                46,
                136,
                28,
                "right"
            );

            // Kotak ilustrasi siluet wayang
            const illX = 64;
            const illY = 84;
            const illW = w - 128;
            const illH = 248;
            Core().drawSundaPanel(bmp, illX - 4, illY - 4, illW + 8, illH + 8, {
                fill: p.tanahGelap,
                border: p.kayuJati,
                accent: p.aksenKuning,
                cut: 6,
                shadow: false
            });

            const illBmp = ImageManager.loadPicture(page.charPicture);
            if (illBmp && illBmp.isReady() && illBmp.width > 0) {
                Core().drawScaledImage(bmp, illBmp, illX, illY, illW, illH, "cover");
            } else {
                const bgBmp = ImageManager.loadParallax(page.bgParallax);
                Core().drawScaledImage(bmp, bgBmp, illX, illY, illW, illH, "cover");
            }

            // Lapisan gradien bawah tipis agar keterangan ilustrasi terbaca jelas
            const ctx = bmp.context;
            const shade = ctx.createLinearGradient(0, illY + illH - 54, 0, illY + illH);
            shade.addColorStop(0, "rgba(27,20,16,0)");
            shade.addColorStop(1, "rgba(27,20,16,0.78)");
            ctx.fillStyle = shade;
            ctx.fillRect(illX, illY + illH - 54, illW, 54);
            bmp._baseTexture.update();

            // Keterangan ilustrasi
            bmp.textColor = p.lontar;
            bmp.fontSize = 14;
            bmp.outlineColor = "rgba(18,12,8,0.9)";
            bmp.outlineWidth = 3;
            bmp.drawText(page.illustrationNote, illX + 12, illY + illH - 28, illW - 24, 22, "left");

            // Petunjuk kontrol rapi di bagian bawah bar
            bmp.outlineWidth = 0;
            bmp.fontSize = 14;
            bmp.textColor = "#E6D4B0";
            bmp.drawText(
                index < PROLOG_PAGES.length - 1
                    ? "Klik 'Lanjut' atau tekan Enter / Spasi untuk halaman berikutnya"
                    : "Klik 'Lanjut' atau tekan Enter / Spasi untuk memulai petualangan",
                224,
                560,
                368,
                24,
                "center"
            );

            // Mulai efek mengetik teks narasi pada _textSprite
            this._typewriter.setText(page.text);
            this._lastTypedLen = -1;
            this.redrawNarrationText();

            // Putar slot voiceover secara aman bila diaktifkan dan file tersedia
            Core().playVoiceoverSlot(page.voiceoverSlot, ENABLE_VOICEOVER);
        }

        redrawNarrationText() {
            const visible = this._typewriter.visibleText();
            if (visible.length === this._lastTypedLen) {
                return;
            }
            this._lastTypedLen = visible.length;
            const bmp = this._textSprite.bitmap;
            const w = Graphics.width;
            const c = Core().THEME;
            bmp.clear();
            bmp.fontFace = $gameSystem.mainFontFace();
            bmp.outlineWidth = 0;
            bmp.textColor = c.inkDark;
            bmp.fontSize = 20;
            Core().drawWrappedText(bmp, visible, 68, 350, w - 136, 30, "left");
        }

        onNextOrComplete() {
            if (this._transitioning) {
                return;
            }
            if (!this._typewriter.isComplete()) {
                SoundManager.playCursor();
                this._typewriter.complete();
                this.redrawNarrationText();
                return;
            }
            this.advancePage();
        }

        advancePage() {
            if (this._pageIndex < PROLOG_PAGES.length - 1) {
                AudioManager.playSe({ name: "Book1", volume: 85, pitch: 105, pan: 0 });
                if (Core().FX.pageTransition) {
                    // Snapshot halaman lama + teksnya ke _prevBookSprite
                    const pBmp = this._prevBookSprite.bitmap;
                    pBmp.clear();
                    pBmp.blt(this._bookSprite.bitmap, 0, 0, Graphics.width, Graphics.height, 0, 0);
                    pBmp.blt(this._textSprite.bitmap, 0, 0, Graphics.width, Graphics.height, 0, 0);
                    this._prevBookSprite.x = 0;
                    this._prevBookSprite.opacity = 255;
                    this._prevBookSprite.visible = true;

                    this.renderPage(this._pageIndex + 1);
                    this._bookSprite.x = 72;
                    this._bookSprite.opacity = 0;
                    this._textSprite.x = 72;
                    this._textSprite.opacity = 0;
                    this._transitioning = true;
                    this._transTimer = 0;
                } else {
                    this.renderPage(this._pageIndex + 1);
                }
            } else {
                this.finishProlog();
            }
        }

        finishProlog() {
            SoundManager.playOk();
            Core().stopVoiceoverSlot();
            if ($gameSwitches) {
                $gameSwitches.setValue(Core().SWITCHES.PROLOG_DONE, true);
            }
            if ($gameVariables) {
                $gameVariables.setValue(Core().VARS.PROGRESS_LEVEL, 1);
            }
            $gamePlayer.reserveTransfer(Core().MAPS.LEVEL1_FOREST, 13, 17, 8, 0);
            SceneManager.goto(Scene_Map);
        }

        update() {
            super.update();
            // P1: Animasi masuk scene prolog
            if (!this._sceneEnterDone) {
                this._sceneEnterTimer++;
                const t = Math.min(1, this._sceneEnterTimer / 18);
                const ease = 1 - Math.pow(1 - t, 3);
                const offsetX = Math.round(64 * (1 - ease));
                const alpha = Math.round(255 * ease);
                this._bookSprite.x = offsetX;
                this._bookSprite.opacity = alpha;
                this._textSprite.x = offsetX;
                this._textSprite.opacity = alpha;
                if (t >= 1) {
                    this._sceneEnterDone = true;
                }
            }

            // P1: Transisi halaman bergaya buku (slide + fade)
            if (this._transitioning) {
                this._transTimer++;
                const t = Math.min(1, this._transTimer / 16);
                const ease = 1 - Math.pow(1 - t, 3);
                this._prevBookSprite.x = Math.round(-72 * ease);
                this._prevBookSprite.opacity = Math.round(255 * (1 - ease));
                const inX = Math.round(72 * (1 - ease));
                const inAlpha = Math.round(255 * ease);
                this._bookSprite.x = inX;
                this._bookSprite.opacity = inAlpha;
                this._textSprite.x = inX;
                this._textSprite.opacity = inAlpha;
                if (t >= 1) {
                    this._transitioning = false;
                    this._prevBookSprite.visible = false;
                }
                return;
            }

            // P1: Efek mengetik teks narasi
            if (this._typewriter && this._typewriter.update()) {
                this.redrawNarrationText();
            }

            if (!this.isActive()) {
                return;
            }
            if (Input.isTriggered("left") || Input.isTriggered("up")) {
                SoundManager.playCursor();
                this._focusBtnIndex = 0;
                this.updateButtonFocus();
            } else if (Input.isTriggered("right") || Input.isTriggered("down")) {
                SoundManager.playCursor();
                this._focusBtnIndex = 1;
                this.updateButtonFocus();
            } else if (Input.isTriggered("ok")) {
                if (this._focusBtnIndex === 0) {
                    this.finishProlog();
                } else {
                    this.onNextOrComplete();
                }
            } else if (Input.isTriggered("cancel")) {
                this.finishProlog();
            }
        }

        terminate() {
            Core().stopVoiceoverSlot();
            super.terminate();
        }
    }

    window.Scene_Prolog = Scene_Prolog;

    PluginManager.registerCommand(PLUGIN_NAME, "openProlog", () => {
        SceneManager.push(Scene_Prolog);
    });
})();
