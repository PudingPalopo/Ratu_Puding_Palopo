const state = {
  cart: [],
  toastTimer: null,
};

const currency = (value) => `Rp ${Number(value).toLocaleString('id-ID')}`;

function getProductInfo(id) {
  const card = document.querySelector(`[data-product="${id}"]`);
  if (!card) return null;

  const nameEl = card.querySelector(`[data-template-id="${id}-name"]`);
  const imgEl = card.querySelector(`[data-template-id="${id}-img"]`);
  const descEl = card.querySelector(`[data-template-id="${id}-desc"]`);

  return {
    id,
    price: Number(card.dataset.price || 0),
    name: nameEl ? nameEl.textContent.trim() : id,
    img: imgEl ? imgEl.getAttribute('src') || '' : '',
    desc: descEl ? descEl.textContent.trim() : '',
  };
}

function showView(name) {
  document.querySelectorAll('.view').forEach((view) => {
    view.classList.toggle('active', view.id === `view-${name}`);
  });

  document.querySelectorAll('.nav-link').forEach((link) => {
    link.classList.toggle('current', link.id === `nav-${name}`);
  });

  const mobileMenu = document.getElementById('mobile-menu');
  if (mobileMenu) mobileMenu.classList.add('hidden');

  if (name === 'checkout') renderCheckout();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function filterCat(cat) {
  document.querySelectorAll('.cat-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cat === cat);
  });

  let visible = 0;
  document.querySelectorAll('#product-grid [data-product]').forEach((card) => {
    const show = cat === 'all' || card.dataset.category === cat;
    card.style.display = show ? '' : 'none';
    if (show) visible += 1;
  });

  const noProducts = document.getElementById('no-products');
  if (noProducts) noProducts.classList.toggle('hidden', visible > 0);
}

function updateBadge() {
  const count = state.cart.reduce((sum, item) => sum + item.qty, 0);
  const badge = document.getElementById('cart-badge');
  if (badge) badge.textContent = String(count);
}

