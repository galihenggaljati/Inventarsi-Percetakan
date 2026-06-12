/* ================================================================
   script.js — PrintTrack: Sistem Inventaris Percetakan
   Penulis  : Djati
   Tahun    : 2025

   Deskripsi:
   File JavaScript utama yang menangani:
   - CRUD (Create, Read, Update, Delete) data inventaris
   - Local Storage: data tersimpan meski browser ditutup/refresh
   - Tombol Reset: menghapus semua data dari localStorage (tampilan kembali kosong)
   - Event Handling (click, submit, input, keyup, dll.)
   - Manipulasi DOM secara langsung
   - Perhitungan stok otomatis
   - Fitur pencarian & filter real-time
   - Dark Mode / Light Mode
   - Notifikasi toast & validasi form
================================================================ */


/* ============================================================
   BAGIAN 1: DATA & INISIALISASI
============================================================ */

// Kunci untuk menyimpan data di localStorage
const KUNCI_DATA = 'printtrack_data';

// Penghitung ID — agar ID barang tidak pernah duplikat
let hitungID = 0;

// Array utama yang menyimpan semua data barang
// Struktur tiap barang: { id, nama, kategori, satuan, stokAwal, masuk, keluar }
let daftarBarang = [];


/* ============================================================
   BAGIAN 2: LOCAL STORAGE — Simpan & Muat Data
============================================================ */

/**
 * Menyimpan daftarBarang ke localStorage dalam format JSON.
 * Dipanggil setiap kali data berubah (tambah, edit, hapus, masuk, keluar).
 */
function simpanData() {
  localStorage.setItem(KUNCI_DATA, JSON.stringify({
    barang  : daftarBarang,
    hitungID: hitungID
  }));
  perbaruiWaktu();
}

/**
 * Memuat data dari localStorage saat halaman dibuka.
 * Jika localStorage kosong (belum ada data), array daftarBarang tetap kosong.
 */
function muatData() {
  const simpanan = localStorage.getItem(KUNCI_DATA);
  if (simpanan) {
    const hasil  = JSON.parse(simpanan);
    daftarBarang = hasil.barang   || [];
    hitungID     = hasil.hitungID || 0;
  } else {
    // Belum ada data — tampilan akan kosong (empty state)
    daftarBarang = [];
    hitungID     = 0;
  }
}

/**
 * Memperbarui teks waktu update terakhir di header.
 * Menggunakan getElementById + textContent
 */
function perbaruiWaktu() {
  const el = document.getElementById('waktuUpdate');
  if (!el) return;
  const sekarang = new Date();
  const opsi = { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };
  el.textContent = 'Diperbarui: ' + sekarang.toLocaleString('id-ID', opsi);
}


/* ============================================================
   BAGIAN 3: HITUNG STOK AKHIR
============================================================ */

/**
 * Menghitung stok akhir satu barang.
 * Rumus: stokAkhir = stokAwal + masuk - keluar
 * @param {Object} barang - objek satu barang
 * @returns {number} hasil stok akhir
 */
function hitungStokAkhir(barang) {
  return (barang.stokAwal || 0) + (barang.masuk || 0) - (barang.keluar || 0);
}


/* ============================================================
   BAGIAN 4: RENDER TABEL INVENTARIS
============================================================ */

/**
 * Menampilkan seluruh data barang ke dalam tabel inventaris.
 * Mendukung pencarian real-time dan filter status stok.
 * Menggunakan: getElementById, createElement, appendChild, innerHTML, classList
 */
