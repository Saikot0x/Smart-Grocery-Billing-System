/* ============================================================
   dashboard.js — dashboard.html (Realtime Database)
   ============================================================ */

function initDashboard() {
  loadStats();
  loadRecentBills();
  loadWeeklyChart();
  loadTopProducts();
}

function loadStats() {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const startTs = startOfDay.getTime();

  REF.bills.orderByChild("createdAt").limitToLast(300).once("value").then((snap) => {
    let todaySales = 0;
    snap.forEach((child) => {
      const b = child.val();
      if (b.createdAt && b.createdAt >= startTs) todaySales += b.total || 0;
    });
    document.getElementById("statTodaySales").textContent = money(todaySales);
  });

  REF.products.once("value").then((snap) => {
    let count = 0, low = 0;
    snap.forEach((child) => {
      const p = child.val();
      count++;
      if (p.stock <= (p.lowStockAt || 5)) low++;
    });
    document.getElementById("statTotalProducts").textContent = count;
    document.getElementById("statLowStock").textContent = low;
  });

  REF.customers.once("value").then((snap) => {
    let count = 0;
    snap.forEach(() => { count++; });
    document.getElementById("statTotalCustomers").textContent = count;
  });
}

function loadRecentBills() {
  const wrap = document.getElementById("recentActivity");
  REF.bills.orderByChild("createdAt").limitToLast(6).on("value", (snap) => {
    if (!snap.exists()) {
      wrap.innerHTML = `<div class="empty-state"><div class="icon">🧾</div>No sales yet</div>`;
      return;
    }
    const bills = [];
    snap.forEach((child) => { bills.push(child.val()); });
    bills.reverse(); // most recent first

    wrap.innerHTML = "";
    bills.forEach((b) => {
      wrap.appendChild(el(`
        <div class="activity-item">
          <div class="activity-dot"></div>
          <div>
            <div>${escapeHtml(b.customerName || "Walk-in")} <span class="text-dim">— ${escapeHtml(b.billNo)}</span></div>
            <div class="text-dim" style="font-size:11px">${b.createdAt ? formatDateTime(new Date(b.createdAt)) : ""}</div>
          </div>
          <div class="amount">${money(b.total)}</div>
        </div>
      `));
    });
  });
}

function loadWeeklyChart() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    days.push(d);
  }
  const weekStartTs = days[0].getTime();

  REF.bills.orderByChild("createdAt").startAt(weekStartTs).once("value").then((snap) => {
    const totals = days.map(() => 0);
    snap.forEach((child) => {
      const b = child.val();
      if (!b.createdAt) return;
      const dayIdx = days.findIndex((day) => {
        const next = new Date(day);
        next.setDate(next.getDate() + 1);
        return b.createdAt >= day.getTime() && b.createdAt < next.getTime();
      });
      if (dayIdx >= 0) totals[dayIdx] += b.total || 0;
    });

    const max = Math.max(...totals, 1);
    const chart = document.getElementById("barChart");
    chart.innerHTML = "";
    days.forEach((day, idx) => {
      const heightPct = Math.max((totals[idx] / max) * 100, 2);
      chart.appendChild(el(`
        <div class="bar-col">
          <div class="bar-fill" style="height:${heightPct}%" title="${money(totals[idx])}"></div>
          <div class="bar-label">${day.toLocaleDateString("en-GB", { weekday: "short" })}</div>
        </div>
      `));
    });
  });
}

function loadTopProducts() {
  const wrap = document.getElementById("topProductsWrap");
  REF.bills.orderByChild("createdAt").limitToLast(300).once("value").then((snap) => {
    const totals = {};
    snap.forEach((child) => {
      const b = child.val();
      (b.items || []).forEach((i) => {
        totals[i.name] = (totals[i.name] || 0) + i.qty;
      });
    });
    const top = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (top.length === 0) {
      wrap.innerHTML = `<div class="empty-state text-dim">No data yet</div>`;
      return;
    }
    wrap.innerHTML = "";
    top.forEach(([name, qty], idx) => {
      wrap.appendChild(el(`
        <div class="top-product-row">
          <div class="rank">${idx + 1}</div>
          <div>${escapeHtml(name)}</div>
          <div class="qty">${qty} sold</div>
        </div>
      `));
    });
  });
}
