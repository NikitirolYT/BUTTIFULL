
// ============================================
// BUTTIFULL ADMIN
// Supabase connection and database management
// ============================================

// 1. SUPABASE CONFIGURATION

const SUPABASE_URL = "https://arhbzlxxhyopjjqhlutw.supabase.co";
const SUPABASE_KEY = "sb_publishable_FpUm3jZBFJE-iOP4TALkQA_uAk9p6KQ";
const ADMIN_EMAIL = "prechtl.niklas@schlosswagrain.at";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// 2. ELEMENTS

const peopleContainer = document.getElementById("people");
const nameInput = document.getElementById("personName");
const addButton = document.getElementById("addPersonButton");

// 3. CREATE LOGIN PANEL

const loginPanel = document.createElement("section");
loginPanel.className = "panel";

loginPanel.innerHTML = `
    <h2>🔐 Buttiful Admin Login</h2>

    <input id="loginEmail" type="email"
        placeholder="Admin E-Mail">

    <input id="loginPassword" type="password"
        placeholder="Passwort">

    <button id="loginButton">Einloggen</button>
    <button id="logoutButton" style="display:none">
        Ausloggen
    </button>

    <p id="loginStatus">Nicht angemeldet.</p>
`;

document.querySelector("main").prepend(loginPanel);

const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const loginButton = document.getElementById("loginButton");
const logoutButton = document.getElementById("logoutButton");
const loginStatus = document.getElementById("loginStatus");

// 4. LOGIN

loginButton.addEventListener("click", async () => {
    const email = loginEmail.value.trim();
    const password = loginPassword.value;

    if (!email || !password) {
        loginStatus.textContent = "Bitte alles ausfüllen!";
        return;
    }

    loginButton.disabled = true;

    const { error } = await db.auth.signInWithPassword({
        email,
        password
    });

    loginButton.disabled = false;

    if (error) {
        loginStatus.textContent = "Login fehlgeschlagen: " + error.message;
    }
});

logoutButton.addEventListener("click", async () => {
    await db.auth.signOut();
});

// 5. CHECK ADMIN

let isAdmin = false;

function updateLoginUI(user) {
    isAdmin = Boolean(
        user &&
        user.email &&
        user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
    );

    loginEmail.disabled = Boolean(user);
    loginPassword.disabled = Boolean(user);
    loginButton.style.display = user ? "none" : "inline-block";
    logoutButton.style.display = user ? "inline-block" : "none";

    loginStatus.textContent = !user
        ? "Nicht angemeldet."
        : isAdmin
            ? "👑 BUTTIFUL ADMIN – ACCESS GRANTED"
            : "Angemeldet, aber kein Admin-Zugang.";

    nameInput.disabled = !isAdmin;
    addButton.disabled = !isAdmin;

    renderPeople();
}

// 6. LOAD PEOPLE

let people = [];

async function loadPeople() {
    peopleContainer.textContent = "Datenbank wird geladen ...";

    const { data, error } = await db
        .from("buttiful_people")
        .select("*")
        .order("score", { ascending: false });

    if (error) {
        peopleContainer.textContent =
            "Fehler beim Laden: " + error.message;
        return;
    }

    people = data;
    renderPeople();
}

// 7. DISPLAY PEOPLE

function renderPeople() {
    peopleContainer.replaceChildren();

    if (people.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty";
        empty.textContent = "Noch keine Personen vorhanden.";
        peopleContainer.append(empty);
        return;
    }

    people.forEach(person => {
        const card = document.createElement("div");
        card.className = "person";

        const top = document.createElement("div");
        top.className = "person-top";

        const name = document.createElement("strong");
        name.textContent = person.name;

        const score = document.createElement("span");
        score.className = "score";
        score.textContent = person.score + "%";

        top.append(name, score);

        const bar = document.createElement("div");
        bar.className = "bar";

        const fill = document.createElement("div");
        fill.className = "fill";
        fill.style.width = person.score + "%";

        bar.append(fill);
        card.append(top, bar);

        if (isAdmin) {
            const actions = document.createElement("div");
            actions.className = "actions";

            const editButton = document.createElement("button");
            editButton.textContent = "Score ändern";

            editButton.addEventListener("click", () => {
                changeScore(person);
            });

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Entfernen";
            deleteButton.className = "delete";

            deleteButton.addEventListener("click", () => {
                deletePerson(person);
            });

            actions.append(editButton, deleteButton);
            card.append(actions);
        }

        peopleContainer.append(card);
    });
}

// 8. ADD PERSON

async function addPerson() {
    if (!isAdmin) return;

    const name = nameInput.value.trim();

    if (!name) {
        alert("Bitte einen Namen eingeben!");
        return;
    }

    if (people.some(p =>
        p.name.toLowerCase() === name.toLowerCase()
    )) {
        alert("Diese Person existiert bereits!");
        return;
    }

    addButton.disabled = true;

    const { error } = await db
        .from("buttiful_people")
        .insert({ name, score: 0 });

    addButton.disabled = false;

    if (error) {
        alert("Fehler: " + error.message);
        return;
    }

    nameInput.value = "";
    await loadPeople();
}

addButton.addEventListener("click", addPerson);

// 9. CHANGE SCORE

async function changeScore(person) {
    if (!isAdmin) return;

    const value = prompt(
        "Neuer Buttiful Score für " + person.name + " (0–100):",
        person.score
    );

    if (value === null || value.trim() === "") return;

    const score = Number(value);

    if (!Number.isInteger(score) || score < 0 || score > 100) {
        alert("Bitte eine ganze Zahl zwischen 0 und 100 eingeben!");
        return;
    }

    const { error } = await db
        .from("buttiful_people")
        .update({ score })
        .eq("id", person.id);

    if (error) {
        alert("Fehler: " + error.message);
        return;
    }

    await loadPeople();
}

// 10. DELETE PERSON

async function deletePerson(person) {
    if (!isAdmin) return;

    if (!confirm(
        person.name + " wirklich aus der Buttiful-Datenbank entfernen?"
    )) return;

    const { error } = await db
        .from("buttiful_people")
        .delete()
        .eq("id", person.id);

    if (error) {
        alert("Fehler: " + error.message);
        return;
    }

    await loadPeople();
}

// 11. AUTH STATE

db.auth.onAuthStateChange((_event, session) => {
    updateLoginUI(session?.user ?? null);
    loadPeople();
});

// 12. INITIALIZE

(async function initialize() {
    const { data, error } = await db.auth.getSession();

    if (error) {
        loginStatus.textContent = "Authentifizierungsfehler.";
        return;
    }

    updateLoginUI(data.session?.user ?? null);
    await loadPeople();
})();
