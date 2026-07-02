const STORAGE_KEY = "flowdesk-state-v1";
const MS_DAY = 24 * 60 * 60 * 1000;

const defaultState = {
  userName: "User",
  goal: "To Become Richest!",
  theme: "dark",
  sound: true,
  tasks: [
    {
      id: uid(),
      title: "Plan today's top money move",
      description: "Pick the highest leverage task before checking messages.",
      priority: "urgent",
      status: "todo",
      doneAt: null,
      createdAt: Date.now(),
    },
  ],
  events: {},
  contacts: [],
};

let state = loadState();
let currentView = "notifications";
let currentMonth = new Date();
let selectedDateKey = toDateKey(new Date());
let selectedContactId = null;

const el = {
  sidebarName: document.querySelector("#sidebarName"),
  sidebarGoal: document.querySelector("#sidebarGoal"),
  todayText: document.querySelector("#todayText"),
  viewTitle: document.querySelector("#viewTitle"),
  viewKicker: document.querySelector("#viewKicker"),
  navItems: document.querySelectorAll("[data-view]"),
  views: document.querySelectorAll(".view"),
  urgentList: document.querySelector("#urgentList"),
  comingList: document.querySelector("#comingList"),
  birthdayList: document.querySelector("#birthdayList"),
  urgentCount: document.querySelector("#urgentCount"),
  comingCount: document.querySelector("#comingCount"),
  birthdayCount: document.querySelector("#birthdayCount"),
  newTaskBtn: document.querySelector("#newTaskBtn"),
  taskDialog: document.querySelector("#taskDialog"),
  taskForm: document.querySelector("#taskForm"),
  taskTitle: document.querySelector("#taskTitle"),
  taskDescription: document.querySelector("#taskDescription"),
  taskPriority: document.querySelector("#taskPriority"),
  todoTasks: document.querySelector("#todoTasks"),
  processTasks: document.querySelector("#processTasks"),
  doneTasks: document.querySelector("#doneTasks"),
  todoCount: document.querySelector("#todoCount"),
  processCount: document.querySelector("#processCount"),
  doneCount: document.querySelector("#doneCount"),
  progressLabel: document.querySelector("#progressLabel"),
  progressBar: document.querySelector("#progressBar"),
  calendarYear: document.querySelector("#calendarYear"),
  calendarMonth: document.querySelector("#calendarMonth"),
  calendarGrid: document.querySelector("#calendarGrid"),
  prevMonth: document.querySelector("#prevMonth"),
  nextMonth: document.querySelector("#nextMonth"),
  selectedDateTitle: document.querySelector("#selectedDateTitle"),
  eventTitleInput: document.querySelector("#eventTitleInput"),
  eventNoteInput: document.querySelector("#eventNoteInput"),
  saveEventBtn: document.querySelector("#saveEventBtn"),
  deleteEventBtn: document.querySelector("#deleteEventBtn"),
  contactsListPane: document.querySelector("#contactsListPane"),
  contactDetailPane: document.querySelector("#contactDetailPane"),
  contactsList: document.querySelector("#contactsList"),
  contactSearch: document.querySelector("#contactSearch"),
  addContactBtn: document.querySelector("#addContactBtn"),
  deleteSelectedBtn: document.querySelector("#deleteSelectedBtn"),
  backToContacts: document.querySelector("#backToContacts"),
  contactDetailContent: document.querySelector("#contactDetailContent"),
  contactDialog: document.querySelector("#contactDialog"),
  contactForm: document.querySelector("#contactForm"),
  contactDialogTitle: document.querySelector("#contactDialogTitle"),
  editingContactId: document.querySelector("#editingContactId"),
  contactName: document.querySelector("#contactName"),
  contactDescription: document.querySelector("#contactDescription"),
  contactEmail: document.querySelector("#contactEmail"),
  contactPhone: document.querySelector("#contactPhone"),
  contactDob: document.querySelector("#contactDob"),
  addCustomFieldBtn: document.querySelector("#addCustomFieldBtn"),
  customFields: document.querySelector("#customFields"),
  settingsName: document.querySelector("#settingsName"),
  settingsGoal: document.querySelector("#settingsGoal"),
  saveSettingsBtn: document.querySelector("#saveSettingsBtn"),
  darkThemeBtn: document.querySelector("#darkThemeBtn"),
  lightThemeBtn: document.querySelector("#lightThemeBtn"),
  soundToggle: document.querySelector("#soundToggle"),
};

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved ? { ...cloneDefaultState(), ...saved } : cloneDefaultState();
  } catch {
    return cloneDefaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function uid() {
  return crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function cloneDefaultState() {
  return JSON.parse(JSON.stringify(defaultState));
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function fromDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function prettyDate(date) {
  return new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(date);
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[char]);
}

function playSound(type = "tap") {
  if (!state.sound) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  const ctx = new AudioContext();
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  const frequency = type === "save" ? 660 : type === "delete" ? 190 : 420;
  oscillator.frequency.value = frequency;
  oscillator.type = "sine";
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.11);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + 0.12);
}

