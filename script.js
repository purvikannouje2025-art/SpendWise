// let studentName = "Purvi" ;

// let monthlyBudget = 5000 ;
// let monthlyExpense = 2000 ;
// let remainingMoney = monthlyBudget - monthlyExpense ;

// console.log(remainingMoney) ;

// // Selecting form elements 
// let title = document.getElementById("title") ;
// let amount = document.getElementById("amount") ;
// let type = document.getElementById("type") ;

// let form = document.getElementById("transactionForm") ;
// let transaction = document.getElementById("transaction") ;

// form.addEventListener("submit" , function(event) {
//     event.preventDefault() ;

//     let newDiv = document.createElement("div") ;  // Creates a new Div 
//     newDiv.classList.add("card") // css property of .card class will aplly on newDiv .

//     if(type.value === "income") {
//         newDiv.classList.add("income-card") ;
//     } else {
//         newDiv.classList.add("expense-card") ;
//     }

//     let heading = document.createElement("h3") ;
//     heading.textContent = title.value ;

//     let para = document.createElement("p") ;
//     para.textContent= amount.value + " Rs." ;

//     newDiv.appendChild(heading) ;
//     newDiv.appendChild(para) ;

//     transaction.appendChild(newDiv) ;

//     form.reset() ;
// })



 
const balanceElement = document.getElementById("balance");
const incomeElement = document.getElementById("income");
const expenseElement = document.getElementById("expense");

const form = document.getElementById("transactionForm");
const transactionList = document.getElementById("transactionList");

const chart = document.getElementById("chart");
const categories = document.getElementById("categories");

const dateInput = document.getElementById("date");

// Today's date
const today = new Date();
const todayString =
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

dateInput.value = todayString;

// Demo data for first-time users
function getSampleTransactions() {
    const makeDate = (daysAgo) => {
        const d = new Date();
        d.setDate(d.getDate() - daysAgo);

        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };

    return [
        { id: 1, title: "Pocket Money", amount: 5000, type: "income", category: "Other", date: makeDate(1) },
        { id: 2, title: "College Lunch", amount: 150, type: "expense", category: "Food", date: makeDate(1) },
        { id: 3, title: "Bus Fare", amount: 100, type: "expense", category: "Travel", date: makeDate(2) },
        { id: 4, title: "Books", amount: 600, type: "expense", category: "Education", date: makeDate(4) },
        { id: 5, title: "Freelance Work", amount: 1200, type: "income", category: "Other", date: makeDate(5) },
        { id: 6, title: "Shopping", amount: 450, type: "expense", category: "Shopping", date: makeDate(6) }
    ];
}

// Check that a saved item has the correct shape
function isValid(t) {
    return Boolean(t) && Number.isFinite(t.id) && typeof t.title === "string" &&
        Number(t.amount) > 0 && ["income", "expense"].includes(t.type) &&
        /^\d{4}-\d{2}-\d{2}$/.test(t.date);
}

// Load saved data or demo data. Damaged data is backed up first.
let transactions;
let canSave = true;
let savedData = null;

try {
    savedData = localStorage.getItem("studentTransactions");
    const parsed = savedData ? JSON.parse(savedData) : getSampleTransactions();
    transactions = parsed.filter(isValid);
    if (transactions.length !== parsed.length) backupData();
} catch {
    transactions = getSampleTransactions();
    if (savedData) backupData();
}

function backupData() {
    try {
        localStorage.setItem("studentTransactions_backup", savedData);
        showToast("Some saved data was damaged. A backup copy has been kept.");
    } catch {
        canSave = false; // never overwrite data we could not back up
    }
}

// Save data
function saveData() {
    if (!canSave) return;
    try {
        localStorage.setItem("studentTransactions", JSON.stringify(transactions));
    } catch {
        canSave = false;
        showToast("Browser storage is unavailable. Changes will not be saved.");
    }
}

