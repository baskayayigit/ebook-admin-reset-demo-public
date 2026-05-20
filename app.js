const STORAGE_KEY = "codex-kitap-magazasi-state-v2";

const initialState = Object.freeze({
  users: [
    {
      id: "u-admin-1",
      username: "baskayayigit",
      password: "yigit123...",
      name: "Yiğit Dahi Başkaya",
      role: "admin",
    },
    {
      id: "u-customer-1",
      username: "elifkitap",
      password: "kitap2026",
      name: "Elif Kitap",
      role: "customer",
    },
    {
      id: "u-customer-2",
      username: "ayseokur",
      password: "ayse2026",
      name: "Ayşe Okur",
      role: "customer",
    },
    {
      id: "u-customer-3",
      username: "mehmetarsiv",
      password: "arsiv2026",
      name: "Mehmet Arşiv",
      role: "customer",
    },
    {
      id: "u-customer-4",
      username: "zeynepkutuphane",
      password: "zeynep2026",
      name: "Zeynep Kütüphane",
      role: "customer",
    },
    {
      id: "u-customer-5",
      username: "denizroman",
      password: "roman2026",
      name: "Deniz Roman",
      role: "customer",
    },
  ],
  books: [
    {
      id: "b-1",
      name: "Saatleri Ayarlama Enstitüsü",
      image: "assets/saatleri-ayarlama-enstitusu.svg",
      price: 185,
      content:
        "Ahmet Hamdi Tanpınar'ın zaman, modernleşme ve insan ilişkilerini mizahi bir dille anlattığı klasiği.",
      sold: 12,
    },
    {
      id: "b-2",
      name: "Kürk Mantolu Madonna",
      image: "assets/kurk-mantolu-madonna.svg",
      price: 120,
      content:
        "Sabahattin Ali'den yalnızlık, aşk ve insan ruhunun derinliklerine dokunan unutulmaz bir roman.",
      sold: 19,
    },
    {
      id: "b-3",
      name: "Nutuk",
      image: "assets/nutuk.svg",
      price: 210,
      content:
        "Mustafa Kemal Atatürk'ün Milli Mücadele ve Cumhuriyet'in kuruluş sürecini aktardığı temel kaynak.",
      sold: 8,
    },
    {
      id: "b-4",
      name: "İnce Memed",
      image: "assets/ince-memed.svg",
      price: 165,
      content:
        "Yaşar Kemal'in Çukurova insanını, adalet arayışını ve direniş ruhunu anlattığı büyük romanı.",
      sold: 15,
    },
  ],
  salesHistory: [
    { date: "2026-04-16", amount: 820 },
    { date: "2026-04-17", amount: 1260 },
    { date: "2026-04-18", amount: 640 },
    { date: "2026-04-19", amount: 1545 },
    { date: "2026-04-20", amount: 980 },
    { date: "2026-04-21", amount: 1710 },
    { date: "2026-04-22", amount: 1325 },
  ],
  cart: [],
  currentUserId: null,
});

const app = document.getElementById("app");
let state = loadState();
let activeView = "store";
let editingBookId = undefined;
let editingUserId = undefined;
let selectedQuantities = {};