function pruneDoneTasks() {
  const now = Date.now();
  state.tasks = state.tasks.filter((task) => task.status !== "done" || !task.doneAt || now - task.doneAt < MS_DAY);
}

function renderShell() {
  document.body.classList.toggle("light", state.theme === "light");
  el.sidebarName.textContent = state.userName || "User";
  el.sidebarGoal.textContent = state.goal || "To Become Richest!";
  el.todayText.textContent = prettyDate(new Date());
  el.settingsName.value = state.userName;
  el.settingsGoal.value = state.goal;
  el.soundToggle.checked = state.sound;
  el.darkThemeBtn.classList.toggle("active", state.theme === "dark");
  el.lightThemeBtn.classList.toggle("active", state.theme === "light");
}

function switchView(view) {
  currentView = view;
  const titles = {
    notifications: ["Daily Command", "Notification"],
    todo: ["Execution Board", "To-Do List"],
    calendar: ["Timeline", "Calendar"],
    contacts: ["People", "Contacts"],
    settings: ["Control Room", "Settings"],
  };
  el.navItems.forEach((item) => item.classList.toggle("active", item.dataset.view === view));
  el.views.forEach((panel) => panel.classList.toggle("active", panel.id === `${view}View`));
  el.viewKicker.textContent = titles[view][0];
  el.viewTitle.textContent = titles[view][1];
  if (view === "contacts" && !selectedContactId) {
    el.contactDetailPane.classList.remove("active");
    el.contactsListPane.classList.add("active");
  }
  playSound();
  renderAll();
}

function renderNotifications() {
  const urgentTasks = state.tasks.filter((task) => task.priority === "urgent" && ["todo", "process"].includes(task.status));
  const comingEvents = Object.entries(state.events)
    .filter(([, event]) => event.title)
    .map(([date, event]) => ({ date, ...event }))
    .filter((event) => fromDateKey(event.date) >= startOfToday())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 8);
  const birthdays = getUpcomingBirthdays();

  renderNoticeList(el.urgentList, urgentTasks.map((task) => ({
    title: task.title,
    body: `${task.status === "todo" ? "To-Do" : "In-Process"} · ${task.description || "No description added"}`,
    tone: "urgent",
  })), "No urgent work is waiting.");

  renderNoticeList(el.comingList, comingEvents.map((event) => ({
    title: event.title,
    body: `${prettyDate(fromDateKey(event.date))}${event.note ? ` · ${event.note}` : ""}`,
  })), "No upcoming calendar marks.");

  renderNoticeList(el.birthdayList, birthdays.map((item) => ({
    title: item.days === 0 ? `Today is ${item.name}'s birthday` : `${item.name}'s birthday in ${item.days} day${item.days === 1 ? "" : "s"}`,
    body: item.dob ? `DOB: ${item.dob}` : "Birthday reminder",
  })), "No birthdays due within 5 days.");

  el.urgentCount.textContent = urgentTasks.length;
  el.comingCount.textContent = comingEvents.length;
  el.birthdayCount.textContent = birthdays.length;
}

function renderNoticeList(container, items, emptyText) {
  container.innerHTML = items.length
    ? items.map((item) => `
      <div class="notice">
        <strong>${escapeHtml(item.title)}</strong>
        <p>${escapeHtml(item.body)}</p>
      </div>
    `).join("")
    : `<p class="empty">${escapeHtml(emptyText)}</p>`;
}

