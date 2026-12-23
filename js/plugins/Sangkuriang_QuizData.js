//=============================================================================
// Sangkuriang_QuizData.js
//=============================================================================

/*:
 * @target MZ
 * @plugindesc [Sangkuriang] Data soal Kuis Evaluasi (terpisah agar mudah diedit dan ditambah).
 * @author Tim Pengembang Sangkuriang
 *
 * @help Sangkuriang_QuizData.js
 *
 * File data terpisah untuk Kuis Evaluasi "Sangkuriang: The Legend of Tangkuban Perahu".
 * Setiap objek soal di array window.SangkuriangQuizData memiliki struktur:
 * - id: nomor urut soal
 * - category: kategori pembelajaran (Tokoh, Alur, Latar, Budaya Sunda, Legenda, Nilai Moral)
 * - question: teks pertanyaan
 * - options: array berisi 4 pilihan jawaban [A, B, C, D]
 * - correctIndex: indeks jawaban benar (0=A, 1=B, 2=C, 3=D)
 * - explanation: pembahasan singkat yang muncul setelah pemain menjawab
 */

(() => {
    "use strict";

    window.SangkuriangQuizData = [
        {
            id: 1,
            category: "Latar & Budaya Sunda",
            question: "Dari daerah manakah legenda rakyat Sangkuriang dan Gunung Tangkuban Perahu berasal?",
            options: [
                "Tanah Parahyangan, Jawa Barat (Budaya Sunda)",
                "Pulau Bali bagian tengah",
                "Dataran Tinggi Dieng, Jawa Tengah",
                "Pesisir Timur Sumatera Utara"
            ],
            correctIndex: 0,
            explanation: "Legenda Sangkuriang berasal dari masyarakat Sunda di Tanah Parahyangan (kawasan Bandung dan sekitarnya, Jawa Barat)."
        },
        {
            id: 2,
            category: "Pengenalan Tokoh",
            question: "Siapakah nama putri bijaksana yang gemar menenun kain sekaligus ibu kandung Sangkuriang?",
            options: [
                "Dewi Sri",
                "Dayang Sumbi",
                "Roro Jonggrang",
                "Nyi Roro Kidul"
            ],
            correctIndex: 1,
            explanation: "Dayang Sumbi adalah putri Parahyangan yang hidup sederhana sambil menenun dan merupakan ibu kandung Sangkuriang."
        },
        {
            id: 3,
            category: "Pengenalan Tokoh",
            question: "Dalam kisah Sangkuriang, siapakah sebenarnya sosok Tumang?",
            options: [
                "Raja dari kerajaan seberang yang menyamar menjadi pedagang",
                "Anjing sakti yang setia menemani berburu sekaligus ayah kandung Sangkuriang",
                "Rusa buruan yang menjaga hutan Parahyangan",
                "Tukang kayu yang membantu membuat perahu besar"
            ],
            correctIndex: 1,
            explanation: "Tumang adalah anjing sakti yang mengambilkan alat tenun Dayang Sumbi dan merupakan ayah kandung Sangkuriang."
        },
        {
            id: 4,
            category: "Alur Cerita",
            question: "Mengapa Dayang Sumbi sangat murka hingga memukul kepala Sangkuriang saat kecil?",
            options: [
                "Karena Sangkuriang tersesat semalaman di tengah sungai",
                "Karena Sangkuriang mematahkan alat tenun kayu miliknya",
                "Karena Sangkuriang membunuh Tumang dan memberikan hatinya kepada Dayang Sumbi",
                "Karena Sangkuriang menolak pergi merantau ke negeri jauh"
            ],
            correctIndex: 2,
            explanation: "Sangkuriang yang tidak tahu Tumang adalah ayahnya memanah Tumang saat gagal berburu rusa, sehingga Dayang Sumbi murka dan berduka."
        },
        {
            id: 5,
            category: "Puzzle Identitas",
            question: "Bukti fisik apa yang membuat Dayang Sumbi yakin bahwa pemuda yang meminangnya adalah Sangkuriang?",
            options: [
                "Cincin emas kerajaan di jari manisnya",
                "Bekas luka di kepala Sangkuriang",
                "Jenis busur panah dari kayu jati",
                "Warna selendang tenun yang dikenakannya"
            ],
            correctIndex: 1,
            explanation: "Bekas luka di kepala akibat pukulan sendok kayu di masa kecil menjadi bukti tak terbantahkan identitas Sangkuriang."
        },
        {
            id: 6,
            category: "Konflik & Alur",
            question: "Syarat apa yang diajukan Dayang Sumbi ketika Sangkuriang tetap memaksa ingin meminangnya?",
            options: [
                "Mengumpulkan seratus helai kain tenun dari seluruh desa",
                "Membendung Sungai Citarum menjadi danau dan membuat perahu besar dalam satu malam sebelum fajar",
                "Menaklukkan puncak gunung tertinggi tanpa membawa bekal",
                "Membangun jembatan batu melintasi lautan selatan"
            ],
            correctIndex: 1,
            explanation: "Dayang Sumbi meminta Sangkuriang membendung Sungai Citarum menjadi danau dan membuat perahu raksasa selesai sebelum fajar."
        },
        {
            id: 7,
            category: "Legenda Tangkuban Perahu",
            question: "Bagaimana asal-usul terbentuknya Gunung Tangkuban Perahu menurut akhir legenda?",
            options: [
                "Perahu besar yang belum selesai ditendang Sangkuriang karena marah hingga terbalik menjadi gunung",
                "Bendungan sungai membeku menjadi batu karang raksasa",
                "Pondok tenun Dayang Sumbi terangkat ke puncak bukit",
                "Tumang berubah wujud menjadi puncak gunung berapi"
            ],
            correctIndex: 0,
            explanation: "Merasa ditipu saat fajar tiba lebih cepat, Sangkuriang menendang perahu raksasanya hingga tertelungkup menjadi Gunung Tangkuban Perahu."
        },
        {
            id: 8,
            category: "Budaya Sunda",
            question: "Apa arti istilah 'Tangkuban Parahu' (Tangkuban Perahu) dalam bahasa Sunda?",
            options: [
                "Gunung yang membelah sungai",
                "Perahu yang terbalik / tertelungkup",
                "Danau di puncak bukit",
                "Hutan rimba tanah leluhur"
            ],
            correctIndex: 1,
            explanation: "Dalam bahasa Sunda, 'tangkuban' berarti terbalik atau tertelungkup, sehingga 'Tangkuban Parahu' berarti perahu yang terbalik."
        },
        {
            id: 9,
            category: "Nilai Moral — Tanggung Jawab",
            question: "Nilai tanggung jawab apa yang dicontohkan Dayang Sumbi saat alat tenunnya diambilkan oleh Tumang?",
            options: [
                "Menghindar dari masalah dengan meninggalkan rumah",
                "Menepati janji yang sudah terucap meski konsekuensinya berat",
                "Menyalahkan orang lain atas barang yang terjatuh",
                "Mengubah janji agar lebih menguntungkan diri sendiri"
            ],
            correctIndex: 1,
            explanation: "Dayang Sumbi menunjukkan tanggung jawab dan keteguhan memegang ucapan dengan tetap menepati janjinya."
        },
        {
            id: 10,
            category: "Nilai Moral — Konsekuensi Tindakan",
            question: "Pesan moral utama apa yang dapat kita pelajari dari kisah Sangkuriang?",
            options: [
                "Keinginan harus dipaksakan dengan amarah agar cepat terwujud",
                "Setiap tindakan memiliki konsekuensi; kita harus jujur, berpikir jernih, dan mengendalikan emosi",
                "Seseorang tidak perlu mendengarkan nasihat orang tua",
                "Pekerjaan besar selalu lebih baik dilakukan tergesa-gesa"
            ],
            correctIndex: 1,
            explanation: "Legenda Sangkuriang mengajarkan pentingnya kejujuran, pengendalian amarah, serta kesadaran bahwa setiap perbuatan membawa konsekuensi."
        }
    ];
})();
