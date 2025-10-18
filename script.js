// Selectors
const form = document.getElementById('transaction-form');
const typeEl = document.getElementById('type');
const dateEl = document.getElementById('date');
const descriptionEl = document.getElementById('description');
const categoryEl = document.getElementById('category');
const amountEl = document.getElementById('amount');
const errorMessage = document.getElementById('error-message');
const transactionTbody = document.getElementById('transaction-tbody');
const totalIncomeEl = document.getElementById('total-income');
const totalExpensesEl = document.getElementById('total-expenses');
const netIncomeEl = document.getElementById('net-income');
const filterCategoryEl = document.getElementById('filter-category');
const submitBtn = document.getElementById('submit-btn');
const editIdEl = document.getElementById('edit-id');

let transactions = []; // Will hold all transactions
let isEditing = false;

// Load transactions from local storage on window load
window.onload = () => {
  const storedTransactions = localStorage.getItem('transactions');
  if (storedTransactions) {
    transactions = JSON.parse(storedTransactions);
  }
  renderTransactions();
  updateSummary();
  renderChart();
};

// Validate inputs; return string error or empty if valid
function validateInputs() {
  if (!typeEl.value) return 'Please select transaction type.';
  if (!dateEl.value) return 'Please select a date.';
  if (!descriptionEl.value.trim()) return 'Please enter a description.';
  if (!categoryEl.value) return 'Please select a category.';
  if (!amountEl.value || isNaN(amountEl.value) || Number(amountEl.value) <= 0)
    return 'Please enter a valid positive amount.';
  return '';
}

// Clear input fields
function clearInputs() {
  typeEl.value = '';
  dateEl.value = '';
  descriptionEl.value = '';
  categoryEl.value = '';
  amountEl.value = '';
  editIdEl.value = '';
  errorMessage.textContent = '';
  submitBtn.textContent = 'Add Transaction';
  isEditing = false;
}

// Save transactions to localStorage
function saveTransactions() {
  localStorage.setItem('transactions', JSON.stringify(transactions));
}

// Render transaction rows in table
function renderTransactions(filterCategory = 'All') {
  transactionTbody.innerHTML = '';

  let filteredTransactions = transactions;
  if (filterCategory !== 'All') {
    filteredTransactions = transactions.filter(txn => txn.category === filterCategory);
  }

  if (filteredTransactions.length === 0) {
    transactionTbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">No transactions found.</td></tr>`;
    return;
  }

  filteredTransactions.forEach((txn) => {
    const tr = document.createElement('tr');

    tr.innerHTML = `
      <td data-label="Date">${txn.date}</td>
      <td data-label="Description">${txn.description}</td>
      <td data-label="Category">${txn.category}</td>
      <td data-label="Type">${txn.type.charAt(0).toUpperCase() + txn.type.slice(1)}</td>
      <td data-label="Amount">${txn.amount.toFixed(2)}</td>
      <td class="actions" data-label="Actions">
        <button class="edit-btn" data-id="${txn.id}">Edit</button>
        <button class="delete-btn" data-id="${txn.id}">Delete</button>
      </td>
    `;
    transactionTbody.appendChild(tr);
  });

  // Attach event listeners for edit and delete buttons dynamically
  document.querySelectorAll('.edit-btn').forEach(btn => btn.addEventListener('click', onEditTransaction));
  document.querySelectorAll('.delete-btn').forEach(btn => btn.addEventListener('click', onDeleteTransaction));
}

// Calculate totals and update summary display
function updateSummary() {
  const totalIncome = transactions
    .filter(txn => txn.type === 'income')
    .reduce((sum, txn) => sum + txn.amount, 0);

  const totalExpenses = transactions
    .filter(txn => txn.type === 'expense')
    .reduce((sum, txn) => sum + txn.amount, 0);

  totalIncomeEl.textContent = totalIncome.toFixed(2);
  totalExpensesEl.textContent = totalExpenses.toFixed(2);
  netIncomeEl.textContent = (totalIncome - totalExpenses).toFixed(2);
}

// Handle form submission for add/edit
form.addEventListener('submit', e => {
  e.preventDefault();

  const error = validateInputs();
  if (error) {
    errorMessage.textContent = error;
    return;
  }

  const txnData = {
    id: isEditing ? editIdEl.value : Date.now().toString(),
    type: typeEl.value,
    date: dateEl.value,
    description: descriptionEl.value.trim(),
    category: categoryEl.value,
    amount: Number(amountEl.value),
  };

  if (isEditing) {
    // Update existing transaction
    const idx = transactions.findIndex(txn => txn.id === txnData.id);
    if (idx > -1) {
      transactions[idx] = txnData;
    }
  } else {
    // Add new transaction
    transactions.push(txnData);
  }

  saveTransactions();
  renderTransactions(filterCategoryEl.value);
  updateSummary();
  renderChart();

  clearInputs();
});

// Edit transaction
function onEditTransaction(e) {
  const id = e.target.getAttribute('data-id');
  const txn = transactions.find(t => t.id === id);
  if (!txn) return;

  isEditing = true;
  editIdEl.value = txn.id;
  typeEl.value = txn.type;
  dateEl.value = txn.date;
  descriptionEl.value = txn.description;
  categoryEl.value = txn.category;
  amountEl.value = txn.amount;
  submitBtn.textContent = 'Update Transaction';
  errorMessage.textContent = '';
}

// Delete transaction
function onDeleteTransaction(e) {
  const id = e.target.getAttribute('data-id');
  transactions = transactions.filter(txn => txn.id !== id);
  saveTransactions();
  renderTransactions(filterCategoryEl.value);
  updateSummary();
  renderChart();
}

// Filter transactions by category
filterCategoryEl.addEventListener('change', () => {
  renderTransactions(filterCategoryEl.value);
});

// Chart.js setup
let chartInstance = null;
function renderChart() {
  // Aggregate expense amounts by category
  const expenseData = {};
  transactions.forEach(txn => {
    if (txn.type === 'expense') {
      if (!expenseData[txn.category]) expenseData[txn.category] = 0;
      expenseData[txn.category] += txn.amount;
    }
  });

  const categories = Object.keys(expenseData);
  const amounts = Object.values(expenseData);

  const ctx = document.getElementById('expense-chart').getContext('2d');

  if (chartInstance) {
    chartInstance.destroy();
  }

  chartInstance = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: categories,
      datasets: [{
        label: 'Expenses by Category',
        data: amounts,
        backgroundColor: [
          '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40', '#C9CBCF'
        ],
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: 'right'
        }
      }
    }
  });
}
