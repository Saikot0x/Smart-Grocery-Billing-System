/* ============================================================
   billing.js — billing.html (POS-style bill creation, Realtime DB)
   ============================================================ */

let productCache = [];
let cart = []; // { productId, name, price, qty, stock }

function initBilling() {
  loadCustomersDropdown();
  loadProductPicker();

  document.getElementById("productPickSearch").addEventListener("input", renderProductPicker);
  document.getElementById("checkoutBtn").addEventListener("click", checkout);
  document.getElementById("discountInput").addEventListener("input", renderCart);
  document.getElementById("vatInput").addEventListener("input", renderCart);

  document.getElementById("newCustomerBtn").addEventListener("click", () => {
    document.getElementById("quickCustomerForm").reset();
    openModal("quickCustomerModal");
  });
  document.getElementById("quickCustomerForm").addEventListener("submit", saveQuickCustomer);
}

let lastAddedCustomerId = null;

function loadCustomersDropdown() {
  const select = document.getElementById("billCustomer");
  REF.customers.orderByChild("name").on("value", (snap) => {
    const previousValue = select.value;
    select.innerHTML = '<option value="">Walk-in Customer</option>';
    snap.forEach((child) => {
      const c = child.val();
      select.appendChild(el(`<option value="${child.key}" data-name="${escapeHtml(c.name)}">${escapeHtml(c.name)} ${c.phone ? "(" + escapeHtml(c.phone) + ")" : ""}</option>`));
    });
    // Keep whichever customer was selected (or auto-select one just added)
    const toSelect = lastAddedCustomerId || previousValue;
    if (toSelect && select.querySelector(`option[value="${toSelect}"]`)) {
      select.value = toSelect;
    }
    lastAddedCustomerId = null;
  });
}

function saveQuickCustomer(e) {
  e.preventDefault();
  const name = document.getElementById("quickCustomerName").value.trim();
  const phone = document.getElementById("quickCustomerPhone").value.trim();
  if (!name) return;

  REF.customers.push({ name, phone, address: "", createdAt: firebase.database.ServerValue.TIMESTAMP })
    .then((ref) => {
      lastAddedCustomerId = ref.key;
      toast("Customer added");
      closeModal("quickCustomerModal");
    })
    .catch((err) => toast(err.message, "error"));
}

function loadProductPicker() {
  REF.products.orderByChild("name").on("value", (snap) => {
    productCache = [];
    snap.forEach((child) => { productCache.push({ id: child.key, ...child.val() }); });
    renderProductPicker();
  });
}

const RECENT_PICKER_LIMIT = 4;

function renderProductPicker() {
  const q = (document.getElementById("productPickSearch").value || "").trim().toLowerCase();
  const grid = document.getElementById("productPickGrid");
  const hint = document.getElementById("productPickHint");

  let list;
  let showingRecentOnly = false;

  if (q) {
    list = productCache.filter((p) => (p.name || "").toLowerCase().includes(q));
  } else {
    list = [...productCache].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    showingRecentOnly = list.length > RECENT_PICKER_LIMIT;
    list = list.slice(0, RECENT_PICKER_LIMIT);
  }

  if (hint) {
    hint.style.display = showingRecentOnly ? "block" : "none";
  }

  if (list.length === 0) {
    grid.innerHTML = `<div class="empty-state"><div class="icon">🔍</div>No products found</div>`;
    return;
  }

  grid.innerHTML = "";
  list.forEach((p) => {
    try {
      const disabled = p.stock <= 0;
      const thumb = p.imageUrl
        ? `<div class="pick-thumb" style="background-image:url('${p.imageUrl}')"></div>`
        : `<div class="pick-thumb">📦</div>`;
      const card = el(`
        <div class="pick-card" style="${disabled ? "opacity:.4;cursor:not-allowed;" : ""}">
          ${thumb}
          <div class="name">${escapeHtml(p.name)}</div>
          <div class="price">${money(p.price)}</div>
          <div class="stock">Stock: ${p.stock} ${escapeHtml(p.unit || "")}</div>
        </div>
      `);
      if (!disabled) card.addEventListener("click", () => addToCart(p));
      grid.appendChild(card);
    } catch (err) {
      console.error("Skipped a product card due to bad data:", p, err);
    }
  });
}

function addToCart(p) {
  const existing = cart.find((c) => c.productId === p.id);
  if (existing) {
    if (existing.qty + 1 > p.stock) {
      toast("Not enough stock available", "error");
      return;
    }
    existing.qty += 1;
  } else {
    cart.push({ productId: p.id, name: p.name, price: p.price, qty: 1, stock: p.stock });
  }
  renderCart();
}

function renderCart() {
  const wrap = document.getElementById("cartItems");
  if (cart.length === 0) {
    wrap.innerHTML = `<div class="empty-state"><div class="icon">🛒</div>Cart is empty</div>`;
  } else {
    wrap.innerHTML = "";
    cart.forEach((item, idx) => {
      const row = el(`
        <div class="cart-row">
          <div class="cname">${escapeHtml(item.name)}</div>
          <input type="number" min="1" max="${item.stock}" class="cqty" value="${item.qty}" data-idx="${idx}">
          <div class="cprice">${money(item.price * item.qty)}</div>
          <button class="cremove" data-idx="${idx}" title="Remove">✕</button>
        </div>
      `);
      row.querySelector(".cqty").addEventListener("change", (e) => {
        let val = parseInt(e.target.value, 10) || 1;
        if (val > item.stock) { val = item.stock; toast("Reached available stock limit", "error"); }
        if (val < 1) val = 1;
        item.qty = val;
        renderCart();
      });
      row.querySelector(".cremove").addEventListener("click", () => {
        cart.splice(idx, 1);
        renderCart();
      });
      wrap.appendChild(row);
    });
  }

  const totals = calcBillTotals();

  document.getElementById("subtotalVal").textContent = money(totals.subtotal);
  document.getElementById("discountVal").textContent = "-" + money(totals.discount);
  document.getElementById("vatVal").textContent = money(totals.vatAmount);
  document.getElementById("totalVal").textContent = money(totals.total);
  document.getElementById("checkoutBtn").disabled = cart.length === 0;
}

