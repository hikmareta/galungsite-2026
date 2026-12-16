import { redirect } from "next/navigation";
import { getSessionUser } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";

type Guide = {
  id: string;
  title: string;
  description: string;
  access?: string;
  steps: string[];
  tip?: string;
};

const guides: Guide[] = [
  {
    id: "dashboard",
    title: "Dashboard",
    description: "Ringkasan jumlah konten, aktivitas terbaru, dan pintasan ke area pengelolaan.",
    steps: [
      "Pilih periode aktivitas 7, 30, atau 90 hari terakhir bila ingin mempersempit daftar aktivitas.",
      "Periksa kartu ringkasan untuk melihat jumlah artikel, portofolio, halaman, dan media.",
      "Gunakan tautan pada bagian aktivitas atau berita terbaru untuk membuka konten terkait.",
    ],
  },
  {
    id: "pages",
    title: "Pages",
    description: "Membuat dan mengatur halaman situs dengan section yang dapat disusun ulang.",
    steps: [
      "Klik buat halaman, lalu isi nama internal, alamat halaman (slug), dan bahasa awal.",
      "Buka editor halaman, pilih bahasa Indonesia atau English, lalu isi judul dan informasi SEO.",
      "Tambahkan section yang diperlukan, misalnya Hero, teks, gambar, kartu, galeri, statistik, FAQ, atau CTA.",
      "Gunakan tombol naik/turun untuk mengatur urutan section. Simpan perubahan, lalu pilih Preview untuk memeriksa hasil.",
      "Ubah status menjadi Published hanya setelah isi dan tampilan sudah siap untuk pengunjung.",
    ],
    tip: "Nama internal membantu tim mengenali halaman; slug adalah bagian alamat URL dan sebaiknya singkat, huruf kecil, serta memakai tanda hubung.",
  },
  {
    id: "articles",
    title: "News & Articles",
    description: "Menulis, mengelompokkan, meninjau, dan menerbitkan berita atau artikel.",
    steps: [
      "Gunakan kolom pencarian untuk menemukan artikel berdasarkan judul, slug, atau ringkasan.",
      "Klik buat artikel dan isi judul, slug, ringkasan, isi artikel, serta gambar unggulan bila diperlukan.",
      "Pilih kategori dan tag agar artikel lebih mudah dikelompokkan dan ditemukan.",
      "Tambahkan versi bahasa lain pada pilihan bahasa jika artikel juga akan ditampilkan dalam English.",
      "Simpan sebagai draft untuk ditinjau. Saat sudah final, gunakan aksi publish.",
    ],
    tip: "Pastikan judul, ringkasan, gambar unggulan, dan isi artikel sudah diperiksa sebelum dipublikasikan.",
  },
  {
    id: "translation",
    title: "Translation Manager",
    description: "Memantau kelengkapan bahasa Indonesia dan English untuk halaman, artikel, produk, serta portofolio.",
    steps: [
      "Buka tabel status untuk melihat konten yang sudah lengkap atau masih kekurangan bahasa.",
      "Perhatikan kolom Bahasa Indonesia dan English untuk mengetahui apakah tiap versi masih draft atau sudah terbit.",
      "Klik Buka editor pada konten yang perlu dilengkapi.",
      "Tambahkan atau perbarui terjemahan pada editor konten, simpan, lalu kembali ke halaman ini untuk memeriksa statusnya.",
    ],
  },
  {
    id: "redirects",
    title: "Redirects",
    description: "Mengarahkan alamat lama ke alamat baru agar tautan publik dan hasil mesin pencari tetap berfungsi.",
    access: "Memerlukan izin pengelolaan redirect.",
    steps: [
      "Tambahkan URL sumber lama dan URL tujuan baru yang relevan.",
      "Gunakan alamat yang diawali garis miring, misalnya /berita-lama ke /articles/berita-baru.",
      "Simpan redirect, lalu uji alamat lama pada jendela browser baru.",
      "Hapus redirect yang sudah tidak diperlukan hanya setelah memastikan tidak ada tautan aktif yang menggunakannya.",
    ],
    tip: "Jangan membuat redirect yang menuju ke dirinya sendiri atau membentuk rantai berulang.",
  },
  {
    id: "products",
    title: "Products",
    description: "Mengelola informasi produk, fitur, gambar, bahasa, dan status publikasinya.",
    steps: [
      "Buat produk baru, lalu lengkapi nama, slug, deskripsi, dan gambar unggulan.",
      "Tambahkan fitur produk yang telah diverifikasi agar informasi yang tampil akurat.",
      "Isi versi bahasa Indonesia dan English jika produk ditampilkan dalam dua bahasa.",
      "Simpan sebagai draft untuk pengecekan internal, kemudian publikasikan saat seluruh informasi sudah siap.",
    ],
  },
  {
    id: "portfolio",
    title: "Portfolio",
    description: "Menampilkan proyek melalui kategori, tahun, cover, galeri, dan cerita proyek.",
    steps: [
      "Buat proyek lalu isi judul, slug, kategori, tahun, dan deskripsi.",
      "Pilih gambar cover yang paling mewakili proyek.",
      "Tambahkan gambar galeri dan atur urutannya agar cerita proyek mudah diikuti.",
      "Lengkapi terjemahan bila diperlukan, simpan, lalu publikasikan setelah ditinjau.",
    ],
  },
  {
    id: "downloads",
    title: "Downloads",
    description: "Menerbitkan rilis unduhan yang terhubung ke produk.",
    steps: [
      "Pastikan produk sudah dibuat terlebih dahulu, karena setiap rilis harus dikaitkan dengan satu produk.",
      "Buat rilis dan isi platform, versi, tautan unduhan, serta informasi yang dibutuhkan pengguna.",
      "Tambahkan persyaratan sistem, panduan penggunaan, dan FAQ bila tersedia.",
      "Simpan untuk ditinjau, lalu publikasikan rilis setelah tautan unduhan diuji.",
    ],
    tip: "Uji tautan unduhan dari halaman publik sebelum mengumumkan rilis.",
  },
  {
    id: "contacts",
    title: "Contact Inbox",
    description: "Membaca pesan dari formulir kontak dan mencatat tindak lanjutnya.",
    access: "Memerlukan izin pengelolaan kontak.",
    steps: [
      "Buka pesan terbaru dan baca nama, kontak, subjek, serta isi pesannya.",
      "Perbarui status pesan sesuai proses kerja, misalnya baru, sedang ditangani, atau selesai.",
      "Catat penanggung jawab bila pesan sedang ditindaklanjuti oleh anggota tim.",
      "Jangan menghapus informasi penting sebelum komunikasi dengan pengirim selesai.",
    ],
  },
  {
    id: "media",
    title: "Media Library",
    description: "Menyimpan gambar dan aset lain yang dipakai di konten CMS.",
    access: "Memerlukan izin pengelolaan media.",
    steps: [
      "Buat folder bila aset perlu dikelompokkan, misalnya Produk, Artikel, atau Portofolio.",
      "Unggah file ke folder yang sesuai dan tunggu proses unggah selesai.",
      "Buka detail aset untuk memperbarui nama file, teks alternatif, dan informasi lain.",
      "Gunakan aset yang sudah diunggah dari pilihan media pada editor halaman atau konten.",
    ],
    tip: "Isi teks alternatif secara singkat dan menjelaskan isi gambar agar konten lebih mudah diakses.",
  },
  {
    id: "taxonomy",
    title: "Taxonomy",
    description: "Membuat kategori dan tag untuk mengelompokkan artikel.",
    steps: [
      "Tambahkan kategori untuk kelompok besar, misalnya Kegiatan atau Pengumuman.",
      "Tambahkan tag untuk topik yang lebih spesifik, misalnya angklung atau workshop.",
      "Gunakan nama yang jelas dan hindari membuat kategori atau tag yang maknanya sama.",
      "Pilih kategori dan tag tersebut saat membuat atau memperbarui artikel.",
    ],
  },
  {
    id: "navigation",
    title: "Navigation",
    description: "Mengatur menu utama, menu footer, tautan, urutan, dan submenu untuk dua bahasa.",
    access: "Memerlukan izin pengelolaan navigasi.",
    steps: [
      "Pilih menu yang ingin diubah atau buat menu baru bila diperlukan.",
      "Isi nama menu dan lokasi tampilnya, lalu tambahkan setiap item menu.",
      "Untuk tiap item, isi label, tujuan tautan, bahasa, dan induk menu bila akan dijadikan submenu.",
      "Gunakan tombol urutan untuk memindahkan posisi item, lalu simpan perubahan.",
      "Periksa menu pada website publik dalam bahasa Indonesia dan English.",
    ],
  },
  {
    id: "identity",
    title: "Company Identity",
    description: "Menyimpan identitas dan konfigurasi dasar situs.",
    access: "Memerlukan izin pengelolaan pengaturan situs.",
    steps: [
      "Tambahkan atau pilih pengaturan yang ingin diperbarui.",
      "Isi nilai dengan teliti, misalnya nama organisasi, informasi kontak, atau konfigurasi dasar.",
      "Simpan perubahan dan cek hasilnya pada halaman publik yang menggunakan informasi tersebut.",
      "Gunakan nama kunci yang konsisten agar pengaturan mudah ditemukan oleh tim.",
    ],
  },
  {
    id: "users",
    title: "Users & Roles",
    description: "Menambahkan akun dan menentukan peran agar akses CMS tetap terkontrol.",
    access: "Memerlukan izin pengelolaan pengguna.",
    steps: [
      "Tambahkan pengguna dengan nama, email, dan peran yang sesuai dengan pekerjaannya.",
      "Pilih peran dengan akses secukupnya; jangan memberi akses admin bila tidak diperlukan.",
      "Perbarui peran atau nonaktifkan akun ketika tanggung jawab pengguna berubah.",
      "Admin dapat membuka pengaturan Roles untuk meninjau izin yang dimiliki setiap peran.",
    ],
  },
  {
    id: "activity",
    title: "Activity Logs",
    description: "Riwayat aktivitas administratif untuk membantu penelusuran perubahan.",
    access: "Memerlukan izin membaca audit log.",
    steps: [
      "Buka daftar aktivitas untuk melihat aksi terbaru, jenis data, pengguna, dan waktunya.",
      "Gunakan informasi ini saat perlu menelusuri perubahan pada konten atau pengaturan.",
      "Jika ada perubahan yang tidak dikenali, hubungi admin sebelum melakukan perubahan lanjutan.",
    ],
  },
  {
    id: "profile",
    title: "Profil & keamanan akun",
    description: "Memperbarui data akun, kata sandi, dan perangkat yang sedang masuk.",
    steps: [
      "Buka Profil dari sidebar atau nama Anda di bagian atas.",
      "Perbarui nama jika diperlukan, lalu simpan.",
      "Ganti kata sandi dengan kata sandi baru yang kuat dan tidak digunakan di layanan lain.",
      "Buka halaman Session aktif untuk keluar dari perangkat yang tidak lagi digunakan.",
      "Klik Keluar setelah selesai memakai CMS, terutama pada komputer bersama.",
    ],
  },
];