function tampilTabel() {
  // Ambil nilai pencarian dan filter dari DOM
  const kataCari  = (document.getElementById('kotakCari')?.value || '').toLowerCase().trim();
  const nilaiFilter = document.getElementById('pilihanFilter')?.value || 'semua';

  // Saring data sesuai pencarian dan filter
  const hasilFilter = daftarBarang.filter(barang => {
    const stokAkhir = hitungStokAkhir(barang);

    // Cocokkan nama atau kategori dengan kata yang dicari
    const cocokCari = !kataCari
      || barang.nama.toLowerCase().includes(kataCari)
      || barang.kategori.toLowerCase().includes(kataCari);

    // Cocokkan dengan filter status stok
    let cocokFilter = true;
    if (nilaiFilter === 'normal')  cocokFilter = stokAkhir >= 10;
    if (nilaiFilter === 'menipis') cocokFilter = stokAkhir < 10;

    return cocokCari && cocokFilter;
  });

  const isiTabel   = document.getElementById('isiTabelInventaris');
  const kosongEl   = document.getElementById('kosongTabel');
  const jumlahData = document.getElementById('jumlahData');

  if (!isiTabel) return;

  // Kosongkan isi tabel sebelum diisi ulang
  isiTabel.innerHTML = '';

  // Update teks jumlah barang
  if (jumlahData) jumlahData.textContent = hasilFilter.length + ' barang';

  // Tampilkan empty state jika tidak ada data
  if (hasilFilter.length === 0) {
    if (kosongEl) kosongEl.style.display = 'flex';
    return;
  }
  if (kosongEl) kosongEl.style.display = 'none';

  // Buat baris tabel untuk setiap barang menggunakan createElement
  hasilFilter.forEach(barang => {
    const stokAkhir = hitungStokAkhir(barang);
    const menipis   = stokAkhir < 10;

    // Buat elemen <tr>
    const baris = document.createElement('tr');

    // Tambahkan class baris-menipis jika stok kurang dari 10
    if (menipis) baris.classList.add('baris-menipis');

    // Event mouseover dan mouseout untuk efek hover manual
    baris.addEventListener('mouseover', function() {
      this.setAttribute('data-hover', 'ya');
    });
    baris.addEventListener('mouseout', function() {
      this.removeAttribute('data-hover');
    });

    // Isi kolom-kolom tabel dengan innerHTML
    baris.innerHTML = `
      <td><span class="id-barang">${barang.id}</span></td>
      <td>${barang.nama}</td>
      <td>${barang.kategori}</td>
      <td>${barang.satuan}</td>
      <td>${barang.stokAwal}</td>
      <td>${barang.masuk}</td>
      <td>${barang.keluar}</td>
      <td class="${menipis ? 'angka-menipis' : ''}">${stokAkhir}</td>
      <td>
        <span class="badge ${menipis ? 'badge-menipis' : 'badge-normal'}">
          ${menipis ? '⚠ Menipis' : '✓ Normal'}
        </span>
      </td>
      <td>
        <button class="tombol-tabel tombol-edit" onclick="bukaModal('edit', '${barang.id}')">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
          Edit
        </button>
        <button class="tombol-tabel tombol-hapus" onclick="hapusBarang('${barang.id}')">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6M14 11v6"/>
          </svg>
          Hapus
        </button>
      </td>
    `;

    // Tambahkan baris ke tabel menggunakan appendChild
    isiTabel.appendChild(baris);
  });
}

/**
 * Menampilkan ringkasan data di halaman Dashboard.
 * Hanya menampilkan: Nama, Kategori, Stok Akhir, Status.
 */
function tampilTabelDashboard() {
  const isiTabel = document.getElementById('isiTabelDashboard');
  const kosongEl = document.getElementById('kosongDashboard');
  if (!isiTabel) return;

  isiTabel.innerHTML = '';

  if (daftarBarang.length === 0) {
    if (kosongEl) kosongEl.style.display = 'flex';
    return;
  }
  if (kosongEl) kosongEl.style.display = 'none';

  daftarBarang.forEach(barang => {
    const stokAkhir = hitungStokAkhir(barang);
    const menipis   = stokAkhir < 10;

    const baris = document.createElement('tr');
    if (menipis) baris.classList.add('baris-menipis');

    baris.innerHTML = `
      <td>${barang.nama}</td>
      <td>${barang.kategori}</td>
      <td class="${menipis ? 'angka-menipis' : ''}">${stokAkhir} ${barang.satuan}</td>
      <td>
        <span class="badge ${menipis ? 'badge-menipis' : 'badge-normal'}">
          ${menipis ? '⚠ Menipis' : '✓ Normal'}
        </span>
      </td>
    `;
    isiTabel.appendChild(baris);
  });
}

/**
 * Mengisi opsi dropdown pilihan barang di form Masuk dan Keluar.
 * Menggunakan createElement + appendChild.
 */