function cloneInitialState() {
  return JSON.parse(JSON.stringify(initialState));
}

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return cloneInitialState();

  try {
    const parsed = JSON.parse(saved);
    const users = Array.isArray(parsed.users) ? parsed.users : cloneInitialState().users;
    const normalizedUsers = users.map((user) =>
      user.username === "baskayayigit"
        ? { ...user, name: "Yiğit Dahi Başkaya", password: "yigit123..." }
        : user,
    );
    const missingInitialUsers = cloneInitialState().users.filter(
      (initialUser) => !normalizedUsers.some((user) => user.username === initialUser.username),
    );

    return {
      ...cloneInitialState(),
      ...parsed,
      users: [...normalizedUsers, ...missingInitialUsers],
      books: Array.isArray(parsed.books) ? parsed.books : cloneInitialState().books,
      salesHistory: Array.isArray(parsed.salesHistory)
        ? parsed.salesHistory
        : cloneInitialState().salesHistory,
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
    };
  } catch {
    return cloneInitialState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function setState(updater) {
  state = updater(state);
  saveState();
  render();
}

function formatCurrency(value) {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatChartDate(dateValue) {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
  }).format(new Date(`${dateValue}T12:00:00`));
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function getCurrentUser() {
  return state.users.find((user) => user.id === state.currentUserId) || null;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function login(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const username = String(form.get("username") || "").trim();
  const password = String(form.get("password") || "");
  const user = state.users.find(
    (candidate) => candidate.username === username && candidate.password === password,
  );

  if (!user) {
    document.getElementById("login-message").textContent = "Kullanıcı adı veya şifre hatalı.";
    return;
  }

  activeView = user.role === "admin" ? "dashboard" : "store";
  setState((current) => ({ ...current, currentUserId: user.id }));
}

function logout() {
  activeView = "store";
  setState((current) => ({ ...current, currentUserId: null, cart: [] }));
}

function adminReset() {
  const approved = window.confirm(
    "Tüm test kitapları, test kullanıcıları ve satış verileri silinecek. Orijinal demo veriye dönülsün mü?",
  );
  if (!approved) return;

  state = cloneInitialState();
  state.currentUserId = initialState.users[0].id;
  activeView = "dashboard";
  saveState();
  render();
}

function getSelectedQuantity(bookId) {
  return selectedQuantities[bookId] || 1;
}

function isQuantitySelectorVisible(bookId) {
  return Object.prototype.hasOwnProperty.call(selectedQuantities, bookId);
}

function changeSelectedQuantity(bookId, delta) {
  const nextQuantity = getSelectedQuantity(bookId) + delta;
  if (nextQuantity < 1) {
    const { [bookId]: removedQuantity, ...restQuantities } = selectedQuantities;
    selectedQuantities = restQuantities;
    setState((current) => ({
      ...current,
      cart: current.cart.filter((item) => item.bookId !== bookId),
    }));
    return;
  }

  selectedQuantities = {
    ...selectedQuantities,
    [bookId]: nextQuantity,
  };
  setState((current) => {
    const cartItem = current.cart.find((item) => item.bookId === bookId);
    const cart = cartItem
      ? current.cart.map((item) =>
          item.bookId === bookId ? { ...item, quantity: nextQuantity } : item,
        )
      : [...current.cart, { bookId, quantity: nextQuantity }];
    return { ...current, cart };
  });
}

function addToCart(bookId) {
  const quantity = getSelectedQuantity(bookId);
  selectedQuantities = {
    ...selectedQuantities,
    [bookId]: quantity,
  };

  setState((current) => {
    const cartItem = current.cart.find((item) => item.bookId === bookId);
    const cart = cartItem
      ? current.cart.map((item) =>
          item.bookId === bookId ? { ...item, quantity } : item,
        )
      : [...current.cart, { bookId, quantity }];
    return { ...current, cart };
  });
}

function changeCartQuantity(bookId, delta) {
  setState((current) => {
    const cart = current.cart
      .map((item) =>
        item.bookId === bookId ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item,
      )
      .filter((item) => item.quantity > 0);
    return { ...current, cart };
  });
}

function checkout() {
  if (state.cart.length === 0) return;

  const orderTotal = cartTotal();
  selectedQuantities = {};
  setState((current) => {
    const books = current.books.map((book) => {
      const cartItem = current.cart.find((item) => item.bookId === book.id);
      return cartItem ? { ...book, sold: book.sold + cartItem.quantity } : book;
    });
    const date = todayKey();
    const existingDay = current.salesHistory.find((day) => day.date === date);
    const salesHistory = existingDay
      ? current.salesHistory.map((day) =>
          day.date === date ? { ...day, amount: day.amount + orderTotal } : day,
        )
      : [...current.salesHistory, { date, amount: orderTotal }];

    return { ...current, books, salesHistory: salesHistory.slice(-14), cart: [] };
  });

  window.alert("Satın alındı.");
}

function saveBook(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const savedBookId = editingBookId;
  const isUpdate = typeof savedBookId === "string";
  const book = {
    id: isUpdate ? savedBookId : createId("b"),
    name: String(form.get("name") || "").trim(),
    image: String(form.get("image") || "").trim(),
    price: Math.max(1, Number(form.get("price")) || 1),
    content: String(form.get("content") || "").trim(),
    sold: Math.max(0, Number(form.get("sold")) || 0),
  };

  if (!book.name || !book.image || !book.content) return;

  editingBookId = undefined;
  setState((current) => {
    const books = isUpdate
      ? current.books.map((item) => (item.id === savedBookId ? book : item))
      : [...current.books, book];
    return { ...current, books };
  });
}

function deleteBook(bookId) {
  const approved = window.confirm("Bu kitap silinsin mi?");
  if (!approved) return;

  setState((current) => ({
    ...current,
    books: current.books.filter((book) => book.id !== bookId),
    cart: current.cart.filter((item) => item.bookId !== bookId),
  }));
}

function saveUser(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const savedUserId = editingUserId;
  const isUpdate = typeof savedUserId === "string";
  const user = {
    id: isUpdate ? savedUserId : createId("u"),
    username: String(form.get("username") || "").trim(),
    password: String(form.get("password") || "").trim(),
    name: String(form.get("name") || "").trim(),
    role: String(form.get("role") || "customer"),
  };

  if (!user.username || !user.password || !user.name) return;

  const duplicate = state.users.some(
    (candidate) => candidate.username === user.username && candidate.id !== user.id,
  );
  if (duplicate) {
    window.alert("Bu kullanıcı adı zaten kayıtlı.");
    return;
  }

  editingUserId = undefined;
  setState((current) => {
    const users = isUpdate
      ? current.users.map((item) => (item.id === savedUserId ? user : item))
      : [...current.users, user];
    return { ...current, users };
  });
}

function deleteUser(userId) {
  if (userId === getCurrentUser()?.id) {
    window.alert("Aktif kullanıcı silinemez.");
    return;
  }

  const approved = window.confirm("Bu kullanıcı silinsin mi?");
  if (!approved) return;

  setState((current) => ({
    ...current,
    users: current.users.filter((user) => user.id !== userId),
  }));
}

function totals() {
  return state.books.reduce(
    (summary, book) => ({
      bookCount: summary.bookCount + 1,
      soldCount: summary.soldCount + book.sold,
      revenue: summary.revenue + book.sold * book.price,
    }),
    { bookCount: 0, soldCount: 0, revenue: 0 },
  );
}

function renderSalesChart() {
  const history = state.salesHistory || [];
  const maxAmount = Math.max(...history.map((day) => day.amount), 1);

  return `
    <div class="panel">
      <div class="panel-header">
        <h2>Son 1 Haftalık Satış</h2>
      </div>
      <div class="chart">
        ${
          history.length === 0
            ? '<div class="empty">Henüz günlük satış verisi yok.</div>'
            : history
                .map(
                  (day) => `
                    <div class="chart-bar">
                      <div class="chart-value">${formatCurrency(day.amount)}</div>
                      <div class="chart-track">
                        <div class="chart-fill" style="height: ${Math.max(8, (day.amount / maxAmount) * 100)}%"></div>
                      </div>
                      <div class="chart-label">${formatChartDate(day.date)}</div>
                    </div>
                  `,
                )
                .join("")
        }
      </div>
    </div>
  `;
}

function cartTotal() {
  return state.cart.reduce((total, item) => {
    const book = state.books.find((candidate) => candidate.id === item.bookId);
    return total + (book ? book.price * item.quantity : 0);
  }, 0);
}

function renderLogin() {
  app.innerHTML = `
    <section class="login-page">
      <div class="login-panel">
        <div class="brand"><span class="brand-mark">K</span><span>Kitap E-Mağazası</span></div>
        <form class="login-card" onsubmit="login(event)">
          <div>
            <h1>Giriş yap</h1>
            <p>Demo mağazayı yönetmek veya müşteri olarak kitap satın almak için giriş yapın.</p>
          </div>
          <label class="field">
            <span>Kullanıcı adı</span>
            <input name="username" autocomplete="username" required />
          </label>
          <label class="field">
            <span>Şifre</span>
            <input name="password" type="password" autocomplete="current-password" required />
          </label>
          <button class="btn primary" type="submit">Giriş</button>
          <div id="login-message" class="message"></div>
        </form>
      </div>
      <div class="login-visual">
        <h2>Sunum için hazır kitap e-mağazası</h2>
        <p>Kitaplar, satış adetleri, gelir raporu, kullanıcı yönetimi ve tek tuşla temiz demo verisi.</p>
      </div>
    </section>
  `;
}

function renderShell(user) {
  const isAdmin = user.role === "admin";
  app.innerHTML = `
    <header class="topbar">
      <div class="brand"><span class="brand-mark">K</span><span>Kitap E-Mağazası</span></div>
      <div class="topbar-actions">
        <span class="user-pill">${escapeHtml(user.name)} - ${user.role === "admin" ? "Admin" : "Müşteri"}</span>
        ${isAdmin ? '<button class="btn danger" onclick="adminReset()">Admin Reset</button>' : ""}
        <button class="btn" onclick="logout()">Çıkış</button>
      </div>
    </header>
    <section class="layout">
      <aside class="sidebar">
        ${navButton("store", "Mağaza")}
        ${navButton("cart", `Sepet (${state.cart.reduce((sum, item) => sum + item.quantity, 0)})`)}
        ${isAdmin ? navButton("dashboard", "Admin Panel") : ""}
        ${isAdmin ? navButton("books", "Kitap Yönetimi") : ""}
        ${isAdmin ? navButton("users", "Kullanıcı Yönetimi") : ""}
      </aside>
      <section class="content">${renderView()}</section>
    </section>
    ${renderModal()}
  `;
}

function navButton(view, label) {
  return `<button class="btn nav-btn ${activeView === view ? "active" : ""}" onclick="changeView('${view}')">${label}</button>`;
}

function changeView(view) {
  activeView = view;
  editingBookId = undefined;
  editingUserId = undefined;
  render();
}

function renderView() {
  if (activeView === "cart") return renderCart();
  if (activeView === "dashboard") return renderDashboard();
  if (activeView === "books") return renderBooksAdmin();
  if (activeView === "users") return renderUsersAdmin();
  return renderStore();
}

function renderStore() {
  return `
    <div class="page-title">
      <div>
        <h1>Kitaplar</h1>
        <p>Kitap detaylarını inceleyin, sepete ekleyin ve satın alma akışını test edin.</p>
      </div>
    </div>
    <div class="book-grid">
      ${state.books.map(renderBookCard).join("")}
    </div>
  `;
}

function renderBookCard(book) {
  const selectedQuantity = getSelectedQuantity(book.id);
  const showQuantitySelector = isQuantitySelectorVisible(book.id);

  return `
    <article class="book-card">
      <img src="${escapeHtml(book.image)}" alt="${escapeHtml(book.name)}" />
      <div class="book-body">
        <h2 class="book-title">${escapeHtml(book.name)}</h2>
        <p class="book-content">${escapeHtml(book.content)}</p>
        <div class="price-row">
          <span class="price">${formatCurrency(book.price)}</span>
          <button class="btn primary" onclick="addToCart('${book.id}')">Sepete Ekle</button>
        </div>
        ${
          showQuantitySelector
            ? `<div class="store-qty" aria-label="${escapeHtml(book.name)} adet seçimi">
                <button type="button" onclick="changeSelectedQuantity('${book.id}', -1)">-</button>
                <strong>${selectedQuantity}</strong>
                <button type="button" onclick="changeSelectedQuantity('${book.id}', 1)">+</button>
              </div>`
            : ""
        }
      </div>
    </article>
  `;
}

function renderCart() {
  const rows = state.cart
    .map((item) => {
      const book = state.books.find((candidate) => candidate.id === item.bookId);
      if (!book) return "";
      return `
        <div class="cart-row">
          <div>
            <strong>${escapeHtml(book.name)}</strong>
            <div>${formatCurrency(book.price)} x ${item.quantity} = ${formatCurrency(book.price * item.quantity)}</div>
          </div>
          <div class="qty">
            <button onclick="changeCartQuantity('${book.id}', -1)">-</button>
            <strong>${item.quantity}</strong>
            <button onclick="changeCartQuantity('${book.id}', 1)">+</button>
          </div>
        </div>
      `;
    })
    .join("");

  return `
    <div class="page-title">
      <div>
        <h1>Sepet</h1>
        <p>Satın alma tamamlanınca kitap satış adedi admin panelinde artar.</p>
      </div>
    </div>
    ${state.cart.length === 0 ? '<div class="empty">Sepet bos.</div>' : `<div class="cart-list">${rows}</div>`}
    <div class="panel">
      <div class="panel-body cart-row">
        <strong>Toplam: ${formatCurrency(cartTotal())}</strong>
        <button class="btn primary" ${state.cart.length === 0 ? "disabled" : ""} onclick="checkout()">Satın Al</button>
      </div>
    </div>
  `;
}

function renderDashboard() {
  const summary = totals();
  return `
    <div class="page-title">
      <div>
        <h1>Admin Panel</h1>
        <p>Satış adetleri ve her kitap için elde edilen gelir burada görünür.</p>
      </div>
    </div>
    <div class="stats">
      <div class="stat"><span>Kitap</span><strong>${summary.bookCount}</strong></div>
      <div class="stat"><span>Kullanıcı</span><strong>${state.users.length}</strong></div>
      <div class="stat"><span>Toplam Satış</span><strong>${summary.soldCount}</strong></div>
      <div class="stat"><span>Toplam Gelir</span><strong>${formatCurrency(summary.revenue)}</strong></div>
    </div>
    <div class="panel">
      <div class="panel-header">
        <h2>Kitap Bazlı Satış ve Gelir</h2>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Kitap</th>
              <th>Fiyat</th>
              <th>Satılan Adet</th>
              <th>Gelir</th>
            </tr>
          </thead>
          <tbody>
            ${state.books
              .map(
                (book) => `
                  <tr>
                    <td>${escapeHtml(book.name)}</td>
                    <td>${formatCurrency(book.price)}</td>
                    <td>${book.sold}</td>
                    <td>${formatCurrency(book.price * book.sold)}</td>
                  </tr>
                `,
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
    ${renderSalesChart()}
  `;
}

function renderBooksAdmin() {
  return `
    <div class="page-title">
      <div>
        <h1>Kitap Yönetimi</h1>
        <p>Yeni kitap ekleyin, mevcut kitapları güncelleyin veya silin.</p>
      </div>
    </div>
    <div class="panel">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Resim</th>
              <th>Kitap</th>
              <th>Fiyat</th>
              <th>Satis</th>
              <th>Gelir</th>
              <th class="actions-cell">İşlem</th>
            </tr>
          </thead>
          <tbody>
            ${state.books
              .map(
                (book) => `
                  <tr>
                    <td><img class="small-img" src="${escapeHtml(book.image)}" alt="${escapeHtml(book.name)}" /></td>
                    <td><strong>${escapeHtml(book.name)}</strong><br /><span>${escapeHtml(book.content)}</span></td>
                    <td>${formatCurrency(book.price)}</td>
                    <td>${book.sold}</td>
                    <td>${formatCurrency(book.price * book.sold)}</td>
                    <td class="actions-cell">
                      <div class="row-menu">
                        <button class="icon-btn" type="button" aria-label="${escapeHtml(book.name)} için işlemler">⋮</button>
                        <div class="menu-popover">
                          <button type="button" onclick="openBookModal('${book.id}')">Düzenle</button>
                          <button class="danger-text" type="button" onclick="deleteBook('${book.id}')">Sil</button>
                        </div>
                      </div>
                    </td>
                  </tr>
                `,
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
    <div class="add-book-footer">
      <button class="add-book-btn" type="button" onclick="openBookModal()"><span>+</span> Yeni kitap ekle</button>
    </div>
  `;
}

function renderUsersAdmin() {
  return `
    <div class="page-title">
      <div>
        <h1>Kullanıcı Yönetimi</h1>
        <p>Yeni kullanıcı ekleyin, rolleri düzenleyin veya kullanıcılarını silin.</p>
      </div>
      <button class="btn primary" onclick="openUserModal()">Yeni Kullanıcı</button>
    </div>
    <div class="panel">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Ad Soyad</th>
              <th>Kullanıcı Adı</th>
              <th>Rol</th>
              <th>İşlem</th>
            </tr>
          </thead>
          <tbody>
            ${state.users
              .map(
                (user) => `
                  <tr>
                    <td>${escapeHtml(user.name)}</td>
                    <td>${escapeHtml(user.username)}</td>
                    <td>${user.role === "admin" ? "Admin" : "Müşteri"}</td>
                    <td>
                      <div class="table-actions">
                        <button class="btn" onclick="openUserModal('${user.id}')">Güncelle</button>
                        <button class="btn danger" onclick="deleteUser('${user.id}')">Delete</button>
                      </div>
                    </td>
                  </tr>
                `,
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function openBookModal(bookId = null) {
  editingBookId = bookId;
  render();
}

function openUserModal(userId = null) {
  editingUserId = userId;
  render();
}

function closeModal() {
  editingBookId = undefined;
  editingUserId = undefined;
  render();
}

function renderModal() {
  if (editingBookId !== undefined) return renderBookModal();
  if (editingUserId !== undefined) return renderUserModal();
  return "";
}

function renderBookModal() {
  const book =
    state.books.find((candidate) => candidate.id === editingBookId) ||
    { name: "", image: "", price: 100, content: "", sold: 0 };
  const title = editingBookId ? "Kitap Güncelle" : "Yeni Kitap";

  return `
    <div class="modal-backdrop">
      <div class="modal">
        <div class="panel-header">
          <h2>${title}</h2>
          <button class="btn ghost" onclick="closeModal()">Kapat</button>
        </div>
        <form class="panel-body form-grid" onsubmit="saveBook(event)">
          <label class="field">
            <span>Kitap ismi</span>
            <input name="name" value="${escapeHtml(book.name)}" required />
          </label>
          <label class="field">
            <span>Fiyat</span>
            <input name="price" type="number" min="1" value="${book.price}" required />
          </label>
          <label class="field span-2">
            <span>Resim yolu veya URL</span>
            <input name="image" value="${escapeHtml(book.image)}" required />
          </label>
          <label class="field">
            <span>Satılan adet</span>
            <input name="sold" type="number" min="0" value="${book.sold}" required />
          </label>
          <label class="field span-2">
            <span>İçerik bilgisi</span>
            <textarea name="content" required>${escapeHtml(book.content)}</textarea>
          </label>
          <div class="span-2 card-actions">
            <button class="btn ghost" type="button" onclick="closeModal()">Vazgeç</button>
            <button class="btn primary" type="submit">Kaydet</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function renderUserModal() {
  const user =
    state.users.find((candidate) => candidate.id === editingUserId) ||
    { username: "", password: "", name: "", role: "customer" };
  const title = editingUserId ? "Kullanıcı Güncelle" : "Yeni Kullanıcı";

  return `
    <div class="modal-backdrop">
      <div class="modal">
        <div class="panel-header">
          <h2>${title}</h2>
          <button class="btn ghost" onclick="closeModal()">Kapat</button>
        </div>
        <form class="panel-body form-grid" onsubmit="saveUser(event)">
          <label class="field">
            <span>Ad Soyad</span>
            <input name="name" value="${escapeHtml(user.name)}" required />
          </label>
          <label class="field">
            <span>Kullanıcı adı</span>
            <input name="username" value="${escapeHtml(user.username)}" required />
          </label>
          <label class="field">
            <span>Şifre</span>
            <input name="password" value="${escapeHtml(user.password)}" required />
          </label>
          <label class="field">
            <span>Rol</span>
            <select name="role">
              <option value="customer" ${user.role === "customer" ? "selected" : ""}>Müşteri</option>
              <option value="admin" ${user.role === "admin" ? "selected" : ""}>Admin</option>
            </select>
          </label>
          <div class="span-2 card-actions">
            <button class="btn ghost" type="button" onclick="closeModal()">Vazgeç</button>
            <button class="btn primary" type="submit">Kaydet</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function render() {
  const user = getCurrentUser();
  if (!user) {
    renderLogin();
    return;
  }

  const adminViews = ["dashboard", "books", "users"];
  if (adminViews.includes(activeView) && user.role !== "admin") {
    activeView = "store";
  }

  renderShell(user);
}

window.login = login;
window.logout = logout;
window.adminReset = adminReset;
window.addToCart = addToCart;
window.changeSelectedQuantity = changeSelectedQuantity;
window.changeCartQuantity = changeCartQuantity;
window.checkout = checkout;
window.changeView = changeView;
window.openBookModal = openBookModal;
window.openUserModal = openUserModal;
window.closeModal = closeModal;
window.saveBook = saveBook;
window.deleteBook = deleteBook;
window.saveUser = saveUser;
window.deleteUser = deleteUser;

render();
