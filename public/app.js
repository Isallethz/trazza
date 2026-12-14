const state = {
  products: [],
  cart: [], // { productId, name, price, stock, quantity }
  isAdminAuth: sessionStorage.getItem('trazza_admin') === '1',
};

const VALID_TRANSITIONS = {
  PENDIENTE: ['CONFIRMADO', 'CANCELADO'],
  CONFIRMADO: ['EN_PREPARACION', 'CANCELADO'],
  EN_PREPARACION: ['LISTO', 'CANCELADO'],
  LISTO: ['ENTREGADO'],
  ENTREGADO: [],
  CANCELADO: [],
};

const SEED_IMAGE_MAP = {
  'Café Espresso Doble': 'images/espresso.svg',
  'Latte Artesanal Trazza': 'images/latte.svg',
  'Cold Brew Vainilla': 'images/cold-brew.svg',
  'Croissant de Mantequilla': 'images/croissant.svg',
  'Roll de Canela Glaseado': 'images/cinnamon-roll.svg',
  'Taza Cerámica Terracota 12oz': 'images/mug-terracota.svg',
  'Taza Minimalista Crema 10oz': 'images/mug-crema.svg',
  'Café Molido Origen Boquete 250g': 'images/coffee-bag.svg',
};

function getCustomImages() {
  try {
    return JSON.parse(localStorage.getItem('trazza_custom_images') || '{}');
  } catch {
    return {};
  }
}

function getProductImage(product) {
  const custom = getCustomImages();
  return custom[product.id] || SEED_IMAGE_MAP[product.name] || 'images/default.svg';
}

function showToast(message) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 2600);
}

window.switchTab = (tabName) => {
  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
  const target = document.getElementById(`tab-${tabName}`);
  if (target) target.classList.add('active');

  if (tabName === 'admin') {
    updateAdminView();
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => window.switchTab(btn.dataset.tab));
});

// Catalog & Filters
async function loadCatalog() {
  const search = document.getElementById('filter-search').value.trim();
  const category = document.getElementById('filter-category').value;
  const inStock = document.getElementById('filter-instock').checked;

  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (category) params.set('category', category);
  if (inStock) params.set('inStock', 'true');

  const res = await fetch(`/api/products?${params.toString()}`);
  state.products = await res.json();
  renderCatalog();
  if (!search && !category && !inStock) {
    renderFeatured(state.products.slice(0, 4));
  }
}

function productCardHtml(p, fromHome = false) {
  const imgSrc = getProductImage(p);
  const btnAction = fromHome ? `switchTab('cliente')` : `addToCart(${p.id})`;
  const btnText = p.stock < 1 ? 'Agotado' : fromHome ? 'Ver en catálogo' : 'Agregar al carrito';
  return `
    <article class="card product-card">
      <div>
        <img class="product-img" src="${imgSrc}" alt="${p.name}" onerror="this.src='images/default.svg'" />
        <span class="badge">${p.category}</span>
        <h3>${p.name}</h3>
        <p>${p.description || ''}</p>
      </div>
      <div>
        <div class="product-footer">
          <span class="price">$${Number(p.price).toFixed(2)}</span>
          <span class="stock-info">Stock: ${p.stock}</span>
        </div>
        <button
          class="btn btn-primary"
          style="width:100%; margin-top:0.5rem;"
          ${p.stock < 1 && !fromHome ? 'disabled' : ''}
          onclick="${btnAction}"
        >
          ${btnText}
        </button>
      </div>
    </article>
  `;
}

function renderFeatured(items) {
  const grid = document.getElementById('featured-grid');
  if (!grid) return;
  grid.innerHTML = items.map((p) => productCardHtml(p, true)).join('');
}

function renderCatalog() {
  const grid = document.getElementById('catalog-grid');
  if (state.products.length === 0) {
    grid.innerHTML = '<p class="muted">No se encontraron productos con esos filtros.</p>';
    return;
  }
  grid.innerHTML = state.products.map((p) => productCardHtml(p, false)).join('');
}

