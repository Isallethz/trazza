const state = {
  products: [],
  cart: [], // { productId, name, price, stock, quantity }
};

const VALID_TRANSITIONS = {
  PENDIENTE: ['CONFIRMADO', 'CANCELADO'],
  CONFIRMADO: ['EN_PREPARACION', 'CANCELADO'],
  EN_PREPARACION: ['LISTO', 'CANCELADO'],
  LISTO: ['ENTREGADO'],
  ENTREGADO: [],
  CANCELADO: [],
};

// Tabs
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    if (btn.dataset.tab === 'admin') {
      loadAdminProducts();
      loadAdminOrders();
    }
  });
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
}

function renderCatalog() {
  const grid = document.getElementById('catalog-grid');
  if (state.products.length === 0) {
    grid.innerHTML = '<p class="muted">No se encontraron productos con esos filtros.</p>';
    return;
  }

  grid.innerHTML = state.products
    .map(
      (p) => `
    <article class="card product-card">
      <div>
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
          ${p.stock < 1 ? 'disabled' : ''}
          onclick="addToCart(${p.id})"
        >
          ${p.stock < 1 ? 'Agotado' : 'Agregar al carrito'}
        </button>
      </div>
    </article>
  `
    )
    .join('');
}

// Cart
window.addToCart = (productId) => {
  const product = state.products.find((p) => p.id === productId);
  if (!product || product.stock < 1) return;

  const existing = state.cart.find((item) => item.productId === productId);
  if (existing) {
    if (existing.quantity < product.stock) {
      existing.quantity += 1;
    }
  } else {
    state.cart.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      stock: product.stock,
      quantity: 1,
    });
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

// Submit Order
document.getElementById('order-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const resultBox = document.getElementById('order-result');
  resultBox.className = 'alert hidden';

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

  resultBox.innerHTML = `
    <strong>¡Pedido registrado!</strong><br/>
    Código de seguimiento: <code>${data.trackingCode}</code><br/>
    Estado: <strong>${data.status}</strong> | Total: <strong>$${Number(data.totalAmount).toFixed(2)}</strong>
  `;
  resultBox.className = 'alert success';
  state.cart = [];
  renderCart();
  e.target.reset();
  loadCatalog();
});

// Tracking
document.getElementById('track-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const code = document.getElementById('track-code-input').value.trim();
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
        <strong>${data.trackingCode}</strong>
        <span class="badge">${data.status}</span>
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
    </div>
  `;
});

// Admin: Products
async function loadAdminProducts() {
  const res = await fetch('/api/admin/products');
  const products = await res.json();
  const list = document.getElementById('admin-products-list');

  list.innerHTML = products
    .map(
      (p) => `
    <div class="admin-row">
      <div>
        <strong>${p.name}</strong> <span class="badge">${p.category}</span>
        <div class="small muted">${p.isActive ? 'Activo' : 'Inactivo'}</div>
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

  msg.textContent = `Producto "${data.name}" creado.`;
  msg.className = 'alert success';
  e.target.reset();
  loadAdminProducts();
  loadCatalog();
});

// Admin: Orders
async function loadAdminOrders() {
  const status = document.getElementById('admin-order-filter').value;
  const url = status ? `/api/admin/orders?status=${encodeURIComponent(status)}` : '/api/admin/orders';
  const res = await fetch(url);
  const orders = await res.json();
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
          <strong>${o.trackingCode}</strong> — <span class="badge">${o.status}</span>
          <div class="small muted">${o.customerName} (${o.customerContact}) | Total: $${Number(o.totalAmount).toFixed(2)}</div>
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
  await fetch(`/api/admin/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  loadAdminOrders();
  loadAdminProducts();
  loadCatalog();
};

// Event listeners for filters & refresh
document.getElementById('filter-search').addEventListener('input', loadCatalog);
document.getElementById('filter-category').addEventListener('change', loadCatalog);
document.getElementById('filter-instock').addEventListener('change', loadCatalog);
document.getElementById('refresh-admin-btn').addEventListener('click', () => {
  loadAdminProducts();
  loadAdminOrders();
});
document.getElementById('admin-order-filter').addEventListener('change', loadAdminOrders);

// Initial load
loadCatalog();