function isiPilihanBarang() {
  ['pilihanBarangMasuk', 'pilihanBarangKeluar'].forEach(idSelect => {
    const select = document.getElementById(idSelect);
    if (!select) return;

    // Kosongkan pilihan lama
    select.innerHTML = '<option value="">— Pilih Barang —</option>';

    daftarBarang.forEach(barang => {
      const opsi = document.createElement('option');
      opsi.value       = barang.id;
      opsi.textContent = `${barang.nama} (Stok: ${hitungStokAkhir(barang)} ${barang.satuan})`;
      select.appendChild(opsi);
    });
  });
}

/**
 * Memperbarui kartu statistik di dashboard.
 * Menggunakan getElementById + textContent.
 */
function perbaruiStatistik() {
  const totalJenis = daftarBarang.length;
  const totalStok  = daftarBarang.reduce((jumlah, b) => jumlah + hitungStokAkhir(b), 0);

  let terbanyak  = '–';
  let tersedikit = '–';

  if (daftarBarang.length > 0) {
    const terurut  = [...daftarBarang].sort((a, b) => hitungStokAkhir(b) - hitungStokAkhir(a));
    terbanyak  = terurut[0].nama + ' (' + hitungStokAkhir(terurut[0]) + ')';
    tersedikit = terurut[terurut.length - 1].nama + ' (' + hitungStokAkhir(terurut[terurut.length - 1]) + ')';
  }

  // Update nilai statistik di kartu dashboard
  document.getElementById('nilaiTotalBarang').textContent = totalJenis;
  document.getElementById('nilaiTotalStok').textContent   = totalStok;
  document.getElementById('nilaiTerbanyak').textContent   = terbanyak;
  document.getElementById('nilaiTersedikit').textContent  = tersedikit;

  // Tampilkan atau sembunyikan peringatan stok menipis
  const barangMenipis = daftarBarang.filter(b => hitungStokAkhir(b) < 10);
  const elPeringatan  = document.getElementById('peringatanStok');
  const elTeks        = document.getElementById('teksPeringatan');

  if (barangMenipis.length > 0 && elPeringatan) {
    elPeringatan.style.display = 'flex';
    elTeks.textContent = `Perhatian: ${barangMenipis.length} barang memiliki stok menipis! (${barangMenipis.map(b => b.nama).join(', ')})`;
  } else if (elPeringatan) {
    elPeringatan.style.display = 'none';
  }
}

/**
 * Fungsi utama: render ulang semua bagian tampilan setelah data berubah.
 */
function tampilSemua() {
  tampilTabel();
  tampilTabelDashboard();
  perbaruiStatistik();
  isiPilihanBarang();
  perbaruiWaktu();
}


/* ============================================================
   BAGIAN 5: NAVIGASI HALAMAN
============================================================ */

/**
 * Menampilkan halaman yang dipilih dan menyembunyikan yang lain.
 * Menggunakan querySelectorAll + classList.add / classList.remove.
 * @param {string} namaHalaman - nama halaman: 'dashboard', 'barang', 'masuk', 'keluar'
 * @param {HTMLElement} elMenu - elemen menu yang diklik
 */
function tampilHalaman(namaHalaman, elMenu) {
  // Sembunyikan semua halaman
  document.querySelectorAll('.halaman').forEach(hal => {
    hal.style.display = 'none';
  });

  // Tampilkan halaman yang dipilih
  const target = document.getElementById('halaman-' + namaHalaman);
  if (target) target.style.display = 'block';

  // Update kelas aktif di menu sidebar
  document.querySelectorAll('.item-menu').forEach(item => {
    item.classList.remove('aktif');
  });
  if (elMenu) elMenu.classList.add('aktif');

  // Update judul di header atas
  const judulMap = {
    dashboard: 'Dashboard',
    barang   : 'Data Barang',
    masuk    : 'Barang Masuk',
    keluar   : 'Barang Keluar',
  };
  const elJudul = document.getElementById('judulHeader');
  if (elJudul) elJudul.textContent = judulMap[namaHalaman] || namaHalaman;

  // Tutup sidebar di HP setelah memilih menu
  document.getElementById('sidebar').classList.remove('terbuka');
}


