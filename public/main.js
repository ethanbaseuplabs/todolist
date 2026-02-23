(function () {
  const $ = (selector, root = document) => root.querySelector(selector);

  const form = $("#todo-form");
  const titleInput = $("#todo-title");
  const prioritySelect = $("#todo-priority");
  const submitBtn = $("#todo-submit");
  const submitLabel = $("#todo-submit-label");
  const listEl = $("#todo-list");
  const emptyStateEl = $("#todo-empty");
  const captionEl = $("#todo-list-caption");
  const searchInput = $("#search-input");
  const clearAllBtn = $("#clear-all");

  const nightToggle = $("#night-mode-toggle");
  const logoutBtn = $("#logout-btn");

  const metricTotal = $("#metric-total");
  const metricOpen = $("#metric-open");
  const metricDone = $("#metric-done");
  const chipTotal = $("#chip-total");
  const chipRemaining = $("#chip-remaining");
  const chipDone = $("#chip-done");
  const sidebarToday = $("#sidebar-today-count");
  const sidebarUpcoming = $("#sidebar-upcoming-count");
  const sidebarCompleted = $("#sidebar-completed-count");

  const timelineProgress = $("#timeline-progress");
  const timelineLabel = $("#timeline-label");
  const timelineCount = $("#timeline-count");

  const filters = document.querySelectorAll(".filter-pill");

  let todos = [];
  let filter = "all";
  let editingId = null;

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function getTodayIso() {
    return new Date().toISOString().split("T")[0];
  }

  function saveToStorage() {
    try {
      localStorage.setItem("demo-todos", JSON.stringify(todos));
    } catch (e) {
      // ignore
    }
  }

  function loadFromStorage() {
    try {
      const raw = localStorage.getItem("demo-todos");
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        todos = parsed;
      }
    } catch (e) {
      // ignore
    }
  }

  function setNightMode(enabled) {
    document.body.classList.toggle("dark", enabled);
    nightToggle.querySelector("span:nth-child(1)").textContent = enabled ? "☀" : "☾";
    nightToggle.querySelector("span:nth-child(2)").textContent = enabled ? "Day" : "Night";
    try {
      localStorage.setItem("demo-night-mode", enabled ? "1" : "0");
    } catch (e) {
      // ignore
    }
  }

  function loadNightMode() {
    try {
      const raw = localStorage.getItem("demo-night-mode");
      setNightMode(raw === "1");
    } catch (e) {
      // ignore
    }
  }

  function applyFilterAndSearch(items) {
    const term = searchInput.value.trim().toLowerCase();
    let filtered = items;

    if (filter === "open") {
      filtered = filtered.filter((t) => !t.completed);
    } else if (filter === "done") {
      filtered = filtered.filter((t) => t.completed);
    } else if (filter === "priority-high") {
      filtered = filtered.filter((t) => t.priority === "high");
    } else if (filter === "priority-medium") {
      filtered = filtered.filter((t) => t.priority === "medium");
    } else if (filter === "priority-low") {
      filtered = filtered.filter((t) => t.priority === "low");
    }

    if (term) {
      filtered = filtered.filter((t) =>
        (t.title || "").toLowerCase().includes(term)
      );
    }
    return filtered;
  }

  function updateMetrics() {
    const total = todos.length;
    const done = todos.filter((t) => t.completed).length;
    const open = total - done;

    metricTotal.textContent = total;
    metricOpen.textContent = open;
    metricDone.textContent = done;

    chipTotal.textContent = total + (total === 1 ? " item" : " items");
    chipRemaining.textContent = open + " open";
    chipDone.textContent = done + " done";

    sidebarToday.textContent = open;
    sidebarCompleted.textContent = done;
    sidebarUpcoming.textContent = Math.max(0, total - open - done);

    const percent = total === 0 ? 0 : Math.round((done / total) * 100);
    timelineProgress.style.width = percent + "%";
    timelineLabel.textContent = percent + "% completed";
    timelineCount.textContent = done + " / " + total;

    captionEl.textContent =
      total === 0 ? "Nothing scheduled yet" : percent + "% done · keep going";
  }

  function renderTodos() {
    const visible = applyFilterAndSearch(todos);
    updateMetrics();

    if (visible.length === 0) {
      emptyStateEl.style.display = "block";
      listEl.querySelectorAll(".todo-item").forEach((el) => el.remove());
      return;
    }

    emptyStateEl.style.display = "none";
    listEl.innerHTML = "";

    visible.forEach((todo) => {
      const row = document.createElement("div");
      row.className = "todo-item";
      row.dataset.id = todo.id;

      const left = document.createElement("div");
      left.className = "todo-left";

      const checkbox = document.createElement("button");
      checkbox.type = "button";
      checkbox.className = "todo-checkbox";
      checkbox.innerHTML = todo.completed ? "✓" : "";
      checkbox.setAttribute("aria-label", "Toggle complete");

      const title = document.createElement("div");
      title.className = "todo-title" + (todo.completed ? " todo-title--done" : "");
      title.textContent = todo.title || "(Untitled task)";

      left.appendChild(checkbox);
      left.appendChild(title);

      const meta = document.createElement("div");
      meta.className = "todo-meta";

      const priorityBadge = document.createElement("span");
      priorityBadge.className = "badge badge--pill";
      if (todo.priority === "high") {
        priorityBadge.classList.add("badge--danger");
      }
      const dot = document.createElement("span");
      dot.className = "filter-dot filter-dot--" + (todo.priority || "medium");
      priorityBadge.appendChild(dot);
      const label = document.createElement("span");
      label.textContent =
        todo.priority.charAt(0).toUpperCase() + todo.priority.slice(1) + " priority";
      priorityBadge.appendChild(label);

      meta.appendChild(priorityBadge);

      const rightSpacer = document.createElement("div");
      rightSpacer.textContent = "";

      const actions = document.createElement("div");
      actions.className = "todo-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "icon-btn";
      editBtn.innerHTML = "✎ Edit";

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "icon-btn icon-btn--danger";
      deleteBtn.innerHTML = "✕ Delete";

      actions.appendChild(editBtn);
      actions.appendChild(deleteBtn);

      row.appendChild(left);
      row.appendChild(meta);
      row.appendChild(rightSpacer);
      row.appendChild(actions);

      checkbox.addEventListener("click", function (e) {
        e.stopPropagation();
        toggleComplete(todo.id);
      });

      editBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        beginEdit(todo.id);
      });

      deleteBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        deleteTodo(todo.id);
      });

      listEl.appendChild(row);
    });
  }

  function resetForm() {
    editingId = null;
    submitLabel.textContent = "Add task";
    submitBtn.style.backgroundImage = "linear-gradient(135deg, #4f46e5, #ec4899)";
    titleInput.value = "";
    prioritySelect.value = "medium";
    titleInput.focus();
  }

  function beginEdit(id) {
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;
    editingId = id;
    titleInput.value = todo.title;
    prioritySelect.value = todo.priority;
    submitLabel.textContent = "Update task";
    submitBtn.style.backgroundImage = "linear-gradient(135deg, #22c55e, #4ade80)";
    titleInput.focus();
  }

  function toggleComplete(id) {
    todos = todos.map((t) =>
      t.id === id
        ? { ...t, completed: !t.completed, completedAt: !t.completed ? new Date().toISOString() : null }
        : t
    );
    saveToStorage();
    renderTodos();
  }

  function deleteTodo(id) {
    todos = todos.filter((t) => t.id !== id);
    saveToStorage();
    if (editingId === id) {
      resetForm();
    }
    renderTodos();
  }

  function handleSubmit(e) {
    e.preventDefault();
    const title = titleInput.value.trim();
    const priority = prioritySelect.value || "medium";
    if (!title) {
      titleInput.focus();
      return;
    }

    if (editingId) {
      todos = todos.map((t) =>
        t.id === editingId ? { ...t, title, priority } : t
      );
    } else {
      const nowIso = new Date().toISOString();
      todos.unshift({
        id: uid(),
        title,
        priority,
        completed: false,
        createdAt: nowIso,
        day: getTodayIso(),
      });
    }

    saveToStorage();
    renderTodos();
    resetForm();
  }

  function applyFilter(newFilter) {
    filter = newFilter;
    filters.forEach((btn) => {
      if (btn.dataset.filter === newFilter) {
        btn.classList.add("filter-pill--active");
      } else {
        btn.classList.remove("filter-pill--active");
      }
    });
    renderTodos();
  }

  function handleSearch() {
    renderTodos();
  }

  function handleClearAll() {
    if (!todos.length) return;
    if (!confirm("Remove all tasks from this session?")) return;
    todos = [];
    saveToStorage();
    resetForm();
    renderTodos();
  }

  function handleLogout() {
    if (confirm("Simulate logging out and clearing this workspace?")) {
      todos = [];
      saveToStorage();
      resetForm();
      renderTodos();
    }
  }

  // Event wiring
  form.addEventListener("submit", handleSubmit);
  searchInput.addEventListener("input", handleSearch);
  clearAllBtn.addEventListener("click", handleClearAll);
  logoutBtn.addEventListener("click", handleLogout);

  filters.forEach((btn) => {
    btn.addEventListener("click", () => {
      applyFilter(btn.dataset.filter);
    });
  });

  nightToggle.addEventListener("click", () => {
    const enable = !document.body.classList.contains("dark");
    setNightMode(enable);
  });

  // Initial bootstrap
  loadNightMode();
  loadFromStorage();
  renderTodos();
  titleInput.focus();
})();