// Cart
window.addToCart = (productId) => {
  const product = state.products.find((p) => p.id === productId);
  if (!product || product.stock < 1) return;

  const existing = state.cart.find((item) => item.productId === productId);
  if (existing) {
    if (existing.quantity < product.stock) {
      existing.quantity += 1;
      showToast(`+1 ${product.name} en el carrito`);
    } else {
      showToast(`Stock máximo alcanzado para ${product.name}`);
      return;
    }
  } else {
    state.cart.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      stock: product.stock,
      quantity: 1,
    });
    showToast(`${product.name} agregado al carrito`);
  }
  renderCart();
};

window.updateCartQty = (productId, delta) => {
  const item = state.cart.find((i) => i.productId === productId);
  if (!item) return;
  const nextQty = item.quantity + delta;
  if (nextQty < 1) {
    state.cart = state.cart.filter((i) => i.productId !== productId);
  } else if (nextQty <= item.stock) {
    item.quantity = nextQty;
  }
  renderCart();
};

window.removeFromCart = (productId) => {
  state.cart = state.cart.filter((i) => i.productId !== productId);
  renderCart();
};

function renderCart() {
  const container = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total-amount');

  if (state.cart.length === 0) {
    container.innerHTML = '<p class="muted">Tu carrito está vacío.</p>';
    totalEl.textContent = '$0.00';
    return;
  }

  let total = 0;
  container.innerHTML = state.cart
    .map((item) => {
      const subtotal = item.price * item.quantity;
      total += subtotal;
      return `
      <div class="cart-item">
        <div>
          <strong>${item.name}</strong>
          <div class="small muted">$${item.price.toFixed(2)} c/u — Sub: $${subtotal.toFixed(2)}</div>
        </div>
        <div class="cart-item-controls">
          <button class="btn btn-secondary btn-sm" onclick="updateCartQty(${item.productId}, -1)">-</button>
          <span>${item.quantity}</span>
          <button class="btn btn-secondary btn-sm" onclick="updateCartQty(${item.productId}, 1)">+</button>
          <button class="btn btn-secondary btn-sm" onclick="removeFromCart(${item.productId})">✕</button>
        </div>
      </div>
    `;
    })
    .join('');

  totalEl.textContent = `$${total.toFixed(2)}`;
}

window.copyTrackingCode = async (code) => {
  try {
    await navigator.clipboard.writeText(code);
    showToast(`Código ${code} copiado`);
  } catch {
    showToast('No se pudo copiar automáticamente');
  }
};

window.goToTracking = (code) => {
  closeOrderModal();
  document.getElementById('track-code-input').value = code;
  window.switchTab('seguimiento');
  fetchTracking(code);
};

window.openOrderModal = (data) => {
  const modal = document.getElementById('order-modal');
  const body = document.getElementById('order-modal-body');
  body.innerHTML = `
    <div style="margin-bottom:0.5rem;"><span class="check-circle">✓</span></div>
    <h3 id="modal-title" style="margin:0 0 0.25rem;">¡Solicitud registrada!</h3>
    <p class="small muted" style="margin:0 0 0.75rem;">Guarda tu código para consultar el estado en cualquier momento.</p>
    <div><span class="tracking-code-pill">${data.trackingCode}</span></div>
    <div class="small" style="margin:0.5rem 0 1rem;">
      Estado: <span class="badge status-${data.status}">${data.status}</span> &nbsp;|&nbsp;
      Total: <strong>$${Number(data.totalAmount).toFixed(2)}</strong>
    </div>
    <div class="confirmation-actions" style="justify-content:center;">
      <button type="button" class="btn btn-secondary btn-sm" onclick="copyTrackingCode('${data.trackingCode}')">Copiar código</button>
      <button type="button" class="btn btn-primary btn-sm" onclick="goToTracking('${data.trackingCode}')">Ver seguimiento</button>
    </div>
  `;
  modal.classList.remove('hidden');
};

window.closeOrderModal = () => {
  document.getElementById('order-modal').classList.add('hidden');
};

