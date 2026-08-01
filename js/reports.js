/* ============================================================
   reports.js — reports.html (Realtime Database)
   ============================================================ */

function initReports() {
  const fromInput = document.getElementById("reportFrom");
  const toInput = document.getElementById("reportTo");

  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 6);
  fromInput.value = from.toISOString().slice(0, 10);
  toInput.value = to.toISOString().slice(0, 10);

  document.getElementById("runReportBtn").addEventListener("click", runReport);
  runReport();
}

function runReport() {
  const fromVal = document.getElementById("reportFrom").value;
  const toVal = document.getElementById("reportTo").value;
  if (!fromVal || !toVal) return;

  const fromTs = new Date(fromVal + "T00:00:00").getTime();
  const toTs = new Date(toVal + "T23:59:59").getTime();

  const tbody = document.getElementById("reportTableBody");
  tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><span class="spinner"></span></div></td></tr>`;

  REF.bills.orderByChild("createdAt").startAt(fromTs).endAt(toTs).once("value")
    .then((snap) => {
      const bills = [];
      snap.forEach((child) => {
        const b = child.val();
        if (!b.createdAt) return;
        bills.push({ id: child.key, ...b, date: new Date(b.createdAt) });
      });
      bills.sort((a, b) => b.createdAt - a.createdAt); // newest first
      renderReport(bills, new Date(fromTs), new Date(toTs));
    })
    .catch((err) => toast(err.message, "error"));
}

function renderReport(bills, fromDate, toDate) {
  const totalSales = bills.reduce((s, b) => s + (b.total || 0), 0);
  const totalBills = bills.length;
  const avgBill = totalBills ? totalSales / totalBills : 0;
  const itemsSold = bills.reduce((s, b) => s + (b.items || []).reduce((a, i) => a + i.qty, 0), 0);

  document.getElementById("statTotalSales").textContent = money(totalSales);
  document.getElementById("statTotalBills").textContent = totalBills;
  document.getElementById("statAvgBill").textContent = money(avgBill);
  document.getElementById("statItemsSold").textContent = itemsSold;

  const tbody = document.getElementById("reportTableBody");
  if (bills.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="icon">📄</div>No sales in this date range</div></td></tr>`;
  } else {
    tbody.innerHTML = "";
    bills.forEach((b) => {
      const tr = el(`
        <tr>
          <td class="mono">${escapeHtml(b.billNo)}</td>
          <td>${escapeHtml(b.customerName || "Walk-in")}</td>
          <td class="text-muted">${(b.items || []).length} item(s)</td>
          <td class="mono">${money(b.total)}</td>
          <td class="text-muted">${formatDateTime(b.date)}</td>
        </tr>
      `);
      tbody.appendChild(tr);
    });
  }

  const productTotals = {};
  bills.forEach((b) => {
    (b.items || []).forEach((i) => {
      productTotals[i.name] = (productTotals[i.name] || 0) + i.qty;
    });
  });
  const top = Object.entries(productTotals).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topWrap = document.getElementById("topProductsWrap");
  if (top.length === 0) {
    topWrap.innerHTML = `<div class="empty-state text-dim">No data yet</div>`;
  } else {
    topWrap.innerHTML = "";
    top.forEach(([name, qty], idx) => {
      topWrap.appendChild(el(`
        <div class="top-product-row">
          <div class="rank">${idx + 1}</div>
          <div>${escapeHtml(name)}</div>
          <div class="qty">${qty} sold</div>
        </div>
      `));
    });
  }

  renderBarChart(bills, fromDate, toDate);
}

function renderBarChart(bills, fromDate, toDate) {
  const days = [];
  const cursor = new Date(fromDate);
  cursor.setHours(0, 0, 0, 0);
  const end = new Date(toDate);
  end.setHours(0, 0, 0, 0);

  while (cursor <= end && days.length < 14) {
    days.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  const totalsByDay = days.map((day) => {
    const next = new Date(day);
    next.setDate(next.getDate() + 1);
    return bills
      .filter((b) => b.date >= day && b.date < next)
      .reduce((s, b) => s + (b.total || 0), 0);
  });

  const max = Math.max(...totalsByDay, 1);
  const chart = document.getElementById("barChart");
  chart.innerHTML = "";
  days.forEach((day, idx) => {
    const heightPct = Math.max((totalsByDay[idx] / max) * 100, 2);
    chart.appendChild(el(`
      <div class="bar-col">
        <div class="bar-fill" style="height:${heightPct}%" title="${money(totalsByDay[idx])}"></div>
        <div class="bar-label">${day.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</div>
      </div>
    `));
  });
}
