// ===========================
// Storage Keys
// ===========================
const STORAGE_KEYS = {
    TODOS: 'dashboard_todos',
    LINKS: 'dashboard_links',
    NOTES: 'dashboard_notes',
    SETTINGS: 'dashboard_settings',
    TIMER_STATS: 'dashboard_timer_stats',
    THEME: 'dashboard_theme',
};

// ===========================
// Settings State
// ===========================
let settings = {
    customName: '',
    timerDuration: 25,
    showWorldTime: false,
};

let timerStats = {
    sessionsCompleted: 0,
    totalSeconds: 0,
    lastResetDate: new Date().toDateString(),
};

// ===========================
// Greeting & Time
// ===========================
function updateGreeting() {
    const now = new Date();
    const hour = now.getHours();
    
    let greeting = 'Good Morning';
    if (hour >= 12 && hour < 17) {
        greeting = 'Good Afternoon';
    } else if (hour >= 17 && hour < 21) {
        greeting = 'Good Evening';
    } else if (hour >= 21 || hour < 5) {
        greeting = 'Good Night';
    }
    
    if (settings.customName) {
        greeting += `, ${settings.customName}`;
    }
    
    document.getElementById('greeting-text').textContent = greeting;
}

function updateDateTime() {
    const now = new Date();
    
    // Format time
    const timeString = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
    });
    document.getElementById('current-time').textContent = timeString;
    
    // Format date
    const dateString = now.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
    document.getElementById('current-date').textContent = dateString;
    
    if (settings.showWorldTime) {
        updateWorldTimeZones();
    }
}

function updateWorldTimeZones() {
    const timezones = [
        { name: 'NYC (EST)', offset: -5 },
        { name: 'London (GMT)', offset: 0 },
        { name: 'Paris (CET)', offset: 1 },
        { name: 'Tokyo (JST)', offset: 9 },
        { name: 'Sydney (AEDT)', offset: 11 },
        { name: 'Dubai (GST)', offset: 4 },
    ];
    
    const timezonesContainer = document.getElementById('time-zones');
    timezonesContainer.innerHTML = '';
    
    const now = new Date();
    
    timezones.forEach(tz => {
        const utcTime = now.getTime() + now.getTimezoneOffset() * 60000;
        const tzTime = new Date(utcTime + tz.offset * 3600000);
        
        const timeString = tzTime.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
        });
        
        const item = document.createElement('div');
        item.className = 'timezone-item';
        item.innerHTML = `
            <div class="timezone-name">${tz.name}</div>
            <div class="timezone-time">${timeString}</div>
        `;
        timezonesContainer.appendChild(item);
    });
}

function initGreeting() {
    updateGreeting();
    updateDateTime();
    setInterval(() => {
        updateGreeting();
        updateDateTime();
    }, 1000);
}

// ===========================
// Focus Timer
// ===========================
let timerState = {
    totalSeconds: 25 * 60,
    remainingSeconds: 25 * 60,
    isRunning: false,
    intervalId: null,
};

function formatTimerDisplay() {
    const minutes = Math.floor(timerState.remainingSeconds / 60);
    const seconds = timerState.remainingSeconds % 60;
    return {
        minutes: String(minutes).padStart(2, '0'),
        seconds: String(seconds).padStart(2, '0'),
    };
}

function updateTimerDisplay() {
    const { minutes, seconds } = formatTimerDisplay();
    document.getElementById('timer-minutes').textContent = minutes;
    document.getElementById('timer-seconds').textContent = seconds;
}

function updateTimerStatus(message) {
    document.getElementById('timer-status').textContent = message;
}

function startTimer() {
    if (timerState.isRunning || timerState.remainingSeconds === 0) return;
    
    timerState.isRunning = true;
    updateTimerStatus('⏱️ Timer Running...');
    
    timerState.intervalId = setInterval(() => {
        if (timerState.remainingSeconds > 0) {
            timerState.remainingSeconds--;
            updateTimerDisplay();
        } else {
            stopTimer();
            updateTimerStatus('✅ Time\'s Up!');
            completeTimerSession();
            playTimerAlert();
        }
    }, 1000);
}

function completeTimerSession() {
    timerStats.sessionsCompleted++;
    timerStats.totalSeconds += timerState.totalSeconds;
    saveTimerStats();
    updateTimerStats();
}

function stopTimer() {
    timerState.isRunning = false;
    if (timerState.intervalId) {
        clearInterval(timerState.intervalId);
        timerState.intervalId = null;
    }
    updateTimerStatus('⏸️ Paused');
}

function resetTimer() {
    stopTimer();
    const newDuration = settings.timerDuration * 60;
    timerState.totalSeconds = newDuration;
    timerState.remainingSeconds = newDuration;
    updateTimerDisplay();
    updateTimerStatus('Ready');
}

