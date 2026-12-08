
const STORAGE_KEY = "fintrack_transactions_v1";
const THEME_KEY = "fintrack_theme_v1";

const form = document.getElementById("transaction-form");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const submitButton = document.getElementById("submit-btn");
const cancelButton = document.getElementById("cancel-btn");
const formTitle = document.getElementById("form-title");
const formMessage = document.getElementById("form-message");

let transactions = loadTransactions();
let editingId = null;
let toastTimer;

const categoryOptions = {
    income: [
        "Salary", "Freelance", "Business",
        "Investment", "Gift", "Other Income"
    ],
    expense: [
        "Food", "Travel", "Shopping", "Bills",
        "Entertainment", "Health", "Education",
        "Rent", "Other Expense"
    ]
};

function loadTransactions() {
    try {
        const stored = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );
        return Array.isArray(stored) ? stored : [];
    } catch (error) {
        console.error(error);
        return [];
    }
}

function saveTransactions() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(transactions)
    );
}

function formatMoney(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    }).format(value);
}

// Category changes according to transaction type
function updateCategories(selectedValue = "") {
    const options = categoryOptions[typeInput.value] || [];

    categoryInput.innerHTML =
        '<option value="">Select category</option>';

    options.forEach(category => {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        categoryInput.appendChild(option);
    });

    if (options.includes(selectedValue)) {
        categoryInput.value = selectedValue;
    }
}

// Reset form and keep date empty
function resetForm() {
    form.reset();

    editingId = null;
    typeInput.value = "income";

    updateCategories();
    categoryInput.value = "";
    dateInput.value = "";

    formTitle.textContent = "Add New Transaction ✨";
    submitButton.textContent = "➕ Add Transaction";
    cancelButton.hidden = true;
    formMessage.textContent = "";
}

function showToast(message) {
    const toast = document.getElementById("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2600);
}

// Calculate income, expense and balance
function renderSummary() {
    const income = transactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + item.amount, 0);

    const expense = transactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + item.amount, 0);

    document.getElementById("income").textContent =
        formatMoney(income);

    document.getElementById("expense").textContent =
        formatMoney(expense);

    document.getElementById("balance").textContent =
        formatMoney(income - expense);
}

// Category-wise expense chart
function renderChart() {
    const chart = document.getElementById("category-chart");
    const totals = {};

    transactions
        .filter(item => item.type === "expense")
        .forEach(item => {
            totals[item.category] =
                (totals[item.category] || 0) + item.amount;
        });

    const entries = Object.entries(totals)
        .sort((a, b) => b[1] - a[1]);

    chart.innerHTML = "";

    if (entries.length === 0) {
        chart.innerHTML =
            '<p class="empty-state">Add expenses to see your chart 🌸</p>';
        return;
    }

    const maxValue = Math.max(...entries.map(entry => entry[1]));

    entries.forEach(([category, total]) => {
        const row = document.createElement("div");
        row.className = "chart-row";

        const label = document.createElement("span");
        label.textContent = category;

        const track = document.createElement("div");
        track.className = "bar-track";

        const fill = document.createElement("div");
        fill.className = "bar-fill";
        fill.style.width = `${(total / maxValue) * 100}%`;

        track.appendChild(fill);

        const value = document.createElement("strong");
        value.textContent = formatMoney(total);

        row.append(label, track, value);
        chart.appendChild(row);
    });
}

// Display transaction history
function renderTransactions() {
    const tbody = document.getElementById("transaction-list");

    const search = document.getElementById("search")
        .value.trim().toLowerCase();

    const filter = document.getElementById("filter").value;
    const sort = document.getElementById("sort").value;

    let shown = transactions.filter(item => {
        const matchesSearch =
            `${item.description} ${item.category} ${item.date}`
                .toLowerCase().includes(search);

        const matchesType =
            filter === "all" || item.type === filter;

        return matchesSearch && matchesType;
    });

    shown.sort((a, b) => {
        if (sort === "oldest") {
            return a.date.localeCompare(b.date);
        }

        if (sort === "highest") {
            return b.amount - a.amount;
        }

        if (sort === "lowest") {
            return a.amount - b.amount;
        }

        return b.date.localeCompare(a.date);
    });

    tbody.innerHTML = "";

    document.getElementById("empty-transactions").hidden =
        shown.length > 0;

    shown.forEach(item => {
        const row = document.createElement("tr");

        const description = document.createElement("td");
        description.textContent = item.description;

        const category = document.createElement("td");
        category.textContent = item.category;

        const date = document.createElement("td");
        date.textContent = item.date;

        const type = document.createElement("td");
        const pill = document.createElement("span");

        pill.className = `type-pill type-${item.type}`;
        pill.textContent =
            item.type === "income" ? "Income" : "Expense";

        type.appendChild(pill);

        const amount = document.createElement("td");

        amount.className = item.type === "income"
            ? "amount-income"
            : "amount-expense";

        amount.textContent =
            `${item.type === "income" ? "+" : "−"}${formatMoney(item.amount)}`;

        const actions = document.createElement("td");

        const edit = document.createElement("button");
        edit.type = "button";
        edit.className = "action-btn";
        edit.textContent = "Edit";
        edit.addEventListener("click", () => {
            editTransaction(item.id);
        });

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "action-btn delete-btn";
        remove.textContent = "Delete";
        remove.addEventListener("click", () => {
            deleteTransaction(item.id);
        });

        actions.append(edit, remove);
        row.append(description, category, date, type, amount, actions);
        tbody.appendChild(row);
    });

    document.getElementById("transaction-count").textContent =
        `Showing ${shown.length} of ${transactions.length} transaction(s)`;
}

