const stories = [
  {
    title: "Polisen: De flesta döda är mellan 15 och 20 år",
    association: "Le Constellation",
    month: "Januari",
    location: "Crans-Montana, Schweiz",
  },
  {
    title: "Guldlaget presenterar nyheter om framtiden – på arbetsplatsen",
    association: "Lag Hasselborg / Vattenfall",
    month: "Februari",
    location: "Cortina d'Ampezzo, Italien",
  },
  {
    title: "Vinner finalen: ”Jag förstår ingenting”",
    association: "Felicia",
    month: "Mars",
    location: "Solna (Strawberry Arena)",
  },
  {
    title: "Hur jag orkar? Det är tungt, det är tungt",
    association: "Kungen",
    month: "April",
    location: "Sverige",
  },
  {
    title: "Nyckeln till Bulgariens Eurovision-vinst: kukeri",
    association: "Dara",
    month: "Maj",
    location: "Wien, Österrike",
  },
  {
    title: "Efter 144 år börjar bygget bli färdigt",
    association: "Sagrada Família",
    month: "Juni",
    location: "Barcelona, Spanien",
  },
  {
    title: "Har gift sig – här är prislappen",
    association: "Taylor Swift",
    month: "Juli",
    location: "Madison Square Garden, New York",
  },
  {
    title: "Historiskt ljusfenomen – tusentals år till nästa",
    association: "Solen",
    month: "Augusti",
    location: "Europa",
  },
  {
    title: "Nytt kattdjur upptäckt – första på ett sekel",
    association: "Leopardus tilcayo",
    month: "September",
    location: "Yungas / La Paz, Bolivia",
  },
  {
    title: "Ordern till tågförarna: ”Återuppta normal hastighet”",
    association: "ADIF",
    month: "Oktober",
    location: "Urda / Toledo, Spanien",
  },
  {
    title: "13 års väntan – Rockstar har mig på kroken",
    association: "GTA VI",
    month: "November",
    location: "Vice City",
  },
  {
    title: "Satsade pengar på attack – en timme innan Trumps inlägg",
    association: "Trump",
    month: "December",
    location: "Kuba",
  },
];

const storyOrderSeed = 2026;
const monthOptions = [...new Set(stories.map((story) => story.month))];

function createSeededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    let value = state += 0x6d2b79f5;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleStories(items, seed) {
  const random = createSeededRandom(seed);
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
  }
}

shuffleStories(stories, storyOrderSeed);

const fields = [
  { key: "association", label: "Association", prompt: "Välj association" },
  { key: "month", label: "Månad", prompt: "Välj månad" },
  { key: "location", label: "Plats", prompt: "Välj plats" },
];
const randomEvents = [
  "Visa med valfri gest till Lisa och Jesper att ni är tacksamma för att vi får fira nyår i deras hus.",
  "Gå till Svartbjörnsbyns skolas parkering och kom tillbaka.",
  "Ta eller dela ut en shot av valfri (drickbar) vätska.",
  "Utför 30 squats, 30 situps och 30 sekunder jägarvila totalt inom gruppen.",
  "Gå och diska något valfritt i köket.",
  "Skicka ett SMS till någon ni inte pratat med på minst ett år och önska dem gott nytt år.",
];
const dieRollAngles = [
  { x: 1080, y: 1080, z: 720 },
  { x: 1080, y: 900, z: 720 },
  { x: 1080, y: 990, z: 720 },
  { x: 1080, y: 1170, z: 720 },
  { x: 990, y: 720, z: 720 },
  { x: 1170, y: 1080, z: 720 },
];
const answers = stories.map(() => ({}));
const gameContent = document.querySelector("#game-content");
const roundCount = document.querySelector("#round-count");
const savedCount = document.querySelector("#saved-count");
const progressTrack = document.querySelector("#progress-track");
const progressFill = document.querySelector("#progress-fill");
const welcomeScreen = document.querySelector("#welcome-screen");
const gameShell = document.querySelector("#game-shell");
const startButton = document.querySelector("#start-game");
const startButtonLabel = document.querySelector("#start-game-label");
const storageNotice = document.querySelector("#storage-notice");
const progressStorageKey = "slagvagen-quiz-progress-v1";
let currentIndex = 0;
let hasStarted = false;
let isFinished = false;
let visitedQuestions = [0];
let usedRandomEvents = [];
let pendingEventIndex = null;
let pendingQuestionIndex = null;