function cartTotal() {
  return state.cart.reduce((sum, item) => {
    const product = getProductInfo(item.id);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);
}

function addToCart(id) {
  const existing = state.cart.find((item) => item.id === id);
  if (existing) existing.qty += 1;
  else state.cart.push({ id, qty: 1 });

  updateBadge();
  renderCart();
  showToast();
}

function changeQty(id, delta) {
  const existing = state.cart.find((item) => item.id === id);
  if (!existing) return;

  existing.qty += delta;
  if (existing.qty <= 0) {
    state.cart = state.cart.filter((item) => item.id !== id);
  }

  updateBadge();
  renderCart();
}

function removeItem(id) {
  state.cart = state.cart.filter((item) => item.id !== id);
  updateBadge();
  renderCart();
}

function renderCart() {
  const empty = document.getElementById('cart-empty');
  const content = document.getElementById('cart-content');
  const list = document.getElementById('cart-list');

  if (!list) return;

  if (state.cart.length === 0) {
    if (empty) empty.classList.remove('hidden');
    if (content) content.classList.add('hidden');
    list.innerHTML = '';
    const subtotal = document.getElementById('cart-subtotal');
    if (subtotal) subtotal.textContent = currency(0);
    return;
  }

  if (empty) empty.classList.add('hidden');
  if (content) content.classList.remove('hidden');

  const template = document.getElementById('cart-item-tpl');
  const existing = new Map([...list.children].map((node) => [node.dataset.id, node]));

  state.cart.forEach((line) => {
    const product = getProductInfo(line.id);
    if (!product) return;

    let row = existing.get(line.id);
    if (!row && template) {
      row = template.content.firstElementChild.cloneNode(true);
      row.dataset.id = line.id;
      row.querySelector('.qty-dec').addEventListener('click', () => changeQty(line.id, -1));
      row.querySelector('.qty-inc').addEventListener('click', () => changeQty(line.id, 1));
      row.querySelector('.item-remove').addEventListener('click', () => removeItem(line.id));
      list.appendChild(row);
    } else {
      existing.delete(line.id);
    }

    if (!row) return;

    row.querySelector('.cart-item-img').src = product.img;
    row.querySelector('.cart-item-name').textContent = product.name;
    row.querySelector('.cart-item-unit').textContent = currency(product.price);
    row.querySelector('.cart-item-qty').textContent = line.qty;
    row.querySelector('.cart-item-total').textContent = currency(product.price * line.qty);
  });

  existing.forEach((node) => node.remove());

  const subtotal = document.getElementById('cart-subtotal');
  if (subtotal) subtotal.textContent = currency(cartTotal());

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function openDetail(id) {
  const product = getProductInfo(id);
  if (!product) return;

  const card = document.querySelector(`[data-product="${id}"]`);
  const modal = document.getElementById('detail-modal');
  const modalImg = document.getElementById('modal-img');
  const modalName = document.getElementById('modal-name');
  const modalDesc = document.getElementById('modal-desc');
  const modalPrice = document.getElementById('modal-price');
  const addBtn = document.getElementById('modal-add-btn');

  if (modalImg) modalImg.src = product.img;
  if (modalName) modalName.textContent = product.name;
  if (modalDesc) modalDesc.textContent = product.desc;
  if (modalPrice) modalPrice.textContent = currency(product.price);

  if (addBtn) {
    addBtn.onclick = () => {
      addToCart(id);
      closeDetail();
    };
  }

  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closeDetail() {
  const modal = document.getElementById('detail-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function showToast() {
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.classList.remove('opacity-0');
  toast.classList.add('opacity-100');
  toast.style.transform = 'translate(-50%,-8px)';

  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    toast.classList.add('opacity-0');
    toast.classList.remove('opacity-100');
    toast.style.transform = 'translate(-50%,0)';
  }, 1800);
}

function renderCheckout() {
  const list = document.getElementById('co-summary-list');
  const total = document.getElementById('co-total');
  if (!list || !total) return;

  list.innerHTML = '';

  state.cart.forEach((line) => {
    const product = getProductInfo(line.id);
    if (!product) return;

    const row = document.createElement('div');
    row.className = 'flex justify-between';
    row.innerHTML = `
      <span style="color:#6b4a58">${product.name} × ${line.qty}</span>
      <span style="color:var(--plum);font-weight:600">${currency(product.price * line.qty)}</span>
    `;
    list.appendChild(row);
  });

  total.textContent = currency(cartTotal());
}

function init() {
  const menuBtn = document.getElementById('menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', () => {
      mobileMenu.classList.toggle('hidden');
    });
  }

  const detailModal = document.getElementById('detail-modal');
  if (detailModal) {
    detailModal.addEventListener('click', (event) => {
      if (event.target.id === 'detail-modal') closeDetail();
    });
  }

  document.getElementById('checkout-form')?.addEventListener('submit', (event) => {
    event.preventDefault();

    if (state.cart.length === 0) {
      showView('cart');
      return;
    }

    const button = event.target.querySelector('button[type="submit"]');
    if (button) button.disabled = true;

    const orderNumber = `RP-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`;
    const orderLabel = document.getElementById('order-number');
    if (orderLabel) orderLabel.textContent = orderNumber;

    const checkoutBody = document.getElementById('checkout-body');
    const successBlock = document.getElementById('checkout-success');
    if (checkoutBody) checkoutBody.classList.add('hidden');
    if (successBlock) successBlock.classList.remove('hidden');

    state.cart = [];
    updateBadge();
    renderCart();

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }

    setTimeout(() => {
      event.target.reset();
      if (button) button.disabled = false;
    }, 300);
  });

  document.getElementById('track-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = document.getElementById('track-input');
    const hint = document.getElementById('track-hint');
    const result = document.getElementById('track-result');
    const orderId = document.getElementById('track-order-id');

    const value = input ? input.value.trim() : '';

    if (!value) {
      if (hint) {
        hint.textContent = 'Masukkan nomor pesanan terlebih dahulu.';
        hint.classList.remove('hidden');
      }
      if (result) result.classList.add('hidden');
      return;
    }

    if (hint) hint.classList.add('hidden');
    if (orderId) orderId.textContent = value.toUpperCase();
    if (result) result.classList.remove('hidden');

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  });

  document.getElementById('contact-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const msg = document.getElementById('ct-success');
    if (msg) {
      msg.textContent = 'Terima kasih! Pesan Anda telah terkirim. Kami akan segera menghubungi Anda. (Demo)';
      msg.classList.remove('hidden');
    }
    event.target.reset();
    setTimeout(() => {
      if (msg) msg.classList.add('hidden');
    }, 5000);
  });

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }

  updateBadge();
  renderCart();
}

window.showView = showView;
window.filterCat = filterCat;
window.addToCart = addToCart;
window.openDetail = openDetail;
window.closeDetail = closeDetail;
window.renderCheckout = renderCheckout;
window.showToast = showToast;
window.changeQty = changeQty;
window.removeItem = removeItem;
window.init = init;

document.addEventListener('DOMContentLoaded', init);
