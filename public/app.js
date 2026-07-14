const todoListElement = document.getElementById('todo-list');
const emptyStateElement = document.getElementById('empty-state');
const incomeListElement = document.getElementById('income-list');
const progressBarFill = document.getElementById('progress-bar-fill');
const currentIncomeLabel = document.getElementById('current-income-label');
const currentIncomeCadLabel = document.getElementById('current-income-cad-label');
const addIncomeForm = document.getElementById('add-income-form');
const addTaskForm = document.getElementById('add-task-form');

let currentTodos = [];
let currentIncome = [];

const API_TODOS_URL = 'http://localhost:3000/api/todos';
const API_INCOME_URL = 'http://localhost:3000/api/income';
const INCOME_GOAL = 5000;

// Set default date for income form to today
document.getElementById('income-date').valueAsDate = new Date();

// Checkmark SVG
const checkmarkSVG = `
<svg viewBox="0 0 24 24">
    <polyline points="20 6 9 17 4 12"></polyline>
</svg>
`;

// --- TODOS LOGIC ---
async function fetchTodos() {
    try {
        const response = await fetch(API_TODOS_URL);
        const todos = await response.json();
        
        if (JSON.stringify(todos) !== JSON.stringify(currentTodos)) {
            currentTodos = todos;
            renderTodos();
        }
    } catch (err) {
        console.error("Failed to fetch todos:", err);
    }
}

