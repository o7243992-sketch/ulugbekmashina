/* ==========================================================================
   AUTO AUCTION — MAIN VANILLA JAVASCRIPT APPLICATION (DEMO)
   ========================================================================== */

let state = loadState();
let activeBidLotId = null;
let activePaymentMethod = 'Click';
let cabinetActiveTab = 'profile';
let adminActiveTab = 'lots';
let editingLotId = null;
let currentQuickFilter = 'ALL';

// ---------------- STORAGE & FORMATTING ----------------
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STATE);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const fallback = createDefaultState();
    return {
      ...fallback,
      ...parsed,
      lots: Array.isArray(parsed.lots) && parsed.lots.length ? parsed.lots : fallback.lots,
      stats: { ...fallback.stats, ...(parsed.stats || {}) }
    };
  } catch (err) {
    console.warn('LocalStorage o‘qishda xatolik:', err);
    return createDefaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(state));
  } catch (err) {
    console.warn('LocalStorage saqlashda xatolik:', err);
  }
}

function formatPrice(num) {
  return Number(num || 0).toLocaleString('uz-UZ').replace(/,/g, ' ') + ' so‘m';
}

function formatCombo(lot) {
  return `${lot.region} | ${lot.l1} ${lot.digits} ${lot.l23}`;
}

function formatCountdown(totalSec) {
  if (!totalSec || totalSec <= 0) return '00:00:00';
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast-item ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    toast.style.transition = 'all 0.25s ease';
    setTimeout(() => toast.remove(), 260);
  }, 3200);
}

// ---------------- PLATE HTML BUILDER ----------------
function renderUzPlateHTML(region, l1, digits, l23, sizeClass = '') {
  return `
    <div class="uz-plate ${sizeClass}" aria-label="${region} ${l1} ${digits} ${l23}">
      <div class="uz-plate-left">
        <span class="uz-flag-bar">
          <i class="f-blue"></i>
          <i class="f-white"></i>
          <i class="f-green"></i>
        </span>
        <span class="uz-code-text">UZ</span>
      </div>
      <div class="uz-plate-region">${escapeHtml(region)}</div>
      <div class="uz-plate-sep"></div>
      <div class="uz-plate-body">
        <span class="plate-letter">${escapeHtml(l1)}</span>
        <span class="plate-digits">${escapeHtml(digits)}</span>
        <span class="plate-letters">${escapeHtml(l23)}</span>
      </div>
    </div>
  `;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---------------- MODAL HELPERS ----------------
function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    const anyOpen = document.querySelector('.modal-backdrop.open');
    if (!anyOpen) document.body.style.overflow = '';
  }
}

function bindModalCloseEvents() {
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const openModals = document.querySelectorAll('.modal-backdrop.open');
      if (openModals.length) {
        closeModal(openModals[openModals.length - 1].id);
      }
    }
  });
}

// ---------------- NAVBAR & AUTH UI ----------------
function updateAuthUI() {
  const loggedOutBox = document.getElementById('navAuthActions');
  const loggedInBox = document.getElementById('navLoggedActions');
  const userNameEl = document.getElementById('navUserName');
  const bidsCountEl = document.getElementById('navBidsCount');

  if (state.currentUser) {
    loggedOutBox.classList.add('hidden');
    loggedInBox.classList.remove('hidden');
    userNameEl.textContent = state.currentUser.fullName.split(' ')[0];
    bidsCountEl.textContent = String(state.userBids.length);
  } else {
    loggedOutBox.classList.remove('hidden');
    loggedInBox.classList.add('hidden');
  }
}

function switchAuthTab(mode) {
  const tabLogin = document.getElementById('tabLoginBtn');
  const tabReg = document.getElementById('tabRegisterBtn');
  const loginForm = document.getElementById('loginForm');
  const regForm = document.getElementById('registerForm');

  if (mode === 'login') {
    tabLogin.classList.add('active');
    tabReg.classList.remove('active');
    loginForm.classList.remove('hidden');
    regForm.classList.add('hidden');
  } else {
    tabReg.classList.add('active');
    tabLogin.classList.remove('active');
    regForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
  }
}

function isValidUzPhone(phone) {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 9 && digits.length <= 13;
}

function initAuthForms() {
  document.getElementById('loginOpenBtn').addEventListener('click', () => {
    switchAuthTab('login');
    openModal('authModal');
  });

  document.getElementById('registerOpenBtn').addEventListener('click', () => {
    switchAuthTab('register');
    openModal('authModal');
  });

  document.getElementById('tabLoginBtn').addEventListener('click', () => switchAuthTab('login'));
  document.getElementById('tabRegisterBtn').addEventListener('click', () => switchAuthTab('register'));

  document.getElementById('logoutBtn').addEventListener('click', () => {
    state.currentUser = null;
    saveState();
    updateAuthUI();
    showToast('Tizimdan chiqildi (Demo).');
  });

  document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const phone = document.getElementById('loginPhone').value.trim();
    const password = document.getElementById('loginPassword').value;
    const phoneErr = document.getElementById('loginPhoneError');
    const passErr = document.getElementById('loginPasswordError');
    phoneErr.textContent = '';
    passErr.textContent = '';

    let valid = true;
    if (!isValidUzPhone(phone)) {
      phoneErr.textContent = 'To‘g‘ri telefon raqamini kiriting (masalan: +998 90 123 45 67).';
      valid = false;
    }
    if (password.length < 6) {
      passErr.textContent = 'Parol kamida 6 belgidan iborat bo‘lishi kerak.';
      valid = false;
    }
    if (!valid) return;

    const cleanPhone = phone.replace(/\D/g, '');
    const matched = state.registeredUsers.find((u) => u.phone.replace(/\D/g, '') === cleanPhone);

    state.currentUser = matched
      ? { id: matched.id, fullName: matched.fullName, phone: matched.phone, region: matched.region || '01' }
      : { id: 'usr-' + Date.now(), fullName: 'Demo Foydalanuvchi', phone, region: '01' };

    if (!matched) {
      state.registeredUsers.push({
        id: state.currentUser.id,
        fullName: state.currentUser.fullName,
        phone: state.currentUser.phone,
        passwordHash: password,
        region: '01'
      });
      state.stats.participants += 1;
    }

    saveState();
    updateAuthUI();
    renderStats();
    closeModal('authModal');
    e.target.reset();
    showToast(`Xush kelibsiz, ${state.currentUser.fullName}!`, 'success');
  });

  document.getElementById('registerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const fullName = document.getElementById('regFullName').value.trim();
    const phone = document.getElementById('regPhone').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirm = document.getElementById('regPasswordConfirm').value;

    document.getElementById('regNameError').textContent = '';
    document.getElementById('regPhoneError').textContent = '';
    document.getElementById('regPassError').textContent = '';
    document.getElementById('regPassConfirmError').textContent = '';

    let valid = true;
    if (fullName.length < 3) {
      document.getElementById('regNameError').textContent = 'Ism va familiyani to‘liq kiriting.';
      valid = false;
    }
    if (!isValidUzPhone(phone)) {
      document.getElementById('regPhoneError').textContent = 'Telefon raqami formati noto‘g‘ri.';
      valid = false;
    }
    if (password.length < 6) {
      document.getElementById('regPassError').textContent = 'Parol kamida 6 belgidan iborat bo‘lsin.';
      valid = false;
    }
    if (password !== confirm) {
      document.getElementById('regPassConfirmError').textContent = 'Parollar bir-biriga mos kelmadi.';
      valid = false;
    }
    if (!valid) return;

    const newUser = {
      id: 'usr-' + Date.now(),
      fullName,
      phone,
      passwordHash: password,
      region: '01'
    };

    state.registeredUsers.unshift(newUser);
    state.currentUser = {
      id: newUser.id,
      fullName: newUser.fullName,
      phone: newUser.phone,
      region: '01'
    };
    state.stats.participants += 1;
    saveState();
    updateAuthUI();
    renderStats();
    closeModal('authModal');
    e.target.reset();
    showToast('Ro‘yxatdan o‘tish muvaffaqiyatli yakunlandi (Demo)!', 'success');
  });
}