function renderTasks() {
  const groups = {
    todo: state.tasks.filter((task) => task.status === "todo"),
    process: state.tasks.filter((task) => task.status === "process"),
    done: state.tasks.filter((task) => task.status === "done"),
  };

  el.todoTasks.innerHTML = groups.todo.map(taskTemplate).join("") || `<p class="empty">Create a task to begin.</p>`;
  el.processTasks.innerHTML = groups.process.map(taskTemplate).join("") || `<p class="empty">Drag active work here.</p>`;
  el.doneTasks.innerHTML = groups.done.map(taskTemplate).join("") || `<p class="empty">Done items clear after 24 hours.</p>`;
  el.todoCount.textContent = groups.todo.length;
  el.processCount.textContent = groups.process.length;
  el.doneCount.textContent = groups.done.length;

  const weighted = state.tasks.reduce((sum, task) => sum + (task.status === "done" ? 1 : task.status === "process" ? 0.5 : 0), 0);
  const progress = state.tasks.length ? Math.round((weighted / state.tasks.length) * 100) : 0;
  el.progressLabel.textContent = `${progress}%`;
  el.progressBar.style.width = `${progress}%`;
  bindTaskCards();
}

function taskTemplate(task) {
  return `
    <div class="task-card" draggable="true" data-task-id="${task.id}">
      <div class="task-top">
        <div>
          <p class="task-title">${escapeHtml(task.title)}</p>
          <p>${escapeHtml(task.description || "No description added")}</p>
        </div>
        <span class="priority-dot priority-${task.priority}" title="${task.priority}"></span>
      </div>
      <div class="task-actions">
        <button class="tiny-btn" data-task-delete="${task.id}" type="button">Delete</button>
      </div>
    </div>
  `;
}

function bindTaskCards() {
  document.querySelectorAll(".task-card").forEach((card) => {
    card.addEventListener("dragstart", (event) => {
      event.dataTransfer.setData("text/plain", card.dataset.taskId);
      card.classList.add("dragging");
    });
    card.addEventListener("dragend", () => card.classList.remove("dragging"));
  });
  document.querySelectorAll("[data-task-delete]").forEach((button) => {
    button.addEventListener("click", () => {
      state.tasks = state.tasks.filter((task) => task.id !== button.dataset.taskDelete);
      saveState();
      playSound("delete");
      renderAll();
    });
  });
}

function renderCalendar() {
  const monthDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
  el.calendarYear.textContent = currentMonth.getFullYear();
  el.calendarMonth.textContent = new Intl.DateTimeFormat("en", { month: "long" }).format(currentMonth);

  const firstDay = monthDate.getDay();
  const gridStart = new Date(monthDate);
  gridStart.setDate(monthDate.getDate() - firstDay);
  const todayKey = toDateKey(new Date());
  const cells = [];

  for (let i = 0; i < 42; i += 1) {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + i);
    const key = toDateKey(date);
    const event = state.events[key];
    cells.push(`
      <button class="calendar-day ${date.getMonth() !== currentMonth.getMonth() ? "muted" : ""} ${key === todayKey ? "today" : ""} ${key === selectedDateKey ? "selected" : ""}" data-date="${key}" type="button">
        <strong>${date.getDate()}</strong>
        ${event?.title ? `<span class="event-chip">${escapeHtml(event.title)}</span>` : ""}
      </button>
    `);
  }

  el.calendarGrid.innerHTML = cells.join("");
  el.calendarGrid.querySelectorAll(".calendar-day").forEach((day) => {
    day.addEventListener("click", () => {
      selectedDateKey = day.dataset.date;
      const selected = fromDateKey(selectedDateKey);
      currentMonth = new Date(selected.getFullYear(), selected.getMonth(), 1);
      playSound();
      renderCalendar();
    });
  });

  const selectedEvent = state.events[selectedDateKey] || {};
  el.selectedDateTitle.textContent = prettyDate(fromDateKey(selectedDateKey));
  el.eventTitleInput.value = selectedEvent.title || "";
  el.eventNoteInput.value = selectedEvent.note || "";
}