/* ============================================================
   BAGIAN 6: DARK MODE
============================================================ */

/**
 * Toggle antara Dark Mode dan Light Mode.
 * Menggunakan classList.toggle pada body.
 * Preferensi tidak disimpan — selalu mulai Light Mode saat refresh.
 */
function gantiMode() {
  document.body.classList.toggle('gelap');
  const modaGelap = document.body.classList.contains('gelap');

  // Ganti ikon dan teks tombol
  document.getElementById('ikonBulan').style.display    = modaGelap ? 'none'   : 'inline';
  document.getElementById('ikonMatahari').style.display = modaGelap ? 'inline' : 'none';
  document.getElementById('teksMode').textContent       = modaGelap ? 'Light Mode' : 'Dark Mode';
}


/* ============================================================
   BAGIAN 7: TOAST NOTIFIKASI
============================================================ */

/**
 * Menampilkan notifikasi kecil di pojok kanan bawah.
 * @param {string} pesan   - teks notifikasi
 * @param {string} tipe    - 'sukses' | 'error' | 'info'
 * @param {number} durasi  - berapa ms sebelum menghilang (default 2800ms)
 */
function tampilToast(pesan, tipe = 'sukses', durasi = 2800) {
  const elToast = document.getElementById('toast');
  const elPesan = document.getElementById('pesanToast');
  const elIkon  = document.getElementById('ikonToast');

  if (!elToast) return;

  elPesan.textContent = pesan;

  // Hapus kelas tipe lama
  elToast.classList.remove('tampil', 'toast-sukses', 'toast-error', 'toast-info');

  // Set ikon dan warna sesuai tipe menggunakan innerHTML + classList.add
  if (tipe === 'sukses') {
    elIkon.innerHTML = '<polyline points="20 6 9 17 4 12"/>';
    elToast.classList.add('toast-sukses');
  } else if (tipe === 'error') {
    elIkon.innerHTML = '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>';
    elToast.classList.add('toast-error');
  } else {
    elIkon.innerHTML = '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>';
    elToast.classList.add('toast-info');
  }

  // Tampilkan toast (classList.add)
  elToast.classList.add('tampil');

  // Sembunyikan otomatis setelah durasi (classList.remove)
  setTimeout(() => {
    elToast.classList.remove('tampil');
  }, durasi);
}


/* ============================================================
   BAGIAN 8: MODAL TAMBAH / EDIT
============================================================ */

/**
 * Membuka modal form untuk tambah atau edit barang.
 * @param {string} mode   - 'tambah' atau 'edit'
 * @param {string} idItem - ID barang (hanya untuk mode edit)
 */
function bukaModal(mode, idItem = null) {
  const elLatar   = document.getElementById('latarModal');
  const elJudul   = document.getElementById('judulModal');
  const elTombol  = document.getElementById('tombolSimpan');
  const elIdEdit  = document.getElementById('idEdit');

  // Bersihkan form terlebih dahulu
  bersihkanForm();

  if (mode === 'edit' && idItem) {
    // Mode edit: isi form dengan data barang yang ada
    const barang = daftarBarang.find(b => b.id === idItem);
    if (!barang) return;

    elJudul.textContent  = 'Edit Barang';
    elTombol.textContent = 'Simpan Perubahan';
    elIdEdit.value       = idItem;

    // Isi field dengan data yang sudah ada
    document.getElementById('inputNama').value     = barang.nama;
    document.getElementById('inputKategori').value = barang.kategori;
    document.getElementById('inputSatuan').value   = barang.satuan;
    document.getElementById('inputStokAwal').value = barang.stokAwal;
  } else {
    // Mode tambah: form kosong
    elJudul.textContent  = 'Tambah Barang Baru';
    elTombol.textContent = 'Simpan';
    elIdEdit.value       = '';
  }

  // Tampilkan modal dengan menambahkan class 'tampil'
  elLatar.classList.add('tampil');

  // Fokuskan ke input pertama
  setTimeout(() => document.getElementById('inputNama')?.focus(), 100);
}

/**
 * Menutup modal dengan menghapus class 'tampil'.
 */
function tutupModal() {
  document.getElementById('latarModal').classList.remove('tampil');
  bersihkanForm();
}

