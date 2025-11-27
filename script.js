const utils = {
  todayKey: () => new Date().toISOString().slice(0, 10),
  uuid: () =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2, 11),
  safeParse(key, fallback) {
    const stored = localStorage.getItem(key);
    if (!stored) return fallback;
    try {
      return JSON.parse(stored);
    } catch (error) {
      console.error(`Failed to parse data for ${key}`, error);
      return fallback;
    }
  },
};

/* -------------------------- Attendance Monitor --------------------------- */
const attendanceModule = (() => {
  const STORAGE_KEY = "toolkit_attendance";
  const studentInput = document.getElementById("attendanceId");
  const markBtn = document.getElementById("attendanceBtn");
  const message = document.getElementById("attendanceMsg");
  const body = document.getElementById("attendanceBody");

  let records = utils.safeParse(STORAGE_KEY, []);
  render();

  markBtn.addEventListener("click", mark);
  studentInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      mark();
    }
  });

  function mark() {
    const rawId = studentInput.value.trim();
    if (!rawId) {
      setMessage("Please enter a student ID.", true);
      return;
    }

    const studentId = rawId.toUpperCase();
    const now = new Date();
    const dayKey = utils.todayKey();

    if (records.some((r) => r.studentId === studentId && r.dayKey === dayKey)) {
      setMessage("Attendance already recorded for today.", true);
      studentInput.value = "";
      studentInput.focus();
      return;
    }

    records.unshift({
      id: utils.uuid(),
      studentId,
      timestamp: now.getTime(),
      dayKey,
    });
    save();
    render();
    setMessage("Attendance recorded successfully.", false);
    studentInput.value = "";
    studentInput.focus();
  }

  function render() {
    if (!records.length) {
      body.innerHTML =
        '<tr><td colspan="3" class="empty">No attendance yet.</td></tr>';
      return;
    }

    body.innerHTML = records
      .map((record) => {
        const date = new Date(record.timestamp);
        return `
          <tr>
            <td>${record.studentId}</td>
            <td>${date.toLocaleDateString()}</td>
            <td>${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</td>
          </tr>
        `;
      })
      .join("");
  }

  function setMessage(text, isError) {
    message.textContent = text;
    message.classList.toggle("error", Boolean(isError));
    if (!isError && text) {
      setTimeout(() => {
        message.textContent = "";
      }, 2500);
    }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }
})();