// Format currency (handles negative values)
function formatMoney(amount) {
    const value = Math.round(amount * 100) / 100;
    return (value < 0 ? "-₹" : "₹") +
        Math.abs(value).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

// Prevent HTML injection in user-entered text
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Calculate totals
function updateSummary() {

    let totalIncome = 0;
    let totalExpense = 0;

    transactions.forEach(transaction => {

        if (transaction.type === "income") {
            totalIncome += Number(transaction.amount);
        } else {
            totalExpense += Number(transaction.amount);
        }

    });

    let balance = totalIncome - totalExpense;

    balanceElement.textContent = formatMoney(balance);
    incomeElement.textContent = formatMoney(totalIncome);
    expenseElement.textContent = formatMoney(totalExpense);
}

// Display transactions
function displayTransactions() {

    transactionList.innerHTML = "";

    const list = getVisibleTransactions();

    document.getElementById("transactionCount").textContent =
        `${list.length} transaction${list.length === 1 ? "" : "s"}`;

    if (list.length === 0) {
        transactionList.innerHTML = `
            <tr>
                <td colspan="5" class="empty">
                    ${transactions.length ? "No matching transactions." : "No transactions yet. Add your first transaction!"}
                </td>
            </tr>
        `;
        return;
    }

    const sortedTransactions = [...list].sort(
        (a, b) => b.date.localeCompare(a.date) || b.id - a.id
    );

    sortedTransactions.forEach(transaction => {

        const row = document.createElement("tr");

        const sign = transaction.type === "income" ? "+" : "-";
        const amountClass = transaction.type === "income"
            ? "income-text"
            : "expense-text";

        row.innerHTML = `
            <td>${escapeHTML(transaction.title)}</td>
            <td>${escapeHTML(transaction.category)}</td>
            <td>${escapeHTML(transaction.date)}</td>
            <td class="${amountClass}">
                ${sign}${formatMoney(Number(transaction.amount))}
            </td>
            <td>
                <button class="edit-btn ghost"
                    data-id="${Number(transaction.id)}">Edit</button>
                <button class="delete-btn"
                    data-id="${Number(transaction.id)}">
                    Delete
                </button>
            </td>
        `;

        transactionList.appendChild(row);
    });
}

// Monthly expense chart
function displayChart() {

    chart.innerHTML = "";

    const months = [];

    for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setDate(1);
        date.setMonth(date.getMonth() - i);

        months.push({
            year: date.getFullYear(),
            month: date.getMonth(),
            label: date.toLocaleString("en-IN", {
                month: "short"
            })
        });
    }

    const monthlyExpenses = months.map(month => {

        let total = 0;

        transactions.forEach(t => {
            const d = new Date(t.date + "T00:00:00");

            if (
                t.type === "expense" &&
                d.getFullYear() === month.year &&
                d.getMonth() === month.month
            ) {
                total += Number(t.amount);
            }
        });

        return { ...month, total };
    });

    const maxExpense = Math.max(
        ...monthlyExpenses.map(m => m.total),
        1
    );

    monthlyExpenses.forEach(month => {

        const height = (month.total / maxExpense) * 100;

        const column = document.createElement("div");
        column.className = "chart-column";
        column.title = `${month.label}: ${formatMoney(month.total)}`;

        column.innerHTML = `
            <small>${formatMoney(month.total)}</small>
            <div class="bar"
                style="height: ${Math.max(height, 2)}%">
            </div>
            <span>${month.label}</span>
        `;

        chart.appendChild(column);
    });
}

// Expense category breakdown
function displayCategories() {

    categories.innerHTML = "";

    const now = new Date();

    const currentMonthExpenses = transactions.filter(t => {
        const d = new Date(t.date + "T00:00:00");

        return (
            t.type === "expense" &&
            d.getFullYear() === now.getFullYear() &&
            d.getMonth() === now.getMonth()
        );
    });

    const categoryTotals = {};

    currentMonthExpenses.forEach(t => {

        categoryTotals[t.category] =
            (categoryTotals[t.category] || 0) + Number(t.amount);

    });

    const total = currentMonthExpenses.reduce(
        (sum, t) => sum + Number(t.amount), 0
    );

    if (total === 0) {
        categories.innerHTML = `
            <p class="empty">No expenses this month.</p>
        `;
        return;
    }

    Object.entries(categoryTotals)
        .sort((a, b) => b[1] - a[1])
        .forEach(([category, amount]) => {

            const percentage = (amount / total) * 100;

            const item = document.createElement("div");
            item.className = "category-item";

            item.innerHTML = `
                <div class="category-info">
                    <span>${escapeHTML(category)}</span>
                    <strong>${formatMoney(amount)}</strong>
                </div>

                <div class="progress">
                    <div class="progress-fill"
                        style="width: ${percentage}%">
                    </div>
                </div>
            `;

            categories.appendChild(item);
        });
}

// Add transaction
form.addEventListener("submit", function(event) {

    event.preventDefault();

    const title = document.getElementById("title").value.trim();
    const amount = Number(document.getElementById("amount").value);
    const type = document.getElementById("type").value;
    const category = document.getElementById("category").value;
    const date = dateInput.value;

    if (
        !title ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !date ||
        date > todayString
    ) {
        showToast("Please enter valid transaction details.");
        return;
    }

    const newTransaction = {
        id: editingId ?? Date.now(),
        title: title,
        amount: amount,
        type: type,
        category: category,
        date: date
    };

    const wasEditing = editingId !== null;

    if (wasEditing) {
        transactions = transactions.map(t => t.id === editingId ? newTransaction : t);
    } else {
        transactions.push(newTransaction);
    }

    saveData();
    updateDashboard();

    resetForm();

    showToast(wasEditing ? "Transaction updated!" : "Transaction added successfully!");
});

// Edit and delete buttons
transactionList.addEventListener("click", function(event) {

    if (event.target.classList.contains("delete-btn")) {

        const id = Number(event.target.dataset.id);

        if (!confirm("Delete this transaction?")) return;
        if (id === editingId) resetForm();

        transactions = transactions.filter(
            transaction => transaction.id !== id
        );

        saveData();
        updateDashboard();
    }

    if (event.target.classList.contains("edit-btn")) {
        startEdit(Number(event.target.dataset.id));
    }
});