// ---------------- STATISTICS ----------------
function renderStats() {
  const activeCount = state.lots.filter((l) => l.status === 'ACTIVE').length;
  document.getElementById('statTotalPlates').textContent = String(state.lots.length);
  document.getElementById('statActiveAuctions').textContent = String(activeCount);
  document.getElementById('statParticipants').textContent = state.stats.participants.toLocaleString('uz-UZ');
  document.getElementById('statCompletedDeals').textContent = state.stats.completedDeals.toLocaleString('uz-UZ');

  const featuredLot = state.lots.find((l) => l.id === 'lot-1') || state.lots[0];
  if (featuredLot) {
    document.getElementById('heroFeaturedPrice').textContent = formatPrice(featuredLot.currentPrice);
  }
}

// ---------------- CATALOG, SEARCH & FILTER ----------------
function getFilteredLots() {
  const query = (document.getElementById('searchCombination').value || '').trim().toUpperCase().replace(/\s+/g, '');
  const region = document.getElementById('filterRegion').value;
  const status = document.getElementById('filterStatus').value;
  const sortBy = document.getElementById('sortBy').value;

  let list = state.lots.filter((lot) => {
    const comboCompact = `${lot.region}${lot.l1}${lot.digits}${lot.l23}`.toUpperCase();
    const comboSpaced = `${lot.region}|${lot.l1}${lot.digits}${lot.l23}`.toUpperCase();
    const digitsOnly = String(lot.digits);

    const matchesQuery =
      !query ||
      comboCompact.includes(query) ||
      comboSpaced.includes(query) ||
      digitsOnly.includes(query) ||
      (UZ_REGIONS[lot.region] || '').toUpperCase().includes(query);

    const matchesRegion = region === 'ALL' || lot.region === region;

    let effectiveStatus = status;
    if (currentQuickFilter === 'ACTIVE') effectiveStatus = 'ACTIVE';
    if (currentQuickFilter === 'ENDED') effectiveStatus = 'ENDED';

    const matchesStatus = effectiveStatus === 'ALL' || lot.status === effectiveStatus;

    return matchesQuery && matchesRegion && matchesStatus;
  });

  if (sortBy === 'PRICE_ASC' || currentQuickFilter === 'CHEAP') {
    list = [...list].sort((a, b) => a.currentPrice - b.currentPrice);
  } else if (sortBy === 'PRICE_DESC' || currentQuickFilter === 'EXPENSIVE') {
    list = [...list].sort((a, b) => b.currentPrice - a.currentPrice);
  } else if (sortBy === 'TIME_ASC') {
    list = [...list].sort((a, b) => {
      if (a.status !== 'ACTIVE') return 1;
      if (b.status !== 'ACTIVE') return -1;
      return a.remainingSeconds - b.remainingSeconds;
    });
  }

  return list;
}

function renderCatalog() {
  const grid = document.getElementById('platesGrid');
  const countEl = document.getElementById('catalogResultCount');
  const filtered = getFilteredLots();

  countEl.textContent = `${filtered.length} ta raqam topildi`;

  if (!filtered.length) {
    grid.innerHTML = `
      <div class="card-surface" style="grid-column: 1 / -1; padding: 36px; text-align: center;">
        <h3>Mos raqamlar topilmadi</h3>
        <p class="muted-note mt-12">Qidiruv so‘zini o‘zgartiring yoki filtrlarni tozalang.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered
    .map((lot) => {
      const isFav = state.favorites.includes(lot.id);
      const isActive = lot.status === 'ACTIVE' && lot.remainingSeconds > 0;
      const regionName = UZ_REGIONS[lot.region] || 'O‘zbekiston';

      return `
        <article class="plate-card" data-lot-id="${lot.id}">
          <div>
            <div class="plate-card-top">
              <span class="status-pill ${isActive ? 'status-active' : 'status-ended'}">
                ${isActive ? 'Faol auksion' : 'Tugagan'}
              </span>
              <button
                type="button"
                class="fav-icon-btn ${isFav ? 'active' : ''}"
                title="Sevimlilarga qo‘shish"
                data-fav-id="${lot.id}"
              >
                ${isFav ? '★' : '☆'}
              </button>
            </div>

            <div class="plate-visual-box mt-12">
              ${renderUzPlateHTML(lot.region, lot.l1, lot.digits, lot.l23)}
              <span class="plate-combo-caption">${formatCombo(lot)} • ${escapeHtml(regionName)}</span>
            </div>
          </div>

          <div class="plate-meta-rows">
            <div class="plate-meta-row">
              <span>Boshlang‘ich narx:</span>
              <strong>${formatPrice(lot.startPrice)}</strong>
            </div>
            <div class="plate-meta-row">
              <span>Joriy taklif:</span>
              <strong class="price-current">${formatPrice(lot.currentPrice)}</strong>
            </div>
            <div class="plate-meta-row">
              <span>Qolgan vaqt:</span>
              <strong class="timer-badge" data-timer-id="${lot.id}">${isActive ? formatCountdown(lot.remainingSeconds) : 'Yakunlangan'}</strong>
            </div>
          </div>

          <div class="plate-card-actions">
            <button type="button" class="btn btn-outline-navy btn-sm" data-detail-id="${lot.id}">
              Batafsil ko‘rish
            </button>
            <button
              type="button"
              class="btn btn-gold btn-sm"
              data-bid-id="${lot.id}"
              ${!isActive ? 'disabled' : ''}
            >
              Taklif berish
            </button>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-fav-id]').forEach((btn) => {
    btn.addEventListener('click', () => toggleFavorite(btn.dataset.favId));
  });

  grid.querySelectorAll('[data-detail-id]').forEach((btn) => {
    btn.addEventListener('click', () => openLotDetailModal(btn.dataset.detailId));
  });

  grid.querySelectorAll('[data-bid-id]').forEach((btn) => {
    btn.addEventListener('click', () => openBidModal(btn.dataset.bidId));
  });
}

