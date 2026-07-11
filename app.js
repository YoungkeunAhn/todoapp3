const SUPABASE_URL = "https://ahbwsoeelgnzhamlrvfy.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFoYndzb2VlbGduemhhbWxydmZ5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM3MTk2NjIsImV4cCI6MjA5OTI5NTY2Mn0.a0s2Yv8L9QD7f3qYoGUeceTIdywf0F8ynEI_rJI9FVg";

const supabaseConfigured =
  SUPABASE_URL.startsWith("https://") &&
  SUPABASE_ANON_KEY.length > 20 &&
  window.supabase;

const db = supabaseConfigured
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const state = {
  categories: [],
  categoryStats: [],
  todos: [],
  selectedCategoryId: null,
  selectedDate: todayString(),
  statsViewReady: false,
  filter: "all",
};

const els = {
  setupNotice: document.querySelector("#setupNotice"),
  message: document.querySelector("#message"),
  reloadButton: document.querySelector("#reloadButton"),
  categoryForm: document.querySelector("#categoryForm"),
  categoryName: document.querySelector("#categoryName"),
  categoryList: document.querySelector("#categoryList"),
  categoryCount: document.querySelector("#categoryCount"),
  todoForm: document.querySelector("#todoForm"),
  todoTitle: document.querySelector("#todoTitle"),
  todoCategory: document.querySelector("#todoCategory"),
  todoDate: document.querySelector("#todoDate"),
  overdueList: document.querySelector("#overdueList"),
  todayList: document.querySelector("#todayList"),
  extraList: document.querySelector("#extraList"),
  overdueCount: document.querySelector("#overdueCount"),
  todayCount: document.querySelector("#todayCount"),
  extraCount: document.querySelector("#extraCount"),
  todayTitle: document.querySelector("#todayTitle"),
  extraTitle: document.querySelector("#extraTitle"),
  previousDateButton: document.querySelector("#previousDateButton"),
  todayDateButton: document.querySelector("#todayDateButton"),
  nextDateButton: document.querySelector("#nextDateButton"),
  selectedDate: document.querySelector("#selectedDate"),
  selectedDateLabel: document.querySelector("#selectedDateLabel"),
  selectedDateHint: document.querySelector("#selectedDateHint"),
  statsSource: document.querySelector("#statsSource"),
  totalTodoCount: document.querySelector("#totalTodoCount"),
  completedTodoCount: document.querySelector("#completedTodoCount"),
  remainingTodoCount: document.querySelector("#remainingTodoCount"),
  overallAverageSpeed: document.querySelector("#overallAverageSpeed"),
  statsTableBody: document.querySelector("#statsTableBody"),
  filterButtons: document.querySelectorAll(".filter-button"),
};

document.addEventListener("DOMContentLoaded", () => {
  els.todoDate.value = todayString();
  els.selectedDate.value = state.selectedDate;
  bindEvents();

  if (!supabaseConfigured) {
    els.setupNotice.classList.remove("hidden");
    setMessage("Supabase 설정을 확인한 뒤 다시 열어주세요.", "error");
    render();
    return;
  }

  loadData();
});

function bindEvents() {
  els.reloadButton.addEventListener("click", loadData);
  els.categoryForm.addEventListener("submit", handleAddCategory);
  els.todoForm.addEventListener("submit", handleAddTodo);
  els.previousDateButton.addEventListener("click", () => moveSelectedDate(-1));
  els.todayDateButton.addEventListener("click", () => setSelectedDate(todayString()));
  els.nextDateButton.addEventListener("click", () => moveSelectedDate(1));
  els.selectedDate.addEventListener("change", () => setSelectedDate(els.selectedDate.value));

  els.filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.filter = button.dataset.filter;
      els.filterButtons.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      renderTodos();
    });
  });
}

async function loadData() {
  if (!db) return;

  setLoading(true);
  try {
    const [{ data: categories, error: categoryError }, { data: todos, error: todoError }] =
      await Promise.all([
        db.from("categories").select("id, name, created_at").order("created_at", { ascending: true }),
        db
          .from("todos")
          .select("id, title, checked, category_id, target_date, completed_at, created_at")
          .order("target_date", { ascending: true })
          .order("created_at", { ascending: true }),
      ]);

    if (categoryError) throw categoryError;
    if (todoError) throw todoError;

    state.categories = categories || [];
    state.todos = todos || [];
    const statsResult = await loadCategoryStats();
    state.categoryStats = statsResult.rows;
    state.statsViewReady = statsResult.ok;

    if (!state.selectedCategoryId && state.categories.length > 0) {
      state.selectedCategoryId = state.categories[0].id;
    }

    if (
      state.selectedCategoryId &&
      !state.categories.some((category) => category.id === state.selectedCategoryId)
    ) {
      state.selectedCategoryId = state.categories[0]?.id || null;
    }

    render();
    if (state.statsViewReady) {
      setMessage("저장된 데이터와 category_stats View 통계를 불러왔습니다.");
    } else {
      setMessage("저장된 데이터는 불러왔고, 통계는 프론트 계산값으로 표시합니다. View를 쓰려면 docs/category_stats-View-SQL.sql을 실행해주세요.", "error");
    }
  } catch (error) {
    setMessage(`데이터를 불러오지 못했습니다: ${error.message}`, "error");
  } finally {
    setLoading(false);
  }
}

