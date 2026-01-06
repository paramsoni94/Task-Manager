// DOM ELEMENTS
const taskInput = document.getElementById("taskInput");
const addBtn = document.getElementById("addBtn");
const taskList = document.getElementById("taskList");
const undoBtn = document.getElementById("undoBtn");
const taskCountDiv = document.getElementById("taskCount");
const searchInput = document.getElementById("searchInput");
const modeToggleBtn = document.getElementById("modeToggleBtn");

// Filters
const filterAll = document.getElementById("filterAll");
const filterPending = document.getElementById("filterPending");
const filterCompleted = document.getElementById("filterCompleted");
const priorityAll = document.getElementById("priorityAll");
const priorityHigh = document.getElementById("priorityHigh");
const priorityMedium = document.getElementById("priorityMedium");
const priorityLow = document.getElementById("priorityLow");

// STATE
let tasks = [];
let lastDeletedTask = null;
let statusFilter = "all";   
let priorityFilter = "all"; 
let searchQuery = "";

// LOAD TASKS
const savedTasks = localStorage.getItem("tasks");
if (savedTasks) {
  tasks = JSON.parse(savedTasks);
  renderTasks();
}

// ADD TASK
addBtn.addEventListener("click", () => {
  const text = taskInput.value.trim();
  if (!text) return;

  let priority = parseInt(prompt("Priority (1=High, 2=Medium, 3=Low)", " "));
  if (![1,2,3].includes(priority)) priority = 2;

  tasks.push({ id: Date.now(), text, completed: false, priority });
  taskInput.value = "";
  saveTasks();
  renderTasks();
});

// SAVE
function saveTasks() { localStorage.setItem("tasks", JSON.stringify(tasks)); }

// SEARCH
searchInput.addEventListener("input", (e) => {
  searchQuery = e.target.value.toLowerCase();
  renderTasks();
});

// SINGLE DARK/LIGHT MODE TOGGLE
modeToggleBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  modeToggleBtn.textContent = document.body.classList.contains("dark") ? "☀️ Light Mode" : "🌙 Dark Mode";
});

// RENDER
function renderTasks() {
  let filteredTasks = tasks;

  if (statusFilter === "pending") filteredTasks = filteredTasks.filter(t => !t.completed);
  else if (statusFilter === "completed") filteredTasks = filteredTasks.filter(t => t.completed);

  if ([1,2,3].includes(priorityFilter)) filteredTasks = filteredTasks.filter(t => t.priority === priorityFilter);

  if (searchQuery) filteredTasks = filteredTasks.filter(t => t.text.toLowerCase().includes(searchQuery));

  filteredTasks.sort((a,b) => a.completed - b.completed || a.priority - b.priority);

  taskList.innerHTML = "";

  filteredTasks.forEach(task => {
    const li = document.createElement("li");
    li.dataset.id = task.id;
    li.draggable = true;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.addEventListener("change", () => toggleTask(task.id));

    const span = document.createElement("span");
    span.dataset.priority = task.priority;
    span.textContent = `${task.text} [${priorityToText(task.priority)}]`;
    if (task.completed) li.classList.add("completed");

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => editTask(task.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => deleteTask(task.id));

    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(editBtn);
    li.appendChild(deleteBtn);

    // DRAG & DROP
    li.addEventListener("dragstart", () => li.classList.add("dragging"));
    li.addEventListener("dragend", () => {
      li.classList.remove("dragging");
      updateTasksOrder();
      renderTasks();
    });

    taskList.appendChild(li);

    // Fade-in animation
    setTimeout(() => li.classList.add("show"), 10);
  });

  // TASK COUNT
  const pending = tasks.filter(t => !t.completed).length;
  taskCountDiv.textContent = `${pending} tasks left`;
}

// TOGGLE COMPLETE
function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();
  renderTasks();
}

// EDIT
function editTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  const newText = prompt("Edit task", task.text);
  if (!newText) return;
  task.text = newText.trim();
  saveTasks();
  renderTasks();
}

// DELETE
function deleteTask(id) {
  const index = tasks.findIndex(t => t.id === id);
  if (index === -1) return;

  lastDeletedTask = tasks[index];

  const li = [...taskList.children].find(li => parseInt(li.dataset.id) === id);
  if (li) {
    li.classList.add("fade-out");
    li.addEventListener("transitionend", () => {
      tasks.splice(index, 1);
      saveTasks();
      renderTasks();
    }, { once: true });
  } else {
    tasks.splice(index, 1);
    saveTasks();
    renderTasks();
  }
}

// UNDO
undoBtn.addEventListener("click", () => {
  if (!lastDeletedTask) return;
  tasks.push(lastDeletedTask);
  lastDeletedTask = null;
  saveTasks();
  renderTasks();
});

// FILTERS
filterAll.addEventListener("click", () => { statusFilter="all"; renderTasks(); });
filterPending.addEventListener("click", () => { statusFilter="pending"; renderTasks(); });
filterCompleted.addEventListener("click", () => { statusFilter="completed"; renderTasks(); });

priorityAll.addEventListener("click", () => { priorityFilter="all"; renderTasks(); });
priorityHigh.addEventListener("click", () => { priorityFilter=1; renderTasks(); });
priorityMedium.addEventListener("click", () => { priorityFilter=2; renderTasks(); });
priorityLow.addEventListener("click", () => { priorityFilter=3; renderTasks(); });

// DRAG HELPERS
taskList.addEventListener("dragover", (e) => {
  e.preventDefault();
  const dragging = document.querySelector(".dragging");
  const afterElement = getDragAfterElement(taskList, e.clientY);
  if (!afterElement) taskList.appendChild(dragging);
  else taskList.insertBefore(dragging, afterElement);
});

function getDragAfterElement(container, y) {
  const draggableElements = [...container.querySelectorAll("li:not(.dragging)")];
  return draggableElements.reduce((closest, child) => {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;
    if (offset < 0 && offset > closest.offset) return { offset, element: child };
    else return closest;
  }, { offset: Number.NEGATIVE_INFINITY }).element;
}

function updateTasksOrder() {
  const newTasks = [];
  taskList.querySelectorAll("li").forEach(li => {
    const id = parseInt(li.dataset.id);
    const task = tasks.find(t => t.id === id);
    if (task) newTasks.push(task);
  });
  tasks = newTasks;
  saveTasks();
}

// HELPER
function priorityToText(priority) {
  if (priority === 1) return "High";
  if (priority === 2) return "Medium";
  if (priority === 3) return "Low";
  return "Unknown";
}
