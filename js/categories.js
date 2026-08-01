/* ============================================================
   categories.js — categories.html (Realtime Database)
   ============================================================ */

let editingCategoryId = null;

function initCategories() {
  loadCategories();

  document.getElementById("addCategoryBtn").addEventListener("click", () => {
    editingCategoryId = null;
    document.getElementById("categoryForm").reset();
    document.getElementById("categoryModalTitle").textContent = "Add Category";
    openModal("categoryModal");
  });

  document.getElementById("categoryForm").addEventListener("submit", saveCategory);

  wireTableSearch("categorySearch", "#categoryTableBody tr", (row, q) =>
    row.dataset.name.toLowerCase().includes(q)
  );
}

function loadCategories() {
  const tbody = document.getElementById("categoryTableBody");
  REF.categories.orderByChild("name").on("value", (snap) => {
    if (!snap.exists()) {
      tbody.innerHTML = `<tr><td colspan="3"><div class="empty-state"><div class="icon">📁</div>No categories yet. Click "Add Category" to create one.</div></td></tr>`;
      return;
    }
    tbody.innerHTML = "";
    snap.forEach((child) => {
      const c = child.val();
      const id = child.key;
      const tr = el(`
        <tr data-name="${escapeHtml(c.name)}">
          <td>${escapeHtml(c.name)}</td>
          <td class="text-muted">${c.createdAt ? formatDate(new Date(c.createdAt)) : "-"}</td>
          <td>
            <div class="flex gap-8">
              <button class="btn btn-ghost btn-sm" onclick="editCategory('${id}')">Edit</button>
              <button class="btn btn-danger btn-sm" onclick="deleteCategory('${id}','${escapeHtml(c.name)}')">Delete</button>
            </div>
          </td>
        </tr>
      `);
      tbody.appendChild(tr);
    });
  });
}

function editCategory(id) {
  REF.categories.child(id).once("value").then((snap) => {
    const c = snap.val();
    editingCategoryId = id;
    document.getElementById("categoryModalTitle").textContent = "Edit Category";
    document.getElementById("categoryName").value = c.name;
    openModal("categoryModal");
  });
}

function saveCategory(e) {
  e.preventDefault();
  const name = document.getElementById("categoryName").value.trim();
  if (!name) return;

  if (editingCategoryId) {
    REF.categories.child(editingCategoryId).update({ name })
      .then(() => {
        toast("Category updated");
        closeModal("categoryModal");
      })
      .catch((err) => toast(err.message, "error"));
  } else {
    REF.categories.push({ name, createdAt: firebase.database.ServerValue.TIMESTAMP })
      .then(() => {
        toast("Category added");
        closeModal("categoryModal");
      })
      .catch((err) => toast(err.message, "error"));
  }
}

function deleteCategory(id, name) {
  if (!confirm(`Delete category "${name}"?`)) return;
  REF.categories.child(id).remove()
    .then(() => toast("Category deleted"))
    .catch((err) => toast(err.message, "error"));
}
