/* ==============================================
   WO SMOOTHIE — script.js
   SPA Logic: Cart, Orders, Seller Dashboard, Store Toggle
   ============================================== */

"use strict";

/* -----------------------------------------------
   STATE APLIKASI
   Semua data disimpan di sini (in-memory)
----------------------------------------------- */
const state = {
  cart: [], // Array item keranjang
  orders: [], // Array pesanan masuk
  storeOpen: true, // Status toko
  orderCounter: 1, // ID urut pesanan
  doneCount: 0, // Pesanan selesai
  pendingCustomMix: false, // Flag untuk custom mix
};

// Password default seller
const SELLER_PASSWORD = "ownerwo123";

/* -----------------------------------------------
   INISIALISASI AWAL — Jalankan saat DOM siap
----------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  // Pasang event listener toggle toko
  document
    .getElementById("store-toggle")
    .addEventListener("change", handleStoreToggle);

  // Pasang event listener pilihan pembayaran (agar label visual terupdate)
  document.querySelectorAll('input[name="payment"]').forEach((radio) => {
    radio.addEventListener("change", updatePaymentUI);
  });

  // Cek status toko dari session (jika pernah di-set)
  const savedStatus = sessionStorage.getItem("wo_store_open");
  if (savedStatus === "false") {
    state.storeOpen = false;
    applyStoreClosed();
  }

  // Render cart awal (kosong) & update badge
  renderCartItems();
  updateCartBadge();

  // Tampilkan floating cart button di customer view
  document.getElementById("cart-float-btn").classList.remove("hidden");
});

/* -----------------------------------------------
   NAVIGASI SPA — Ganti tampilan antar view
----------------------------------------------- */

/**
 * Tampilkan view tertentu, sembunyikan yang lain.
 * PENTING: hapus class 'hidden' dulu karena memakai !important
 * yang akan mengoverride display:block dari class 'active'.
 * @param {string} viewId - ID elemen view yang ingin ditampilkan
 */
function showView(viewId) {
  document.querySelectorAll(".view").forEach((v) => {
    v.classList.remove("active");
    v.classList.remove("hidden");
  });

  const target = document.getElementById(viewId);
  if (target) target.classList.add("active");

  // Scroll ke atas saat ganti halaman
  window.scrollTo({ top: 0, behavior: "smooth" });

  // Update state tombol navigasi aktif
  document
    .querySelectorAll(".nav-btn")
    .forEach((btn) => btn.classList.remove("active"));

  if (viewId === "view-customer") {
    document.getElementById("nav-menu-btn").classList.add("active");
    // Tampilkan floating cart button hanya di customer view
    document.getElementById("cart-float-btn").classList.remove("hidden");
  } else {
    // Sembunyikan floating cart di halaman selain customer
    document.getElementById("cart-float-btn").classList.add("hidden");
  }
}

// Event: klik logo
document.getElementById("nav-home").addEventListener("click", () => {
  if (!state.storeOpen) return;
  showView("view-customer");
});

// Event: klik tombol "Menu Utama"
document.getElementById("nav-menu-btn").addEventListener("click", () => {
  if (!state.storeOpen) return;
  showView("view-customer");
});

// Event: klik "Akses Seller"
document.getElementById("nav-seller-btn").addEventListener("click", () => {
  openPasswordModal(false); // false = bukan dari halaman tutup
});

/* -----------------------------------------------
   SISTEM PASSWORD SELLER
----------------------------------------------- */

// Konteks dari mana modal password dipanggil
let passwordContext = "navbar"; // 'navbar' | 'closed-overlay'

/**
 * Buka modal input password seller
 * @param {boolean} fromClosedOverlay - true jika dipanggil dari overlay tutup toko
 */
function openPasswordModal(fromClosedOverlay = false) {
  passwordContext = fromClosedOverlay ? "closed-overlay" : "navbar";
  document.getElementById("seller-password-input").value = "";
  document.getElementById("pass-error").classList.add("hidden");
  document.getElementById("password-modal").classList.remove("hidden");
  // Auto-fokus ke input password
  setTimeout(
    () => document.getElementById("seller-password-input").focus(),
    100,
  );
}

function closePasswordModal() {
  document.getElementById("password-modal").classList.add("hidden");
}

// Tekan Enter di input password = langsung submit
function handlePasswordEnter(event) {
  if (event.key === "Enter") verifySellerPassword();
}

// Klik area gelap di luar modal password = tutup
function handlePasswordBackdropClick(event) {
  if (event.target === document.getElementById("password-modal")) {
    closePasswordModal();
  }
}