function renderContacts() {
  const query = el.contactSearch.value.trim().toLowerCase();
  const contacts = state.contacts
    .filter((contact) => contact.name.toLowerCase().includes(query) || (contact.email || "").toLowerCase().includes(query))
    .sort((a, b) => a.name.localeCompare(b.name));

  el.contactsList.innerHTML = contacts.length
    ? contacts.map((contact) => `
      <div class="contact-row">
        <input type="checkbox" data-contact-select="${contact.id}" aria-label="Select ${escapeHtml(contact.name)}" />
        <div>
          <p class="contact-name">${escapeHtml(contact.name)}</p>
          <p class="contact-meta">${escapeHtml(contact.email || contact.phone || contact.description || "No details yet")}</p>
        </div>
        <button class="ghost-btn" data-contact-open="${contact.id}" type="button">Open</button>
      </div>
    `).join("")
    : `<p class="empty">No contacts match this view.</p>`;

  document.querySelectorAll("[data-contact-open]").forEach((button) => {
    button.addEventListener("click", () => openContact(button.dataset.contactOpen));
  });
}

function openContact(id) {
  selectedContactId = id;
  const contact = state.contacts.find((item) => item.id === id);
  if (!contact) return;
  el.contactsListPane.classList.remove("active");
  el.contactDetailPane.classList.add("active");
  const custom = contact.customFields || [];
  el.contactDetailContent.innerHTML = `
    <div class="panel-heading">
      <div>
        <p class="eyebrow">Contact</p>
        <h3>${escapeHtml(contact.name)}</h3>
      </div>
      <button class="primary-btn" id="editContactBtn" type="button">Edit</button>
    </div>
    <p class="goal">${escapeHtml(contact.description || "No description added")}</p>
    <div class="detail-grid">
      ${detailItem("Email", contact.email || "Not set")}
      ${detailItem("Phone Number", contact.phone || "Not set")}
      ${detailItem("Date Of Birth", contact.dob || "Not set")}
      ${custom.map((field) => detailItem(field.label, field.value)).join("")}
    </div>
  `;
  document.querySelector("#editContactBtn").addEventListener("click", () => openContactDialog(contact));
  playSound();
}

function detailItem(label, value) {
  return `<div class="detail-item"><span>${escapeHtml(label)}</span>${escapeHtml(value || "Not set")}</div>`;
}

function getUpcomingBirthdays() {
  const today = startOfToday();
  return state.contacts
    .filter((contact) => contact.dob)
    .map((contact) => {
      const dob = fromDateKey(contact.dob);
      let next = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());
      if (next < today) next = new Date(today.getFullYear() + 1, dob.getMonth(), dob.getDate());
      return {
        name: contact.name,
        dob: contact.dob,
        days: Math.round((next - today) / MS_DAY),
      };
    })
    .filter((item) => item.days <= 5)
    .sort((a, b) => a.days - b.days);
}

function startOfToday() {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth(), today.getDate());
}

function openContactDialog(contact = null) {
  el.contactForm.reset();
  el.customFields.innerHTML = "";
  el.contactDialogTitle.textContent = contact ? "Edit contact" : "Add contact";
  el.editingContactId.value = contact?.id || "";
  el.contactName.value = contact?.name || "";
  el.contactDescription.value = contact?.description || "";
  el.contactEmail.value = contact?.email || "";
  el.contactPhone.value = contact?.phone || "";
  el.contactDob.value = contact?.dob || "";
  (contact?.customFields || []).forEach((field) => addCustomFieldRow(field.label, field.value));
  el.contactDialog.showModal();
}

function addCustomFieldRow(label = "", value = "") {
  const row = document.createElement("div");
  row.className = "custom-field-row";
  row.innerHTML = `
    <input type="text" class="custom-label" placeholder="Identifier" value="${escapeHtml(label)}" />
    <input type="text" class="custom-value" placeholder="Material" value="${escapeHtml(value)}" />
    <button class="tiny-btn" type="button">Remove</button>
  `;
  row.querySelector("button").addEventListener("click", () => row.remove());
  el.customFields.append(row);
}

function renderAll() {
  pruneDoneTasks();
  renderShell();
  renderNotifications();
  renderTasks();
  renderCalendar();
  renderContacts();
  saveState();
}

el.navItems.forEach((item) => {
  item.addEventListener("click", () => switchView(item.dataset.view));
});

el.newTaskBtn.addEventListener("click", () => {
  el.taskForm.reset();
  el.taskDialog.showModal();
});

