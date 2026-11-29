const state = {
  tasks: [],
  stats: { total: 0, active: 0, completed: 0 },
  pagination: { page: 1, limit: 5, total: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false },
  filter: 'all',
  search: '',
  sortBy: 'id',
  order: 'asc',
  editingId: null,
};

const els = {
  form: document.getElementById('task-form'),
  taskId: document.getElementById('task-id'),
  title: document.getElementById('task-title'),
  description: document.getElementById('task-description'),
  completedField: document.getElementById('completed-field'),
  completed: document.getElementById('task-completed'),
  submitBtn: document.getElementById('submit-btn'),
  cancelEditBtn: document.getElementById('cancel-edit-btn'),
  formError: document.getElementById('form-error'),
  statusBanner: document.getElementById('status-banner'),

  taskList: document.getElementById('task-list'),
  emptyState: document.getElementById('empty-state'),
  searchInput: document.getElementById('search-input'),
  filterButtons: document.querySelectorAll('.filter-btn'),
  sortBy: document.getElementById('sort-by'),
  sortOrder: document.getElementById('sort-order'),
  prevPageBtn: document.getElementById('prev-page-btn'),
  nextPageBtn: document.getElementById('next-page-btn'),
  pageIndicator: document.getElementById('page-indicator'),

  statTotal: document.getElementById('stat-total'),
  statActive: document.getElementById('stat-active'),
  statCompleted: document.getElementById('stat-completed'),
  editionDate: document.getElementById('edition-date'),

  confirmModal: document.getElementById('confirm-modal'),
  confirmTitle: document.getElementById('confirm-title'),
  confirmMessage: document.getElementById('confirm-message'),
  confirmCancelBtn: document.getElementById('confirm-cancel-btn'),
  confirmOkBtn: document.getElementById('confirm-ok-btn'),
};

let pendingToggleTask = null;

if (els.editionDate) {
  els.editionDate.textContent = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

let statusTimer = null;
let searchDebounce = null;

function showFormError(message) {
  els.formError.textContent = message;
  els.formError.classList.remove('hidden');
}

function clearFormError() {
  els.formError.textContent = '';
  els.formError.classList.add('hidden');
}

function showStatus(message) {
  els.statusBanner.textContent = message;
  els.statusBanner.classList.remove('hidden');
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => {
    els.statusBanner.classList.add('hidden');
  }, 3000);
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const details = Array.isArray(data.details) ? ` ${data.details.join(' ')}` : '';
    throw new Error((data.error || 'Request failed') + details);
  }
  return data;
}

function resetForm() {
  state.editingId = null;
  els.taskId.value = '';
  els.form.reset();
  els.submitBtn.textContent = 'Add';
  els.completedField.classList.add('hidden');
  els.cancelEditBtn.classList.add('hidden');
  clearFormError();
}

function startEdit(task) {
  state.editingId = task.id;
  els.taskId.value = String(task.id);
  els.title.value = task.title;
  els.description.value = task.description;
  els.completed.checked = Boolean(task.completed);
  els.submitBtn.textContent = 'Save';
  els.completedField.classList.remove('hidden');
  els.cancelEditBtn.classList.remove('hidden');
  clearFormError();
  els.title.focus();
}

function formatDate(isoString) {
  const date = new Date(isoString);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
}

function renderStatsAndPagination() {
  els.statTotal.textContent = String(state.stats.total);
  els.statActive.textContent = String(state.stats.active);
  els.statCompleted.textContent = String(state.stats.completed);

  const { page, totalPages, total, hasPrevPage, hasNextPage } = state.pagination;
  els.pageIndicator.textContent = `Page ${page} of ${totalPages} · ${total} ${total === 1 ? 'item' : 'items'}`;
  els.prevPageBtn.disabled = !hasPrevPage;
  els.nextPageBtn.disabled = !hasNextPage;
}

function createTaskRow(task) {
  const li = document.createElement('li');
  li.className = `task-row${task.completed ? ' completed' : ''}`;

  const checkBtn = document.createElement('button');
  checkBtn.type = 'button';
  checkBtn.className = 'check-btn';
  checkBtn.setAttribute('aria-label', task.completed ? `Reopen ${task.title}` : `Complete ${task.title}`);
  checkBtn.setAttribute('aria-pressed', String(Boolean(task.completed)));
  checkBtn.textContent = task.completed ? '✓' : '';
  checkBtn.addEventListener('click', () => openToggleConfirm(task));

  const body = document.createElement('div');
  body.className = 'task-body';

  const title = document.createElement('div');
  title.className = 'task-title';
  title.textContent = task.title;

  const desc = document.createElement('div');
  desc.className = 'task-desc';
  desc.textContent = task.description;

  const meta = document.createElement('div');
  meta.className = 'task-meta';
  meta.textContent = `#${task.id} · ${formatDate(task.updatedAt)}`;

  body.append(title, desc, meta);

  const actions = document.createElement('div');
  actions.className = 'row-actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'link-btn';
  editBtn.textContent = 'Edit';
  editBtn.addEventListener('click', () => startEdit(task));

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'link-btn link-btn-danger';
  deleteBtn.textContent = 'Delete';
  deleteBtn.addEventListener('click', () => handleDelete(task.id));

  actions.append(editBtn, deleteBtn);
  li.append(checkBtn, body, actions);

  return li;
}