function playTimerAlert() {
    // Create a simple beep sound using Web Audio API
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
}

function saveTimerStats() {
    // Reset stats at midnight
    const today = new Date().toDateString();
    if (timerStats.lastResetDate !== today) {
        timerStats.sessionsCompleted = 0;
        timerStats.totalSeconds = 0;
        timerStats.lastResetDate = today;
    }
    localStorage.setItem(STORAGE_KEYS.TIMER_STATS, JSON.stringify(timerStats));
}

function loadTimerStats() {
    const saved = localStorage.getItem(STORAGE_KEYS.TIMER_STATS);
    if (saved) {
        try {
            timerStats = JSON.parse(saved);
        } catch (e) {
            console.error('Error loading timer stats:', e);
        }
    }
    
    // Reset stats if it's a new day
    const today = new Date().toDateString();
    if (timerStats.lastResetDate !== today) {
        timerStats.sessionsCompleted = 0;
        timerStats.totalSeconds = 0;
        timerStats.lastResetDate = today;
        saveTimerStats();
    }
}

function updateTimerStats() {
    const hours = Math.floor(timerStats.totalSeconds / 3600);
    const minutes = Math.floor((timerStats.totalSeconds % 3600) / 60);
    
    document.getElementById('sessions-completed').textContent = timerStats.sessionsCompleted;
    document.getElementById('total-focus-time').textContent = `${hours}h ${minutes}m`;
}

function initTimer() {
    loadTimerStats();
    updateTimerStats();
    
    const newDuration = settings.timerDuration * 60;
    timerState.totalSeconds = newDuration;
    timerState.remainingSeconds = newDuration;
    
    document.getElementById('timer-start').addEventListener('click', startTimer);
    document.getElementById('timer-stop').addEventListener('click', stopTimer);
    document.getElementById('timer-reset').addEventListener('click', resetTimer);
    updateTimerDisplay();
}

// ===========================
// To-Do List
// ===========================
let todoList = [];

function saveTodos() {
    localStorage.setItem(STORAGE_KEYS.TODOS, JSON.stringify(todoList));
}

function loadTodos() {
    const saved = localStorage.getItem(STORAGE_KEYS.TODOS);
    if (saved) {
        try {
            todoList = JSON.parse(saved);
        } catch (e) {
            console.error('Error loading todos:', e);
            todoList = [];
        }
    }
}

function generateTodoId() {
    return Date.now() + Math.random().toString(36).substr(2, 9);
}

function createTodoElement(todo) {
    const item = document.createElement('div');
    item.className = `todo-item ${todo.completed ? 'completed' : ''}`;
    item.dataset.id = todo.id;
    
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo-checkbox';
    checkbox.checked = todo.completed;
    checkbox.addEventListener('change', () => toggleTodoComplete(todo.id));
    
    const textContainer = document.createElement('div');
    textContainer.className = 'todo-text';
    
    const textDisplay = document.createElement('div');
    textDisplay.className = 'todo-text-display';
    textDisplay.textContent = todo.text;
    textDisplay.addEventListener('click', () => enterEditMode(todo.id));
    
    textContainer.appendChild(textDisplay);
    
    const actions = document.createElement('div');
    actions.className = 'todo-actions';
    
    const editBtn = document.createElement('button');
    editBtn.className = 'btn btn-primary';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => enterEditMode(todo.id));
    
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn btn-danger';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => deleteTodo(todo.id));
    
    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);
    
    item.appendChild(checkbox);
    item.appendChild(textContainer);
    item.appendChild(actions);
    
    return item;
}

function renderTodos() {
    const todoListContainer = document.getElementById('todo-list');
    todoListContainer.innerHTML = '';
    
    if (todoList.length === 0) {
        const emptyMessage = document.createElement('p');
        emptyMessage.style.textAlign = 'center';
        emptyMessage.style.color = 'var(--text-secondary)';
        emptyMessage.style.padding = '20px';
        emptyMessage.textContent = 'No tasks yet. Add one to get started!';
        todoListContainer.appendChild(emptyMessage);
        return;
    }
    
    todoList.forEach(todo => {
        todoListContainer.appendChild(createTodoElement(todo));
    });
}

function addTodo() {
    const input = document.getElementById('todo-input');
    const text = input.value.trim();
    
    if (text === '') {
        alert('Please enter a task');
        return;
    }
    
    // Prevent duplicate tasks
    const isDuplicate = todoList.some(t => t.text.toLowerCase() === text.toLowerCase());
    if (isDuplicate) {
        alert('This task already exists!');
        return;
    }
    
    const newTodo = {
        id: generateTodoId(),
        text: text,
        completed: false,
        createdAt: new Date().toISOString(),
    };
    
    todoList.push(newTodo);
    saveTodos();
    renderTodos();
    input.value = '';
    input.focus();
}

