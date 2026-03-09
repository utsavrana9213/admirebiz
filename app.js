const authView = document.getElementById("authView");
const dashboardView = document.getElementById("dashboardView");
const showLoginBtn = document.getElementById("showLoginBtn");
const showSignupBtn = document.getElementById("showSignupBtn");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const logoutBtn = document.getElementById("logoutBtn");
const fileInput = document.getElementById("fileInput");
const sampleDataBtn = document.getElementById("sampleDataBtn");
const clearDataBtn = document.getElementById("clearDataBtn");
const exportXlsxBtn = document.getElementById("exportXlsxBtn");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const exportJsonBtn = document.getElementById("exportJsonBtn");
const searchInput = document.getElementById("searchInput");
const tableHead = document.getElementById("tableHead");
const tableBody = document.getElementById("tableBody");
const totalRecords = document.getElementById("totalRecords");
const totalIn = document.getElementById("totalIn");
const totalOut = document.getElementById("totalOut");
const netFlow = document.getElementById("netFlow");
const insightsList = document.getElementById("insightsList");
const categoryList = document.getElementById("categoryList");
const monthlyChartCanvas = document.getElementById("monthlyChart");
const addTxBtn = document.getElementById("addTxBtn");
const txModal = document.getElementById("txModal");
const closeTxBtn = document.getElementById("closeTxBtn");
const txForm = document.getElementById("txForm");
const txDate = document.getElementById("txDate");
const txDesc = document.getElementById("txDesc");
const txCat = document.getElementById("txCat");
const txUser = document.getElementById("txUser");
const txIn = document.getElementById("txIn");
const txOut = document.getElementById("txOut");
const fromDateInput = document.getElementById("fromDateInput");
const toDateInput = document.getElementById("toDateInput");
const categorySelect = document.getElementById("categorySelect");
const userSelect = document.getElementById("userSelect");
const clearFiltersBtn = document.getElementById("clearFiltersBtn");
const addUserBtn = document.getElementById("addUserBtn");
const exportUsersXlsxBtn = document.getElementById("exportUsersXlsxBtn");
const exportUsersCsvBtn = document.getElementById("exportUsersCsvBtn");
const exportUsersJsonBtn = document.getElementById("exportUsersJsonBtn");
const usersHead = document.getElementById("usersHead");
const usersBody = document.getElementById("usersBody");
const userModal = document.getElementById("userModal");
const closeUserBtn = document.getElementById("closeUserBtn");
const userForm = document.getElementById("userForm");
const userNameInput = document.getElementById("userName");
const userEmailInput = document.getElementById("userEmail");
const userPhoneInput = document.getElementById("userPhone");
const userAddressInput = document.getElementById("userAddress");
const userLeaveDateInput = document.getElementById("userLeaveDate");

let allRows = [];
let filteredRows = [];
let flowChart = null;
let monthlyChart = null;
let filters = { from: null, to: null, category: "", userId: "" };
let users = [];
let editingUserId = null;

const storageKeys = {
  user: "admirebiz-user",
  session: "admirebiz-session",
  data: "admirebiz-data",
  users: "admirebiz-users"
};

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2
});

const candidateKeys = {
  date: ["date", "txn date", "transaction date", "created at", "time"],
  description: ["description", "particular", "details", "narration", "note", "remarks"],
  category: ["category", "type", "group", "head", "class"],
  payIn: ["payin", "pay in", "credit", "in", "income", "amount in", "received"],
  payOut: ["payout", "pay out", "debit", "out", "expense", "amount out", "paid"],
  amount: ["amount", "value", "total", "sum", "amt"]
};

const candidateUserKeys = {
  name: ["name", "full name", "customer", "client", "employee", "user"],
  email: ["email", "mail"],
  phone: ["phone", "mobile", "contact", "phone number"],
  address: ["address", "addr", "location"],
  leaveDate: ["leave date", "date of leave", "last day", "termination date"]
};

