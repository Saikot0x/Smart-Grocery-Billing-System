/* ============================================================
   products.js — products.html (Realtime Database)
   ============================================================ */

let editingProductId = null;
let editingProductImageUrl = "";
let categoryCache = [];

function initProducts() {
  loadCategoryOptions();
  loadProducts();

  document.getElementById("addProductBtn").addEventListener("click", () => {
    editingProductId = null;
    editingProductImageUrl = "";
    document.getElementById("productForm").reset();
    setImagePreview("");
    document.getElementById("productModalTitle").textContent = "Add Product";
    openModal("productModal");
  });

  document.getElementById("productForm").addEventListener("submit", saveProduct);
  document.getElementById("productImageInput").addEventListener("change", onImageSelected);
  document.getElementById("removeImageBtn").addEventListener("click", () => {
    editingProductImageUrl = "";
    document.getElementById("productImageInput").value = "";
    setImagePreview("");
  });

  wireTableSearch("productSearch", "#productTableBody tr", (row, q) =>
    row.dataset.name.toLowerCase().includes(q)
  );
}

// ---------- Image handling ----------
// No Firebase Storage (avoids requiring a billing account) — instead the
// image is resized client-side and saved as a small base64 string directly
// on the product record in Realtime Database.
function fileToResizedBase64(file, maxSize = 320, quality = 0.72) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please select an image file"));
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > height) {
          if (width > maxSize) { height = Math.round(height * (maxSize / width)); width = maxSize; }
        } else {
          if (height > maxSize) { width = Math.round(width * (maxSize / height)); height = maxSize; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => reject(new Error("Could not read that image"));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error("Could not read that file"));
    reader.readAsDataURL(file);
  });
}

function onImageSelected(e) {
  const file = e.target.files[0];
  if (!file) return;
  fileToResizedBase64(file)
    .then((dataUrl) => {
      editingProductImageUrl = dataUrl;
      setImagePreview(dataUrl);
    })
    .catch((err) => toast(err.message, "error"));
}

function setImagePreview(url) {
  const preview = document.getElementById("productImagePreview");
  if (url) {
    preview.style.backgroundImage = `url('${url}')`;
    preview.classList.add("has-image");
    preview.textContent = "";
  } else {
    preview.style.backgroundImage = "";
    preview.classList.remove("has-image");
    preview.textContent = "No image";
  }
}

function productThumb(p) {
  return p.imageUrl
    ? `<div class="thumb" style="background-image:url('${p.imageUrl}')"></div>`
    : `<div class="thumb thumb-empty">📦</div>`;
}

// ---------- Categories dropdown ----------
function loadCategoryOptions() {
  REF.categories.orderByChild("name").on("value", (snap) => {
    categoryCache = [];
    const select = document.getElementById("productCategory");
    select.innerHTML = '<option value="">-- Select --</option>';
    snap.forEach((child) => {
      const c = child.val();
      categoryCache.push({ id: child.key, name: c.name });
      select.appendChild(el(`<option value="${child.key}">${escapeHtml(c.name)}</option>`));
    });
  });
}

// ---------- Product list ----------
function loadProducts() {
  const tbody = document.getElementById("productTableBody");
  REF.products.orderByChild("name").on("value", (snap) => {
    if (!snap.exists()) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="icon">📦</div>No products yet. Click "Add Product" to create one.</div></td></tr>`;
      return;
    }
    tbody.innerHTML = "";
    snap.forEach((child) => {
      const p = child.val();
      const id = child.key;
      const stockBadge =
        p.stock <= 0 ? `<span class="badge badge-out">Out of stock</span>` :
        p.stock <= (p.lowStockAt || 5) ? `<span class="badge badge-low">Low (${p.stock})</span>` :
        `<span class="badge badge-ok">${p.stock} ${escapeHtml(p.unit || "pcs")}</span>`;

      const tr = el(`
        <tr data-name="${escapeHtml(p.name)}">
          <td>${productThumb(p)}</td>
          <td><strong>${escapeHtml(p.name)}</strong></td>
          <td class="text-muted">${escapeHtml(p.categoryName || "-")}</td>
          <td class="mono">${money(p.price)}</td>
          <td>${stockBadge}</td>
          <td class="text-muted">${escapeHtml(p.unit || "pcs")}</td>
          <td>
            <div class="flex gap-8">
              <button class="btn btn-ghost btn-sm" onclick="editProduct('${id}')">Edit</button>
              <button class="btn btn-danger btn-sm" onclick="deleteProduct('${id}','${escapeHtml(p.name)}')">Delete</button>
            </div>
          </td>
        </tr>
      `);
      tbody.appendChild(tr);
    });
  });
}

function editProduct(id) {
  REF.products.child(id).once("value").then((snap) => {
    const p = snap.val();
    editingProductId = id;
    editingProductImageUrl = p.imageUrl || "";
    document.getElementById("productModalTitle").textContent = "Edit Product";
    document.getElementById("productName").value = p.name;
    document.getElementById("productCategory").value = p.categoryId || "";
    document.getElementById("productPrice").value = p.price;
    document.getElementById("productStock").value = p.stock;
    document.getElementById("productUnit").value = p.unit || "pcs";
    document.getElementById("productLowStock").value = p.lowStockAt || 5;
    document.getElementById("productImageInput").value = "";
    setImagePreview(editingProductImageUrl);
    openModal("productModal");
  });
}

function saveProduct(e) {
  e.preventDefault();
  const name = document.getElementById("productName").value.trim();
  const categoryId = document.getElementById("productCategory").value;
  const price = parseFloat(document.getElementById("productPrice").value);
  const stock = parseInt(document.getElementById("productStock").value, 10);
  const unit = document.getElementById("productUnit").value.trim() || "pcs";
  const lowStockAt = parseInt(document.getElementById("productLowStock").value, 10) || 5;

  if (!name || isNaN(price) || isNaN(stock)) {
    toast("Please fill in all fields correctly", "error");
    return;
  }

  const cat = categoryCache.find((c) => c.id === categoryId);
  const payload = {
    name, categoryId, categoryName: cat ? cat.name : "", price, stock, unit, lowStockAt,
    imageUrl: editingProductImageUrl || ""
  };

  if (editingProductId) {
    REF.products.child(editingProductId).update(payload)
      .then(() => {
        toast("Product updated");
        closeModal("productModal");
      })
      .catch((err) => toast(err.message, "error"));
  } else {
    payload.createdAt = firebase.database.ServerValue.TIMESTAMP;
    REF.products.push(payload)
      .then(() => {
        toast("Product added");
        closeModal("productModal");
      })
      .catch((err) => toast(err.message, "error"));
  }
}

function deleteProduct(id, name) {
  if (!confirm(`Delete product "${name}"?`)) return;
  REF.products.child(id).remove()
    .then(() => toast("Product deleted"))
    .catch((err) => toast(err.message, "error"));
}