function calcBillTotals() {
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const discount = parseFloat(document.getElementById("discountInput").value) || 0;
  const vatRate = parseFloat(document.getElementById("vatInput").value) || 0;
  const afterDiscount = Math.max(subtotal - discount, 0);
  const vatAmount = afterDiscount * (vatRate / 100);
  const total = afterDiscount + vatAmount;
  return { subtotal, discount, vatRate, vatAmount, total };
}

function checkout() {
  if (cart.length === 0) return;

  const customerSelect = document.getElementById("billCustomer");
  const customerId = customerSelect.value || null;
  const customerName = customerId
    ? customerSelect.options[customerSelect.selectedIndex].dataset.name
    : "Walk-in Customer";

  const { subtotal, discount, vatRate, vatAmount, total } = calcBillTotals();

  const checkoutBtn = document.getElementById("checkoutBtn");
  checkoutBtn.disabled = true;
  checkoutBtn.innerHTML = '<span class="spinner"></span> Saving...';

  const cartSnapshot = [...cart];

  // Re-read current stock for every item right before saving, to catch
  // changes made by another device since the picker last loaded.
  Promise.all(cartSnapshot.map((i) => REF.products.child(i.productId).child("stock").once("value")))
    .then((snaps) => {
      snaps.forEach((snap, idx) => {
        const currentStock = snap.val();
        if (currentStock == null || currentStock < cartSnapshot[idx].qty) {
          throw new Error(`${cartSnapshot[idx].name} — not enough stock`);
        }
      });

      const billNo = "INV-" + Date.now().toString().slice(-8);
      const newBillKey = REF.bills.push().key;
      const billItems = cartSnapshot.map((i) => ({ productId: i.productId, name: i.name, price: i.price, qty: i.qty, total: i.price * i.qty }));

      // Atomic multi-path update: writes the new bill AND decrements every
      // product's stock in a single request.
      const updates = {};
      updates["bills/" + newBillKey] = {
        billNo,
        customerId,
        customerName,
        items: billItems,
        subtotal,
        discount,
        vatRate,
        vatAmount,
        total,
        createdAt: firebase.database.ServerValue.TIMESTAMP,
        createdBy: auth.currentUser ? auth.currentUser.email : "unknown"
      };
      cartSnapshot.forEach((item, idx) => {
        updates["products/" + item.productId + "/stock"] = snaps[idx].val() - item.qty;
      });

      return db.ref().update(updates).then(() => ({ billNo, items: billItems, subtotal, discount, vatRate, vatAmount, total, customerName }));
    })
    .then((bill) => {
      toast(`Bill saved: ${bill.billNo}`);
      showInvoice(bill);
      cart = [];
      document.getElementById("discountInput").value = 0;
      document.getElementById("vatInput").value = 0;
      renderCart();
    })
    .catch((err) => {
      toast(err.message, "error");
    })
    .finally(() => {
      checkoutBtn.disabled = false;
      checkoutBtn.textContent = "Checkout";
    });
}

function showInvoice(bill) {
  const area = document.getElementById("printArea");
  const rows = bill.items.map((i) => `
    <tr>
      <td>${escapeHtml(i.name)}</td>
      <td style="text-align:center">${i.qty}</td>
      <td style="text-align:right">${money(i.price)}</td>
      <td style="text-align:right">${money(i.total)}</td>
    </tr>
  `).join("");

  area.innerHTML = `
    <div class="invoice-sheet">
      <div class="inv-head">
        <div class="inv-logo">SG</div>
        <div class="shop">SMART GROCERY</div>
        <div class="text-dim">Sales Receipt</div>
      </div>
      <div class="inv-meta">
        <span>${bill.billNo}</span>
        <span>${formatDateTime(new Date())}</span>
      </div>
      <div class="text-dim">Customer: ${escapeHtml(bill.customerName)}</div>
      <hr>
      <table>
        <thead>
          <tr>
            <th style="text-align:left">Item</th>
            <th style="text-align:center">Qty</th>
            <th style="text-align:right">Price</th>
            <th style="text-align:right">Total</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <hr>
      <div class="inv-meta"><span>Subtotal</span><span>${money(bill.subtotal)}</span></div>
      <div class="inv-meta"><span>Discount</span><span>-${money(bill.discount)}</span></div>
      <div class="inv-meta"><span>VAT (${bill.vatRate || 0}%)</span><span>${money(bill.vatAmount || 0)}</span></div>
      <div class="inv-total"><span>TOTAL</span><span>${money(bill.total)}</span></div>
      <div class="inv-foot">Thank you for shopping with us!</div>
    </div>
  `;
  openModal("invoiceModal");
}

function resetBillingScreen() {
  closeModal("invoiceModal");
}

function printInvoice() {
  window.print();
}
