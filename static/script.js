const $ = (id) => document.getElementById(id);

async function api(url, method = "GET", data) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: data ? JSON.stringify(data) : undefined,
  });
  const result = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(result.error || "Server error. Check that MongoDB is running.");
  return result;
}

// Runs an action and shows any error on the page
async function run(action) {
  $("message").textContent = "";
  try { await action(); } catch (err) { $("message").textContent = err.message; }
}

function show(loggedIn) {
  $("auth").hidden = loggedIn;
  $("app").hidden = !loggedIn;
  $("logout").hidden = !loggedIn;
}

async function loadNotes() {
  const notes = await api("/api/notes");
  $("notes").replaceChildren(...notes.map(createCard));
  if (!notes.length) $("notes").textContent = "No notes yet. Add your first one above.";
}

function createCard(note) {
  const card = document.createElement("article");
  const title = document.createElement("h2");
  const content = document.createElement("p");
  const del = document.createElement("button");
  title.textContent = note.title || "Untitled"; // textContent blocks HTML injection
  content.textContent = note.content;
  del.textContent = "Delete";
  del.className = "plain";
  del.onclick = () => run(async () => {
    await api(`/api/notes/${note.id}`, "DELETE");
    await loadNotes();
  });
  card.append(title, content, del);
  return card;
}

$("auth").onsubmit = (e) => {
  e.preventDefault();
  const action = e.submitter?.value || "login";
  run(async () => {
    await api(`/api/${action}`, "POST", {
      username: $("username").value,
      password: $("password").value,
    });
    e.target.reset();
    show(true);
    await loadNotes();
  });
};

$("note-form").onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    await api("/api/notes", "POST", { title: $("title").value, content: $("content").value });
    e.target.reset();
    await loadNotes();
  });
};

$("logout").onclick = () => run(async () => {
  await api("/api/logout", "POST");
  $("notes").replaceChildren();
  show(false);
});

api("/api/me")
  .then(() => { show(true); return run(loadNotes); })
  .catch(() => show(false));