// Submit Order
document.getElementById('order-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const resultBox = document.getElementById('order-result');
  resultBox.className = 'hidden';

  if (state.cart.length === 0) {
    resultBox.textContent = 'Agrega al menos un producto al carrito.';
    resultBox.className = 'alert error';
    return;
  }

  const payload = {
    customerName: document.getElementById('customer-name').value.trim(),
    customerContact: document.getElementById('customer-contact').value.trim(),
    notes: document.getElementById('order-notes').value.trim(),
    items: state.cart.map((i) => ({ productId: i.productId, quantity: i.quantity })),
  };

  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();

  if (!res.ok) {
    resultBox.textContent = data.error || 'Error al registrar el pedido';
    resultBox.className = 'alert error';
    return;
  }

  openOrderModal(data);
  state.cart = [];
  renderCart();
  e.target.reset();
  loadCatalog();
});

// Tracking
async function fetchTracking(code) {
  const box = document.getElementById('track-result');
  if (!code) return;

  const res = await fetch(`/api/orders/track/${encodeURIComponent(code)}`);
  const data = await res.json();

  if (!res.ok) {
    box.innerHTML = `<div class="alert error">${data.error || 'Pedido no encontrado'}</div>`;
    return;
  }

  box.innerHTML = `
    <div class="card">
      <div class="section-header">
        <strong class="tracking-code-pill">${data.trackingCode}</strong>
        <span class="badge status-${data.status}">${data.status}</span>
      </div>
      <p class="small muted">Cliente: ${data.customerName} (${data.customerContact})</p>
      ${data.notes ? `<p class="small">Notas: ${data.notes}</p>` : ''}
      <ul>
        ${data.items
          .map(
            (i) =>
              `<li>${i.quantity}x ${i.productNameSnapshot} — $${Number(i.subtotal).toFixed(2)}</li>`
          )
          .join('')}
      </ul>
      <div class="cart-total">
        <span>Total</span>
        <strong>$${Number(data.totalAmount).toFixed(2)}</strong>
      </div>
      ${
        data.ratingScore
          ? `<div class="alert success" style="margin-top:0.75rem;">
               <span class="rating-stars">${'★'.repeat(data.ratingScore)}${'☆'.repeat(5 - data.ratingScore)}</span>
               (${data.ratingScore}/5)
               ${data.ratingComment ? `<div class="small" style="margin-top:0.25rem;">"${data.ratingComment}"</div>` : ''}
             </div>`
          : ''
      }
    </div>
  `;
}

document.getElementById('track-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const code = document.getElementById('track-code-input').value.trim();
  fetchTracking(code);
});

// Admin Auth
function updateAdminView() {
  const loginBox = document.getElementById('admin-login-box');
  const dashboard = document.getElementById('admin-dashboard');
  if (state.isAdminAuth) {
    loginBox.classList.add('hidden');
    dashboard.classList.remove('hidden');
    loadAdminProducts();
    loadAdminOrders();
  } else {
    loginBox.classList.remove('hidden');
    dashboard.classList.add('hidden');
  }
}

document.getElementById('admin-login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const user = document.getElementById('admin-user').value.trim();
  const pin = document.getElementById('admin-pin').value.trim();
  const msg = document.getElementById('admin-login-msg');

  if (user === 'admin' && pin === 'trazza2026') {
    state.isAdminAuth = true;
    sessionStorage.setItem('trazza_admin', '1');
    msg.className = 'alert hidden';
    e.target.reset();
    updateAdminView();
    showToast('Sesión administrativa iniciada');
  } else {
    msg.textContent = 'Usuario o PIN incorrecto (usa admin / trazza2026).';
    msg.className = 'alert error';
  }
});

document.getElementById('admin-logout-btn').addEventListener('click', () => {
  state.isAdminAuth = false;
  sessionStorage.removeItem('trazza_admin');
  updateAdminView();
  showToast('Sesión cerrada');
});

