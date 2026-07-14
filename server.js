const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const TODOS_FILE = path.join(__dirname, 'todos.json');
const INCOME_FILE = path.join(__dirname, 'income.json');

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// --- TODOS LOGIC ---
function readTodos() {
    try {
        if (!fs.existsSync(TODOS_FILE)) {
            fs.writeFileSync(TODOS_FILE, JSON.stringify([]));
        }
        const data = fs.readFileSync(TODOS_FILE, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error("Error reading todos:", err);
        return [];
    }
}

function writeTodos(todos) {
    fs.writeFileSync(TODOS_FILE, JSON.stringify(todos, null, 2));
}

app.get('/api/todos', (req, res) => {
    res.json(readTodos());
});

app.put('/api/todos/:id', (req, res) => {
    const todos = readTodos();
    const todoId = req.params.id;
    const { completed } = req.body;
    
    const todoIndex = todos.findIndex(t => t.id === todoId);
    if (todoIndex !== -1) {
        todos[todoIndex].completed = completed;
        todos[todoIndex].updatedAt = new Date().toISOString();
        writeTodos(todos);
        res.json(todos[todoIndex]);
    } else {
        res.status(404).json({ error: "Todo not found" });
    }
});

app.post('/api/todos', (req, res) => {
    const todos = readTodos();
    const newTodo = {
        id: Date.now().toString(),
        text: req.body.text,
        completed: false,
        createdAt: new Date().toISOString()
    };
    todos.push(newTodo);
    writeTodos(todos);
    res.status(201).json(newTodo);
});


// --- INCOME LOGIC ---
function readIncome() {
    try {
        if (!fs.existsSync(INCOME_FILE)) {
            fs.writeFileSync(INCOME_FILE, JSON.stringify([]));
        }
        const data = fs.readFileSync(INCOME_FILE, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error("Error reading income:", err);
        return [];
    }
}

function writeIncome(income) {
    fs.writeFileSync(INCOME_FILE, JSON.stringify(income, null, 2));
}

app.get('/api/income', (req, res) => {
    res.json(readIncome());
});

app.post('/api/income', (req, res) => {
    const incomeList = readIncome();
    const newIncome = {
        id: Date.now().toString(),
        date: req.body.date,
        amount: parseFloat(req.body.amount) || 0,
        usdAmount: parseFloat(req.body.usdAmount) || 0,
        currency: req.body.currency || 'USD',
        source: req.body.source,
        createdAt: new Date().toISOString()
    };
    incomeList.push(newIncome);
    writeIncome(incomeList);
    res.status(201).json(newIncome);
});

app.delete('/api/income/:id', (req, res) => {
    const incomeList = readIncome();
    const incomeId = req.params.id;
    
    const filteredIncome = incomeList.filter(i => i.id !== incomeId);
    
    if (filteredIncome.length !== incomeList.length) {
        writeIncome(filteredIncome);
        res.status(200).json({ success: true });
    } else {
        res.status(404).json({ error: "Income entry not found" });
    }
});


app.listen(PORT, () => {
    console.log(`To-Do list app listening at http://localhost:${PORT}`);
});