function uniqueOptions(key) {
  if (key === "month") return monthOptions;
  return [...new Set(stories.map((story) => story[key]))]
    .sort((first, second) => first.localeCompare(second, "sv"));
}

function makeAnswerField(field, storyIndex) {
  const wrapper = document.createElement("div");
  wrapper.className = "answer-field";

  const label = document.createElement("label");
  label.htmlFor = `answer-${field.key}`;
  label.textContent = field.label;

  const select = document.createElement("select");
  select.id = `answer-${field.key}`;
  select.name = field.key;
  select.setAttribute("aria-label", field.label);

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = field.prompt;
  placeholder.disabled = true;
  placeholder.selected = !answers[storyIndex][field.key];
  select.append(placeholder);

  uniqueOptions(field.key).forEach((value) => {
    const option = document.createElement("option");
    option.value = value;
    const usedByIndex = answers.findIndex(
      (answer, answerIndex) => answerIndex !== storyIndex && answer[field.key] === value,
    );
    option.disabled = usedByIndex !== -1;
    option.textContent = usedByIndex === -1
      ? value
      : `${value} — redan nyttjad för rubrik ${String(usedByIndex + 1).padStart(2, "0")}`;
    option.selected = answers[storyIndex][field.key] === value;
    select.append(option);
  });

  select.addEventListener("change", () => {
    answers[storyIndex][field.key] = select.value;
    updateSavedCount();
    saveProgress();
  });

  wrapper.append(label, select);
  return wrapper;
}

function answeredCount() {
  return answers.filter((answer) => fields.every((field) => answer[field.key])).length;
}

function updateSavedCount() {
  savedCount.textContent = `${answeredCount()} av ${stories.length} besvarade`;
}

function updateStartButtonLabel() {
  const hasProgress = currentIndex > 0
    || answers.some((answer) => fields.some((field) => answer[field.key]));
  startButtonLabel.textContent = hasProgress ? "Fortsätt spelet" : "Börja spelet";
}

function reportStorageError(error, action) {
  if (!(error instanceof DOMException) && !(error instanceof SyntaxError)) {
    throw error;
  }

  console.error(`Could not ${action} saved quiz progress.`, error);
  storageNotice.textContent =
    "Era svar kunde inte sparas eller läsas på den här enheten. De kan försvinna om sidan uppdateras.";
  storageNotice.hidden = false;
}

function saveProgress() {
  try {
    localStorage.setItem(progressStorageKey, JSON.stringify({
      version: 1,
      seed: storyOrderSeed,
      answers,
      currentIndex,
      started: hasStarted,
      finished: isFinished,
      visitedQuestions,
      usedRandomEvents,
      pendingEventIndex,
      pendingQuestionIndex,
    }));
  } catch (error) {
    reportStorageError(error, "save");
  }
}

