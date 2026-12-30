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
    title: "Samtliga 37 elektrolysmoduler installerade",
    association: "Stegra",
    month: "April",
    location: "Boden, Norrbotten",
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
    association: "Taylor Swift & Travis Kelce",
    month: "Juli",
    location: "Madison Square Garden, New York",
  },
  {
    title: "Bild på svärd lades ut på Tiktok före skolattacken",
    association: "Brinellskolan",
    month: "Augusti",
    location: "Fagersta, Västmanland",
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
    title: "Svenska internettrafiken rusade 35 procent när spelet släpptes",
    association: "GTA VI",
    month: "November",
    location: "Vice City",
  },
  {
    title: "Förbudet mot sexualiserade AI-bilder börjar tillämpas",
    association: "AI-förordningen",
    month: "December",
    location: "EU / Bryssel",
  },
];

const storyOrderSeed = 20261231;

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

function uniqueOptions(key) {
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
  select.required = true;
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
    "Dina svar kunde inte sparas eller läsas på den här enheten. De kan försvinna om sidan uppdateras.";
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
  hasStarted = saved.started === true;
  isFinished = saved.finished === true && answeredCount() === stories.length;
  hasStarted ||= isFinished;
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
  next.addEventListener("click", (event) => {
    if (!form.checkValidity()) {
      event.preventDefault();
      form.reportValidity();
    }
  });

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
    currentIndex += 1;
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
    const isCorrect = answer[field.key] === story[field.key];
    value.textContent = isCorrect
      ? `✓ ${story[field.key]}`
      : `Ditt svar: ${answer[field.key]} · Rätt: ${story[field.key]}`;
    value.className = isCorrect ? "is-correct" : "is-wrong";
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
  heading.textContent = "Ditt resultat";
  headingBlock.append(eyebrow, heading);
  const scoreLabel = document.createElement("p");
  scoreLabel.className = "score";
  scoreLabel.textContent = `${score} / 36`;
  header.append(headingBlock, scoreLabel);

  const note = document.createElement("p");
  note.className = "results-note";
  note.textContent = "Varje rätt association, månad och plats ger en poäng. Här är facit för hela året.";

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
    saveProgress();
    renderStory();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  actions.append(restart);

  gameContent.replaceChildren(header, note, list, actions);
  roundCount.textContent = "Facit";
  savedCount.textContent = "12 av 12 besvarade";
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
} else {
  renderStory();
}