function toggleTodoComplete(id) {
    const todo = todoList.find(t => t.id === id);
    if (todo) {
        todo.completed = !todo.completed;
        saveTodos();
        renderTodos();
    }
}

function enterEditMode(id) {
    const todo = todoList.find(t => t.id === id);
    if (!todo) return;
    
    const todoElement = document.querySelector(`[data-id="${id}"]`);
    const textContainer = todoElement.querySelector('.todo-text');
    
    const editInput = document.createElement('input');
    editInput.type = 'text';
    editInput.className = 'todo-edit-input';
    editInput.value = todo.text;
    
    textContainer.innerHTML = '';
    textContainer.appendChild(editInput);
    editInput.focus();
    editInput.select();
    
    function saveEdit() {
        const newText = editInput.value.trim();
        if (newText !== '') {
            todo.text = newText;
            saveTodos();
            renderTodos();
        } else {
            renderTodos();
        }
    }
    
    editInput.addEventListener('blur', saveEdit);
    editInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            saveEdit();
        }
    });
    editInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            renderTodos();
        }
    });
}

function deleteTodo(id) {
    if (confirm('Are you sure you want to delete this task?')) {
        todoList = todoList.filter(t => t.id !== id);
        saveTodos();
        renderTodos();
    }
}

function initTodos() {
    loadTodos();
    renderTodos();
    
    const input = document.getElementById('todo-input');
    const addBtn = document.getElementById('add-todo-btn');
    
    addBtn.addEventListener('click', addTodo);
    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addTodo();
        }
    });
}

// ===========================
// Quick Links
// ===========================
let quickLinks = [];

function saveLinks() {
    localStorage.setItem(STORAGE_KEYS.LINKS, JSON.stringify(quickLinks));
}

function loadLinks() {
    const saved = localStorage.getItem(STORAGE_KEYS.LINKS);
    if (saved) {
        try {
            quickLinks = JSON.parse(saved);
        } catch (e) {
            console.error('Error loading links:', e);
            quickLinks = [];
        }
    }
}

function generateLinkId() {
    return Date.now() + Math.random().toString(36).substr(2, 9);
}

function createLinkElement(link) {
    const item = document.createElement('div');
    item.className = 'link-item';
    item.dataset.id = link.id;
    
    const content = document.createElement('div');
    content.className = 'link-item-content';
    
    const name = document.createElement('div');
    name.className = 'link-item-name';
    name.textContent = link.name;
    
    const url = document.createElement('a');
    url.className = 'link-item-url';
    url.href = link.url;
    url.target = '_blank';
    url.rel = 'noopener noreferrer';
    url.textContent = link.url;
    
    content.appendChild(name);
    content.appendChild(url);
    
    const actions = document.createElement('div');
    actions.className = 'link-item-actions';
    
    const openBtn = document.createElement('button');
    openBtn.className = 'btn btn-primary';
    openBtn.textContent = 'Open';
    openBtn.addEventListener('click', () => window.open(link.url, '_blank'));
    
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn btn-danger';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => deleteLink(link.id));
    
    actions.appendChild(openBtn);
    actions.appendChild(deleteBtn);
    
    item.appendChild(content);
    item.appendChild(actions);
    
    return item;
}

function renderLinks() {
    const linksContainer = document.getElementById('links-container');
    linksContainer.innerHTML = '';
    
    if (quickLinks.length === 0) {
        const emptyMessage = document.createElement('p');
        emptyMessage.style.textAlign = 'center';
        emptyMessage.style.color = 'var(--text-secondary)';
        emptyMessage.style.padding = '20px';
        emptyMessage.textContent = 'No quick links yet. Add your favorites!';
        linksContainer.appendChild(emptyMessage);
        return;
    }
    
    quickLinks.forEach(link => {
        linksContainer.appendChild(createLinkElement(link));
    });
}

function addLink() {
    const nameInput = document.getElementById('link-name');
    const urlInput = document.getElementById('link-url');
    
    const name = nameInput.value.trim();
    const url = urlInput.value.trim();
    
    if (name === '' || url === '') {
        alert('Please enter both link name and URL');
        return;
    }
    
    // Simple URL validation
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        alert('Please enter a valid URL (starting with http:// or https://)');
        return;
    }
    
    const newLink = {
        id: generateLinkId(),
        name: name,
        url: url,
        createdAt: new Date().toISOString(),
    };
    
    quickLinks.push(newLink);
    saveLinks();
    renderLinks();
    nameInput.value = '';
    urlInput.value = '';
    nameInput.focus();
}