export default async function GuidePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <CmsShell user={user} title="Panduan CMS" breadcrumb="Panduan CMS">
      <section className="guide-intro">
        <p className="eyebrow">PUSAT BANTUAN</p>
        <h1>Panduan penggunaan CMS</h1>
        <p className="muted">
          Ikuti langkah sederhana di bawah untuk mengelola konten Galung. Menu yang tidak terlihat di
          sidebar berarti akun Anda belum memiliki izin untuk menggunakannya.
        </p>
        <nav className="guide-index" aria-label="Daftar panduan">
          {guides.map((guide) => (
            <a href={`#${guide.id}`} key={guide.id}>
              {guide.title}
            </a>
          ))}
        </nav>
      </section>

      <section className="guide-notice" aria-label="Alur kerja yang disarankan">
        <strong>Alur yang disarankan</strong>
        <span>Siapkan media → buat atau perbarui konten → cek bahasa dan SEO → preview → publikasikan → cek hasil di website.</span>
      </section>

      <div className="guide-grid">
        {guides.map((guide, index) => (
          <article className="guide-card panel" id={guide.id} key={guide.id}>
            <div className="guide-card-heading">
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h2>{guide.title}</h2>
                <p>{guide.description}</p>
              </div>
            </div>
            {guide.access && <p className="guide-access">{guide.access}</p>}
            <ol>
              {guide.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            {guide.tip && (
              <p className="guide-tip">
                <strong>Tips:</strong> {guide.tip}
              </p>
            )}
          </article>
        ))}
      </div>
    </CmsShell>
  );
}