function renderTasks() {
  renderStatsAndPagination();
  els.taskList.replaceChildren(...state.tasks.map(createTaskRow));

  if (state.tasks.length === 0) {
    els.emptyState.classList.remove('hidden');
    const note = els.emptyState.querySelector('.empty-note');
    if (state.search.trim()) {
      note.textContent = 'Not found.';
    } else if (state.stats.total === 0) {
      note.textContent = 'Your to-do sheet is blank. Add a task above to begin.';
    } else {
      note.textContent = 'No tasks match this filter.';
    }
  } else {
    els.emptyState.classList.add('hidden');
  }
}

async function loadTasks() {
  const params = new URLSearchParams({
    page: String(state.pagination.page),
    limit: String(state.pagination.limit),
    sortBy: state.sortBy,
    order: state.order,
  });

  if (state.filter === 'active') params.set('completed', 'false');
  if (state.filter === 'completed') params.set('completed', 'true');
  if (state.search.trim()) params.set('search', state.search.trim());

  try {
    const response = await fetch(`/tasks?${params.toString()}`);
    const data = await response.json().catch(() => ({}));

    if (response.status === 404 && state.search.trim()) {
      state.tasks = data.tasks || [];
      if (data.pagination) state.pagination = data.pagination;
      if (data.stats) state.stats = data.stats;
      clearFormError();
      renderTasks();
      return;
    }

    if (!response.ok) {
      const details = Array.isArray(data.details) ? ` ${data.details.join(' ')}` : '';
      throw new Error((data.error || 'Request failed') + details);
    }

    state.tasks = data.tasks;
    state.pagination = data.pagination;
    state.stats = data.stats;
    renderTasks();
  } catch (err) {
    showFormError(err.message);
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  clearFormError();

  const payload = {
    title: els.title.value.trim(),
    description: els.description.value.trim(),
  };

  if (!payload.title || !payload.description) {
    showFormError('Please provide both a title and a description.');
    return;
  }

  try {
    if (state.editingId !== null) {
      payload.completed = els.completed.checked;
      await apiRequest(`/tasks/${state.editingId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      showStatus(`Saved task #${state.editingId}.`);
    } else {
      const created = await apiRequest('/tasks', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      showStatus(`Added task #${created.id}.`);
    }

    resetForm();
    await loadTasks();
  } catch (err) {
    showFormError(err.message);
  }
}

function openToggleConfirm(task) {
  pendingToggleTask = task;
  if (!task.completed) {
    els.confirmTitle.textContent = 'Mark task as completed?';
    els.confirmMessage.textContent = `Are you sure you want to mark "${task.title}" as completed?`;
    els.confirmOkBtn.textContent = 'Yes, Complete';
  } else {
    els.confirmTitle.textContent = 'Reopen completed task?';
    els.confirmMessage.textContent = `Do you want to move "${task.title}" back to active tasks?`;
    els.confirmOkBtn.textContent = 'Yes, Reopen';
  }
  els.confirmModal.classList.remove('hidden');
  els.confirmOkBtn.focus();
}

function closeToggleConfirm() {
  pendingToggleTask = null;
  els.confirmModal.classList.add('hidden');
}

async function handleToggleComplete(task) {
  clearFormError();
  try {
    await apiRequest(`/tasks/${task.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        title: task.title,
        description: task.description,
        completed: !task.completed,
      }),
    });
    showStatus(`Marked task #${task.id} as ${!task.completed ? 'done' : 'active'}.`);
    await loadTasks();
  } catch (err) {
    showFormError(err.message);
  }
}

async function handleDelete(id) {
  clearFormError();
  try {
    await apiRequest(`/tasks/${id}`, { method: 'DELETE' });
    if (state.editingId === id) {
      resetForm();
    }
    showStatus(`Deleted task #${id}.`);
    await loadTasks();
  } catch (err) {
    showFormError(err.message);
  }
}

els.form.addEventListener('submit', handleSubmit);
els.cancelEditBtn.addEventListener('click', resetForm);

els.searchInput.addEventListener('input', (event) => {
  state.search = event.target.value;
  state.pagination.page = 1;
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(loadTasks, 200);
});

els.filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    state.filter = button.dataset.filter;
    state.pagination.page = 1;
    els.filterButtons.forEach((btn) => btn.classList.toggle('active', btn === button));
    loadTasks();
  });
});

els.sortBy.addEventListener('change', (event) => {
  state.sortBy = event.target.value;
  state.pagination.page = 1;
  loadTasks();
});

els.sortOrder.addEventListener('change', (event) => {
  state.order = event.target.value;
  state.pagination.page = 1;
  loadTasks();
});

els.prevPageBtn.addEventListener('click', () => {
  if (state.pagination.hasPrevPage) {
    state.pagination.page -= 1;
    loadTasks();
  }
});

els.nextPageBtn.addEventListener('click', () => {
  if (state.pagination.hasNextPage) {
    state.pagination.page += 1;
    loadTasks();
  }
});

els.confirmCancelBtn.addEventListener('click', closeToggleConfirm);

els.confirmOkBtn.addEventListener('click', async () => {
  const task = pendingToggleTask;
  closeToggleConfirm();
  if (task) {
    await handleToggleComplete(task);
  }
});

els.confirmModal.addEventListener('click', (event) => {
  if (event.target === els.confirmModal) {
    closeToggleConfirm();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !els.confirmModal.classList.contains('hidden')) {
    closeToggleConfirm();
  }
});

loadTasks();
