// ── State ──────────────────────────────────────────────
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'all';
let editingId = null; // tracks which task is being edited

// ── Save to localStorage ───────────────────────────────
function saveTasks() {
  localStorage.setItem('tasks', JSON.stringify(tasks));
}

// ── Add Task ───────────────────────────────────────────
function addTask() {
  const input    = document.getElementById('taskInput');
  const priority = document.getElementById('prioritySelect').value;
  const dueDate  = document.getElementById('dueDateInput').value;
  const text     = input.value.trim();

  if (!text) {
    input.focus();
    input.style.outline = '2px solid #ef4444';
    setTimeout(() => input.style.outline = '', 1000);
    return;
  }

  const task = {
    id:        Date.now(),
    text:      text,
    priority:  priority,
    dueDate:   dueDate,
    completed: false,
    createdAt: new Date().toISOString()
  };

  tasks.unshift(task);
  saveTasks();
  resetForm();
  renderTasks();
  input.focus();
}

// ── Reset add-task form ────────────────────────────────
function resetForm() {
  document.getElementById('taskInput').value = '';
  document.getElementById('dueDateInput').valueAsDate = new Date();
  document.getElementById('prioritySelect').value = 'medium';
  const btn = document.getElementById('formBtn');
  btn.textContent = '+ Add Task';
  btn.onclick = addTask;
  editingId = null;
}

// ── Open Edit Mode ─────────────────────────────────────
function openEdit(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  editingId = id;

  // Pre-fill the top form with this task's data
  document.getElementById('taskInput').value      = task.text;
  document.getElementById('prioritySelect').value = task.priority;
  document.getElementById('dueDateInput').value   = task.dueDate || '';

  // Change button to "Save Changes"
  const btn = document.getElementById('formBtn');
  btn.textContent = '✅ Save Changes';
  btn.onclick = saveEdit;

  // Scroll to top and focus input
  document.getElementById('taskInput').focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Highlight the card being edited
  renderTasks();
}

// ── Save Edited Task ───────────────────────────────────
function saveEdit() {
  const input    = document.getElementById('taskInput');
  const priority = document.getElementById('prioritySelect').value;
  const dueDate  = document.getElementById('dueDateInput').value;
  const text     = input.value.trim();

  if (!text) {
    input.focus();
    input.style.outline = '2px solid #ef4444';
    setTimeout(() => input.style.outline = '', 1000);
    return;
  }

  tasks = tasks.map(t =>
    t.id === editingId
      ? { ...t, text, priority, dueDate }
      : t
  );

  saveTasks();
  resetForm();
  renderTasks();
}

// ── Cancel Edit ────────────────────────────────────────
function cancelEdit() {
  resetForm();
  renderTasks();
}

// ── Toggle Complete ────────────────────────────────────
function toggleComplete(id) {
  tasks = tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
  saveTasks();
  renderTasks();
}

// ── Delete Task ────────────────────────────────────────
function deleteTask(id) {
  if (editingId === id) resetForm();
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderTasks();
}

// ── Clear Completed ────────────────────────────────────
function clearCompleted() {
  tasks = tasks.filter(t => !t.completed);
  saveTasks();
  renderTasks();
}

// ── Filter ─────────────────────────────────────────────
function filterTasks(filter, btn) {
  currentFilter = filter;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderTasks();
}

function getFilteredTasks() {
  switch (currentFilter) {
    case 'active':    return tasks.filter(t => !t.completed);
    case 'completed': return tasks.filter(t => t.completed);
    case 'high':      return tasks.filter(t => t.priority === 'high');
    case 'medium':    return tasks.filter(t => t.priority === 'medium');
    case 'low':       return tasks.filter(t => t.priority === 'low');
    default:          return tasks;
  }
}

// ── Due Date Display ───────────────────────────────────
function formatDueDate(dateStr) {
  if (!dateStr) return null;
  const due   = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff  = Math.ceil((due - today) / (1000 * 60 * 60 * 24));

  if (diff < 0)   return { label: `Overdue by ${Math.abs(diff)} day(s)`, overdue: true };
  if (diff === 0) return { label: 'Due today', overdue: true };
  if (diff === 1) return { label: 'Due tomorrow', overdue: false };
  return {
    label: `Due ${due.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
    overdue: false
  };
}

// ── Render ─────────────────────────────────────────────
function renderTasks() {
  const list     = document.getElementById('taskList');
  const footer   = document.getElementById('footer');
  const filtered = getFilteredTasks();

  // Summary
  const remaining = tasks.filter(t => !t.completed).length;
  const completed = tasks.filter(t => t.completed).length;
  document.getElementById('taskSummary').textContent =
    `${remaining} task${remaining !== 1 ? 's' : ''} remaining`;

  // Show cancel button if editing
  const cancelRow = document.getElementById('cancelRow');
  cancelRow.style.display = editingId ? 'flex' : 'none';

  // Footer
  if (completed > 0) {
    footer.style.display = 'flex';
    document.getElementById('completedCount').textContent = `${completed} completed`;
  } else {
    footer.style.display = 'none';
  }

  // Empty state
  if (filtered.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">${tasks.length === 0 ? '📝' : '🔍'}</div>
        <p>${tasks.length === 0 ? 'No tasks yet. Add one above!' : 'No tasks match this filter.'}</p>
      </div>`;
    return;
  }

  // Sort: incomplete first, then by priority
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  const sorted = [...filtered].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });

  list.innerHTML = sorted.map(task => {
    const due       = formatDueDate(task.dueDate);
    const isEditing = task.id === editingId;
    return `
      <div class="task-card priority-${task.priority} ${task.completed ? 'completed' : ''} ${isEditing ? 'editing' : ''}">

        <div class="task-check ${task.completed ? 'checked' : ''}"
             onclick="toggleComplete(${task.id})"></div>

        <div class="task-body">
          <p class="task-text">${escapeHTML(task.text)}</p>
          <div class="task-meta">
            <span class="priority-badge badge-${task.priority}">
              ${task.priority === 'high' ? '🔴' : task.priority === 'medium' ? '🟡' : '🟢'}
              ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
            </span>
            ${due ? `<span class="due-date ${due.overdue ? 'overdue' : ''}">📅 ${due.label}</span>` : ''}
            ${isEditing ? '<span class="editing-badge">✏️ Editing...</span>' : ''}
          </div>
        </div>

        <div class="task-actions">
          <button class="action-btn edit-btn" onclick="openEdit(${task.id})" title="Edit task">✏️</button>
          <button class="action-btn delete-btn" onclick="deleteTask(${task.id})" title="Delete task">🗑</button>
        </div>

      </div>`;
  }).join('');
}

// ── Security: prevent XSS ─────────────────────────────
function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ── Dark Mode ──────────────────────────────────────────
function toggleTheme() {
  const html   = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  html.setAttribute('data-theme', isDark ? 'light' : 'dark');
  document.getElementById('themeIcon').textContent = isDark ? '🌙' : '☀️';
  localStorage.setItem('theme', isDark ? 'light' : 'dark');
}

// ── Init ───────────────────────────────────────────────
(function init() {
  const savedTheme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  document.getElementById('themeIcon').textContent = savedTheme === 'dark' ? '☀️' : '🌙';

  document.getElementById('dueDateInput').valueAsDate = new Date();

  document.getElementById('taskInput').addEventListener('keypress', e => {
    if (e.key === 'Enter') {
      editingId ? saveEdit() : addTask();
    }
  });

  renderTasks();
})();