/**
 * Mengosongkan semua field dan pesan error di form modal.
 * Menggunakan querySelectorAll untuk reset sekaligus.
 */
function bersihkanForm() {
  ['inputNama', 'inputKategori', 'inputSatuan', 'inputStokAwal', 'idEdit'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  ['errorNama', 'errorKategori', 'errorSatuan', 'errorStokAwal'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });
  ['inputNama', 'inputKategori', 'inputSatuan', 'inputStokAwal'].forEach(id => {
    document.getElementById(id)?.classList.remove('error');
  });
}


/* ============================================================
   BAGIAN 9: VALIDASI FORM
============================================================ */

/**
 * Memeriksa apakah semua field form modal sudah terisi dengan benar.
 * Menampilkan pesan error di bawah field yang bermasalah.
 * @returns {boolean} true jika semua valid
 */
function validasiForm() {
  let valid = true;

  // Reset pesan error dan class error dulu
  ['errorNama', 'errorKategori', 'errorSatuan', 'errorStokAwal'].forEach(id => {
    document.getElementById(id).textContent = '';
  });
  ['inputNama', 'inputKategori', 'inputSatuan', 'inputStokAwal'].forEach(id => {
    document.getElementById(id).classList.remove('error');
  });

  const nama      = document.getElementById('inputNama').value.trim();
  const kategori  = document.getElementById('inputKategori').value.trim();
  const satuan    = document.getElementById('inputSatuan').value.trim();
  const stokAwal  = parseInt(document.getElementById('inputStokAwal').value);

  if (!nama) {
    document.getElementById('errorNama').textContent = 'Nama barang wajib diisi.';
    document.getElementById('inputNama').classList.add('error');
    valid = false;
  }
  if (!kategori) {
    document.getElementById('errorKategori').textContent = 'Kategori wajib diisi.';
    document.getElementById('inputKategori').classList.add('error');
    valid = false;
  }
  if (!satuan) {
    document.getElementById('errorSatuan').textContent = 'Satuan wajib diisi.';
    document.getElementById('inputSatuan').classList.add('error');
    valid = false;
  }
  if (isNaN(stokAwal) || stokAwal < 0) {
    document.getElementById('errorStokAwal').textContent = 'Stok awal harus angka lebih dari atau sama dengan 0.';
    document.getElementById('inputStokAwal').classList.add('error');
    valid = false;
  }

  return valid;
}


/* ============================================================
   BAGIAN 10: CRUD — TAMBAH & EDIT BARANG
============================================================ */

/**
 * Menangani submit form modal (tambah atau edit barang).
 * Event: submit
 * @param {Event} e - event form submit
 */
function simpanBarang(e) {
  e.preventDefault(); // Cegah reload halaman

  if (!validasiForm()) return; // Stop jika ada yang tidak valid

  const idEdit   = document.getElementById('idEdit').value;
  const nama     = document.getElementById('inputNama').value.trim();
  const kategori = document.getElementById('inputKategori').value.trim();
  const satuan   = document.getElementById('inputSatuan').value.trim();
  const stokAwal = parseInt(document.getElementById('inputStokAwal').value);

  if (idEdit) {
    // ---- EDIT: cari dan perbarui data barang ----
    const indeks = daftarBarang.findIndex(b => b.id === idEdit);
    if (indeks !== -1) {
      daftarBarang[indeks].nama     = nama;
      daftarBarang[indeks].kategori = kategori;
      daftarBarang[indeks].satuan   = satuan;
      daftarBarang[indeks].stokAwal = stokAwal;
    }
    tampilToast('Data barang berhasil diperbarui!', 'sukses');
  } else {
    // ---- TAMBAH: buat objek barang baru ----
    hitungID++;
    const barangBaru = {
      id       : 'BRG-' + String(hitungID).padStart(3, '0'),
      nama     : nama,
      kategori : kategori,
      satuan   : satuan,
      stokAwal : stokAwal,
      masuk    : 0,
      keluar   : 0,
    };
    daftarBarang.push(barangBaru); // Tambahkan ke array
    tampilToast(`Barang "${nama}" berhasil ditambahkan!`, 'sukses');
  }

  simpanData();
  tutupModal();
  tampilSemua();
}