function toggleFavorite(lotId) {
  const idx = state.favorites.indexOf(lotId);
  if (idx >= 0) {
    state.favorites.splice(idx, 1);
    showToast('Sevimlilardan olib tashlandi.');
  } else {
    state.favorites.push(lotId);
    showToast('Sevimlilarga qo‘shildi!', 'success');
  }
  saveState();
  renderCatalog();
}

function initFilterListeners() {
  ['searchCombination', 'filterRegion', 'filterStatus', 'sortBy'].forEach((id) => {
    document.getElementById(id).addEventListener('input', () => {
      currentQuickFilter = 'ALL';
      document.querySelectorAll('.chip-btn').forEach((c) => c.classList.toggle('active', c.dataset.quick === 'ALL'));
      renderCatalog();
    });
    document.getElementById(id).addEventListener('change', () => {
      currentQuickFilter = 'ALL';
      document.querySelectorAll('.chip-btn').forEach((c) => c.classList.toggle('active', c.dataset.quick === 'ALL'));
      renderCatalog();
    });
  });

  document.querySelectorAll('.chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentQuickFilter = btn.dataset.quick;
      document.querySelectorAll('.chip-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      if (currentQuickFilter === 'ACTIVE') {
        document.getElementById('filterStatus').value = 'ACTIVE';
      } else if (currentQuickFilter === 'ENDED') {
        document.getElementById('filterStatus').value = 'ENDED';
      } else if (currentQuickFilter === 'ALL') {
        document.getElementById('filterStatus').value = 'ALL';
      } else if (currentQuickFilter === 'CHEAP') {
        document.getElementById('sortBy').value = 'PRICE_ASC';
      } else if (currentQuickFilter === 'EXPENSIVE') {
        document.getElementById('sortBy').value = 'PRICE_DESC';
      }
      renderCatalog();
    });
  });

  document.getElementById('resetFiltersBtn').addEventListener('click', () => {
    document.getElementById('searchCombination').value = '';
    document.getElementById('filterRegion').value = 'ALL';
    document.getElementById('filterStatus').value = 'ALL';
    document.getElementById('sortBy').value = 'FEATURED';
    currentQuickFilter = 'ALL';
    document.querySelectorAll('.chip-btn').forEach((b) => b.classList.toggle('active', b.dataset.quick === 'ALL'));
    renderCatalog();
  });
}

// ---------------- DETAIL & BID MODALS ----------------
function openLotDetailModal(lotId) {
  const lot = state.lots.find((l) => l.id === lotId);
  if (!lot) return;
  const isActive = lot.status === 'ACTIVE' && lot.remainingSeconds > 0;
  const regionName = UZ_REGIONS[lot.region] || 'O‘zbekiston';

  const bidsRows = (lot.bids || [])
    .map(
      (b) => `
      <div class="bid-history-item ${b.simulated ? 'sim-badge-row' : ''}">
        <div>
          <strong>${escapeHtml(b.bidder)}</strong>
          <small class="muted-note"> • ${escapeHtml(b.time)}</small>
        </div>
        <strong>${formatPrice(b.amount)}</strong>
      </div>
    `
    )
    .join('');

  document.getElementById('detailModalBody').innerHTML = `
    <div style="display:flex; flex-direction:column; align-items:center; gap:10px; padding:16px; background:var(--bg-gray); border-radius:var(--radius-md); margin-bottom:18px;">
      ${renderUzPlateHTML(lot.region, lot.l1, lot.digits, lot.l23, 'uz-plate-lg')}
      <strong class="mt-12">${formatCombo(lot)} — ${escapeHtml(regionName)}</strong>
      <span class="status-pill ${isActive ? 'status-active' : 'status-ended'}">${isActive ? 'Faol auksion' : 'Yakunlangan'}</span>
    </div>

    <div class="stage-metrics">
      <div class="stage-metric-card">
        <small>Boshlang‘ich narx</small>
        <strong>${formatPrice(lot.startPrice)}</strong>
      </div>
      <div class="stage-metric-card">
        <small>Joriy taklif</small>
        <strong class="price-current">${formatPrice(lot.currentPrice)}</strong>
      </div>
      <div class="stage-metric-card">
        <small>Takliflar soni / Vaqt</small>
        <strong>${lot.bidsCount} ta • ${isActive ? formatCountdown(lot.remainingSeconds) : 'Tugagan'}</strong>
      </div>
    </div>

    <h4 style="margin-bottom:10px;">Oxirgi takliflar (Demo)</h4>
    <div class="bid-history-list">${bidsRows || '<p class="muted-note">Hali takliflar kiritilmagan.</p>'}</div>

    <div class="modal-footer-actions">
      <button type="button" class="btn btn-outline-navy btn-sm" onclick="closeModal('detailModal'); openPaymentModal('${lot.id}')">
        To‘lov bo‘limi (Demo)
      </button>
      ${
        isActive
          ? `<button type="button" class="btn btn-gold btn-sm" onclick="closeModal('detailModal'); openBidModal('${lot.id}')">Taklif berish</button>`
          : ''
      }
    </div>
  `;

  openModal('detailModal');
}

