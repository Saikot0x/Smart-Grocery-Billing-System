/* ============================================================
   customers.js — customers.html (Realtime Database)
   ============================================================ */

let editingCustomerId = null;

function initCustomers() {
  loadCustomers();

  document.getElementById("addCustomerBtn").addEventListener("click", () => {
    editingCustomerId = null;
    document.getElementById("customerForm").reset();
    document.getElementById("customerModalTitle").textContent = "Add Customer";
    openModal("customerModal");
  });

  document.getElementById("customerForm").addEventListener("submit", saveCustomer);

  wireTableSearch("customerSearch", "#customerTableBody tr", (row, q) =>
    row.dataset.name.toLowerCase().includes(q) || row.dataset.phone.includes(q)
  );
}

function loadCustomers() {
  const tbody = document.getElementById("customerTableBody");
  REF.customers.orderByChild("name").on("value", (snap) => {
    if (!snap.exists()) {
      tbody.innerHTML = `<tr><td colspan="4"><div class="empty-state"><div class="icon">👤</div>No customers yet. Click "Add Customer" to create one.</div></td></tr>`;
      return;
    }
    tbody.innerHTML = "";
    snap.forEach((child) => {
      const c = child.val();
      const id = child.key;
      const tr = el(`
        <tr data-name="${escapeHtml(c.name)}" data-phone="${escapeHtml(c.phone || "")}">
          <td><strong>${escapeHtml(c.name)}</strong></td>
          <td class="mono">${escapeHtml(c.phone || "-")}</td>
          <td class="text-muted">${escapeHtml(c.address || "-")}</td>
          <td>
            <div class="flex gap-8">
              <button class="btn btn-ghost btn-sm" onclick="editCustomer('${id}')">Edit</button>
              <button class="btn btn-danger btn-sm" onclick="deleteCustomer('${id}','${escapeHtml(c.name)}')">Delete</button>
            </div>
          </td>
        </tr>
      `);
      tbody.appendChild(tr);
    });
  });
}

function editCustomer(id) {
  REF.customers.child(id).once("value").then((snap) => {
    const c = snap.val();
    editingCustomerId = id;
    document.getElementById("customerModalTitle").textContent = "Edit Customer";
    document.getElementById("customerName").value = c.name;
    document.getElementById("customerPhone").value = c.phone || "";
    document.getElementById("customerAddress").value = c.address || "";
    openModal("customerModal");
  });
}

function saveCustomer(e) {
  e.preventDefault();
  const name = document.getElementById("customerName").value.trim();
  const phone = document.getElementById("customerPhone").value.trim();
  const address = document.getElementById("customerAddress").value.trim();
  if (!name) return;

  if (editingCustomerId) {
    REF.customers.child(editingCustomerId).update({ name, phone, address })
      .then(() => {
        toast("Customer updated");
        closeModal("customerModal");
      })
      .catch((err) => toast(err.message, "error"));
  } else {
    REF.customers.push({ name, phone, address, createdAt: firebase.database.ServerValue.TIMESTAMP })
      .then(() => {
        toast("Customer added");
        closeModal("customerModal");
      })
      .catch((err) => toast(err.message, "error"));
  }
}

function deleteCustomer(id, name) {
  if (!confirm(`Delete customer "${name}"?`)) return;
  REF.customers.child(id).remove()
    .then(() => toast("Customer deleted"))
    .catch((err) => toast(err.message, "error"));
}