/* ============================================================
   BAGIAN 11: CRUD — HAPUS BARANG
============================================================ */

/**
 * Menghapus satu barang berdasarkan ID.
 * Menampilkan konfirmasi sebelum menghapus.
 * @param {string} id - ID barang yang dihapus
 */
function hapusBarang(id) {
  const konfirm = confirm('Apakah Anda yakin ingin menghapus data ini?\nTindakan ini tidak dapat dibatalkan.');
  if (!konfirm) return;

  const barang = daftarBarang.find(b => b.id === id);
  const nama   = barang ? barang.nama : id;

  // Buat array baru tanpa barang yang dihapus (filter)
  daftarBarang = daftarBarang.filter(b => b.id !== id);

  simpanData();
  tampilSemua();
  tampilToast(`Barang "${nama}" berhasil dihapus.`, 'info');
}


/* ============================================================
   BAGIAN 12: BARANG MASUK
============================================================ */

/**
 * Menyimpan data barang masuk — menambah nilai 'masuk' pada barang.
 * Event: submit
 * @param {Event} e
 */
function simpanMasuk(e) {
  e.preventDefault();

  const elPilihan = document.getElementById('pilihanBarangMasuk');
  const elJumlah  = document.getElementById('jumlahMasuk');
  const id        = elPilihan.value;
  const jumlah    = parseInt(elJumlah.value);

  // Validasi
  let valid = true;
  document.getElementById('errorPilihanMasuk').textContent = '';
  document.getElementById('errorJumlahMasuk').textContent  = '';

  if (!id) {
    document.getElementById('errorPilihanMasuk').textContent = 'Pilih barang terlebih dahulu.';
    valid = false;
  }
  if (!jumlah || jumlah <= 0) {
    document.getElementById('errorJumlahMasuk').textContent = 'Jumlah harus lebih dari 0.';
    valid = false;
  }
  if (!valid) return;

  // Temukan barang dan tambahkan jumlah masuk
  const indeks = daftarBarang.findIndex(b => b.id === id);
  if (indeks !== -1) {
    daftarBarang[indeks].masuk += jumlah;
    const nama = daftarBarang[indeks].nama;

    simpanData();
    tampilSemua();
    tampilToast(`+${jumlah} unit masuk untuk "${nama}" berhasil dicatat!`, 'sukses');

    // Reset form
    elPilihan.value = '';
    elJumlah.value  = '';
  }
}


/* ============================================================
   BAGIAN 13: BARANG KELUAR
============================================================ */

/**
 * Menyimpan data barang keluar — menambah nilai 'keluar' pada barang.
 * Validasi: stok tidak boleh sampai negatif.
 * Event: submit
 * @param {Event} e
 */
function simpanKeluar(e) {
  e.preventDefault();

  const elPilihan = document.getElementById('pilihanBarangKeluar');
  const elJumlah  = document.getElementById('jumlahKeluar');
  const id        = elPilihan.value;
  const jumlah    = parseInt(elJumlah.value);

  // Validasi
  let valid = true;
  document.getElementById('errorPilihanKeluar').textContent = '';
  document.getElementById('errorJumlahKeluar').textContent  = '';

  if (!id) {
    document.getElementById('errorPilihanKeluar').textContent = 'Pilih barang terlebih dahulu.';
    valid = false;
  }
  if (!jumlah || jumlah <= 0) {
    document.getElementById('errorJumlahKeluar').textContent = 'Jumlah harus lebih dari 0.';
    valid = false;
  }
  if (!valid) return;

  // Temukan barang
  const indeks = daftarBarang.findIndex(b => b.id === id);
  if (indeks === -1) return;

  const barang    = daftarBarang[indeks];
  const stokAkhir = hitungStokAkhir(barang);

  // Cek stok mencukupi
  if (jumlah > stokAkhir) {
    document.getElementById('errorJumlahKeluar').textContent =
      `Stok tidak mencukupi. Stok saat ini: ${stokAkhir} ${barang.satuan}.`;
    tampilToast('Stok tidak mencukupi!', 'error');
    return;
  }

  daftarBarang[indeks].keluar += jumlah;

  simpanData();
  tampilSemua();
  tampilToast(`${jumlah} unit "${barang.nama}" berhasil keluar.`, 'sukses');

  // Reset form
  elPilihan.value = '';
  elJumlah.value  = '';
}


