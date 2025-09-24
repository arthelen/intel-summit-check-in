// ===== Configuration =====
const MAX_COUNT = 50;

// ===== DOM =====
const form = document.getElementById("checkInForm");
const nameInput = document.getElementById("attendeeName");
const teamSelect = document.getElementById("teamSelect");
const attendeeCountEl = document.getElementById("attendeeCount");
const maxCountEl = document.getElementById("maxCount");
const progressBar = document.getElementById("progressBar");
const greeting = document.getElementById("greeting");

const waterCountEl = document.getElementById("waterCount");
const zeroCountEl  = document.getElementById("zeroCount");
const powerCountEl = document.getElementById("powerCount");

const attendeeList = document.getElementById("attendeeList");
const clearAllBtn  = document.getElementById("clearAllBtn");

const modal = document.getElementById("celebrateModal");
const closeModalBtn = document.getElementById("closeModal");
const celebrateTitle = document.getElementById("celebrateTitle");
const celebrateText  = document.getElementById("celebrateText");
const winnerBadges   = document.getElementById("winnerBadges");

document.getElementById("year").textContent = new Date().getFullYear();
maxCountEl.textContent = MAX_COUNT;

// ===== State (persisted) =====
const LS_KEY = "intelSummitState";
let state = {
  total: 0,
  teams: { water: 0, zero: 0, power: 0 },
  attendees: [] // { name, team, ts }
};

// Load persisted state
function load() {
  const raw = localStorage.getItem(LS_KEY);
  if (!raw) return;
  try {
    const saved = JSON.parse(raw);
    if (saved && typeof saved.total === "number") {
      state = saved;
    }
  } catch {}
}
function save() {
  localStorage.setItem(LS_KEY, JSON.stringify(state));
}

// ===== UI Helpers =====
function updateCountsUI(){
  attendeeCountEl.textContent = state.total;

  // Progress
  const pct = Math.min(100, Math.round((state.total / MAX_COUNT) * 100));
  progressBar.style.width = pct + "%";
  const progressContainer = progressBar.parentElement;
  progressContainer.setAttribute("aria-valuenow", String(state.total));

  // Team counts
  waterCountEl.textContent = state.teams.water;
  zeroCountEl.textContent  = state.teams.zero;
  powerCountEl.textContent = state.teams.power;

  // Winner highlight (live)
  highlightLeaderCards();
}

function highlightLeaderCards(){
  // Remove any previous winner class
  document.querySelectorAll(".team-card").forEach(c => c.classList.remove("winner"));

  const max = Math.max(state.teams.water, state.teams.zero, state.teams.power);
  if (max === 0) return;

  if (state.teams.water === max) document.querySelector(".team-card.water").classList.add("winner");
  if (state.teams.zero  === max) document.querySelector(".team-card.zero").classList.add("winner");
  if (state.teams.power === max) document.querySelector(".team-card.power").classList.add("winner");
}

function renderList(){
  attendeeList.innerHTML = "";
  // newest first
  [...state.attendees].reverse().forEach((a, idx) => {
    const li = document.createElement("li");
    li.className = "attendee-item";

    const left = document.createElement("div");
    left.className = "attendee-left";

    const badge = document.createElement("span");
    badge.className = `badge ${a.team}`;
    badge.textContent = teamLabel(a.team);

    const name = document.createElement("strong");
    name.textContent = a.name;

    left.append(badge, name);

    const time = document.createElement("span");
    time.className = "time";
    time.style.color = "#64748b";
    time.style.fontSize = "12px";
    time.textContent = new Date(a.ts).toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});

    li.append(left, time);
    attendeeList.appendChild(li);
  });
}

function teamLabel(key){
  return key === "water" ? "Water Wise" : key === "zero" ? "Net Zero" : "Renewables";
}

// Short, personalized greeting that’s screen-reader friendly too
function showGreeting(name, team){
  let msg = "";

  switch(team){
    case "water":
      msg = `🌊 Making waves already, ${name}! Welcome to Team Water Wise.`;
      break;
    case "zero":
      msg = `🌿 Zero excuses, ${name}, and welcome! You’re here to win with Team Net Zero!`;
      break;
    case "power":
      msg = `⚡ Feeling energized, ${name}? Team Renewables is glad to have you! Welcome!`;
      break;
    default:
      msg = `🎉 Welcome, ${name}!`;
  }

  const el = greeting;
  el.textContent = msg;
  el.classList.remove("sr-only");
  el.classList.add("show");

  // auto-hide after 2.6s
  clearTimeout(showGreeting._t);
  showGreeting._t = setTimeout(() => {
    el.classList.remove("show");
  }, 2600);
}

function celebrateIfGoalReached(){
  if (state.total < MAX_COUNT) return;

  // Build winners list (ties supported)
  const max = Math.max(state.teams.water, state.teams.zero, state.teams.power);
  const winners = [];
  if (state.teams.water === max) winners.push({k:"water", label:"Water Wise"});
  if (state.teams.zero  === max) winners.push({k:"zero",  label:"Net Zero"});
  if (state.teams.power === max) winners.push({k:"power", label:"Renewables"});

  celebrateTitle.textContent = "Attendance Goal Reached! 🎉";
  celebrateText.textContent  = `Great job! ${winners.length > 1 ? "Winning teams" : "Winning team"} highlighted below.`;
  winnerBadges.innerHTML = "";
  winners.forEach(w => {
    const span = document.createElement("span");
    span.className = `badge ${w.k}`;
    span.textContent = w.label;
    winnerBadges.appendChild(span);
  });

  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
  // Also disable further check-ins for the demo
  document.getElementById("checkInBtn").disabled = true;
}

function closeModal(){
  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");
}

// ===== Events =====
form.addEventListener("submit", (e) => {
  e.preventDefault();

  const name = nameInput.value.trim();
  const team = teamSelect.value;

  if (!name || !team) return;

  if (state.total >= MAX_COUNT){
    // Defensive: already reached
    celebrateIfGoalReached();
    return;
  }

  // Update state
  state.total += 1;
  state.teams[team] += 1;
  state.attendees.push({ name, team, ts: Date.now() });

  // Persist & update UI
  save();
  updateCountsUI();
  renderList();
  showGreeting(name, team);

  // Reset form
  form.reset();
  teamSelect.selectedIndex = 0;

  // Celebrate on goal
  celebrateIfGoalReached();
});

clearAllBtn.addEventListener("click", () => {
  if (!confirm("Reset demo data?")) return;
  state = { total: 0, teams: { water:0, zero:0, power:0 }, attendees: [] };
  save();
  updateCountsUI();
  renderList();
  document.getElementById("checkInBtn").disabled = false;
});

closeModalBtn.addEventListener("click", closeModal);
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

// ===== Init =====
(function init(){
  load();
  updateCountsUI();
  renderList();
})();