function deleteLink(id) {
    if (confirm('Are you sure you want to delete this link?')) {
        quickLinks = quickLinks.filter(l => l.id !== id);
        saveLinks();
        renderLinks();
    }
}

function initLinks() {
    loadLinks();
    renderLinks();
    
    const addBtn = document.getElementById('add-link-btn');
    const nameInput = document.getElementById('link-name');
    const urlInput = document.getElementById('link-url');
    
    addBtn.addEventListener('click', addLink);
    
    nameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            urlInput.focus();
        }
    });
    
    urlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addLink();
        }
    });
}

// ===========================
// Notes
// ===========================
let notesAutosaveTimer = null;

function saveNotes() {
    const notesText = document.getElementById('notes-textarea').value;
    localStorage.setItem(STORAGE_KEYS.NOTES, notesText);
    
    const statusEl = document.getElementById('notes-autosave');
    statusEl.textContent = 'Saved';
    statusEl.style.color = 'var(--success-color)';
    
    clearTimeout(notesAutosaveTimer);
    notesAutosaveTimer = setTimeout(() => {
        statusEl.textContent = 'Saved';
    }, 2000);
}

function loadNotes() {
    const saved = localStorage.getItem(STORAGE_KEYS.NOTES);
    if (saved) {
        document.getElementById('notes-textarea').value = saved;
    }
}

function initNotes() {
    loadNotes();
    
    const notesTextarea = document.getElementById('notes-textarea');
    notesTextarea.addEventListener('input', () => {
        const statusEl = document.getElementById('notes-autosave');
        statusEl.textContent = 'Saving...';
        statusEl.style.color = 'var(--warning-color)';
        
        clearTimeout(notesAutosaveTimer);
        notesAutosaveTimer = setTimeout(saveNotes, 1000);
    });
}

// ===========================
// Settings & Theme
// ===========================
function saveSettings() {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

function loadSettings() {
    const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (saved) {
        try {
            settings = JSON.parse(saved);
        } catch (e) {
            console.error('Error loading settings:', e);
        }
    }
}

function loadTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'dark') {
        document.body.classList.add('dark-mode');
        document.getElementById('theme-toggle').textContent = '☀️';
    }
}

function toggleTheme() {
    const body = document.body;
    body.classList.toggle('dark-mode');
    
    const isDarkMode = body.classList.contains('dark-mode');
    document.getElementById('theme-toggle').textContent = isDarkMode ? '☀️' : '🌙';
    localStorage.setItem(STORAGE_KEYS.THEME, isDarkMode ? 'dark' : 'light');
}

function openSettings() {
    const modal = document.getElementById('settings-modal');
    modal.classList.remove('hidden');
    modal.classList.add('visible');
    
    document.getElementById('custom-name').value = settings.customName;
    document.getElementById('timer-duration').value = settings.timerDuration;
    document.getElementById('show-world-time').checked = settings.showWorldTime;
}

function closeSettings() {
    const modal = document.getElementById('settings-modal');
    modal.classList.add('hidden');
    modal.classList.remove('visible');
}

function saveSettingsFromModal() {
    settings.customName = document.getElementById('custom-name').value;
    settings.timerDuration = parseInt(document.getElementById('timer-duration').value) || 25;
    settings.showWorldTime = document.getElementById('show-world-time').checked;
    
    saveSettings();
    closeSettings();
    
    // Update UI
    updateGreeting();
    resetTimer();
    
    // Show/hide world time zones
    const worldTimeEl = document.getElementById('world-time');
    if (settings.showWorldTime) {
        worldTimeEl.classList.remove('hidden');
        updateWorldTimeZones();
    } else {
        worldTimeEl.classList.add('hidden');
    }
    
    alert('Settings saved successfully!');
}

function initSettings() {
    loadSettings();
    loadTheme();
    
    const themeToggle = document.getElementById('theme-toggle');
    const settingsBtn = document.getElementById('settings-btn');
    const closeModalBtn = document.getElementById('close-modal');
    const saveSettingsBtn = document.getElementById('save-settings');
    const modal = document.getElementById('settings-modal');
    
    themeToggle.addEventListener('click', toggleTheme);
    settingsBtn.addEventListener('click', openSettings);
    closeModalBtn.addEventListener('click', closeSettings);
    saveSettingsBtn.addEventListener('click', saveSettingsFromModal);
    
    // Close modal when clicking outside
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeSettings();
        }
    });
    
    // Update greeting and world time if showing
    if (settings.showWorldTime) {
        const worldTimeEl = document.getElementById('world-time');
        worldTimeEl.classList.remove('hidden');
        updateWorldTimeZones();
    }
}

// ===========================
// Initialize App
// ===========================
document.addEventListener('DOMContentLoaded', () => {
    initSettings();
    initGreeting();
    initTimer();
    initTodos();
    initLinks();
    initNotes();
});