// Update complete dashboard
function updateDashboard() {

    updateSummary();
    displayTransactions();
    displayChart();
    displayCategories();
    displayBudget();

}

// ----- Edit -----
let editingId = null;

function startEdit(id) {
    const t = transactions.find(item => item.id === id);
    if (!t) return;

    editingId = id;
    ["title", "amount", "type", "category", "date"].forEach(field => {
        document.getElementById(field).value = t[field];
    });
    setFormMode("Edit Transaction", "Save changes", false);
    document.getElementById("title").focus();
}

function resetForm() {
    editingId = null;
    form.reset();
    dateInput.value = todayString;
    setFormMode("Add Transaction", "+ Add Transaction", true);
}

function setFormMode(heading, buttonText, hideCancel) {
    document.getElementById("formTitle").textContent = heading;
    document.getElementById("submitBtn").textContent = buttonText;
    document.getElementById("cancelEdit").hidden = hideCancel;
}

document.getElementById("cancelEdit").addEventListener("click", resetForm);
dateInput.max = todayString;

// ----- Search and filter -----
const searchInput = document.getElementById("search");
const filterType = document.getElementById("filterType");

function getVisibleTransactions() {
    const text = searchInput.value.trim().toLowerCase();

    return transactions.filter(t =>
        (filterType.value === "all" || t.type === filterType.value) &&
        `${t.title} ${t.category}`.toLowerCase().includes(text)
    );
}

searchInput.addEventListener("input", displayTransactions);
filterType.addEventListener("change", displayTransactions);

// ----- Monthly budget -----
const budgetInput = document.getElementById("budget");

function readSetting(key) {
    try { return localStorage.getItem(key); } catch { return null; }
}

function writeSetting(key, value) {
    try { localStorage.setItem(key, value); } catch { /* optional setting */ }
}

budgetInput.value = readSetting("studentBudget") || "";

function displayBudget() {
    const budget = Number(budgetInput.value);
    const month = todayString.slice(0, 7); // "YYYY-MM"
    const spent = transactions
        .filter(t => t.type === "expense" && t.date.startsWith(month))
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const fill = document.getElementById("budgetFill");
    fill.style.width = budget > 0 ? `${Math.min(spent / budget * 100, 100)}%` : "0";
    fill.classList.toggle("over", budget > 0 && spent > budget);

    document.getElementById("budgetText").textContent =
        !(budget > 0) ? "Set a budget to track this month's spending." :
        spent > budget ? `Over budget by ${formatMoney(spent - budget)}` :
        `${formatMoney(spent)} spent, ${formatMoney(budget - spent)} left`;
}

budgetInput.addEventListener("input", () => {
    writeSetting("studentBudget", budgetInput.value);
    displayBudget();
});

// ----- CSV export -----
function toCSVCell(value) {
    let text = String(value ?? "");
    if (/^[=+\-@]/.test(text)) text = "'" + text; // block spreadsheet formulas
    return `"${text.replace(/"/g, '""')}"`;
}

function buildCSV() {
    const rows = [["Title", "Category", "Type", "Date", "Amount"]];
    transactions.forEach(t =>
        rows.push([t.title, t.category, t.type, t.date, t.amount]));
    return rows.map(row => row.map(toCSVCell).join(",")).join("\n");
}

document.getElementById("exportBtn").addEventListener("click", () => {
    const blob = new Blob(["\uFEFF" + buildCSV()], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "transactions.csv";
    link.click();
    URL.revokeObjectURL(link.href);
});

// ----- Dark mode -----
const themeToggle = document.getElementById("themeToggle");

function setTheme(dark) {
    document.body.classList.toggle("dark", dark);
    themeToggle.textContent = dark ? "☀️ Light mode" : "🌙 Dark mode";
}

themeToggle.addEventListener("click", () => {
    const dark = !document.body.classList.contains("dark");
    setTheme(dark);
    writeSetting("studentTheme", dark ? "dark" : "light");
});

setTheme(readSetting("studentTheme") === "dark");

// ----- Active sidebar link -----
const navLinks = document.querySelectorAll(".sidebar nav a");

navLinks.forEach(link => link.addEventListener("click", () => {
    navLinks.forEach(item => item.classList.toggle("active", item === link));
}));

// ----- Toast message (replaces browser alerts) -----
function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => toast.classList.remove("show"), 3000);
}

// ----- Clear all (useful for removing demo data) -----
document.getElementById("clearBtn").addEventListener("click", () => {
    if (!confirm("Delete ALL transactions? This cannot be undone.")) return;
    transactions = [];
    resetForm();
    saveData();
    updateDashboard();
    showToast("All transactions cleared.");
});

// Initial dashboard load
saveData();
updateDashboard();