function openBidModal(lotId) {
  const lot = state.lots.find((l) => l.id === lotId);
  if (!lot) return;

  if (lot.status !== 'ACTIVE' || lot.remainingSeconds <= 0) {
    showToast('Bu auksion yakunlangan.', 'error');
    return;
  }

  activeBidLotId = lot.id;
  const minAllowed = lot.currentPrice + (lot.stepPrice || 1000000);

  document.getElementById('bidLotSummary').innerHTML = `
    <div>
      <div style="font-weight:800; color:var(--navy);">${formatCombo(lot)} (${escapeHtml(UZ_REGIONS[lot.region] || '')})</div>
      <small class="muted-note">Joriy narx: ${formatPrice(lot.currentPrice)}</small>
    </div>
    <span class="status-pill status-active">Faol</span>
  `;

  const input = document.getElementById('bidAmountInput');
  input.min = String(minAllowed);
  input.value = String(minAllowed);

  document.getElementById('bidMinHint').textContent = `Minimal taklif: ${formatPrice(minAllowed)} (qadam: ${formatPrice(lot.stepPrice || 1000000)})`;

  const step = lot.stepPrice || 1000000;
  const quickAmounts = [minAllowed, minAllowed + step, minAllowed + step * 3];
  document.getElementById('quickBidButtons').innerHTML = quickAmounts
    .map(
      (amt) =>
        `<button type="button" class="mini-preset-btn" data-quick-bid="${amt}">+${formatPrice(amt)}</button>`
    )
    .join('');

  document.querySelectorAll('[data-quick-bid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      input.value = btn.dataset.quickBid;
    });
  });

  openModal('bidModal');
}

function submitBidForLot(lotId, amount) {
  const lot = state.lots.find((l) => l.id === lotId);
  if (!lot || lot.status !== 'ACTIVE' || lot.remainingSeconds <= 0) {
    showToast('Auksion faol emas.', 'error');
    return false;
  }

  const minAllowed = lot.currentPrice + (lot.stepPrice || 1000000);
  if (Number.isNaN(amount) || amount < minAllowed) {
    showToast(`Taklif kamida ${formatPrice(minAllowed)} bo‘lishi kerak.`, 'error');
    return false;
  }

  const nowStr = new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
  const bidderLabel = state.currentUser ? `${state.currentUser.fullName} (Siz)` : 'Mehmon Ishtirokchi (Demo)';

  lot.currentPrice = amount;
  lot.bidsCount = (lot.bidsCount || 0) + 1;
  lot.bids = lot.bids || [];
  lot.bids.unshift({
    bidder: bidderLabel,
    amount,
    time: nowStr,
    simulated: false
  });

  state.userBids.unshift({
    id: 'bid-' + Date.now(),
    lotId: lot.id,
    combo: formatCombo(lot),
    amount,
    time: nowStr,
    status: 'Eng yuqori taklif (Demo)'
  });

  saveState();
  renderCatalog();
  renderAuctionWorkspace();
  renderStats();
  updateAuthUI();
  showToast(`${formatCombo(lot)} uchun ${formatPrice(amount)} taklif qabul qilindi (Demo)!`, 'success');
  return true;
}

function initBidModalForm() {
  document.getElementById('bidModalForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = Number(document.getElementById('bidAmountInput').value);
    if (submitBidForLot(activeBidLotId, amount)) {
      closeModal('bidModal');
    }
  });
}

// ---------------- ELECTRONIC AUCTION WORKSPACE ----------------
function renderAuctionWorkspace() {
  const listEl = document.getElementById('auctionLotsList');
  const stageEl = document.getElementById('auctionStage');
  const activeLots = state.lots.filter((l) => l.status === 'ACTIVE' && l.remainingSeconds > 0);

  if (!activeLots.length) {
    listEl.innerHTML = '<p class="muted-note">Hozircha faol auksion lotlari mavjud emas.</p>';
    stageEl.innerHTML = '<p class="muted-note">Yangi auksion yaratish uchun Admin Paneldan foydalaning.</p>';
    return;
  }

  if (!activeLots.some((l) => l.id === state.selectedLotId)) {
    state.selectedLotId = activeLots[0].id;
  }

  listEl.innerHTML = activeLots
    .map(
      (lot) => `
      <div class="lot-select-item ${lot.id === state.selectedLotId ? 'active' : ''}" data-select-lot="${lot.id}">
        <div>
          <div class="lot-main-combo">${formatCombo(lot)}</div>
          <div class="lot-sub-meta">${escapeHtml(UZ_REGIONS[lot.region] || '')} • ${lot.bidsCount} ta taklif</div>
        </div>
        <div class="lot-sub-price">
          <div>${formatPrice(lot.currentPrice)}</div>
          <small class="lot-sub-meta" data-stage-list-timer="${lot.id}">${formatCountdown(lot.remainingSeconds)}</small>
        </div>
      </div>
    `
    )
    .join('');

  listEl.querySelectorAll('[data-select-lot]').forEach((item) => {
    item.addEventListener('click', () => {
      state.selectedLotId = item.dataset.selectLot;
      saveState();
      renderAuctionWorkspace();
    });
  });

  const currentLot = activeLots.find((l) => l.id === state.selectedLotId) || activeLots[0];
  const minBid = currentLot.currentPrice + (currentLot.stepPrice || 1000000);

  const historyHtml = (currentLot.bids || [])
    .map(
      (b) => `
      <div class="bid-history-item ${b.simulated ? 'sim-badge-row' : ''}">
        <div>
          <strong>${escapeHtml(b.bidder)}</strong>
          <small class="muted-note"> • ${escapeHtml(b.time)} ${b.simulated ? '(Simulyatsiya)' : ''}</small>
        </div>
        <strong>${formatPrice(b.amount)}</strong>
      </div>
    `
    )
    .join('');

  stageEl.innerHTML = `
    <div class="stage-top">
      <div>
        ${renderUzPlateHTML(currentLot.region, currentLot.l1, currentLot.digits, currentLot.l23)}
        <div class="muted-note mt-12" style="font-size:0.82rem;">
          ${escapeHtml(UZ_REGIONS[currentLot.region] || '')} • Demo auksion (haqiqiy real vaqtli tizim emas)
        </div>
      </div>
      <div class="countdown-box">
        <small>Tugashiga qolgan vaqt</small>
        <div class="countdown-clock" id="stageCountdownClock">${formatCountdown(currentLot.remainingSeconds)}</div>
      </div>
    </div>

    <div class="stage-metrics">
      <div class="stage-metric-card">
        <small>Boshlanish narxi</small>
        <strong>${formatPrice(currentLot.startPrice)}</strong>
      </div>
      <div class="stage-metric-card">
        <small>Joriy narx</small>
        <strong class="price-current">${formatPrice(currentLot.currentPrice)}</strong>
      </div>
      <div class="stage-metric-card">
        <small>Ishtirokchilar takliflari</small>
        <strong>${currentLot.bidsCount} ta taklif</strong>
      </div>
    </div>

    <form class="stage-bid-form" id="stageBidForm">
      <input
        type="number"
        id="stageBidInput"
        class="form-control"
        value="${minBid}"
        min="${minBid}"
        step="${currentLot.stepPrice || 1000000}"
        required
      />
      <button type="submit" class="btn btn-gold">Taklif berish</button>
      <button type="button" class="btn btn-outline-navy btn-sm" id="simulateCompetitorBtn">
        Raqib taklifi (Demo)
      </button>
    </form>

    <h4 style="margin-bottom:8px; font-size:0.92rem;">Takliflar tarixi</h4>
    <div class="bid-history-list">${historyHtml}</div>
  `;

  document.getElementById('stageBidForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = Number(document.getElementById('stageBidInput').value);
    submitBidForLot(currentLot.id, val);
  });

  document.getElementById('simulateCompetitorBtn').addEventListener('click', () => {
    const simNames = ['Jasur K. (Demo)', 'Temur B. (Demo)', 'Nodirbek S. (Demo)', 'Shohruh M. (Demo)'];
    const randomName = simNames[Math.floor(Math.random() * simNames.length)];
    const step = currentLot.stepPrice || 1000000;
    const nextAmt = currentLot.currentPrice + step;
    const nowStr = new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });

    currentLot.currentPrice = nextAmt;
    currentLot.bidsCount = (currentLot.bidsCount || 0) + 1;
    currentLot.bids.unshift({
      bidder: randomName,
      amount: nextAmt,
      time: nowStr,
      simulated: true
    });

    saveState();
    renderCatalog();
    renderAuctionWorkspace();
    renderStats();
    showToast(`${randomName} yangi taklif kiritdi: ${formatPrice(nextAmt)}`);
  });
}