async function loadCategoryStats() {
  const { data, error } = await db
    .from("category_stats")
    .select("category_id, category_name, total_count, completed_count, remaining_count, average_completion_speed")
    .order("category_id", { ascending: true });

  if (error) {
    return { rows: [], ok: false };
  }

  return { rows: data || [], ok: true };
}

async function handleAddCategory(event) {
  event.preventDefault();
  const name = els.categoryName.value.trim();
  if (!name) return;

  const exists = state.categories.some((category) => category.name.toLowerCase() === name.toLowerCase());
  if (exists) {
    setMessage("이미 같은 이름의 카테고리가 있습니다.", "error");
    return;
  }

  setLoading(true);
  try {
    const { error } = await db.from("categories").insert({ name });
    if (error) throw error;

    els.categoryForm.reset();
    setMessage("카테고리를 추가했습니다.");
    await loadData();
  } catch (error) {
    setMessage(`카테고리를 추가하지 못했습니다: ${error.message}`, "error");
  } finally {
    setLoading(false);
  }
}

async function handleAddTodo(event) {
  event.preventDefault();

  const title = els.todoTitle.value.trim();
  const categoryId = Number(els.todoCategory.value);
  const targetDate = els.todoDate.value;

  if (!title || !categoryId || !targetDate) {
    setMessage("제목, 카테고리, 해야 하는 날짜를 모두 입력해주세요.", "error");
    return;
  }

  setLoading(true);
  try {
    const { error } = await db.from("todos").insert({
      title,
      category_id: categoryId,
      target_date: targetDate,
      checked: false,
      completed_at: null,
    });

    if (error) throw error;

    els.todoTitle.value = "";
    els.todoDate.value = todayString();
    state.selectedCategoryId = categoryId;
    setMessage("할 일을 추가했습니다.");
    await loadData();
  } catch (error) {
    setMessage(`할 일을 추가하지 못했습니다: ${error.message}`, "error");
  } finally {
    setLoading(false);
  }
}

async function toggleTodo(todo) {
  setLoading(true);
  try {
    const nextChecked = !todo.checked;
    const { error } = await db
      .from("todos")
      .update({
        checked: nextChecked,
        completed_at: nextChecked ? todayString() : null,
      })
      .eq("id", todo.id);

    if (error) throw error;

    setMessage(nextChecked ? "할 일을 완료했습니다." : "완료를 해제했습니다.");
    await loadData();
  } catch (error) {
    setMessage(`완료 상태를 바꾸지 못했습니다: ${error.message}`, "error");
  } finally {
    setLoading(false);
  }
}

async function deleteTodo(todoId) {
  const ok = window.confirm("이 할 일을 삭제할까요?");
  if (!ok) return;

  setLoading(true);
  try {
    const { error } = await db.from("todos").delete().eq("id", todoId);
    if (error) throw error;

    setMessage("할 일을 삭제했습니다.");
    await loadData();
  } catch (error) {
    setMessage(`할 일을 삭제하지 못했습니다: ${error.message}`, "error");
  } finally {
    setLoading(false);
  }
}

function render() {
  renderCategoryOptions();
  renderCategories();
  renderStats();
  renderDateControls();
  renderTodos();
}

function renderCategoryOptions() {
  els.todoCategory.innerHTML = "";

  if (state.categories.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "카테고리를 먼저 추가하세요";
    els.todoCategory.append(option);
    els.todoCategory.disabled = true;
    els.todoForm.querySelector("button").disabled = true;
    return;
  }

  els.todoCategory.disabled = false;
  els.todoForm.querySelector("button").disabled = false;

  state.categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.name;
    if (category.id === state.selectedCategoryId) option.selected = true;
    els.todoCategory.append(option);
  });
}

