const API = '/api';

async function loadTasks() {
  const res = await fetch(`${API}/tasks`);
  const tasks = await res.json();
  const list = document.getElementById('taskList');
  if (!tasks.length) {
    list.innerHTML = '<li class="empty">Aucune tâche pour le moment.</li>';
    return;
  }
  list.innerHTML = tasks.map(t => `<li>${t.title}</li>`).join('');
}

async function addTask() {
  const input = document.getElementById('taskInput');
  const title = input.value.trim();
  if (!title) return;
  await fetch(`${API}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title })
  });
  input.value = '';
  loadTasks();
}

document.getElementById('taskInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') addTask();
});

loadTasks();