// ---------------- LIVE COUNTDOWN TICKER ----------------
function startCountdownTicker() {
  setInterval(() => {
    let changed = false;
    state.lots.forEach((lot) => {
      if (lot.status === 'ACTIVE') {
        if (lot.remainingSeconds > 0) {
          lot.remainingSeconds -= 1;
          changed = true;
        }
        if (lot.remainingSeconds <= 0) {
          lot.remainingSeconds = 0;
          lot.status = 'ENDED';
          state.stats.completedDeals += 1;
          changed = true;
        }

        const badge = document.querySelector(`[data-timer-id="${lot.id}"]`);
        if (badge) {
          badge.textContent = lot.status === 'ACTIVE' ? formatCountdown(lot.remainingSeconds) : 'Yakunlangan';
        }

        const listTimer = document.querySelector(`[data-stage-list-timer="${lot.id}"]`);
        if (listTimer) {
          listTimer.textContent = formatCountdown(lot.remainingSeconds);
        }

        if (lot.id === state.selectedLotId) {
          const clock = document.getElementById('stageCountdownClock');
          if (clock) clock.textContent = formatCountdown(lot.remainingSeconds);
        }
      }
    });

    if (changed) {
      saveState();
    }
  }, 1000);
}

// ---------------- NUMBER CONSTRUCTOR ----------------
function initConstructor() {
  const l1Sel = document.getElementById('constFirstLetter');
  const l2Sel = document.getElementById('constSecondLetter');
  const l3Sel = document.getElementById('constThirdLetter');

  const optionsHtml = PLATE_LETTERS.map((ch) => `<option value="${ch}">${ch}</option>`).join('');
  l1Sel.innerHTML = optionsHtml;
  l2Sel.innerHTML = optionsHtml;
  l3Sel.innerHTML = optionsHtml;

  l1Sel.value = 'A';
  l2Sel.value = 'A';
  l3Sel.value = 'A';

  const inputs = ['constRegion', 'constDigits', 'constFirstLetter', 'constSecondLetter', 'constThirdLetter'];
  inputs.forEach((id) => {
    document.getElementById(id).addEventListener('input', updateConstructorPreview);
    document.getElementById(id).addEventListener('change', updateConstructorPreview);
  });

  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [reg, l1, dig, l23] = btn.dataset.preset.split('|');
      document.getElementById('constRegion').value = reg;
      document.getElementById('constDigits').value = dig;
      l1Sel.value = l1;
      l2Sel.value = l23[0] || 'A';
      l3Sel.value = l23[1] || 'A';
      updateConstructorPreview();
    });
  });

  document.getElementById('saveConstructedToSavedBtn').addEventListener('click', () => {
    const data = readConstructorData();
    const combo = `${data.region} | ${data.l1} ${data.digits} ${data.l23}`;
    if (!state.savedPlates.includes(combo)) {
      state.savedPlates.unshift(combo);
      saveState();
      showToast(`${combo} tanlangan raqamlarga saqlandi!`, 'success');
    } else {
      showToast(`${combo} allaqachon tanlanganlar ro‘yxatida bor.`);
    }
  });

  document.getElementById('createAuctionFromConstructBtn').addEventListener('click', () => {
    const data = readConstructorData();
    const newLot = {
      id: 'lot-' + Date.now(),
      region: data.region,
      l1: data.l1,
      digits: data.digits,
      l23: data.l23,
      startPrice: data.estimatedPrice,
      currentPrice: data.estimatedPrice,
      stepPrice: 1500000,
      status: 'ACTIVE',
      remainingSeconds: 7200,
      bidsCount: 0,
      bids: []
    };
    state.lots.unshift(newLot);
    state.selectedLotId = newLot.id;
    saveState();
    renderCatalog();
    renderAuctionWorkspace();
    renderStats();
    showToast(`${formatCombo(newLot)} yangi demo auksion loti sifatida qo‘shildi!`, 'success');
    document.getElementById('auctions').scrollIntoView({ behavior: 'smooth' });
  });

  updateConstructorPreview();
}

function readConstructorData() {
  const region = document.getElementById('constRegion').value;
  let digits = document.getElementById('constDigits').value.replace(/\D/g, '').slice(0, 3);
  if (!digits) digits = '000';
  digits = digits.padStart(3, '0');

  const l1 = document.getElementById('constFirstLetter').value;
  const l2 = document.getElementById('constSecondLetter').value;
  const l3 = document.getElementById('constThirdLetter').value;
  const l23 = `${l2}${l3}`;

  let price = 12000000;
  let category = 'STANDART KOMBINATSIYA';

  const allSameDigits = digits[0] === digits[1] && digits[1] === digits[2];
  const tripleLettersSame = l1 === l2 && l2 === l3;

  if (allSameDigits && tripleLettersSame) {
    price = 85000000;
    category = 'PREMIUMLUX / 100% BIR XIL';
  } else if (allSameDigits || ['001', '777', '888', '999', '100', '500'].includes(digits)) {
    price = 45000000;
    category = 'VIP / MAXSUS RAQAM';
  } else if (digits.endsWith('00')) {
    price = 22000000;
    category = 'YAXLIT SERIYA';
  }

  if (region === '01') price = Math.round(price * 1.25);

  return { region, l1, digits, l23, estimatedPrice: price, category };
}