// Admin: Products
async function loadAdminProducts() {
  const res = await fetch('/api/admin/products');
  const products = await res.json();
  state.adminProducts = products;
  renderAdminMetrics();
  const list = document.getElementById('admin-products-list');

  list.innerHTML = products
    .map(
      (p) => `
    <div class="admin-row">
      <div class="admin-prod-info">
        <img class="admin-thumb" src="${getProductImage(p)}" alt="${p.name}" onerror="this.src='images/default.svg'" />
        <div>
          <strong>${p.name}</strong> <span class="badge">${p.category}</span>
          <div class="small muted">${p.isActive ? 'Activo' : 'Inactivo'}</div>
        </div>
      </div>
      <div class="admin-row-actions">
        <label class="small">$ <input type="number" step="0.01" min="0" class="inline-input" id="price-${p.id}" value="${p.price}"></label>
        <label class="small">Stock <input type="number" step="1" min="0" class="inline-input" id="stock-${p.id}" value="${p.stock}"></label>
        <button class="btn btn-secondary btn-sm" onclick="saveProduct(${p.id}, ${p.isActive})">Guardar</button>
        <button class="btn btn-secondary btn-sm" onclick="toggleProduct(${p.id}, ${p.isActive ? 0 : 1})">
          ${p.isActive ? 'Desactivar' : 'Activar'}
        </button>
      </div>
    </div>
  `
    )
    .join('');
}

window.saveProduct = async (id, isActive) => {
  const price = Number(document.getElementById(`price-${id}`).value);
  const stock = Number(document.getElementById(`stock-${id}`).value);
  await fetch(`/api/admin/products/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ price, stock, isActive }),
  });
  showToast('Producto actualizado');
  loadAdminProducts();
  loadCatalog();
};

window.toggleProduct = async (id, nextActive) => {
  await fetch(`/api/admin/products/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isActive: nextActive }),
  });
  loadAdminProducts();
  loadCatalog();
};

document.getElementById('admin-product-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = document.getElementById('admin-prod-msg');
  const imageInput = document.getElementById('prod-image').value.trim();
  const payload = {
    name: document.getElementById('prod-name').value.trim(),
    description: document.getElementById('prod-desc').value.trim(),
    category: document.getElementById('prod-category').value,
    price: Number(document.getElementById('prod-price').value),
    stock: Number(document.getElementById('prod-stock').value),
  };

  const res = await fetch('/api/admin/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    msg.textContent = data.error || 'Error al crear producto';
    msg.className = 'alert error';
    return;
  }

  if (imageInput) {
    const custom = getCustomImages();
    custom[data.id] = imageInput;
    localStorage.setItem('trazza_custom_images', JSON.stringify(custom));
  }

  msg.textContent = `Producto "${data.name}" creado.`;
  msg.className = 'alert success';
  e.target.reset();
  loadAdminProducts();
  loadCatalog();
});

// Admin: Orders
async function loadAdminOrders() {
  const status = document.getElementById('admin-order-filter').value;
  const customerQuery = (document.getElementById('admin-order-customer')?.value || '').trim().toLowerCase();
  const url = status ? `/api/admin/orders?status=${encodeURIComponent(status)}` : '/api/admin/orders';
  const res = await fetch(url);
  let orders = await res.json();
  if (!status) {
    state.adminOrders = orders;
    renderAdminMetrics();
  }

  if (customerQuery) {
    orders = orders.filter(
      (o) =>
        o.customerName.toLowerCase().includes(customerQuery) ||
        o.customerContact.toLowerCase().includes(customerQuery)
    );
  }

  const summaryBox = document.getElementById('admin-customer-summary');
  if (customerQuery && orders.length > 0) {
    const totalSpent = orders.reduce((acc, o) => acc + Number(o.totalAmount), 0);
    summaryBox.innerHTML = `
      <strong>Historial de "${customerQuery}"</strong>: ${orders.length} pedido(s) |
      Total acumulado: <strong>$${totalSpent.toFixed(2)}</strong>
    `;
    summaryBox.classList.remove('hidden');
  } else {
    summaryBox.classList.add('hidden');
  }

  const list = document.getElementById('admin-orders-list');

  if (orders.length === 0) {
    list.innerHTML = '<p class="muted">No hay pedidos registrados.</p>';
    return;
  }

  list.innerHTML = orders
    .map((o) => {
      const nextStates = VALID_TRANSITIONS[o.status] || [];
      return `
      <div class="admin-row">
        <div>
          <strong class="tracking-code-pill">${o.trackingCode}</strong>
          <span class="badge status-${o.status}">${o.status}</span>
          <div class="small muted">${o.customerName} (${o.customerContact}) | Total: $${Number(o.totalAmount).toFixed(2)}</div>
          ${
            o.ratingScore
              ? `<div class="small"><span class="rating-stars">${'★'.repeat(o.ratingScore)}</span> (${o.ratingScore}/5) ${o.ratingComment ? `— "${o.ratingComment}"` : ''}</div>`
              : ''
          }
        </div>
        <div class="admin-row-actions">
          ${nextStates
            .map(
              (st) =>
                `<button class="btn btn-secondary btn-sm" onclick="changeOrderStatus(${o.id}, '${st}')">Pasar a ${st}</button>`
            )
            .join('')}
        </div>
      </div>
    `;
    })
    .join('');
}