/* ----------------------- Classroom Management Board ---------------------- */
const classroomModule = (() => {
  const STORAGE_KEY = "toolkit_classroom";
  const state = utils.safeParse(STORAGE_KEY, {
    lessons: [],
    announcements: [],
    seats: [],
  });

  const lessonForm = document.getElementById("lessonForm");
  const lessonTitle = document.getElementById("lessonTitle");
  const lessonDescription = document.getElementById("lessonDescription");
  const lessonsList = document.getElementById("lessonsList");

  const announcementForm = document.getElementById("announcementForm");
  const announcementText = document.getElementById("announcementText");
  const announcementsList = document.getElementById("announcementsList");

  const seatForm = document.getElementById("seatForm");
  const seatNote = document.getElementById("seatNote");
  const seatList = document.getElementById("seatList");

  renderAll();

  lessonForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = lessonTitle.value.trim();
    const description = lessonDescription.value.trim();
    if (!title || !description) return;
    state.lessons.unshift({ id: utils.uuid(), title, description });
    save();
    renderLessons();
    lessonForm.reset();
  });

  announcementForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = announcementText.value.trim();
    if (!text) return;
    state.announcements.unshift({
      id: utils.uuid(),
      text,
      createdAt: new Date().toLocaleString(),
    });
    save();
    renderAnnouncements();
    announcementForm.reset();
  });

  seatForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const note = seatNote.value.trim();
    if (!note) return;
    state.seats.unshift({ id: utils.uuid(), note });
    save();
    renderSeats();
    seatForm.reset();
  });

  document.addEventListener("click", (event) => {
    if (event.target.matches(".items .delete-btn, .items .item button")) {
      const id = event.target.dataset.id;
      const type = event.target.dataset.type;
      if (!state[type]) return;
      state[type] = state[type].filter((entry) => entry.id !== id);
      save();
      renderAll();
    }
  });

  function listContent(items, template) {
    if (!items.length) {
      return '<li class="empty">Nothing here yet.</li>';
    }
    return items
      .map(
        (item) => `
        <li class="item">
          <div class="item-content">
            ${template(item)}
          </div>
          <button class="delete-btn" data-type="${item.type}" data-id="${item.id}">Delete</button>
        </li>
      `
      )
      .join("");
  }

  function renderLessons() {
    if (!state.lessons.length) {
      lessonsList.innerHTML = '<li class="empty">No lessons yet.</li>';
      return;
    }
    lessonsList.innerHTML = state.lessons
      .map(
        (lesson) => `
        <li class="item">
          <div>
            <p><strong>${lesson.title}</strong></p>
            <p class="item-desc">${lesson.description}</p>
          </div>
          <button class="delete-btn" data-type="lessons" data-id="${lesson.id}">Delete</button>
        </li>
      `
      )
      .join("");
  }

  function renderAnnouncements() {
    if (!state.announcements.length) {
      announcementsList.innerHTML = '<li class="empty">No announcements yet.</li>';
      return;
    }
    announcementsList.innerHTML = state.announcements
      .map(
        (announcement) => `
        <li class="item">
          <div>
            <p class="item-desc">${announcement.text}</p>
            <small class="item-meta">${announcement.createdAt}</small>
          </div>
          <button class="delete-btn" data-type="announcements" data-id="${announcement.id}">Delete</button>
        </li>
      `
      )
      .join("");
  }

  function renderSeats() {
    if (!state.seats.length) {
      seatList.innerHTML = '<li class="empty">No seat notes yet.</li>';
      return;
    }
    seatList.innerHTML = state.seats
      .map(
        (seat) => `
        <li class="item">
          <div>
            <p class="item-desc">${seat.note}</p>
          </div>
          <button class="delete-btn" data-type="seats" data-id="${seat.id}">Delete</button>
        </li>
      `
      )
      .join("");
  }

  function renderAll() {
    renderLessons();
    renderAnnouncements();
    renderSeats();
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
})();

/* ----------------------- Homework Deadline Tracker ----------------------- */
const homeworkModule = (() => {
  const STORAGE_KEY = "toolkit_homework";
  const tasks = utils.safeParse(STORAGE_KEY, []);

  const form = document.getElementById("homeworkForm");
  const subjectInput = document.getElementById("homeworkSubject");
  const taskInput = document.getElementById("homeworkTask");
  const dueInput = document.getElementById("homeworkDue");
  const body = document.getElementById("homeworkBody");

  dueInput.min = utils.todayKey();
  render();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const subject = subjectInput.value.trim();
    const task = taskInput.value.trim();
    const dueDate = dueInput.value;
    if (!subject || !task || !dueDate) return;

    tasks.unshift({ id: utils.uuid(), subject, task, dueDate });
    save();
    render();
    form.reset();
    dueInput.min = utils.todayKey();
  });

  body.addEventListener("click", (event) => {
    if (event.target.matches(".delete-btn")) {
      const id = event.target.dataset.id;
      const index = tasks.findIndex((task) => task.id === id);
      if (index > -1) {
        tasks.splice(index, 1);
        save();
        render();
      }
    }
  });

  function render() {
    if (!tasks.length) {
      body.innerHTML =
        '<tr><td colspan="5" class="empty">No homework yet.</td></tr>';
      return;
    }

    body.innerHTML = tasks
      .map((task) => {
        const status = getStatus(task.dueDate);
        return `
          <tr>
            <td>${task.subject}</td>
            <td>${task.task}</td>
            <td>${formatDate(task.dueDate)}</td>
            <td><span class="status ${status.className}">${status.label}</span></td>
            <td><button class="delete-btn" data-id="${task.id}">Delete</button></td>
          </tr>
        `;
      })
      .join("");
  }

  function getStatus(dueDate) {
    const today = utils.todayKey();
    if (dueDate < today) return { label: "Overdue", className: "red" };
    if (dueDate === today) return { label: "Due Today", className: "yellow" };
    return { label: "Upcoming", className: "green" };
  }

  function formatDate(date) {
    return new Date(date + "T00:00").toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }
})();