/* ============================================================
   BAGIAN 14: PENCARIAN DAN FILTER
============================================================ */

/**
 * Dipanggil saat pengguna mengetik di kotak cari atau mengubah filter.
 * Event: input, keyup, change
 * Cukup panggil tampilTabel() karena logika filter sudah ada di sana.
 */
function filterTabel() {
  tampilTabel();
}


/* ============================================================
   BAGIAN 15: EXPORT CSV
============================================================ */

/**
 * Mengekspor seluruh data inventaris ke file .csv.
 * Membuat elemen <a> sementara lalu diklik otomatis untuk mengunduh.
 */
function eksporCSV() {
  if (daftarBarang.length === 0) {
    tampilToast('Tidak ada data untuk diekspor.', 'info');
    return;
  }

  const header = ['ID', 'Nama Barang', 'Kategori', 'Satuan', 'Stok Awal', 'Barang Masuk', 'Barang Keluar', 'Stok Akhir'];

  const baris = daftarBarang.map(b => [
    b.id,
    `"${b.nama}"`,
    `"${b.kategori}"`,
    b.satuan,
    b.stokAwal,
    b.masuk,
    b.keluar,
    hitungStokAkhir(b)
  ]);

  const isiCSV = [header.join(','), ...baris.map(b => b.join(','))].join('\n');

  const blob = new Blob([isiCSV], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);

  // Buat elemen <a> sementara, klik otomatis, lalu hapus
  const elLink     = document.createElement('a');
  elLink.href      = url;
  elLink.download  = 'inventaris-percetakan.csv';
  document.body.appendChild(elLink);   // appendChild
  elLink.click();
  document.body.removeChild(elLink);   // removeChild
  URL.revokeObjectURL(url);

  tampilToast('Data berhasil diekspor ke CSV!', 'sukses');
}


/* ============================================================
   BAGIAN 16: RESET DATA
============================================================ */

/**
 * Menghapus semua data dari localStorage dan mengosongkan tampilan.
 * Setelah reset, halaman akan menampilkan empty state (kosong).
 * Tombol ini berguna untuk demo presentasi — mulai dari nol.
 */
function konfirmasiReset() {
  const konfirm = confirm(
    'Apakah Anda yakin ingin menghapus semua data?\nTampilan akan kembali kosong setelah ini.'
  );
  if (!konfirm) return;

  // Hapus data dari localStorage
  localStorage.removeItem(KUNCI_DATA);

  // Kosongkan array dan reset penghitung ID
  daftarBarang = [];
  hitungID     = 0;

  tampilSemua();
  tampilToast('Semua data berhasil dihapus. Tampilan kembali kosong.', 'info');
}


/* ============================================================
   BAGIAN 17: BUKA/TUTUP SIDEBAR (HP)
============================================================ */

/**
 * Toggle sidebar di tampilan HP.
 * Menggunakan classList.toggle.
 */
function bukaMenu() {
  document.getElementById('sidebar').classList.toggle('terbuka');
}


/* ============================================================
   BAGIAN 18: INISIALISASI — Jalankan Saat Halaman Dibuka
============================================================ */

/**
 * Semua kode di dalam DOMContentLoaded dijalankan
 * setelah seluruh elemen HTML selesai dimuat oleh browser.
 * Event: DOMContentLoaded
 */
document.addEventListener('DOMContentLoaded', function() {

  // 1. Muat data dari localStorage
  muatData();

  // 2. Render semua komponen tampilan
  tampilSemua();

  // 3. Tampilkan halaman dashboard sebagai halaman awal
  tampilHalaman('dashboard', document.querySelector('[data-halaman="dashboard"]'));

  // 4. Event change pada dropdown filter
  const elFilter = document.getElementById('pilihanFilter');
  if (elFilter) {
    elFilter.addEventListener('change', filterTabel);
  }

  // 5. Tutup modal jika pengguna menekan tombol Escape
  // Event: keyup
  document.addEventListener('keyup', function(e) {
    if (e.key === 'Escape') tutupModal();
  });

});