function restoreProgress() {
  let serialized;
  try {
    serialized = localStorage.getItem(progressStorageKey);
  } catch (error) {
    reportStorageError(error, "read");
    return;
  }
  if (!serialized) return;

  let saved;
  try {
    saved = JSON.parse(serialized);
  } catch (error) {
    reportStorageError(error, "read");
    return;
  }

  if (
    !saved
    || saved.version !== 1
    || saved.seed !== storyOrderSeed
    || !Array.isArray(saved.answers)
    || saved.answers.length !== stories.length
  ) {
    storageNotice.textContent =
      "Det gick inte att återställa de sparade svaren. Börja ett nytt spel.";
    storageNotice.hidden = false;
    return;
  }

  const claimedValues = Object.fromEntries(fields.map((field) => [field.key, new Set()]));
  saved.answers.forEach((savedAnswer, index) => {
    if (!savedAnswer || typeof savedAnswer !== "object" || Array.isArray(savedAnswer)) return;

    fields.forEach((field) => {
      const value = savedAnswer[field.key];
      const isAvailable = stories.some((story) => story[field.key] === value)
        && !claimedValues[field.key].has(value);
      if (typeof value !== "string" || !isAvailable) return;

      answers[index][field.key] = value;
      claimedValues[field.key].add(value);
    });
  });

  currentIndex = Number.isInteger(saved.currentIndex)
    ? Math.max(0, Math.min(saved.currentIndex, stories.length - 1))
    : 0;
  visitedQuestions = Array.isArray(saved.visitedQuestions)
    ? [...new Set(saved.visitedQuestions.filter(
      (index) => Number.isInteger(index) && index >= 0 && index < stories.length,
    ))]
    : Array.from({ length: currentIndex + 1 }, (_, index) => index);
  if (!visitedQuestions.includes(currentIndex)) visitedQuestions.push(currentIndex);
  usedRandomEvents = Array.isArray(saved.usedRandomEvents)
    ? [...new Set(saved.usedRandomEvents.filter(
      (index) => Number.isInteger(index) && index >= 0 && index < randomEvents.length,
    ))].slice(0, 3)
    : [];
  pendingEventIndex = Number.isInteger(saved.pendingEventIndex)
    && usedRandomEvents.includes(saved.pendingEventIndex)
    ? saved.pendingEventIndex
    : null;
  pendingQuestionIndex = Number.isInteger(saved.pendingQuestionIndex)
    && saved.pendingQuestionIndex >= 0
    && saved.pendingQuestionIndex < stories.length
    && visitedQuestions.includes(saved.pendingQuestionIndex)
    ? saved.pendingQuestionIndex
    : null;
  if (pendingQuestionIndex === null) pendingEventIndex = null;
  hasStarted = saved.started === true;
  isFinished = saved.finished === true;
  hasStarted ||= isFinished;
}

