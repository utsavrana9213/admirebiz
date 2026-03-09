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

let allRows = [];
let filteredRows = [];
let flowChart = null;

const storageKeys = {
  user: "admirebiz-user",
  session: "admirebiz-session",
  data: "admirebiz-data"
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
    date: String(rawRow[dateKey] || "").slice(0, 20) || new Date().toISOString().split("T")[0],
    description: String(rawRow[descriptionKey] || "No Description"),
    category: String(rawRow[categoryKey] || "General"),
    payIn: payInValue,
    payOut: payOutValue
  };
}

function saveRows() {
  localStorage.setItem(storageKeys.data, JSON.stringify(allRows));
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

function renderTable(rows) {
  const columns = ["date", "description", "category", "payIn", "payOut", "net"];
  tableHead.innerHTML = `<tr>${columns.map((col) => `<th>${col.toUpperCase()}</th>`).join("")}</tr>`;
  if (!rows.length) {
    tableBody.innerHTML = `<tr><td colspan="6">No records found.</td></tr>`;
    return;
  }
  tableBody.innerHTML = rows.map((row) => {
    const net = toNumber(row.payIn) - toNumber(row.payOut);
    return `
      <tr>
        <td>${row.date || ""}</td>
        <td>${row.description || ""}</td>
        <td>${row.category || ""}</td>
        <td class="${toNumber(row.payIn) > 0 ? "positive" : ""}">${currencyFormatter.format(toNumber(row.payIn))}</td>
        <td class="${toNumber(row.payOut) > 0 ? "negative" : ""}">${currencyFormatter.format(toNumber(row.payOut))}</td>
        <td class="${net >= 0 ? "positive" : "negative"}">${currencyFormatter.format(net)}</td>
      </tr>
    `;
  }).join("");
}

function refreshUi() {
  renderTable(filteredRows);
  updateKpiCards(filteredRows);
}

function processWorkbook(file, binaryData) {
  const workbook = XLSX.read(binaryData, { type: "array" });
  const parsedRows = [];
  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    const jsonRows = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
    jsonRows.forEach((rawRow, index) => parsedRows.push(mapRow(rawRow, index)));
  }
  if (parsedRows.length) {
    allRows = [...allRows, ...parsedRows];
    filteredRows = [...allRows];
    saveRows();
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

function applySearch(searchText) {
  const query = normalizeKey(searchText);
  filteredRows = !query
    ? [...allRows]
    : allRows.filter((row) => normalizeKey(JSON.stringify(row)).includes(query));
  refreshUi();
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
    refreshUi();
  });
  clearDataBtn.addEventListener("click", () => {
    allRows = [];
    filteredRows = [];
    saveRows();
    refreshUi();
  });
  exportCsvBtn.addEventListener("click", exportCsv);
  exportJsonBtn.addEventListener("click", exportJson);
  searchInput.addEventListener("input", (event) => applySearch(event.target.value));
}

function bootstrap() {
  registerEvents();
  const session = localStorage.getItem(storageKeys.session);
  if (session === "active") {
    showDashboard();
  } else {
    showAuth();
  }
}

bootstrap();