/* ----------------------- School Event Notifications ---------------------- */
const eventModule = (() => {
  const STORAGE_KEY = "toolkit_events";
  const events = utils.safeParse(STORAGE_KEY, []);

  const form = document.getElementById("eventForm");
  const titleInput = document.getElementById("eventTitle");
  const dateInput = document.getElementById("eventDate");
  const descriptionInput = document.getElementById("eventDescription");
  const list = document.getElementById("eventList");

  dateInput.min = utils.todayKey();
  render();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = titleInput.value.trim();
    const date = dateInput.value;
    const description = descriptionInput.value.trim();
    if (!title || !date || !description) return;

    events.push({ id: utils.uuid(), title, date, description });
    events.sort((a, b) => a.date.localeCompare(b.date));
    save();
    render();
    form.reset();
    dateInput.min = utils.todayKey();
  });

  list.addEventListener("click", (event) => {
    if (event.target.matches(".delete-btn")) {
      const id = event.target.dataset.id;
      const index = events.findIndex((item) => item.id === id);
      if (index > -1) {
        events.splice(index, 1);
        save();
        render();
      }
    }
  });

  function render() {
    if (!events.length) {
      list.innerHTML =
        '<div class="empty">No events scheduled. Add the first one!</div>';
      return;
    }

    const today = utils.todayKey();
    list.innerHTML = events
      .map(
        (event) => `
        <article class="event-card ${event.date === today ? "today" : ""}">
          <div class="event-header">
            <div>
              <p class="event-title">${event.title}</p>
              <p class="event-date">${formatDate(event.date)}</p>
            </div>
            ${event.date === today ? '<span class="today-badge">Today</span>' : ""}
          </div>
          <p class="event-description">${event.description}</p>
          <button class="delete-btn" data-id="${event.id}">Delete</button>
        </article>
      `
      )
      .join("");
  }

  function formatDate(date) {
    return new Date(date + "T00:00").toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  }
})();

/* ----------------------------- E-Gradebook ------------------------------- */
const gradeModule = (() => {
  const STORAGE_KEY = "toolkit_gradebook";
  const records = utils.safeParse(STORAGE_KEY, []);

  const form = document.getElementById("gradeForm");
  const nameInput = document.getElementById("gradeName");
  const scoreInput = document.getElementById("gradeScore");
  const body = document.getElementById("gradeBody");
  const averageEl = document.getElementById("gradeAverage");

  render();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = nameInput.value.trim();
    const score = Number(scoreInput.value);
    if (!name || Number.isNaN(score) || score < 0 || score > 100) {
      alert("Enter a name and a score between 0 and 100.");
      return;
    }

    records.push({
      id: utils.uuid(),
      name,
      score,
      letter: letterGrade(score),
    });
    save();
    render();
    form.reset();
  });

  body.addEventListener("click", (event) => {
    if (event.target.matches(".delete-btn")) {
      const id = event.target.dataset.id;
      const index = records.findIndex((record) => record.id === id);
      if (index > -1) {
        records.splice(index, 1);
        save();
        render();
      }
    }
  });

  function render() {
    if (!records.length) {
      body.innerHTML = '<tr><td colspan="4" class="empty">No students yet.</td></tr>';
      averageEl.textContent = "0";
      return;
    }

    body.innerHTML = records
      .map(
        (record) => `
        <tr>
          <td>${record.name}</td>
          <td>${record.score}</td>
          <td><span class="badge ${record.letter.toLowerCase()}">${record.letter}</span></td>
          <td><button class="delete-btn" data-id="${record.id}">Delete</button></td>
        </tr>
      `
      )
      .join("");

    const average =
      records.reduce((sum, record) => sum + record.score, 0) / records.length;
    averageEl.textContent = average.toFixed(1);
  }

  function letterGrade(score) {
    if (score >= 90) return "A";
    if (score >= 80) return "B";
    if (score >= 70) return "C";
    if (score >= 60) return "D";
    return "F";
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }
})();