function renderRandomEvent() {
  if (pendingQuestionIndex === null) return;

  const panel = document.createElement("section");
  panel.className = "random-event";
  panel.setAttribute("aria-labelledby", "random-event-title");

  const heading = document.createElement("h2");
  heading.id = "random-event-title";
  heading.className = "random-event-title";
  heading.tabIndex = -1;
  heading.textContent = "Ett slumpmässigt uppdrag!";

  const dieStage = document.createElement("div");
  dieStage.className = "die-stage";
  const die = document.createElement("div");
  die.className = "die";
  die.setAttribute("role", "img");
  die.setAttribute("aria-label", "Tärningen väntar på ert kast");
  const faceNames = ["front", "back", "right", "left", "top", "bottom"];
  const faceValues = [1, 6, 3, 4, 2, 5];
  faceNames.forEach((faceName, faceIndex) => {
    const face = document.createElement("span");
    face.className = `die-face die-face--${faceName}`;
    face.setAttribute("aria-hidden", "true");
    for (let pip = 0; pip < faceValues[faceIndex]; pip += 1) {
      const dot = document.createElement("i");
      face.append(dot);
    }
    die.append(face);
  });
  dieStage.append(die);

  const status = document.createElement("p");
  status.className = "random-event-status";
  status.setAttribute("aria-live", "polite");
  status.textContent = "Slå när ni är redo.";
  const task = document.createElement("p");
  task.className = "random-event-task";
  task.setAttribute("aria-live", "polite");
  task.hidden = true;
  const controls = document.createElement("div");
  controls.className = "event-controls";
  const rollButton = document.createElement("button");
  rollButton.className = "button button--primary";
  rollButton.type = "button";
  rollButton.textContent = "Slå tärningen";
  const continueButton = document.createElement("button");
  continueButton.className = "button button--primary";
  continueButton.type = "button";
  continueButton.textContent = "Uppdrag avklarat, fortsätt →";
  continueButton.hidden = true;
  continueButton.addEventListener("click", () => {
    currentIndex = pendingQuestionIndex;
    pendingEventIndex = null;
    pendingQuestionIndex = null;
    saveProgress();
    renderStory();
  });
  controls.append(rollButton, continueButton);

  panel.append(heading, dieStage, status, task, controls);
  gameContent.replaceChildren(panel);
  heading.focus();

  function showResult(eventIndex) {
    die.setAttribute("aria-label", `Tärningen visar ${eventIndex + 1}`);
    status.textContent = `Ni slog ${eventIndex + 1}!`;
    task.textContent = randomEvents[eventIndex];
    task.hidden = false;
    rollButton.hidden = true;
    continueButton.hidden = false;
    continueButton.focus();
  }

  function rollDie(eventIndex) {
    const angles = dieRollAngles[eventIndex];
    const rotationAt = (progress, scale) =>
      `rotateX(${angles.x * progress}deg) rotateY(${angles.y * progress}deg) rotateZ(${angles.z * progress}deg) scale(${scale})`;
    const finalRotation = rotationAt(1, 1);
    die.style.setProperty("--die-roll-mid", rotationAt(0.62, 1.14));
    die.style.setProperty("--die-roll-late", rotationAt(0.88, 1.06));
    die.style.setProperty("--die-roll-near", rotationAt(0.97, 1.015));
    die.style.setProperty("--die-roll-end", finalRotation);
    dieStage.classList.remove("is-ready");
    die.classList.add("is-rolling");
    die.setAttribute("aria-label", "Tärningen rullar");
    status.textContent = "Tärningen rullar…";
    rollButton.hidden = true;
    window.setTimeout(() => {
      die.classList.remove("is-rolling");
      die.style.transform = finalRotation;
      showResult(eventIndex);
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 50 : 2300);
  }

  rollButton.addEventListener("click", () => {
    const availableEvents = randomEvents
      .map((_, index) => index)
      .filter((index) => !usedRandomEvents.includes(index));
    pendingEventIndex = availableEvents[Math.floor(Math.random() * availableEvents.length)];
    usedRandomEvents.push(pendingEventIndex);
    saveProgress();
    rollButton.disabled = true;
    rollDie(pendingEventIndex);
  });

  if (pendingEventIndex === null) {
    dieStage.classList.add("is-ready");
  } else {
    rollButton.hidden = true;
    die.style.transform = `rotateX(${dieRollAngles[pendingEventIndex].x}deg) rotateY(${dieRollAngles[pendingEventIndex].y}deg) rotateZ(${dieRollAngles[pendingEventIndex].z}deg)`;
    showResult(pendingEventIndex);
  }
}

function renderStory() {
  const story = stories[currentIndex];
  roundCount.textContent = `Rubrik ${String(currentIndex + 1).padStart(2, "0")}`;
  updateSavedCount();
  progressTrack.setAttribute("aria-valuenow", String(currentIndex + 1));
  progressFill.style.width = `${((currentIndex + 1) / stories.length) * 100}%`;

  const layout = document.createElement("div");
  layout.className = "round-layout";

  const copy = document.createElement("div");
  copy.className = "story-copy";
  const title = document.createElement("h2");
  title.className = "story-title";
  title.textContent = story.title;

  const form = document.createElement("form");
  form.className = "answer-form";
  fields.forEach((field) => form.append(makeAnswerField(field, currentIndex)));

  const controls = document.createElement("div");
  controls.className = "game-controls";
  const previous = document.createElement("button");
  previous.className = "button";
  previous.type = "button";
  previous.textContent = currentIndex === 0 ? "← Startsidan" : "← Tillbaka";
  previous.addEventListener("click", () => {
    if (currentIndex === 0) {
      hasStarted = false;
      saveProgress();
      gameShell.hidden = true;
      welcomeScreen.hidden = false;
      updateStartButtonLabel();
      document.querySelector("#welcome-title").focus();
      return;
    }

    currentIndex -= 1;
    saveProgress();
    renderStory();
  });

  const next = document.createElement("button");
  next.className = "button button--primary";
  next.type = "submit";
  next.textContent = currentIndex === stories.length - 1 ? "Visa resultat" : "Spara & fortsätt →";
  controls.append(previous, next);
  form.append(controls);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (currentIndex === stories.length - 1) {
      isFinished = true;
      saveProgress();
      renderResults();
      return;
    }
    const nextIndex = currentIndex + 1;
    const isNewQuestion = !visitedQuestions.includes(nextIndex);
    if (isNewQuestion) visitedQuestions.push(nextIndex);
    if (isNewQuestion && usedRandomEvents.length < 3 && Math.random() < 0.3) {
      pendingEventIndex = null;
      pendingQuestionIndex = nextIndex;
      saveProgress();
      renderRandomEvent();
      return;
    }
    currentIndex = nextIndex;
    saveProgress();
    renderStory();
  });

  copy.append(title, form);
  layout.append(copy);
  gameContent.replaceChildren(layout);
}

