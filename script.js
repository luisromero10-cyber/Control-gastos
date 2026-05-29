const expenseForm = document.getElementById('expense-form');
const descriptionInput = document.getElementById('description');
const amountInput = document.getElementById('amount');
const typeSelect = document.getElementById('type');
const expenseList = document.getElementById('expense-list');
const incomeValue = document.getElementById('income-value');
const expenseValue = document.getElementById('expense-value');
const balanceValue = document.getElementById('balance-value');
const chartCanvas = document.getElementById('budget-chart');
const emptyMessage = document.getElementById('empty-message');
const clearAllButton = document.getElementById('clear-all');
const filterButtons = document.querySelectorAll('.filter-btn');

const STORAGE_KEY = 'expenseTrackerData';
let expenses = [];
let activeFilter = 'all';

function formatCurrency(value) {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function saveExpenses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function loadExpenses() {
  const stored = localStorage.getItem(STORAGE_KEY);
  expenses = stored ? JSON.parse(stored) : [];
}

function calculateSummary() {
  const summary = expenses.reduce(
    (acc, item) => {
      if (item.type === 'income') acc.income += item.amount;
      else acc.expense += item.amount;
      return acc;
    },
    { income: 0, expense: 0 }
  );

  const balance = summary.income - summary.expense;
  incomeValue.textContent = formatCurrency(summary.income);
  expenseValue.textContent = formatCurrency(summary.expense);
  balanceValue.textContent = formatCurrency(balance);
  drawChart(summary.income, summary.expense);
}

function drawChart(income, expense) {
  if (!chartCanvas) return;
  const ctx = chartCanvas.getContext('2d');
  const width = chartCanvas.width;
  const height = chartCanvas.height;
  const radius = Math.min(width, height) / 2 - 24;
  const centerX = width / 2;
  const centerY = height / 2;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(0, 0, width, height);
  ctx.translate(0, 0);

  const total = income + expense;
  if (total <= 0) {
    ctx.fillStyle = '#6b7280';
    ctx.font = '600 18px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Sin datos', centerX, centerY - 12);
    ctx.font = '500 14px Inter, system-ui, sans-serif';
    ctx.fillText('Agrega tu primer movimiento', centerX, centerY + 18);
    return;
  }

  const segments = [
    { value: income, color: '#22c55e' },
    { value: expense, color: '#ef4444' },
  ];

  let startAngle = -Math.PI / 2;
  segments.forEach((segment) => {
    if (segment.value <= 0) return;
    const sliceAngle = (segment.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
    ctx.closePath();
    ctx.fillStyle = segment.color;
    ctx.fill();
    startAngle += sliceAngle;
  });

  ctx.beginPath();
  ctx.fillStyle = 'white';
  ctx.arc(centerX, centerY, radius * 0.56, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1d2341';
  ctx.font = '700 20px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(formatCurrency(total), centerX, centerY - 6);
  ctx.font = '500 14px Inter, system-ui, sans-serif';
  ctx.fillText('Total', centerX, centerY + 18);
}

function createExpenseItem(item) {
  const li = document.createElement('li');
  li.className = `expense-item ${item.type}`;
  li.dataset.id = item.id;

  const details = document.createElement('div');
  const title = document.createElement('span');
  title.textContent = item.description;
  const meta = document.createElement('span');
  meta.className = 'item-meta';
  meta.textContent = `${item.type === 'income' ? 'Ingreso' : 'Gasto'} • ${item.date}`;
  details.append(title, meta);

  const rightGroup = document.createElement('div');
  rightGroup.style.textAlign = 'right';

  const value = document.createElement('span');
  value.className = 'item-value';
  value.textContent = item.type === 'income' ? formatCurrency(item.amount) : `-${formatCurrency(item.amount)}`;
  const deleteButton = document.createElement('button');
  deleteButton.className = 'delete-btn';
  deleteButton.textContent = 'Eliminar';
  deleteButton.addEventListener('click', () => removeExpense(item.id));

  rightGroup.append(value, deleteButton);
  li.append(details, rightGroup);
  return li;
}

function renderExpenses() {
  expenseList.innerHTML = '';
  const filtered = expenses.filter((item) => activeFilter === 'all' || item.type === activeFilter);

  if (filtered.length === 0) {
    emptyMessage.style.display = 'block';
    return;
  }

  emptyMessage.style.display = 'none';
  filtered.forEach((item) => expenseList.appendChild(createExpenseItem(item)));
}

function addExpense(event) {
  event.preventDefault();

  const description = descriptionInput.value.trim();
  const amount = parseFloat(amountInput.value);
  const type = typeSelect.value;

  if (!description || Number.isNaN(amount) || amount <= 0) {
    alert('Por favor ingresa una descripción y un monto válido mayor a cero.');
    return;
  }

  const newItem = {
    id: Date.now().toString(),
    description,
    amount,
    type,
    date: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }),
  };

  expenses.unshift(newItem);
  saveExpenses();
  calculateSummary();
  renderExpenses();
  expenseForm.reset();
  descriptionInput.focus();
}

function removeExpense(id) {
  expenses = expenses.filter((item) => item.id !== id);
  saveExpenses();
  calculateSummary();
  renderExpenses();
}

function clearAll() {
  if (!expenses.length) return;
  const confirmed = confirm('¿Seguro que quieres borrar todos los movimientos?');
  if (!confirmed) return;
  expenses = [];
  saveExpenses();
  calculateSummary();
  renderExpenses();
}

function setFilter(filter) {
  activeFilter = filter;
  filterButtons.forEach((button) => button.classList.toggle('active', button.dataset.filter === filter));
  renderExpenses();
}

expenseForm.addEventListener('submit', addExpense);
clearAllButton.addEventListener('click', clearAll);
filterButtons.forEach((button) => {
  button.addEventListener('click', () => setFilter(button.dataset.filter));
});

loadExpenses();
calculateSummary();
renderExpenses();