function renderCategories() {
  els.categoryCount.textContent = `${state.categories.length}개`;
  els.categoryList.innerHTML = "";

  if (state.categories.length === 0) {
    els.categoryList.append(emptyElement("아직 카테고리가 없습니다."));
    return;
  }

  state.categories.forEach((category) => {
    const stats = getCategoryStats(category.id);
    const card = document.createElement("article");
    card.className = `category-card ${category.id === state.selectedCategoryId ? "active" : ""}`;

    const button = document.createElement("button");
    button.type = "button";
    button.addEventListener("click", () => {
      state.selectedCategoryId = category.id;
      state.filter = "selected";
      updateFilterButtons();
      render();
    });

    button.innerHTML = `
      <div class="category-name">
        <span>${escapeHtml(category.name)}</span>
        <span>${stats.remaining}개</span>
      </div>
      <div class="category-meta">
        <span>전체 ${stats.total}개 · 완료 ${stats.completed}개</span>
        <span>남은 할 일 ${stats.remaining}개</span>
        <span>평균 달성속도 ${stats.averageSpeed}</span>
      </div>
    `;

    card.append(button);
    els.categoryList.append(card);
  });
}

function renderDateControls() {
  const selected = state.selectedDate;
  const today = todayString();
  const diff = diffDays(selected, today);

  els.selectedDate.value = selected;
  els.selectedDateLabel.textContent = selected === today ? `오늘 ${formatDate(selected)}` : formatDate(selected);

  if (diff === 0) {
    els.selectedDateHint.textContent = "오늘 기준으로 밀린 할 일과 오늘 할 일을 보여줍니다.";
  } else if (diff > 0) {
    els.selectedDateHint.textContent = `오늘보다 ${diff}일 뒤 날짜를 기준으로 보여줍니다.`;
  } else {
    els.selectedDateHint.textContent = `오늘보다 ${Math.abs(diff)}일 전 날짜를 기준으로 보여줍니다.`;
  }

  els.todayTitle.textContent = selected === today ? "오늘 할 일" : "선택한 날짜 할 일";
}