const defaultRows = [
  { date: "2026-03-01", description: "Client Invoice #102", category: "Sales", payIn: 85000, payOut: 0 },
  { date: "2026-03-02", description: "Office Rent", category: "Operations", payIn: 0, payOut: 24000 },
  { date: "2026-03-03", description: "Subscription Revenue", category: "Sales", payIn: 16000, payOut: 0 },
  { date: "2026-03-04", description: "Salary Batch", category: "Payroll", payIn: 0, payOut: 37000 },
  { date: "2026-03-04", description: "Vendor Refund", category: "Other", payIn: 3000, payOut: 0 },
  { date: "2026-03-05", description: "Ad Campaign", category: "Marketing", payIn: 0, payOut: 9400 },
  { date: "2026-03-06", description: "Project Advance", category: "Sales", payIn: 56000, payOut: 0 },
  { date: "2026-03-06", description: "Utility Bill", category: "Operations", payIn: 0, payOut: 6100 }
];

const defaultUsers = [
  { id: "u-1", name: "Amit Kumar", email: "amit@example.com", phone: "9876543210", address: "Delhi", leaveDate: "" },
  { id: "u-2", name: "Priya Sharma", email: "priya@example.com", phone: "9876500000", address: "Mumbai", leaveDate: "" }
];

function normalizeKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ");
}

function toNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }
  const parsed = parseFloat(String(value || "").replace(/,/g, "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function toIsoDate(d) {
  if (!d) return "";
  if (d instanceof Date) return d.toISOString().slice(0, 10);
  const s = String(d);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dt = new Date(s);
  if (!isNaN(dt)) return dt.toISOString().slice(0, 10);
  return "";
}

function findMatchingKey(row, aliases) {
  const entries = Object.keys(row || {});
  for (const key of entries) {
    const normalized = normalizeKey(key);
    if (aliases.some((alias) => normalized === alias || normalized.includes(alias))) {
      return key;
    }
  }
  return null;
}

function getUserNameById(id) {
  const u = users.find((x) => x.id === id);
  return u ? u.name : "";
}

function findUserMatch({ name, email, phone }) {
  const emailLc = (email || "").trim().toLowerCase();
  const phoneLc = (phone || "").replace(/\D/g, "");
  const nameLc = (name || "").trim().toLowerCase();
  let match = null;
  if (emailLc) match = users.find((u) => (u.email || "").trim().toLowerCase() === emailLc);
  if (!match && phoneLc) match = users.find((u) => (u.phone || "").replace(/\D/g, "") === phoneLc);
  if (!match && nameLc) match = users.find((u) => (u.name || "").trim().toLowerCase() === nameLc);
  return match || null;
}

function createUser({ name, email, phone, address, leaveDate }) {
  const u = {
    id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: name || "Unnamed",
    email: email || "",
    phone: phone || "",
    address: address || "",
    leaveDate: toIsoDate(leaveDate || "")
  };
  users.push(u);
  saveUsers();
  return u;
}

function mapRow(rawRow, index) {
  const dateKey = findMatchingKey(rawRow, candidateKeys.date);
  const descriptionKey = findMatchingKey(rawRow, candidateKeys.description);
  const categoryKey = findMatchingKey(rawRow, candidateKeys.category);
  const payInKey = findMatchingKey(rawRow, candidateKeys.payIn);
  const payOutKey = findMatchingKey(rawRow, candidateKeys.payOut);
  const amountKey = findMatchingKey(rawRow, candidateKeys.amount);

  let payInValue = payInKey ? toNumber(rawRow[payInKey]) : 0;
  let payOutValue = payOutKey ? toNumber(rawRow[payOutKey]) : 0;

  if (!payInKey && !payOutKey && amountKey) {
    const amount = toNumber(rawRow[amountKey]);
    if (amount >= 0) {
      payInValue = amount;
    } else {
      payOutValue = Math.abs(amount);
    }
  }

  if (payInValue < 0) {
    payOutValue += Math.abs(payInValue);
    payInValue = 0;
  }
  if (payOutValue < 0) {
    payInValue += Math.abs(payOutValue);
    payOutValue = 0;
  }

  return {
    id: `row-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    date: toIsoDate(rawRow[dateKey] || new Date()),
    description: String(rawRow[descriptionKey] || "No Description"),
    category: String(rawRow[categoryKey] || "General"),
    payIn: payInValue,
    payOut: payOutValue,
    userId: ""
  };
}

function saveRows() {
  localStorage.setItem(storageKeys.data, JSON.stringify(allRows));
}

function saveUsers() {
  localStorage.setItem(storageKeys.users, JSON.stringify(users));
}

function loadRows() {
  const data = localStorage.getItem(storageKeys.data);
  if (!data) {
    allRows = [...defaultRows];
  } else {
    try {
      allRows = JSON.parse(data);
    } catch {
      allRows = [...defaultRows];
    }
  }
  filteredRows = [...allRows];
}

function loadUsers() {
  const data = localStorage.getItem(storageKeys.users);
  if (!data) {
    users = [...defaultUsers];
  } else {
    try {
      users = JSON.parse(data);
    } catch {
      users = [...defaultUsers];
    }
  }
}

function updateKpiCards(rows) {
  const totalInValue = rows.reduce((sum, row) => sum + toNumber(row.payIn), 0);
  const totalOutValue = rows.reduce((sum, row) => sum + toNumber(row.payOut), 0);
  const netValue = totalInValue - totalOutValue;
  totalRecords.textContent = rows.length.toString();
  totalIn.textContent = currencyFormatter.format(totalInValue);
  totalOut.textContent = currencyFormatter.format(totalOutValue);
  netFlow.textContent = currencyFormatter.format(netValue);
  netFlow.style.color = netValue >= 0 ? "#4ee4a4" : "#ff7272";
  renderChart(totalInValue, totalOutValue);
  renderInsights(rows, totalInValue, totalOutValue, netValue);
  renderMonthly(rows);
  renderCategories(rows);
}

function renderChart(inValue, outValue) {
  const canvas = document.getElementById("flowChart");
  const context = canvas.getContext("2d");
  if (flowChart) {
    flowChart.destroy();
  }
  flowChart = new Chart(context, {
    type: "doughnut",
    data: {
      labels: ["Pay In", "Pay Out"],
      datasets: [{
        data: [inValue, outValue],
        backgroundColor: ["#4ee4a4", "#ff7272"],
        borderColor: ["#4ee4a4", "#ff7272"],
        borderWidth: 1
      }]
    },
    options: {
      plugins: {
        legend: {
          labels: { color: "#eef3ff" }
        }
      }
    }
  });
}

function renderInsights(rows, inValue, outValue, netValue) {
  if (!rows.length) {
    insightsList.innerHTML = "<li>No data available yet.</li>";
    return;
  }
  const topIn = rows.reduce((best, row) => row.payIn > (best?.payIn || 0) ? row : best, null);
  const topOut = rows.reduce((best, row) => row.payOut > (best?.payOut || 0) ? row : best, null);
  const flowStatus = netValue >= 0 ? "positive cash flow" : "negative cash flow";
  insightsList.innerHTML = `
    <li>Total incoming is ${currencyFormatter.format(inValue)}.</li>
    <li>Total outgoing is ${currencyFormatter.format(outValue)}.</li>
    <li>Business has ${flowStatus}.</li>
    <li>Highest pay in: ${topIn ? topIn.description : "N/A"} (${currencyFormatter.format(topIn ? topIn.payIn : 0)}).</li>
    <li>Highest pay out: ${topOut ? topOut.description : "N/A"} (${currencyFormatter.format(topOut ? topOut.payOut : 0)}).</li>
  `;
}

function renderMonthly(rows) {
  if (!monthlyChartCanvas) return;
  const groups = {};
  for (const r of rows) {
    const key = (r.date || "").slice(0, 7) || "";
    if (!key) continue;
    if (!groups[key]) groups[key] = { in: 0, out: 0 };
    groups[key].in += toNumber(r.payIn);
    groups[key].out += toNumber(r.payOut);
  }
  const months = Object.keys(groups).sort();
  const inData = months.map((m) => groups[m].in);
  const outData = months.map((m) => groups[m].out);
  if (monthlyChart) monthlyChart.destroy();
  const ctx = monthlyChartCanvas.getContext("2d");
  monthlyChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: months,
      datasets: [
        { label: "Pay In", data: inData, backgroundColor: "#4ee4a4" },
        { label: "Pay Out", data: outData, backgroundColor: "#ff7272" }
      ]
    },
    options: {
      plugins: {
        legend: { labels: { color: "#eef3ff" } }
      },
      scales: {
        x: { ticks: { color: "#eef3ff" } },
        y: { ticks: { color: "#eef3ff" } }
      }
    }
  });
}

function renderCategories(rows) {
  if (!categoryList) return;
  if (!rows.length) {
    categoryList.innerHTML = "<li>No categories yet.</li>";
    return;
  }
  const map = {};
  for (const r of rows) {
    const k = r.category || "General";
    if (!map[k]) map[k] = { in: 0, out: 0 };
    map[k].in += toNumber(r.payIn);
    map[k].out += toNumber(r.payOut);
  }
  const items = Object.entries(map).map(([k, v]) => ({ k, net: v.in - v.out, in: v.in, out: v.out }));
  items.sort((a, b) => Math.abs(b.net) - Math.abs(a.net));
  const top = items.slice(0, 8).map((it) => `<li>${it.k}: ${currencyFormatter.format(it.net)} (in ${currencyFormatter.format(it.in)}, out ${currencyFormatter.format(it.out)})</li>`).join("");
  categoryList.innerHTML = top || "<li>No categories yet.</li>";
}

function renderTable(rows) {
  const columns = ["date", "description", "category", "user", "payIn", "payOut", "net", "balance", "actions"];
  tableHead.innerHTML = `<tr>${columns.map((col) => `<th>${col.toUpperCase()}</th>`).join("")}</tr>`;
  if (!rows.length) {
    tableBody.innerHTML = `<tr><td colspan="${columns.length}">No records found.</td></tr>`;
    return;
  }
  let running = 0;
  tableBody.innerHTML = rows.map((row) => {
    const net = toNumber(row.payIn) - toNumber(row.payOut);
    running += net;
    const balanceClass = running >= 0 ? "positive" : "negative";
    return `
      <tr data-id="${row.id}">
        <td>${row.date || ""}</td>
        <td>${row.description || ""}</td>
        <td>${row.category || ""}</td>
        <td>${getUserNameById(row.userId) || ""}</td>
        <td class="${toNumber(row.payIn) > 0 ? "positive" : ""}">${currencyFormatter.format(toNumber(row.payIn))}</td>
        <td class="${toNumber(row.payOut) > 0 ? "negative" : ""}">${currencyFormatter.format(toNumber(row.payOut))}</td>
        <td class="${net >= 0 ? "positive" : "negative"}">${currencyFormatter.format(net)}</td>
        <td class="${balanceClass}">${currencyFormatter.format(running)}</td>
        <td><button class="danger-btn del-btn" data-id="${row.id}">Delete</button></td>
      </tr>
    `;
  }).join("");
}

function computeUserNet(userId) {
  return allRows
    .filter((r) => r.userId === userId)
    .reduce((sum, r) => sum + toNumber(r.payIn) - toNumber(r.payOut), 0);
}

function renderUsersTable() {
  if (!usersHead || !usersBody) return;
  const columns = ["name", "email", "phone", "address", "leave", "net", "actions"];
  usersHead.innerHTML = `<tr>${columns.map((c) => `<th>${c.toUpperCase()}</th>`).join("")}</tr>`;
  if (!users.length) {
    usersBody.innerHTML = `<tr><td colspan="${columns.length}">No users yet.</td></tr>`;
    return;
  }
  usersBody.innerHTML = users.map((u) => {
    const net = computeUserNet(u.id);
    const c = net >= 0 ? "positive" : "negative";
    return `
      <tr data-uid="${u.id}">
        <td>${u.name || ""}</td>
        <td>${u.email || ""}</td>
        <td>${u.phone || ""}</td>
        <td>${u.address || ""}</td>
        <td>${u.leaveDate || ""}</td>
        <td class="${c}">${currencyFormatter.format(net)}</td>
        <td>
          <button class="outline-btn edit-user-btn" data-id="${u.id}">Edit</button>
          <button class="danger-btn del-user-btn" data-id="${u.id}">Delete</button>
        </td>
      </tr>
    `;
  }).join("");
}

function refreshUi() {
  const sorted = [...filteredRows].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  renderTable(sorted);
  updateKpiCards(sorted);
  renderUsersTable();
}

function processWorkbook(file, binaryData) {
  const workbook = XLSX.read(binaryData, { type: "array" });
  const parsedRows = [];
  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    const jsonRows = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
    jsonRows.forEach((rawRow, index) => {
      const tx = mapRow(rawRow, index);
      const nameKey = findMatchingKey(rawRow, candidateUserKeys.name) || "";
      const emailKey = findMatchingKey(rawRow, candidateUserKeys.email) || "";
      const phoneKey = findMatchingKey(rawRow, candidateUserKeys.phone) || "";
      const addressKey = findMatchingKey(rawRow, candidateUserKeys.address) || "";
      const leaveKey = findMatchingKey(rawRow, candidateUserKeys.leaveDate) || "";
      const userPayload = {
        name: String(rawRow[nameKey] || ""),
        email: String(rawRow[emailKey] || ""),
        phone: String(rawRow[phoneKey] || ""),
        address: String(rawRow[addressKey] || ""),
        leaveDate: String(rawRow[leaveKey] || "")
      };
      let u = findUserMatch(userPayload);
      if (!u && (userPayload.name || userPayload.email || userPayload.phone)) {
        u = createUser(userPayload);
      }
      tx.userId = u ? u.id : "";
      parsedRows.push(tx);
    });
  }
  if (parsedRows.length) {
    allRows = [...allRows, ...parsedRows];
    filteredRows = [...allRows];
    saveRows();
    refreshUserSelects();
    refreshUi();
  }
  return `${file.name}: ${parsedRows.length} rows imported`;
}

function handleFiles(files) {
  const selectedFiles = Array.from(files || []);
  if (!selectedFiles.length) {
    return;
  }
  const promises = selectedFiles.map((file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const message = processWorkbook(file, event.target.result);
        resolve(message);
      } catch (error) {
        reject(new Error(`${file.name}: ${error.message}`));
      }
    };
    reader.onerror = () => reject(new Error(`${file.name}: unable to read file`));
    reader.readAsArrayBuffer(file);
  }));

  Promise.allSettled(promises).then((results) => {
    const successCount = results.filter((result) => result.status === "fulfilled").length;
    const failCount = results.length - successCount;
    window.alert(`Bulk import complete.\nSuccess: ${successCount}\nFailed: ${failCount}`);
  });
}

function exportCsv() {
  if (!allRows.length) {
    window.alert("No data to export.");
    return;
  }
  const worksheet = XLSX.utils.json_to_sheet(allRows);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "accounting-data.csv";
  link.click();
}

function exportJson() {
  if (!allRows.length) {
    window.alert("No data to export.");
    return;
  }
  const blob = new Blob([JSON.stringify(allRows, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "accounting-data.json";
  link.click();
}

function exportXlsx() {
  if (!allRows.length) {
    window.alert("No data to export.");
    return;
  }
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(allRows);
  XLSX.utils.book_append_sheet(wb, ws, "Transactions");
  const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([wbout], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "accounting-data.xlsx";
  link.click();
}

function exportXlsx() {
  if (!allRows.length) {
    window.alert("No data to export.");
    return;
  }
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(allRows);
  XLSX.utils.book_append_sheet(wb, ws, "Transactions");
  const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([wbout], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "accounting-data.xlsx";
  link.click();
}

function exportUsersCsv() {
  if (!users.length) {
    window.alert("No users to export.");
    return;
  }
  const worksheet = XLSX.utils.json_to_sheet(users);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "users.csv";
  link.click();
}

function exportUsersJson() {
  if (!users.length) {
    window.alert("No users to export.");
    return;
  }
  const blob = new Blob([JSON.stringify(users, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "users.json";
  link.click();
}

function exportUsersXlsx() {
  if (!users.length) {
    window.alert("No users to export.");
    return;
  }
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(users);
  XLSX.utils.book_append_sheet(wb, ws, "Users");
  const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([wbout], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "users.xlsx";
  link.click();
}

function applySearch(searchText) {
  const query = normalizeKey(searchText);
  const base = applyFilters([...allRows]);
  filteredRows = !query
    ? base
    : base.filter((row) => normalizeKey(JSON.stringify(row)).includes(query));
  refreshUi();
}

function applyFilters(rows) {
  const from = filters.from ? new Date(filters.from) : null;
  const to = filters.to ? new Date(filters.to) : null;
  return rows.filter((r) => {
    const d = r.date ? new Date(r.date) : null;
    if (from && d && d < from) return false;
    if (to && d && d > to) return false;
    if (filters.category && r.category !== filters.category) return false;
    if (filters.userId && r.userId !== filters.userId) return false;
    return true;
  });
}

function refreshCategoriesSelect() {
  if (!categorySelect) return;
  const cats = Array.from(new Set(allRows.map((r) => r.category || "General"))).sort();
  const current = categorySelect.value;
  categorySelect.innerHTML = `<option value="">All</option>` + cats.map((c) => `<option value="${c}">${c}</option>`).join("");
  if ([...categorySelect.options].some((o) => o.value === current)) {
    categorySelect.value = current;
  }
}

function refreshUserSelects() {
  if (userSelect) {
    const current = userSelect.value;
    const opts = [`<option value="">All</option>`]
      .concat(users.map((u) => `<option value="${u.id}">${u.name}</option>`));
    userSelect.innerHTML = opts.join("");
    if ([...userSelect.options].some((o) => o.value === current)) userSelect.value = current;
  }
  if (txUser) {
    const currentTx = txUser.value;
    const optsTx = [`<option value="">Unassigned</option>`]
      .concat(users.map((u) => `<option value="${u.id}">${u.name}</option>`));
    txUser.innerHTML = optsTx.join("");
    if ([...txUser.options].some((o) => o.value === currentTx)) txUser.value = currentTx;
  }
}

function setAuthMode(mode) {
  if (mode === "login") {
    showLoginBtn.classList.add("active");
    showSignupBtn.classList.remove("active");
    loginForm.classList.remove("hidden");
    signupForm.classList.add("hidden");
  } else {
    showSignupBtn.classList.add("active");
    showLoginBtn.classList.remove("active");
    signupForm.classList.remove("hidden");
    loginForm.classList.add("hidden");
  }
}

function showDashboard() {
  authView.classList.add("hidden");
  dashboardView.classList.remove("hidden");
  loadRows();
  refreshUi();
}

function showAuth() {
  dashboardView.classList.add("hidden");
  authView.classList.remove("hidden");
}

function registerEvents() {
  showLoginBtn.addEventListener("click", () => setAuthMode("login"));
  showSignupBtn.addEventListener("click", () => setAuthMode("signup"));

  signupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const user = {
      name: document.getElementById("signupName").value,
      email: document.getElementById("signupEmail").value,
      password: document.getElementById("signupPassword").value
    };
    localStorage.setItem(storageKeys.user, JSON.stringify(user));
    localStorage.setItem(storageKeys.session, "active");
    showDashboard();
  });

  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;
    const savedUser = JSON.parse(localStorage.getItem(storageKeys.user) || "{}");
    if (!savedUser.email) {
      localStorage.setItem(storageKeys.user, JSON.stringify({ email, password, name: "Demo User" }));
      localStorage.setItem(storageKeys.session, "active");
      showDashboard();
      return;
    }
    if (savedUser.email === email && savedUser.password === password) {
      localStorage.setItem(storageKeys.session, "active");
      showDashboard();
    } else {
      window.alert("Invalid credentials");
    }
  });

  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem(storageKeys.session);
    showAuth();
  });

  fileInput.addEventListener("change", (event) => handleFiles(event.target.files));
  sampleDataBtn.addEventListener("click", () => {
    allRows = [...defaultRows];
    filteredRows = [...allRows];
    saveRows();
    refreshCategoriesSelect();
    refreshUserSelects();
    refreshUi();
  });
  clearDataBtn.addEventListener("click", () => {
    allRows = [];
    filteredRows = [];
    saveRows();
    refreshCategoriesSelect();
    refreshUserSelects();
    refreshUi();
  });
  exportXlsxBtn.addEventListener("click", exportXlsx);
  exportCsvBtn.addEventListener("click", exportCsv);
  exportJsonBtn.addEventListener("click", exportJson);
  searchInput.addEventListener("input", (event) => applySearch(event.target.value));
  addTxBtn.addEventListener("click", () => {
    txDate.value = new Date().toISOString().slice(0, 10);
    txDesc.value = "";
    txCat.value = "";
    refreshUserSelects();
    txUser.value = "";
    txIn.value = "";
    txOut.value = "";
    txModal.classList.remove("hidden");
  });
  closeTxBtn.addEventListener("click", () => txModal.classList.add("hidden"));
  txForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const row = {
      id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: toIsoDate(txDate.value || new Date()),
      description: txDesc.value || "No Description",
      category: txCat.value || "General",
      userId: txUser.value || "",
      payIn: toNumber(txIn.value),
      payOut: toNumber(txOut.value)
    };
    allRows.push(row);
    saveRows();
    refreshCategoriesSelect();
    refreshUserSelects();
    filteredRows = applyFilters(allRows);
    refreshUi();
    txModal.classList.add("hidden");
  });
  tableBody.addEventListener("click", (e) => {
    const t = e.target;
    if (t && t.classList.contains("del-btn")) {
      const id = t.getAttribute("data-id");
      allRows = allRows.filter((r) => r.id !== id);
      saveRows();
      refreshCategoriesSelect();
      filteredRows = applyFilters(allRows);
      refreshUi();
    }
  });
  fromDateInput.addEventListener("change", () => {
    filters.from = fromDateInput.value || null;
    filteredRows = applyFilters(allRows);
    refreshUi();
  });
  toDateInput.addEventListener("change", () => {
    filters.to = toDateInput.value || null;
    filteredRows = applyFilters(allRows);
    refreshUi();
  });
  categorySelect.addEventListener("change", () => {
    filters.category = categorySelect.value || "";
    filteredRows = applyFilters(allRows);
    refreshUi();
  });
  if (userSelect) {
    userSelect.addEventListener("change", () => {
      filters.userId = userSelect.value || "";
      filteredRows = applyFilters(allRows);
      refreshUi();
    });
  }
  clearFiltersBtn.addEventListener("click", () => {
    filters = { from: null, to: null, category: "", userId: "" };
    fromDateInput.value = "";
    toDateInput.value = "";
    categorySelect.value = "";
    if (userSelect) userSelect.value = "";
    filteredRows = [...allRows];
    refreshUi();
  });
  if (addUserBtn) {
    addUserBtn.addEventListener("click", () => {
      editingUserId = null;
      userNameInput.value = "";
      userEmailInput.value = "";
      userPhoneInput.value = "";
      userAddressInput.value = "";
      userLeaveDateInput.value = "";
      userModal.classList.remove("hidden");
    });
  }
  if (closeUserBtn) closeUserBtn.addEventListener("click", () => userModal.classList.add("hidden"));
  if (userForm) {
    userForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const payload = {
        name: userNameInput.value,
        email: userEmailInput.value,
        phone: userPhoneInput.value,
        address: userAddressInput.value,
        leaveDate: userLeaveDateInput.value
      };
      if (editingUserId) {
        users = users.map((u) => u.id === editingUserId ? { ...u, ...payload, leaveDate: toIsoDate(payload.leaveDate) } : u);
      } else {
        createUser(payload);
      }
      saveUsers();
      refreshUserSelects();
      renderUsersTable();
      userModal.classList.add("hidden");
    });
  }
  if (usersBody) {
    usersBody.addEventListener("click", (e) => {
      const t = e.target;
      if (t && t.classList.contains("edit-user-btn")) {
        const id = t.getAttribute("data-id");
        const u = users.find((x) => x.id === id);
        if (!u) return;
        editingUserId = id;
        userNameInput.value = u.name || "";
        userEmailInput.value = u.email || "";
        userPhoneInput.value = u.phone || "";
        userAddressInput.value = u.address || "";
        userLeaveDateInput.value = u.leaveDate || "";
        userModal.classList.remove("hidden");
      }
      if (t && t.classList.contains("del-user-btn")) {
        const id = t.getAttribute("data-id");
        const ok = window.confirm("Delete user and all their transactions?");
        if (!ok) return;
        users = users.filter((u) => u.id !== id);
        allRows = allRows.filter((r) => r.userId !== id);
        saveUsers();
        saveRows();
        refreshUserSelects();
        filteredRows = applyFilters(allRows);
        refreshUi();
      }
    });
  }
  if (exportUsersCsvBtn) exportUsersCsvBtn.addEventListener("click", exportUsersCsv);
  if (exportUsersJsonBtn) exportUsersJsonBtn.addEventListener("click", exportUsersJson);
  if (exportUsersXlsxBtn) exportUsersXlsxBtn.addEventListener("click", exportUsersXlsx);
}

function bootstrap() {
  registerEvents();
  loadUsers();
  const session = localStorage.getItem(storageKeys.session);
  if (session === "active") {
    showDashboard();
  } else {
    showAuth();
  }
  refreshCategoriesSelect();
  refreshUserSelects();
  renderUsersTable();
}

bootstrap();