/**
 * Verifikasi password seller.
 * Jika benar → buka dashboard seller.
 */
function verifySellerPassword() {
  const input = document.getElementById("seller-password-input").value;
  if (input === SELLER_PASSWORD) {
    closePasswordModal();
    openSellerDashboard();
  } else {
    // Tampilkan pesan error & efek border merah
    document.getElementById("pass-error").classList.remove("hidden");
    const inp = document.getElementById("seller-password-input");
    inp.style.borderColor = "#e53935";
    setTimeout(() => {
      inp.style.borderColor = "";
    }, 1500);
  }
}

/**
 * Buka halaman seller dashboard.
 * Jika toko tutup, sembunyikan overlay sementara agar dashboard bisa dilihat.
 */
function openSellerDashboard() {
  if (!state.storeOpen) {
    document.getElementById("store-closed-overlay").classList.add("hidden");
  }
  showView("view-seller");
  // Pastikan cart float tidak muncul di dashboard
  document.getElementById("cart-float-btn").classList.add("hidden");
  renderOrdersTable();
  updateStats();
}

/* -----------------------------------------------
   TOMBOL TERSEMBUNYI DI HALAMAN TUTUP TOKO
----------------------------------------------- */
document.getElementById("closed-seller-btn").addEventListener("click", () => {
  openPasswordModal(true); // true = dipanggil dari overlay tutup toko
});

/* -----------------------------------------------
   SISTEM BUKA / TUTUP TOKO
----------------------------------------------- */

/**
 * Handle perubahan toggle buka/tutup toko
 */
function handleStoreToggle(event) {
  const isClosed = event.target.checked; // checked = tutup toko

  if (isClosed) {
    if (
      confirm(
        "Yakin ingin MENUTUP toko? Pelanggan tidak bisa mengakses website.",
      )
    ) {
      state.storeOpen = false;
      sessionStorage.setItem("wo_store_open", "false");
      applyStoreClosed();
      showToast(
        "Buah-buahannya lagi me-time dulu dikulkas💤... Tunggu kita buka ya! 😍🍓",
      );
    } else {
      // Batalkan toggle jika seller batal
      event.target.checked = false;
    }
  } else {
    // Buka toko kembali
    state.storeOpen = true;
    sessionStorage.setItem("wo_store_open", "true");
    applyStoreOpen();
    showToast("Toko kembali dibuka! 🎉");
  }
}

/**
 * Terapkan tampilan kondisi toko TUTUP
 */
function applyStoreClosed() {
  document.getElementById("store-toggle").checked = true;
  document.getElementById("store-status-label").textContent = "🔴 Toko Tutup";
  // Tampilkan overlay hanya jika sedang di customer view
  const customerView = document.getElementById("view-customer");
  if (customerView.classList.contains("active")) {
    document.getElementById("store-closed-overlay").classList.remove("hidden");
  }
}

/**
 * Terapkan tampilan kondisi toko BUKA
 */
function applyStoreOpen() {
  document.getElementById("store-toggle").checked = false;
  document.getElementById("store-status-label").textContent = "🟢 Toko Buka";
  document.getElementById("store-closed-overlay").classList.add("hidden");
  showView("view-customer");
}

/* -----------------------------------------------
   KERANJANG BELANJA (CART)
----------------------------------------------- */

/**
 * Tambah item ke keranjang.
 * Jika Custom Mix, buka modal pilih buah dulu.
 * @param {number}  id       - ID menu
 * @param {string}  name     - Nama menu
 * @param {number}  price    - Harga satuan (Rupiah)
 * @param {boolean} isCustom - true jika ini menu Custom Mix
 */
function addToCart(id, name, price, isCustom = false) {
  if (!state.storeOpen) {
    showToast("Toko sedang tutup, kak! 🛌");
    return;
  }

  if (isCustom) {
    // Simpan pending custom mix, buka modal pilih buah
    state.pendingCustomMix = { id, name, price };
    openCustomModal();
    return;
  }

  addItemToCartDirect(id, name, price);
}

/**
 * Tambah item langsung ke state cart (dipakai juga setelah custom mix dipilih)
 * @param {number} id           - ID menu
 * @param {string} name         - Nama lengkap item (termasuk custom detail)
 * @param {number} price        - Harga satuan
 * @param {string} customDetail - Detail buah pilihan (kosong jika bukan custom)
 */