function updateConstructorPreview() {
  const data = readConstructorData();
  document.getElementById('previewRegion').textContent = data.region;
  document.getElementById('previewL1').textContent = data.l1;
  document.getElementById('previewDigits').textContent = data.digits;
  document.getElementById('previewL23').textContent = data.l23;
  document.getElementById('constRegionName').textContent = UZ_REGIONS[data.region] || '';
  document.getElementById('constCategoryBadge').textContent = data.category;
  document.getElementById('constEstimatedPrice').textContent = formatPrice(data.estimatedPrice);
}

// ---------------- PERSONAL CABINET ----------------
function openCabinetModal() {
  if (!state.currentUser) {
    switchAuthTab('login');
    openModal('authModal');
    showToast('Shaxsiy kabinetga kirish uchun avval tizimga kiring (Demo).');
    return;
  }
  cabinetActiveTab = 'profile';
  renderCabinetBody();
  openModal('cabinetModal');
}

function renderCabinetBody() {
  const body = document.getElementById('cabinetModalBody');
  const user = state.currentUser;
  if (!user) return;

  const favLots = state.lots.filter((l) => state.favorites.includes(l.id));

  let tabContent = '';

  if (cabinetActiveTab === 'profile') {
    tabContent = `
      <div class="stage-metrics">
        <div class="stage-metric-card">
          <small>Ism va familiya</small>
          <strong>${escapeHtml(user.fullName)}</strong>
        </div>
        <div class="stage-metric-card">
          <small>Telefon raqami</small>
          <strong>${escapeHtml(user.phone)}</strong>
        </div>
        <div class="stage-metric-card">
          <small>Yuborilgan takliflar</small>
          <strong>${state.userBids.length} ta</strong>
        </div>
      </div>
    `;
  } else if (cabinetActiveTab === 'saved') {
    tabContent = state.savedPlates.length
      ? `<ul class="styled-list">${state.savedPlates.map((p) => `<li><strong>${escapeHtml(p)}</strong></li>`).join('')}</ul>`
      : '<p class="muted-note">Konstruktordan saqlangan raqamlar yo‘q.</p>';
  } else if (cabinetActiveTab === 'favorites') {
    tabContent = favLots.length
      ? `<div class="data-table-wrap"><table class="data-table"><thead><tr><th>Raqam</th><th>Viloyat</th><th>Joriy narx</th><th>Holat</th></tr></thead><tbody>${favLots
          .map(
            (l) => `<tr><td><strong>${formatCombo(l)}</strong></td><td>${escapeHtml(UZ_REGIONS[l.region] || '')}</td><td>${formatPrice(l.currentPrice)}</td><td>${l.status === 'ACTIVE' ? 'Faol' : 'Tugagan'}</td></tr>`
          )
          .join('')}</tbody></table></div>`
      : '<p class="muted-note">Sevimli lotlar tanlanmagan.</p>';
  } else if (cabinetActiveTab === 'bids') {
    tabContent = state.userBids.length
      ? `<div class="data-table-wrap"><table class="data-table"><thead><tr><th>Lot</th><th>Taklif</th><th>Vaqt</th><th>Holat</th></tr></thead><tbody>${state.userBids
          .map(
            (b) => `<tr><td><strong>${escapeHtml(b.combo)}</strong></td><td>${formatPrice(b.amount)}</td><td>${escapeHtml(b.time)}</td><td>${escapeHtml(b.status)}</td></tr>`
          )
          .join('')}</tbody></table></div>`
      : '<p class="muted-note">Siz hali auksion taklifi yubormagansiz.</p>';
  } else if (cabinetActiveTab === 'history') {
    tabContent = state.payments.length
      ? `<div class="data-table-wrap"><table class="data-table"><thead><tr><th>Usul</th><th>Lot</th><th>Summa</th><th>Sana</th></tr></thead><tbody>${state.payments
          .map(
            (p) => `<tr><td><strong>${escapeHtml(p.method)}</strong></td><td>${escapeHtml(p.lotLabel)}</td><td>${formatPrice(p.amount)}</td><td>${escapeHtml(p.date)}</td></tr>`
          )
          .join('')}</tbody></table></div>`
      : '<p class="muted-note">Demo to‘lovlar tarixi bo‘sh.</p>';
  } else if (cabinetActiveTab === 'settings') {
    tabContent = `
      <form id="cabinetProfileForm">
        <div class="form-grid-2">
          <div class="form-group">
            <label for="cabNameInput">Ism va familiya</label>
            <input type="text" id="cabNameInput" class="form-control" value="${escapeHtml(user.fullName)}" required />
          </div>
          <div class="form-group">
            <label for="cabPhoneInput">Telefon raqami</label>
            <input type="text" id="cabPhoneInput" class="form-control" value="${escapeHtml(user.phone)}" required />
          </div>
        </div>
        <button type="submit" class="btn btn-gold btn-sm">Saqlash (LocalStorage)</button>
      </form>
    `;
  }

  body.innerHTML = `
    <div class="cabinet-tabs">
      <button type="button" class="tab-pill-btn ${cabinetActiveTab === 'profile' ? 'active' : ''}" data-cab-tab="profile">Foydalanuvchi ma'lumotlari</button>
      <button type="button" class="tab-pill-btn ${cabinetActiveTab === 'saved' ? 'active' : ''}" data-cab-tab="saved">Tanlangan raqamlar (${state.savedPlates.length})</button>
      <button type="button" class="tab-pill-btn ${cabinetActiveTab === 'favorites' ? 'active' : ''}" data-cab-tab="favorites">Sevimlilar (${favLots.length})</button>
      <button type="button" class="tab-pill-btn ${cabinetActiveTab === 'bids' ? 'active' : ''}" data-cab-tab="bids">Yuborilgan takliflar (${state.userBids.length})</button>
      <button type="button" class="tab-pill-btn ${cabinetActiveTab === 'history' ? 'active' : ''}" data-cab-tab="history">Auksion / To‘lov tarixi</button>
      <button type="button" class="tab-pill-btn ${cabinetActiveTab === 'settings' ? 'active' : ''}" data-cab-tab="settings">Profil sozlamalari</button>
    </div>
    <div>${tabContent}</div>
  `;

  body.querySelectorAll('[data-cab-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      cabinetActiveTab = btn.dataset.cabTab;
      renderCabinetBody();
    });
  });

  const profForm = document.getElementById('cabinetProfileForm');
  if (profForm) {
    profForm.addEventListener('submit', (e) => {
      e.preventDefault();
      state.currentUser.fullName = document.getElementById('cabNameInput').value.trim();
      state.currentUser.phone = document.getElementById('cabPhoneInput').value.trim();
      saveState();
      updateAuthUI();
      renderCabinetBody();
      showToast('Profil sozlamalari yangilandi!', 'success');
    });
  }
}