window.changeOrderStatus = async (orderId, status) => {
  const res = await fetch(`/api/admin/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  const data = await res.json();
  if (data.emailStatus) {
    if (data.emailStatus.sent) {
      showToast(`Estado: ${status} | Correo enviado al cliente`);
    } else {
      showToast(`Estado: ${status} | Correo no enviado (${data.emailStatus.reason})`);
    }
  } else {
    showToast(`Pedido actualizado a ${status}`);
  }
  loadAdminOrders();
  loadAdminProducts();
  loadCatalog();
};

function renderAdminMetrics() {
  const box = document.getElementById('admin-metrics-grid');
  if (!box) return;
  const products = state.adminProducts || [];
  const orders = state.adminOrders || [];
  const totalStock = products.reduce((s, p) => s + Number(p.stock || 0), 0);
  const delivered = orders.filter((o) => o.status === 'ENTREGADO');
  const totalRevenue = orders
    .filter((o) => o.status !== 'CANCELADO')
    .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
  const rated = orders.filter((o) => Number(o.ratingScore) > 0);
  const avgRating = rated.length
    ? (rated.reduce((s, o) => s + Number(o.ratingScore), 0) / rated.length).toFixed(1)
    : '—';

  box.innerHTML = `
    <div class="metric-card"><small>Productos / Stock</small><strong>${products.length} / ${totalStock} u.</strong></div>
    <div class="metric-card"><small>Pedidos Totales</small><strong>${orders.length}</strong></div>
    <div class="metric-card"><small>Entregados</small><strong>${delivered.length}</strong></div>
    <div class="metric-card"><small>Monto Acumulado</small><strong>$${totalRevenue.toFixed(2)}</strong></div>
    <div class="metric-card"><small>Calificación Promedio</small><strong>${avgRating} ★ (${rated.length})</strong></div>
  `;

  // Stock alerts
  const alertBox = document.getElementById('admin-stock-alerts');
  if (alertBox) {
    const outOfStock = products.filter((p) => Number(p.stock) === 0);
    const lowStock = products.filter((p) => Number(p.stock) > 0 && Number(p.stock) <= 3);
    if (outOfStock.length > 0 || lowStock.length > 0) {
      const parts = [];
      if (outOfStock.length > 0) {
        parts.push(`<strong>Sin stock (${outOfStock.length}):</strong> ${outOfStock.map((p) => p.name).join(', ')}`);
      }
      if (lowStock.length > 0) {
        parts.push(`<strong>Stock bajo (${lowStock.length}):</strong> ${lowStock.map((p) => `${p.name} (${p.stock})`).join(', ')}`);
      }
      alertBox.innerHTML = parts.join(' &nbsp;|&nbsp; ');
      alertBox.className = 'stock-alert-banner';
    } else {
      alertBox.className = 'hidden';
    }
  }

  // Dynamic charts
  const chartsBox = document.getElementById('admin-charts-grid');
  if (chartsBox) {
    const statuses = ['PENDIENTE', 'CONFIRMADO', 'EN_PREPARACION', 'LISTO', 'ENTREGADO', 'CANCELADO'];
    const statusColors = {
      PENDIENTE: '#d97706',
      CONFIRMADO: '#0284c7',
      EN_PREPARACION: '#7e22ce',
      LISTO: '#16a34a',
      ENTREGADO: '#475569',
      CANCELADO: '#dc2626',
    };
    const maxOrders = Math.max(1, ...statuses.map((s) => orders.filter((o) => o.status === s).length));
    const statusBars = statuses
      .map((s) => {
        const count = orders.filter((o) => o.status === s).length;
        const pct = Math.round((count / maxOrders) * 100);
        return `
          <div class="chart-bar-row">
            <div class="chart-bar-label"><span>${s}</span><strong>${count}</strong></div>
            <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${pct}%;background:${statusColors[s]};"></div></div>
          </div>
        `;
      })
      .join('');

    const categories = ['Café', 'Bebidas', 'Repostería', 'Tazas'];
    const catTotals = categories.map((c) => ({
      name: c,
      stock: products.filter((p) => p.category === c).reduce((acc, p) => acc + Number(p.stock || 0), 0),
    }));
    const maxCat = Math.max(1, ...catTotals.map((c) => c.stock));
    const catBars = catTotals
      .map((c) => {
        const pct = Math.round((c.stock / maxCat) * 100);
        return `
          <div class="chart-bar-row">
            <div class="chart-bar-label"><span>${c.name}</span><strong>${c.stock} u.</strong></div>
            <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${pct}%;"></div></div>
          </div>
        `;
      })
      .join('');

    chartsBox.innerHTML = `
      <div class="card"><h3 style="margin:0 0 0.75rem;">Pedidos por Estado</h3>${statusBars}</div>
      <div class="card"><h3 style="margin:0 0 0.75rem;">Stock por Categoría</h3>${catBars}</div>
    `;
  }
}

window.closeRateModal = () => {
  document.getElementById('rate-modal').classList.add('hidden');
  window.history.replaceState({}, '', window.location.pathname);
};

async function checkRateTokenFromUrl() {
  const token = new URLSearchParams(window.location.search).get('rate');
  if (!token) return;
  const modal = document.getElementById('rate-modal');
  const body = document.getElementById('rate-modal-body');
  const res = await fetch(`/api/orders/rate/${encodeURIComponent(token)}`);
  const order = await res.json();
  if (!res.ok) {
    body.innerHTML = `<div class="alert error">${order.error || 'Enlace inválido'}</div>`;
    modal.classList.remove('hidden');
    return;
  }
  if (order.ratedAt) {
    body.innerHTML = `<h3>Pedido ${order.trackingCode}</h3><p class="muted">Ya calificaste este pedido con ${order.ratingScore} ★. ¡Gracias!</p>`;
    modal.classList.remove('hidden');
    return;
  }
  body.innerHTML = `
    <h3 style="margin:0 0 0.25rem;">Califica tu pedido</h3>
    <p class="small muted">Código: <strong>${order.trackingCode}</strong></p>
    <form id="rate-submit-form" class="admin-form" style="text-align:left;">
      <label class="small">Calificación (1 a 5 estrellas)</label>
      <select id="rate-score" required>
        <option value="5">★★★★★ (5 - Excelente)</option>
        <option value="4">★★★★☆ (4 - Muy bueno)</option>
        <option value="3">★★★☆☆ (3 - Bueno)</option>
        <option value="2">★★☆☆☆ (2 - Regular)</option>
        <option value="1">★☆☆☆☆ (1 - Mejorar)</option>
      </select>
      <textarea id="rate-comment" rows="2" placeholder="Comentario opcional..."></textarea>
      <button type="submit" class="btn btn-primary">Enviar Calificación</button>
    </form>
  `;
  modal.classList.remove('hidden');
  document.getElementById('rate-submit-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const score = Number(document.getElementById('rate-score').value);
    const comment = document.getElementById('rate-comment').value.trim();
    const r = await fetch(`/api/orders/rate/${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ score, comment }),
    });
    if (r.ok) {
      body.innerHTML = `<div class="check-circle">✓</div><h3>¡Gracias por tu calificación!</h3><p class="small muted">Tu opinión nos ayuda a mejorar.</p>`;
    }
  });
}

// Event listeners
document.getElementById('filter-search').addEventListener('input', loadCatalog);
document.getElementById('filter-category').addEventListener('change', loadCatalog);
document.getElementById('filter-instock').addEventListener('change', loadCatalog);
document.getElementById('refresh-admin-btn').addEventListener('click', () => {
  loadAdminProducts();
  loadAdminOrders();
});
document.getElementById('admin-order-filter').addEventListener('change', loadAdminOrders);
document.getElementById('admin-order-customer').addEventListener('input', loadAdminOrders);

// Initial load
loadCatalog();
checkRateTokenFromUrl();