function addItemToCartDirect(id, name, price, customDetail = "") {
  // Jika item dengan id & detail yang sama sudah ada, tambah qty-nya saja
  const existing = state.cart.find(
    (item) => item.id === id && item.customDetail === customDetail,
  );
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({ id, name, price, qty: 1, customDetail });
  }

  renderCartItems();
  updateCartBadge();
  wiggleCartButton();
  showToast(`${name} ditambahkan 🍹`);
}

/**
 * Hapus satu item dari keranjang berdasarkan index
 * @param {number} index - Index item di state.cart
 */
function removeFromCart(index) {
  state.cart.splice(index, 1);
  renderCartItems();
  updateCartBadge();
}

/**
 * Ubah jumlah (qty) item di keranjang
 * @param {number} index - Index item di state.cart
 * @param {number} delta - +1 untuk tambah, -1 untuk kurangi
 */
function updateQty(index, delta) {
  const item = state.cart[index];
  if (!item) return;
  item.qty += delta;
  // Jika qty jadi 0 atau kurang, hapus item
  if (item.qty <= 0) {
    removeFromCart(index);
  } else {
    renderCartItems();
    updateCartBadge();
  }
}

/**
 * Render ulang seluruh daftar item di modal keranjang
 */
function renderCartItems() {
  const container = document.getElementById("cart-items-list");
  container.innerHTML = "";

  if (state.cart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">🥤</div>
        <p>Keranjangmu masih kosong.<br/>Yuk pilih menu dulu!</p>
      </div>`;
    updateCartTotal();
    return;
  }

  state.cart.forEach((item, index) => {
    const subtotalItem = item.price * item.qty;
    const el = document.createElement("div");
    el.className = "cart-item";
    el.innerHTML = `
      <div class="cart-item-info">
        <p class="cart-item-name">${escapeHtml(item.name)}</p>
        ${item.customDetail ? `<p class="cart-item-sub">🍓 ${escapeHtml(item.customDetail)}</p>` : ""}
        <p class="cart-item-price">${formatRupiah(subtotalItem)}</p>
      </div>
      <div class="cart-item-controls">
        <button class="qty-btn minus" onclick="updateQty(${index}, -1)" aria-label="Kurangi">−</button>
        <span class="qty-num">${item.qty}</span>
        <button class="qty-btn plus" onclick="updateQty(${index}, +1)" aria-label="Tambah">+</button>
      </div>
      <button class="item-remove-btn" onclick="removeFromCart(${index})" aria-label="Hapus item">❌</button>
    `;
    container.appendChild(el);
  });

  updateCartTotal();
}

/**
 * Update tampilan subtotal & total di bagian bawah cart
 */
function updateCartTotal() {
  const total = state.cart.reduce(
    (sum, item) => sum + item.price * item.qty,
    0,
  );
  document.getElementById("cart-subtotal").textContent = formatRupiah(total);
  document.getElementById("cart-total").textContent = formatRupiah(total);
}

/**
 * Update badge angka di floating cart button
 */
function updateCartBadge() {
  const totalQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
  const badge = document.getElementById("cart-badge");
  const cartBtn = document.getElementById("cart-float-btn");

  badge.textContent = totalQty;

  if (totalQty > 0) {
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }

  // Pastikan tombol cart selalu tampil di customer view
  const inCustomer = document
    .getElementById("view-customer")
    .classList.contains("active");
  if (inCustomer) {
    cartBtn.classList.remove("hidden");
  }
}

/**
 * Efek wiggle (goyang) pada floating cup button saat item ditambahkan
 */
function wiggleCartButton() {
  const btn = document.getElementById("cart-float-btn");
  btn.classList.remove("wiggle");
  void btn.offsetWidth; // force reflow agar animasi bisa diulang
  btn.classList.add("wiggle");
  setTimeout(() => btn.classList.remove("wiggle"), 400);
}

/* -----------------------------------------------
   MODAL KERANJANG (CART MODAL)
----------------------------------------------- */

function openCart() {
  if (!state.storeOpen) return;
  renderCartItems();
  document.getElementById("cart-modal").classList.remove("hidden");
}

function closeCart() {
  document.getElementById("cart-modal").classList.add("hidden");
}

// Klik area gelap di luar modal = tutup
function handleModalBackdropClick(event) {
  if (event.target === document.getElementById("cart-modal")) {
    closeCart();
  }
}

/* -----------------------------------------------
   UI PILIHAN PEMBAYARAN
----------------------------------------------- */

/**
 * Update tampilan visual kartu pilihan pembayaran
 * (highlight kartu yang sedang dipilih)
 */
function updatePaymentUI() {
  document.querySelectorAll(".payment-option").forEach((label) => {
    const radio = label.querySelector('input[type="radio"]');
    if (radio.checked) {
      label.classList.add("selected");
    } else {
      label.classList.remove("selected");
    }
  });
}

/* -----------------------------------------------
   CHECKOUT FLOW
----------------------------------------------- */

/**
 * Langkah 1: Validasi form, lalu tampilkan modal konfirmasi
 */
function initiateCheckout() {
  // Validasi: keranjang tidak boleh kosong
  if (state.cart.length === 0) {
    showToast("Keranjang masih kosong, kak! 🛒");
    return;
  }

  // Validasi: nama pembeli wajib diisi
  const buyerName = document.getElementById("buyer-name").value.trim();
  if (!buyerName) {
    showToast("Nama pembeli harus diisi ya! 😊");
    document.getElementById("buyer-name").focus();
    return;
  }

  // Validasi: nomor kontak pembeli wajib diisi
  const buyerContact = document.getElementById("buyer-contact").value.trim();
  if (!buyerContact) {
    showToast("Nomor HP pembeli harus diisi ya! 📱");
    document.getElementById("buyer-contact").focus();
    return;
  }

  // Validasi: metode pembayaran wajib dipilih
  const payment = document.querySelector('input[name="payment"]:checked');
  if (!payment) {
    showToast("Pilih metode pembayaran dulu! 💳");
    return;
  }

  // Semua valid → tampilkan modal konfirmasi
  openConfirm();
}

/**
 * Langkah 2: Buka modal konfirmasi double-check
 */
function openConfirm() {
  document.getElementById("confirm-modal").classList.remove("hidden");
}

function closeConfirm() {
  document.getElementById("confirm-modal").classList.add("hidden");
}

function handleConfirmBackdropClick(event) {
  if (event.target === document.getElementById("confirm-modal")) {
    closeConfirm();
  }
}

/**
 * Langkah 3: Proses checkout resmi setelah user konfirmasi.
 * Simpan pesanan ke state, kosongkan cart, reset form, tutup semua modal.
 */
function confirmCheckout() {
  const buyerName = document.getElementById("buyer-name").value.trim();
  const buyerContact = document.getElementById("buyer-contact").value.trim();
  const note = document.getElementById("order-note").value.trim();
  const payment = document.querySelector('input[name="payment"]:checked').value;
  const total = state.cart.reduce(
    (sum, item) => sum + item.price * item.qty,
    0,
  );

  // Buat objek pesanan lengkap
  const order = {
    id: state.orderCounter++,
    buyer: buyerName,
    contact: buyerContact, // ← nomor HP pembeli
    items: state.cart.map((item) => ({ ...item })), // deep copy cart
    payment,
    note,
    total,
    done: false,
    timestamp: new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };

  // Simpan ke state orders
  state.orders.push(order);

  // Reset keranjang
  state.cart = [];

  // Reset seluruh field form
  document.getElementById("buyer-name").value = "";
  document.getElementById("buyer-contact").value = "";
  document.getElementById("order-note").value = "";
  document
    .querySelectorAll('input[name="payment"]')
    .forEach((r) => (r.checked = false));
  document
    .querySelectorAll(".payment-option")
    .forEach((l) => l.classList.remove("selected"));

  // Tutup semua modal
  closeConfirm();
  closeCart();

  // Update tampilan
  renderCartItems();
  updateCartBadge();

  showToast("Pesanan berhasil dikirim! Tunggu sebentar ya 🥤✨");
}

/* -----------------------------------------------
   CUSTOM MIX MODAL
----------------------------------------------- */

/**
 * Buka modal pilih buah untuk Custom Mix
 */
function openCustomModal() {
  // Reset semua checkbox buah
  document
    .querySelectorAll('input[name="fruit"]')
    .forEach((cb) => (cb.checked = false));
  document.getElementById("custom-error").classList.add("hidden");
  document.getElementById("custom-modal").classList.remove("hidden");
}

function closeCustomModal() {
  state.pendingCustomMix = false;
  document.getElementById("custom-modal").classList.add("hidden");
}

function handleCustomBackdropClick(event) {
  if (event.target === document.getElementById("custom-modal")) {
    closeCustomModal();
  }
}

/**
 * Konfirmasi pilihan buah pada Custom Mix.
 * Minimal 2 buah harus dipilih.
 */
function confirmCustomMix() {
  const checkedFruits = Array.from(
    document.querySelectorAll('input[name="fruit"]:checked'),
  ).map((cb) => cb.value);

  if (checkedFruits.length < 2) {
    document.getElementById("custom-error").classList.remove("hidden");
    return;
  }

  const detail = checkedFruits.join(" + ");
  const { id, name, price } = state.pendingCustomMix;

  // Tutup modal custom
  document.getElementById("custom-modal").classList.add("hidden");
  state.pendingCustomMix = false;

  // Tambahkan ke cart dengan label buah pilihan
  addItemToCartDirect(id, `${name} (${detail})`, price, detail);
}

/* -----------------------------------------------
   SELLER DASHBOARD — RENDER TABEL PESANAN
----------------------------------------------- */

/**
 * Render seluruh tabel antrean pesanan di dashboard seller
 */
function renderOrdersTable() {
  const tbody = document.getElementById("orders-tbody");
  const emptyEl = document.getElementById("orders-empty");
  const tableWrap = document.getElementById("orders-table-wrap");
  tbody.innerHTML = "";

  if (state.orders.length === 0) {
    emptyEl.style.display = "block";
    tableWrap.style.display = "none";
    return;
  }

  emptyEl.style.display = "none";
  tableWrap.style.display = "block";

  state.orders.forEach((order, index) => {
    // Format daftar menu per baris
    const menuList = order.items
      .map((item) => `${item.name} x${item.qty}`)
      .join("<br/>");

    const payBadgeClass = order.payment === "QRIS" ? "qris" : "cod";
    const rowClass = order.done ? "order-done" : "";

    const tr = document.createElement("tr");
    tr.className = rowClass;
    tr.innerHTML = `
      <td>
        <strong>#${order.id}</strong><br/>
        <small style="color:var(--text-soft)">${order.timestamp}</small>
      </td>
      <td>${escapeHtml(order.buyer)}</td>
      <td style="font-size:0.78rem;line-height:1.7">${menuList}</td>
      <td><span class="pay-badge ${payBadgeClass}">${order.payment}</span></td>
      <td style="font-size:0.78rem">${escapeHtml(order.contact)}</td>
      <td style="color:var(--text-soft);font-size:0.78rem">${order.note ? escapeHtml(order.note) : "—"}</td>
      <td style="font-weight:700;color:var(--accent)">${formatRupiah(order.total)}</td>
      <td>
        <button class="btn-done" onclick="markOrderDone(${index})" ${order.done ? "disabled" : ""}>
          ${order.done ? "✓ Selesai" : "Tandai Selesai"}
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

/**
 * Tandai satu pesanan sebagai selesai
 * @param {number} index - Index pesanan di state.orders
 */
function markOrderDone(index) {
  if (state.orders[index]) {
    state.orders[index].done = true;
    state.doneCount++;
    renderOrdersTable();
    updateStats();
    showToast("Pesanan ditandai selesai! ✅");
  }
}

/**
 * Update angka statistik di kartu stat dashboard
 */
function updateStats() {
  const pending = state.orders.filter((o) => !o.done).length;
  const done = state.orders.filter((o) => o.done).length;
  const revenue = state.orders
    .filter((o) => o.done)
    .reduce((sum, o) => sum + o.total, 0);

  document.getElementById("stat-pending").textContent = pending;
  document.getElementById("stat-done").textContent = done;
  document.getElementById("stat-revenue").textContent = formatRupiah(revenue);
}

/* -----------------------------------------------
   TOAST NOTIFICATION
----------------------------------------------- */

let toastTimer = null;

/**
 * Tampilkan notifikasi toast sementara di bawah layar
 * @param {string} message  - Teks pesan
 * @param {number} duration - Durasi tampil (ms), default 2500
 */
function showToast(message, duration = 2500) {
  const toast = document.getElementById("toast");
  if (toastTimer) clearTimeout(toastTimer);

  toast.textContent = message;
  toast.classList.remove("hidden");
  void toast.offsetWidth; // paksa reflow agar transisi berjalan
  toast.classList.add("show");

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.classList.add("hidden"), 300);
  }, duration);
}

/* -----------------------------------------------
   HELPER FUNCTIONS
----------------------------------------------- */

/**
 * Format angka ke format mata uang Rupiah
 * @param {number} amount
 * @returns {string} contoh: "Rp 18.000"
 */
function formatRupiah(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
}

/**
 * Escape karakter HTML untuk mencegah XSS injection
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  const div = document.createElement("div");
  div.appendChild(document.createTextNode(String(str)));
  return div.innerHTML;
}