// ---------------- PAYMENT MODAL (DEMO) ----------------
function openPaymentModal(preselectLotId = null) {
  const select = document.getElementById('payLotSelect');
  select.innerHTML =
    `<option value="ZAKALAT">Auksion zakalati (Demo)</option>` +
    state.lots
      .map((l) => `<option value="${l.id}" ${l.id === preselectLotId ? 'selected' : ''}>${formatCombo(l)} — ${formatPrice(l.currentPrice)}</option>`)
      .join('');

  document.getElementById('paymentReceiptBox').classList.add('hidden');
  openModal('paymentModal');
}

function initPaymentModal() {
  document.querySelectorAll('.pay-method-card').forEach((card) => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.pay-method-card').forEach((c) => c.classList.remove('active'));
      card.classList.add('active');
      activePaymentMethod = card.dataset.method;
    });
  });

  document.getElementById('demoPaymentForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = Number(document.getElementById('payAmountInput').value);
    const lotVal = document.getElementById('payLotSelect').value;
    const lotObj = state.lots.find((l) => l.id === lotVal);
    const lotLabel = lotObj ? formatCombo(lotObj) : 'Auksion zakalati (Demo)';

    if (!amount || amount < 100000) {
      showToast('Kamida 100 000 so‘m kiriting.', 'error');
      return;
    }

    const receiptId = 'DEMO-' + Math.floor(100000 + Math.random() * 900000);
    const nowStr = new Date().toLocaleString('uz-UZ');

    state.payments.unshift({
      id: receiptId,
      method: activePaymentMethod,
      lotLabel,
      amount,
      date: nowStr
    });
    saveState();

    const receiptBox = document.getElementById('paymentReceiptBox');
    receiptBox.classList.remove('hidden');
    receiptBox.innerHTML = `
      <strong>Demo to‘lov muvaffaqiyatli simulyatsiya qilindi!</strong><br/>
      Kvitansiya raqami: <strong>${receiptId}</strong> • Usul: <strong>${escapeHtml(activePaymentMethod)}</strong><br/>
      Ob’ekt: <strong>${escapeHtml(lotLabel)}</strong> • Summa: <strong>${formatPrice(amount)}</strong><br/>
      <small>Eslatma: Haqiqiy pul yechilmadi (faqat demo interfeys).</small>
    `;
    showToast(`${activePaymentMethod} orqali demo to‘lov qayd etildi.`, 'success');
  });
}

// ---------------- ADMIN PANEL (DEMO) ----------------
function openAdminModal() {
  adminActiveTab = 'lots';
  editingLotId = null;
  renderAdminBody();
  openModal('adminModal');
}