function renderAll() {
    renderSummary();
    renderChart();
    renderTransactions();
}

// Edit transaction
function editTransaction(id) {
    const item = transactions.find(transaction =>
        transaction.id === id
    );

    if (!item) return;

    editingId = id;

    descriptionInput.value = item.description;
    amountInput.value = item.amount;
    typeInput.value = item.type;

    updateCategories(item.category);
    dateInput.value = item.date;

    formTitle.textContent = "Edit Transaction ✏️";
    submitButton.textContent = "💾 Save Changes";
    cancelButton.hidden = false;

    formMessage.textContent = "";

    document.getElementById("add-transaction")
        .scrollIntoView({ behavior: "smooth" });
}

// Delete transaction
function deleteTransaction(id) {
    if (!confirm("Delete this transaction?")) return;

    transactions = transactions.filter(item => item.id !== id);

    saveTransactions();
    renderAll();

    if (editingId === id) {
        resetForm();
    }

    showToast("Transaction deleted.");
}

// Add and update transaction
form.addEventListener("submit", function(event) {
    event.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    if (
        !description ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !category ||
        !date
    ) {
        formMessage.textContent =
            "Please fill in all fields with a valid amount and date.";
        return;
    }

    if (editingId !== null) {
        const index = transactions.findIndex(item =>
            item.id === editingId
        );

        if (index !== -1) {
            transactions[index] = {
                ...transactions[index],
                description,
                amount,
                type,
                category,
                date
            };
        }

        showToast("Transaction updated successfully!");
    } else {
        transactions.push({
            id: (window.crypto && crypto.randomUUID)
                ? crypto.randomUUID()
                : String(Date.now()) + Math.random(),
            description,
            amount,
            type,
            category,
            date
        });

        showToast("Transaction added successfully!");
    }

    saveTransactions();
    renderAll();
    resetForm();
});

// Change category whenever type changes
typeInput.addEventListener("change", function() {
    updateCategories();
});

// Cancel editing
cancelButton.addEventListener("click", resetForm);

// Search, filter and sort
["search", "filter", "sort"].forEach(id => {
    document.getElementById(id).addEventListener(
        "input", renderTransactions
    );

    document.getElementById(id).addEventListener(
        "change", renderTransactions
    );
});

// Export transactions as CSV
document.getElementById("export-btn")
    .addEventListener("click", function() {

    if (transactions.length === 0) {
        showToast("No transactions to export yet.");
        return;
    }

    const rows = [
        ["Description", "Amount", "Type", "Category", "Date"],
        ...transactions.map(item => [
            item.description,
            item.amount,
            item.type,
            item.category,
            item.date
        ])
    ];

    const csv = rows.map(row =>
        row.map(value =>
            `"${String(value).replace(/"/g, '""')}"`
        ).join(",")
    ).join("\\n");

    const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "fintrack-transactions.csv";
    link.click();

    URL.revokeObjectURL(url);
    showToast("CSV exported.");
});

// Dark and light theme
const themeButton = document.getElementById("theme-toggle");

function applyTheme(theme) {
    document.body.classList.toggle("dark", theme === "dark");

    themeButton.textContent =
        theme === "dark" ? "☀️" : "🌙";
}

themeButton.addEventListener("click", function() {
    const nextTheme = document.body.classList.contains("dark")
        ? "light"
        : "dark";

    localStorage.setItem(THEME_KEY, nextTheme);
    applyTheme(nextTheme);
});

// Initial page setup
document.getElementById("today-date").textContent =
    new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium"
    }).format(new Date());

applyTheme(localStorage.getItem(THEME_KEY) || "light");

typeInput.value = "income";
updateCategories();
categoryInput.value = "";
dateInput.value = "";

renderAll();