function makeResultCard(story, answer, index) {
  const card = document.createElement("article");
  card.className = "result-card";
  const title = document.createElement("h3");
  title.textContent = `${String(index + 1).padStart(2, "0")}. ${story.title}`;
  card.append(title);

  const list = document.createElement("dl");
  fields.forEach((field) => {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    term.textContent = field.label;
    const value = document.createElement("dd");
    value.textContent = answer[field.key] || "Ej besvarad";
    row.append(term, value);
    list.append(row);
  });
  card.append(list);
  return card;
}

function renderResults() {
  let score = 0;
  answers.forEach((answer, index) => {
    fields.forEach((field) => {
      if (answer[field.key] === stories[index][field.key]) score += 1;
    });
  });

  const header = document.createElement("div");
  header.className = "results-header";
  const headingBlock = document.createElement("div");
  const eyebrow = document.createElement("p");
  eyebrow.className = "eyebrow";
  eyebrow.textContent = "Året är ihågkommet";
  const heading = document.createElement("h2");
  heading.textContent = "Ert resultat";
  headingBlock.append(eyebrow, heading);
  const scoreLabel = document.createElement("p");
  scoreLabel.className = "score";
  scoreLabel.textContent = `${Math.round((score / (stories.length * fields.length)) * 100)}% rätt`;
  header.append(headingBlock, scoreLabel);

  const note = document.createElement("p");
  note.className = "results-note";
  note.textContent =
    "Procenten visar hur många av årets associationer, månader och platser ni fick rätt. Här är era svar, utan facit.";

  const list = document.createElement("div");
  list.className = "result-list";
  stories.forEach((story, index) => list.append(makeResultCard(story, answers[index], index)));

  const actions = document.createElement("div");
  actions.className = "result-actions";
  const restart = document.createElement("button");
  restart.className = "button button--primary";
  restart.type = "button";
  restart.textContent = "Spela igen";
  restart.addEventListener("click", () => {
    answers.forEach((answer) => {
      fields.forEach((field) => delete answer[field.key]);
    });
    currentIndex = 0;
    isFinished = false;
    hasStarted = true;
    visitedQuestions = [0];
    usedRandomEvents = [];
    pendingEventIndex = null;
    pendingQuestionIndex = null;
    saveProgress();
    renderStory();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  actions.append(restart);

  gameContent.replaceChildren(header, note, list, actions);
  roundCount.textContent = "Resultat";
  savedCount.textContent = "";
  progressTrack.setAttribute("aria-valuenow", String(stories.length));
  progressFill.style.width = "100%";
}

startButton.addEventListener("click", () => {
  hasStarted = true;
  saveProgress();
  welcomeScreen.hidden = true;
  gameShell.hidden = false;
  document.querySelector("#game-title").focus();
});

restoreProgress();
welcomeScreen.hidden = hasStarted;
gameShell.hidden = !hasStarted;
updateStartButtonLabel();
if (isFinished) {
  renderResults();
} else if (pendingQuestionIndex !== null) {
  renderRandomEvent();
} else {
  renderStory();
}