function renderStats() {
  const rows = state.categories.map((category) => {
    return {
      category,
      stats: getCategoryStats(category.id),
    };
  });

  const total = rows.reduce((sum, row) => sum + row.stats.total, 0);
  const completed = rows.reduce((sum, row) => sum + row.stats.completed, 0);
  const remaining = rows.reduce((sum, row) => sum + row.stats.remaining, 0);
  const completedWithSpeed = state.todos.filter((todo) => todo.checked && todo.completed_at && todo.target_date);
  const speedTotal = completedWithSpeed.reduce((sum, todo) => {
    return sum + diffDays(todo.completed_at, todo.target_date);
  }, 0);

  els.statsSource.textContent = state.statsViewReady
    ? "category_stats View 기준, 프론트 계산값으로 보정"
    : "프론트 filter/reduce 계산 기준";
  els.totalTodoCount.textContent = total;
  els.completedTodoCount.textContent = completed;
  els.remainingTodoCount.textContent = remaining;
  els.overallAverageSpeed.textContent = completedWithSpeed.length === 0
    ? "기록 없음"
    : `${(speedTotal / completedWithSpeed.length).toFixed(1)}일`;

  els.statsTableBody.innerHTML = "";

  if (rows.length === 0) {
    const emptyRow = document.createElement("tr");
    emptyRow.innerHTML = `<td colspan="5">아직 표시할 카테고리가 없습니다.</td>`;
    els.statsTableBody.append(emptyRow);
    return;
  }

  rows.forEach(({ category, stats }) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${escapeHtml(category.name)}</td>
      <td>${stats.total}</td>
      <td>${stats.completed}</td>
      <td>${stats.remaining}</td>
      <td>${stats.averageSpeed}</td>
    `;
    els.statsTableBody.append(row);
  });
}

function renderTodos() {
  const todos = getVisibleTodos();
  const selectedDate = state.selectedDate;

  const overdue = todos
    .filter((todo) => !todo.checked && todo.target_date < selectedDate)
    .sort((a, b) => a.target_date.localeCompare(b.target_date));

  const todayTodos = todos
    .filter((todo) => !todo.checked && todo.target_date === selectedDate)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  let extraTodos = todos
    .filter((todo) => !todo.checked && todo.target_date > selectedDate)
    .sort((a, b) => a.target_date.localeCompare(b.target_date));

  els.extraTitle.textContent = "다가오는 할 일";

  if (state.filter === "completed") {
    extraTodos = todos
      .filter((todo) => todo.checked)
      .sort((a, b) => (b.completed_at || "").localeCompare(a.completed_at || ""));
    els.extraTitle.textContent = "완료한 할 일";
  }

  renderTodoList(els.overdueList, overdue);
  renderTodoList(els.todayList, todayTodos);
  renderTodoList(els.extraList, extraTodos);

  els.overdueCount.textContent = overdue.length;
  els.todayCount.textContent = todayTodos.length;
  els.extraCount.textContent = extraTodos.length;
}

function getVisibleTodos() {
  if (state.filter === "selected" && state.selectedCategoryId) {
    return state.todos.filter((todo) => todo.category_id === state.selectedCategoryId);
  }

  return state.todos;
}

function renderTodoList(container, todos) {
  container.innerHTML = "";

  if (todos.length === 0) {
    container.append(emptyElement("표시할 할 일이 없습니다."));
    return;
  }

  todos.forEach((todo) => {
    const item = document.createElement("article");
    item.className = `todo-item ${todo.checked ? "completed" : ""}`;

    const categoryName = getCategoryName(todo.category_id);
    const completedText = todo.completed_at ? `완료 ${formatDate(todo.completed_at)}` : "미완료";
    const delayText = !todo.checked && todo.target_date < state.selectedDate
      ? `<span>${diffDays(state.selectedDate, todo.target_date)}일 밀림</span>`
      : "";

    item.innerHTML = `
      <div class="todo-main">
        <input class="todo-check" type="checkbox" ${todo.checked ? "checked" : ""} aria-label="완료 체크" />
        <div>
          <p class="todo-title ${todo.checked ? "done" : ""}">${escapeHtml(todo.title)}</p>
          <div class="todo-meta">
            <span class="tag">${escapeHtml(categoryName)}</span>
            <span>해야 하는 날짜 ${formatDate(todo.target_date)}</span>
            ${delayText}
            <span>${completedText}</span>
          </div>
        </div>
      </div>
    `;

    const checkbox = item.querySelector(".todo-check");
    checkbox.addEventListener("change", () => toggleTodo(todo));

    const deleteButton = document.createElement("button");
    deleteButton.className = "danger-button";
    deleteButton.type = "button";
    deleteButton.textContent = "삭제";
    deleteButton.addEventListener("click", () => deleteTodo(todo.id));

    item.append(deleteButton);
    container.append(item);
  });
}

function getCategoryStats(categoryId) {
  const viewStats = state.categoryStats.find((stats) => stats.category_id === categoryId);
  const localStats = getLocalCategoryStats(categoryId);

  if (viewStats) {
    const averageSpeed = viewStats.average_completion_speed === null || viewStats.average_completion_speed === undefined
      ? localStats.averageSpeed
      : `${Number(viewStats.average_completion_speed).toFixed(1)}일`;

    return {
      total: Number(viewStats.total_count) || 0,
      completed: Number(viewStats.completed_count) || 0,
      remaining: Number(viewStats.remaining_count) || 0,
      averageSpeed,
    };
  }

  return localStats;
}

function getLocalCategoryStats(categoryId) {
  const todos = state.todos.filter((todo) => todo.category_id === categoryId);
  const total = todos.length;
  const remaining = todos.filter((todo) => !todo.checked).length;
  const completedCount = todos.filter((todo) => todo.checked).length;
  const completed = todos.filter((todo) => todo.checked && todo.completed_at && todo.target_date);

  if (completed.length === 0) {
    return { total, completed: completedCount, remaining, averageSpeed: "기록 없음" };
  }

  const speedTotal = completed.reduce((sum, todo) => {
    return sum + diffDays(todo.completed_at, todo.target_date);
  }, 0);

  return {
    total,
    completed: completedCount,
    remaining,
    averageSpeed: `${(speedTotal / completed.length).toFixed(1)}일`,
  };
}

function setSelectedDate(dateString) {
  if (!dateString) return;
  state.selectedDate = dateString;
  renderDateControls();
  renderTodos();
}

function moveSelectedDate(days) {
  const date = new Date(`${state.selectedDate}T00:00:00`);
  date.setDate(date.getDate() + days);
  setSelectedDate(toDateInputValue(date));
}

function getCategoryName(categoryId) {
  return state.categories.find((category) => category.id === categoryId)?.name || "카테고리 없음";
}

function updateFilterButtons() {
  els.filterButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.filter === state.filter);
  });
}

function setLoading(isLoading) {
  els.reloadButton.disabled = isLoading;
  els.categoryForm.querySelector("button").disabled = isLoading;
  els.todoForm.querySelector("button").disabled = isLoading || state.categories.length === 0;
}

function setMessage(text, type = "success") {
  els.message.textContent = text;
  els.message.className = `message ${type === "error" ? "error" : ""}`;
  els.message.classList.remove("hidden");
}

function emptyElement(text) {
  const element = document.createElement("div");
  element.className = "empty";
  element.textContent = text;
  return element;
}

function todayString() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function toDateInputValue(date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function formatDate(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(`${value}T00:00:00`));
}

function diffDays(laterDate, earlierDate) {
  const later = new Date(`${laterDate}T00:00:00`);
  const earlier = new Date(`${earlierDate}T00:00:00`);
  return Math.round((later - earlier) / 86400000);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