async function toggleTodo(id, currentStatus) {
    const todoIndex = currentTodos.findIndex(t => t.id === id);
    if (todoIndex > -1) {
        currentTodos[todoIndex].completed = !currentStatus;
        
        const todoElement = document.getElementById(`todo-${id}`);
        if (todoElement) {
            if (!currentStatus) {
                todoElement.classList.add('completed');
                fireConfetti(todoElement);
            } else {
                todoElement.classList.remove('completed');
            }
        }
    }

    try {
        await fetch(`${API_TODOS_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ completed: !currentStatus })
        });
    } catch (err) {
        console.error("Failed to update todo:", err);
        fetchTodos(); 
    }
}

function renderTodos() {
    todoListElement.innerHTML = '';
    
    const sortedTodos = [...currentTodos].sort((a, b) => {
        if (a.completed === b.completed) return 0;
        return a.completed ? 1 : -1;
    });

    if (sortedTodos.length === 0) {
        emptyStateElement.classList.remove('hidden');
    } else {
        emptyStateElement.classList.add('hidden');
        
        sortedTodos.forEach((todo, index) => {
            const todoItem = document.createElement('div');
            todoItem.className = `todo-item ${todo.completed ? 'completed' : ''}`;
            todoItem.id = `todo-${todo.id}`;
            todoItem.style.animationDelay = `${index * 0.05}s`;
            
            const checkbox = document.createElement('div');
            checkbox.className = 'todo-checkbox';
            checkbox.innerHTML = checkmarkSVG;
            
            const text = document.createElement('span');
            text.className = 'todo-text';
            text.textContent = todo.text;
            
            todoItem.appendChild(checkbox);
            todoItem.appendChild(text);
            
            todoItem.addEventListener('click', () => {
                toggleTodo(todo.id, todo.completed);
            });
            
            todoListElement.appendChild(todoItem);
        });
    }
}

addTaskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const textInput = document.getElementById('task-input');
    const text = textInput.value.trim();
    
    if (text) {
        try {
            await fetch(API_TODOS_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text })
            });
            textInput.value = '';
            fetchTodos();
        } catch (err) {
            console.error("Failed to add task:", err);
        }
    }
});


// --- INCOME LOGIC ---
async function fetchIncome() {
    try {
        const response = await fetch(API_INCOME_URL);
        const incomeData = await response.json();
        
        if (JSON.stringify(incomeData) !== JSON.stringify(currentIncome)) {
            currentIncome = incomeData;
            renderIncome();
        }
    } catch (err) {
        console.error("Failed to fetch income:", err);
    }
}

async function deleteIncome(id) {
    try {
        await fetch(`${API_INCOME_URL}/${id}`, {
            method: 'DELETE'
        });
        fetchIncome();
    } catch (err) {
        console.error("Failed to delete income:", err);
    }
}

function renderIncome() {
    // Calculate Total USD
    const totalIncome = currentIncome.reduce((sum, item) => sum + parseFloat(item.usdAmount || item.amount), 0);
    const totalCAD = totalIncome * 1.42;
    
    // Update Labels and Bar
    currentIncomeLabel.textContent = `$${totalIncome.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 2})} USD`;
    currentIncomeCadLabel.textContent = `(~$${totalCAD.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 2})} CAD)`;
    
    let percentage = (totalIncome / INCOME_GOAL) * 100;
    if (percentage > 100) percentage = 100;
    
    progressBarFill.style.width = `${percentage}%`;

    // Goal Achieved State
    if (totalIncome >= INCOME_GOAL) {
        progressBarFill.classList.add('goal-achieved');
    } else {
        progressBarFill.classList.remove('goal-achieved');
    }

    // Render List
    incomeListElement.innerHTML = '';
    
    const sortedIncome = [...currentIncome].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    sortedIncome.forEach((item, index) => {
        const entry = document.createElement('div');
        entry.className = 'income-entry';
        entry.style.animationDelay = `${index * 0.05}s`;
        
        const details = document.createElement('div');
        details.className = 'income-details';
        
        const sourceSpan = document.createElement('span');
        sourceSpan.textContent = item.source;
        
        const dateSpan = document.createElement('span');
        dateSpan.className = 'income-date';
        dateSpan.textContent = item.date;
        
        details.appendChild(sourceSpan);
        details.appendChild(dateSpan);
        
        const rightDiv = document.createElement('div');
        rightDiv.className = 'income-right';
        
        const amountDiv = document.createElement('div');
        amountDiv.className = 'income-amount-text';
        
        let displayAmount = `+$${item.amount.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 2})}`;
        if (item.currency === 'CAD') {
            displayAmount += ` CAD (~$${item.usdAmount.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 2})} USD)`;
        } else {
            displayAmount += ' USD';
        }
        amountDiv.textContent = displayAmount;
        
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-delete';
        deleteBtn.textContent = '×';
        deleteBtn.title = "Delete entry";
        deleteBtn.onclick = () => deleteIncome(item.id);
        
        rightDiv.appendChild(amountDiv);
        rightDiv.appendChild(deleteBtn);
        
        entry.appendChild(details);
        entry.appendChild(rightDiv);
        
        incomeListElement.appendChild(entry);
    });
}

// Handle Form Submission
addIncomeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const date = document.getElementById('income-date').value;
    const amountStr = document.getElementById('income-amount').value;
    const source = document.getElementById('income-source').value;
    const currency = document.getElementById('income-currency').value;
    
    let amount = parseFloat(amountStr);
    let usdAmount = amount;
    if (currency === 'CAD') {
        usdAmount = amount / 1.42;
    }
    
    try {
        await fetch(API_INCOME_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ date, amount, usdAmount, currency, source })
        });
        
        // Clear form
        document.getElementById('income-amount').value = '';
        document.getElementById('income-source').value = '';
        
        // Fetch immediately
        fetchIncome();
        
        // Fire confetti from the submit button
        const btn = document.querySelector('.btn-submit');
        fireConfetti(btn);
        
    } catch (err) {
        console.error("Failed to add income:", err);
    }
});


// --- SHARED UTILS ---
function fireConfetti(element) {
    const rect = element.getBoundingClientRect();
    const x = (rect.left + rect.right) / 2 / window.innerWidth;
    const y = (rect.top + rect.bottom) / 2 / window.innerHeight;

    confetti({
        particleCount: 40,
        spread: 60,
        origin: { x, y },
        colors: ['#3b82f6', '#8b5cf6', '#10b981', '#fbbf24'],
        disableForReducedMotion: true
    });
}

function pollData() {
    fetchTodos();
    fetchIncome();
}

// Poll every 1 second
setInterval(pollData, 1000);

// Initial fetch
pollData();