function renderAdminBody() {
  const body = document.getElementById('adminModalBody');
  const activeCount = state.lots.filter((l) => l.status === 'ACTIVE').length;

  let contentHtml = '';

  if (adminActiveTab === 'lots') {
    const editingLot = editingLotId ? state.lots.find((l) => l.id === editingLotId) : null;

    contentHtml = `
      <form id="adminLotForm" class="card-surface" style="padding:16px; margin-bottom:18px;">
        <h4 style="margin-bottom:12px;">${editingLot ? 'Raqamni tahrirlash / Narxni o‘zgartirish' : 'Yangi raqam / Auksion qo‘shish'}</h4>
        <div class="form-grid-3">
          <div class="form-group">
            <label>Viloyat kodi</label>
            <select id="admRegion" class="form-control">
              ${Object.entries(UZ_REGIONS)
                .map(([k, v]) => `<option value="${k}" ${editingLot?.region === k ? 'selected' : ''}>${k} — ${v}</option>`)
                .join('')}
            </select>
          </div>
          <div class="form-group">
            <label>1-harf</label>
            <input type="text" id="admL1" class="form-control" maxlength="1" value="${editingLot?.l1 || 'A'}" required />
          </div>
          <div class="form-group">
            <label>Son qismi (3 raqam)</label>
            <input type="text" id="admDigits" class="form-control" maxlength="3" value="${editingLot?.digits || '777'}" required />
          </div>
        </div>
        <div class="form-grid-3">
          <div class="form-group">
            <label>2-3 harflar</label>
            <input type="text" id="admL23" class="form-control" maxlength="2" value="${editingLot?.l23 || 'AA'}" required />
          </div>
          <div class="form-group">
            <label>Joriy narx (so‘m)</label>
            <input type="number" id="admPrice" class="form-control" step="500000" value="${editingLot?.currentPrice || 25000000}" required />
          </div>
          <div class="form-group">
            <label>Auksion holati</label>
            <select id="admStatus" class="form-control">
              <option value="ACTIVE" ${editingLot?.status !== 'ENDED' ? 'selected' : ''}>ACTIVE (Faol)</option>
              <option value="ENDED" ${editingLot?.status === 'ENDED' ? 'selected' : ''}>ENDED (Yakunlangan)</option>
            </select>
          </div>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button type="submit" class="btn btn-gold btn-sm">${editingLot ? 'O‘zgarishlarni saqlash' : 'Raqam qo‘shish'}</button>
          ${editingLot ? `<button type="button" class="btn btn-ghost btn-sm" id="admCancelEditBtn">Bekor qilish</button>` : ''}
        </div>
      </form>

      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Raqam</th>
              <th>Boshlang‘ich</th>
              <th>Joriy narx</th>
              <th>Holat</th>
              <th>Amallar</th>
            </tr>
          </thead>
          <tbody>
            ${state.lots
              .map(
                (l) => `
              <tr>
                <td><strong>${formatCombo(l)}</strong></td>
                <td>${formatPrice(l.startPrice)}</td>
                <td>${formatPrice(l.currentPrice)}</td>
                <td><span class="status-pill ${l.status === 'ACTIVE' ? 'status-active' : 'status-ended'}">${l.status === 'ACTIVE' ? 'Faol' : 'Tugagan'}</span></td>
                <td style="display:flex; gap:6px; flex-wrap:wrap;">
                  <button type="button" class="mini-preset-btn" data-adm-edit="${l.id}">Tahrir / Narx</button>
                  <button type="button" class="mini-preset-btn" data-adm-toggle="${l.id}">${l.status === 'ACTIVE' ? 'Yakunlash' : 'Faollashtirish'}</button>
                  <button type="button" class="mini-preset-btn" style="color:var(--danger);" data-adm-del="${l.id}">O‘chirish</button>
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  } else if (adminActiveTab === 'users') {
    contentHtml = `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>ID</th><th>Ism va familiya</th><th>Telefon</th></tr></thead>
          <tbody>
            ${state.registeredUsers
              .map((u) => `<tr><td>${escapeHtml(u.id)}</td><td><strong>${escapeHtml(u.fullName)}</strong></td><td>${escapeHtml(u.phone)}</td></tr>`)
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  } else if (adminActiveTab === 'stats') {
    const totalVolume = state.lots.reduce((sum, l) => sum + Number(l.currentPrice || 0), 0);
    contentHtml = `
      <div class="stage-metrics">
        <div class="stage-metric-card"><small>Jami lotlar</small><strong>${state.lots.length} ta</strong></div>
        <div class="stage-metric-card"><small>Faol auksionlar</small><strong>${activeCount} ta</strong></div>
        <div class="stage-metric-card"><small>Umumiy lot qiymati (Demo)</small><strong>${formatPrice(totalVolume)}</strong></div>
      </div>
    `;
  }

  body.innerHTML = `
    <div class="admin-tabs">
      <button type="button" class="tab-pill-btn ${adminActiveTab === 'lots' ? 'active' : ''}" data-adm-tab="lots">Raqamlar va Auksionlar</button>
      <button type="button" class="tab-pill-btn ${adminActiveTab === 'users' ? 'active' : ''}" data-adm-tab="users">Foydalanuvchilar (${state.registeredUsers.length})</button>
      <button type="button" class="tab-pill-btn ${adminActiveTab === 'stats' ? 'active' : ''}" data-adm-tab="stats">Statistika</button>
    </div>
    ${contentHtml}
  `;

  body.querySelectorAll('[data-adm-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      adminActiveTab = btn.dataset.admTab;
      editingLotId = null;
      renderAdminBody();
    });
  });

  const lotForm = document.getElementById('adminLotForm');
  if (lotForm) {
    lotForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const region = document.getElementById('admRegion').value;
      const l1 = document.getElementById('admL1').value.trim().toUpperCase() || 'A';
      const digits = document.getElementById('admDigits').value.replace(/\D/g, '').padStart(3, '0').slice(0, 3);
      const l23 = (document.getElementById('admL23').value.trim().toUpperCase() || 'AA').padEnd(2, 'A').slice(0, 2);
      const price = Math.max(1000000, Number(document.getElementById('admPrice').value));
      const status = document.getElementById('admStatus').value;

      if (editingLotId) {
        const target = state.lots.find((l) => l.id === editingLotId);
        if (target) {
          target.region = region;
          target.l1 = l1;
          target.digits = digits;
          target.l23 = l23;
          target.currentPrice = price;
          target.status = status;
          target.remainingSeconds = status === 'ACTIVE' ? (target.remainingSeconds || 5400) : 0;
        }
        editingLotId = null;
        showToast('Lot ma’lumotlari yangilandi (Demo).', 'success');
      } else {
        state.lots.unshift({
          id: 'lot-' + Date.now(),
          region,
          l1,
          digits,
          l23,
          startPrice: price,
          currentPrice: price,
          stepPrice: 1000000,
          status,
          remainingSeconds: status === 'ACTIVE' ? 7200 : 0,
          bidsCount: 0,
          bids: []
        });
        showToast('Yangi raqam qo‘shildi (Demo).', 'success');
      }

      saveState();
      renderCatalog();
      renderAuctionWorkspace();
      renderStats();
      renderAdminBody();
    });

    const cancelBtn = document.getElementById('admCancelEditBtn');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        editingLotId = null;
        renderAdminBody();
      });
    }
  }

  body.querySelectorAll('[data-adm-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      editingLotId = btn.dataset.admEdit;
      renderAdminBody();
    });
  });

  body.querySelectorAll('[data-adm-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lot = state.lots.find((l) => l.id === btn.dataset.admToggle);
      if (!lot) return;
      if (lot.status === 'ACTIVE') {
        lot.status = 'ENDED';
        lot.remainingSeconds = 0;
        state.stats.completedDeals += 1;
        showToast(`${formatCombo(lot)} auksioni yakunlandi.`);
      } else {
        lot.status = 'ACTIVE';
        lot.remainingSeconds = 5400;
        showToast(`${formatCombo(lot)} auksioni faollashtirildi.`);
      }
      saveState();
      renderCatalog();
      renderAuctionWorkspace();
      renderStats();
      renderAdminBody();
    });
  });

  body.querySelectorAll('[data-adm-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.lots = state.lots.filter((l) => l.id !== btn.dataset.admDel);
      saveState();
      renderCatalog();
      renderAuctionWorkspace();
      renderStats();
      renderAdminBody();
      showToast('Raqam o‘chirildi (Demo).');
    });
  });
}

// ---------------- MOBILE MENU & EXTRA TRIGGERS ----------------
function initNavigationAndExtras() {
  const hamburger = document.getElementById('hamburgerBtn');
  const navLinks = document.getElementById('navLinks');

  hamburger.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    hamburger.setAttribute('aria-expanded', String(isOpen));
  });

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
    });
  });

  document.getElementById('openCabinetBtn').addEventListener('click', openCabinetModal);
  document.getElementById('openPaymentTopBtn').addEventListener('click', () => openPaymentModal());
  document.getElementById('footerPaymentBtn').addEventListener('click', () => openPaymentModal());
  document.getElementById('openAdminTopBtn').addEventListener('click', openAdminModal);
  document.getElementById('footerAdminBtn').addEventListener('click', openAdminModal);

  document.getElementById('openContactModalBtn').addEventListener('click', () => openModal('contactModal'));
  document.getElementById('contactForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.contactMessages.unshift({
      name: document.getElementById('contactName').value.trim(),
      phone: document.getElementById('contactPhone').value.trim(),
      message: document.getElementById('contactMessage').value.trim(),
      date: new Date().toLocaleString('uz-UZ')
    });
    saveState();
    closeModal('contactModal');
    e.target.reset();
    showToast('Murojaatingiz qabul qilindi (Demo).', 'success');
  });
}

// ---------------- BOOTSTRAP ----------------
document.addEventListener('DOMContentLoaded', () => {
  bindModalCloseEvents();
  initNavigationAndExtras();
  initAuthForms();
  initFilterListeners();
  initBidModalForm();
  initConstructor();
  initPaymentModal();

  updateAuthUI();
  renderStats();
  renderCatalog();
  renderAuctionWorkspace();
  startCountdownTicker();
});