el.taskForm.addEventListener("submit", (event) => {
  if (event.submitter?.value !== "save") return;
  event.preventDefault();
  state.tasks.unshift({
    id: uid(),
    title: el.taskTitle.value.trim(),
    description: el.taskDescription.value.trim(),
    priority: el.taskPriority.value,
    status: "todo",
    doneAt: null,
    createdAt: Date.now(),
  });
  el.taskDialog.close();
  playSound("save");
  renderAll();
});

document.querySelectorAll(".drop-zone").forEach((zone) => {
  zone.addEventListener("dragover", (event) => {
    event.preventDefault();
    zone.classList.add("drag-over");
  });
  zone.addEventListener("dragleave", () => zone.classList.remove("drag-over"));
  zone.addEventListener("drop", (event) => {
    event.preventDefault();
    zone.classList.remove("drag-over");
    const taskId = event.dataTransfer.getData("text/plain");
    const task = state.tasks.find((item) => item.id === taskId);
    if (!task) return;
    const status = zone.parentElement.dataset.status;
    task.status = status;
    task.doneAt = status === "done" ? Date.now() : null;
    playSound("save");
    renderAll();
  });
});

el.prevMonth.addEventListener("click", () => {
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
  renderCalendar();
});

el.nextMonth.addEventListener("click", () => {
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
  renderCalendar();
});

el.saveEventBtn.addEventListener("click", () => {
  const title = el.eventTitleInput.value.trim();
  const note = el.eventNoteInput.value.trim();
  if (!title && !note) return;
  state.events[selectedDateKey] = { title: title || "Marked day", note };
  playSound("save");
  renderAll();
});

el.deleteEventBtn.addEventListener("click", () => {
  delete state.events[selectedDateKey];
  el.eventTitleInput.value = "";
  el.eventNoteInput.value = "";
  playSound("delete");
  renderAll();
});

el.addContactBtn.addEventListener("click", () => openContactDialog());
el.addCustomFieldBtn.addEventListener("click", () => addCustomFieldRow());
el.contactSearch.addEventListener("input", renderContacts);

el.contactForm.addEventListener("submit", (event) => {
  if (event.submitter?.value !== "save") return;
  event.preventDefault();
  const customFields = [...el.customFields.querySelectorAll(".custom-field-row")]
    .map((row) => ({
      label: row.querySelector(".custom-label").value.trim(),
      value: row.querySelector(".custom-value").value.trim(),
    }))
    .filter((field) => field.label || field.value);
  const payload = {
    name: el.contactName.value.trim(),
    description: el.contactDescription.value.trim(),
    email: el.contactEmail.value.trim(),
    phone: el.contactPhone.value.trim(),
    dob: el.contactDob.value,
    customFields,
  };
  const editingId = el.editingContactId.value;
  if (editingId) {
    const index = state.contacts.findIndex((contact) => contact.id === editingId);
    state.contacts[index] = { ...state.contacts[index], ...payload };
  } else {
    state.contacts.push({ id: uid(), ...payload });
  }
  el.contactDialog.close();
  playSound("save");
  renderAll();
  if (editingId) openContact(editingId);
});

el.deleteSelectedBtn.addEventListener("click", () => {
  const ids = [...document.querySelectorAll("[data-contact-select]:checked")].map((box) => box.dataset.contactSelect);
  if (!ids.length) return;
  state.contacts = state.contacts.filter((contact) => !ids.includes(contact.id));
  if (ids.includes(selectedContactId)) {
    selectedContactId = null;
    el.contactDetailPane.classList.remove("active");
    el.contactsListPane.classList.add("active");
  }
  playSound("delete");
  renderAll();
});

el.backToContacts.addEventListener("click", () => {
  selectedContactId = null;
  el.contactDetailPane.classList.remove("active");
  el.contactsListPane.classList.add("active");
  playSound();
});

el.saveSettingsBtn.addEventListener("click", () => {
  state.userName = el.settingsName.value.trim() || "User";
  state.goal = el.settingsGoal.value.trim() || "To Become Richest!";
  playSound("save");
  renderAll();
});

el.darkThemeBtn.addEventListener("click", () => {
  state.theme = "dark";
  renderAll();
});

el.lightThemeBtn.addEventListener("click", () => {
  state.theme = "light";
  renderAll();
});

el.soundToggle.addEventListener("change", () => {
  state.sound = el.soundToggle.checked;
  renderAll();
});

renderAll();
