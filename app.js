const STORAGE_KEY = "pop2021ExamBestScore";
const { examLength: EXAM_LENGTH, passingScore: PASSING_SCORE } = window.POP_EXAM_RULES;
const EXAM_MODES = {
  core: {
    label: "POP 2021 Core Exam",
    coverage: "POP 2021 Core Coverage",
    description: "The full mixed Revised PNP Operational Procedures 2021 question bank.",
    getPool: () => window.POP_QUESTIONS,
  },
  specialized: {
    label: "Specialized Operations",
    coverage: "POP 2021 Specialized Operations Coverage",
    description: "High-risk stops, roadblocks, major events, VAWC and children, media/PCR, and glossary coverage.",
    getPool: () => window.POP_QUESTIONS.filter((question) => ["2.2", "2.3", "2.4", "2.5", "2.6", "5.1", "5.2", "6.8", "7.3", "Glossary"].some((term) => question.source.includes(term))),
  },
  checkpoint: {
    label: "Checkpoint & Firearms",
    coverage: "Provided POP Checkpoint Review",
    description: "100 provided questions covering checkpoints, force continuum, and use of firearms.",
    getPool: () => window.POP_CHECKPOINT_QUESTIONS,
  },
};

const elements = {
  startPanel: document.getElementById("startPanel"),
  examPanel: document.getElementById("examPanel"),
  resultPanel: document.getElementById("resultPanel"),
  startButton: document.getElementById("startButton"),
  examTabs: [...document.querySelectorAll(".exam-tab")],
  coverageLabel: document.getElementById("coverageLabel"),
  startTitle: document.getElementById("startTitle"),
  coverageDescription: document.getElementById("coverageDescription"),
  retakeButton: document.getElementById("retakeButton"),
  restartButton: document.getElementById("restartButton"),
  nextButton: document.getElementById("nextButton"),
  questionNumber: document.getElementById("questionNumber"),
  sourceTag: document.getElementById("sourceTag"),
  questionText: document.getElementById("questionText"),
  choices: document.getElementById("choices"),
  feedback: document.getElementById("feedback"),
  progressMetric: document.getElementById("progressMetric"),
  scoreMetric: document.getElementById("scoreMetric"),
  bankMetric: document.getElementById("bankMetric"),
  progressFill: document.getElementById("progressFill"),
  remainingMetric: document.getElementById("remainingMetric"),
  neededMetric: document.getElementById("neededMetric"),
  possibleMetric: document.getElementById("possibleMetric"),
  resultBadge: document.getElementById("resultBadge"),
  resultTitle: document.getElementById("resultTitle"),
  resultDetail: document.getElementById("resultDetail"),
  finalScore: document.getElementById("finalScore"),
  answeredMetric: document.getElementById("answeredMetric"),
  bestMetric: document.getElementById("bestMetric"),
  reviewList: document.getElementById("reviewList"),
};

const state = {
  attempt: [],
  current: 0,
  score: 0,
  answered: 0,
  finished: false,
  examMode: "core",
};

function activeMode() {
  return EXAM_MODES[state.examMode];
}

function activePool() {
  return activeMode().getPool();
}

function updateModeUI() {
  const mode = activeMode();
  const pool = activePool();
  elements.examTabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.exam === state.examMode));
  elements.coverageLabel.textContent = mode.coverage;
  elements.startTitle.textContent = `50 randomized questions: ${mode.label}`;
  elements.coverageDescription.textContent = `${mode.description} Answer choices are labeled A, B, C, and D. The exam auto-finishes at 45 correct answers.`;
  elements.bankMetric.textContent = String(pool.length);
}

function setExamMode(mode) {
  if (!EXAM_MODES[mode] || !state.startPanelVisible) return;
  state.examMode = mode;
  updateModeUI();
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function prepareQuestion(question) {
  const choices = shuffle(
    question.options.map((text, index) => ({
      text,
      isCorrect: index === question.answer,
    }))
  );

  return {
    ...question,
    choices,
    selectedIndex: null,
  };
}

function bestScore() {
  return Number(localStorage.getItem(STORAGE_KEY) || 0);
}

function saveBest(score) {
  localStorage.setItem(STORAGE_KEY, String(Math.max(score, bestScore())));
}

function startExam() {
  const pool = activePool();
  if (pool.length < EXAM_LENGTH) return;
  state.startPanelVisible = false;
  state.attempt = shuffle(pool).slice(0, EXAM_LENGTH).map(prepareQuestion);
  state.current = 0;
  state.score = 0;
  state.answered = 0;
  state.finished = false;

  elements.startPanel.classList.add("hidden");
  elements.resultPanel.classList.add("hidden");
  elements.examPanel.classList.remove("hidden");
  renderQuestion();
  updateMetrics();
}

function updateMetrics() {
  const remaining = EXAM_LENGTH - state.answered;
  const needed = Math.max(PASSING_SCORE - state.score, 0);
  const possible = state.score + remaining;
  const progress = Math.round((state.answered / EXAM_LENGTH) * 100);

  elements.progressMetric.textContent = `${state.answered} / ${EXAM_LENGTH}`;
  elements.scoreMetric.textContent = String(state.score);
  elements.remainingMetric.textContent = String(remaining);
  elements.neededMetric.textContent = String(needed);
  elements.possibleMetric.textContent = String(possible);
  elements.progressFill.style.width = `${progress}%`;
}

function renderQuestion() {
  const item = state.attempt[state.current];
  elements.questionNumber.textContent = `Question ${state.current + 1} of ${EXAM_LENGTH}`;
  elements.sourceTag.textContent = item.source;
  elements.questionText.textContent = item.question;
  elements.feedback.className = "feedback hidden";
  elements.feedback.textContent = "";
  elements.nextButton.disabled = true;
  elements.choices.innerHTML = "";

  item.choices.forEach((choice, index) => {
    const button = document.createElement("button");
    button.className = "choice";
    button.type = "button";
    button.innerHTML = `<span class="choice-letter">${String.fromCharCode(65 + index)}</span><span>${choice.text}</span>`;
    button.addEventListener("click", () => selectAnswer(index));
    elements.choices.appendChild(button);
  });
}

function selectAnswer(index) {
  const item = state.attempt[state.current];
  if (item.selectedIndex !== null || state.finished) return;

  item.selectedIndex = index;
  state.answered += 1;
  const isCorrect = item.choices[index].isCorrect;
  if (isCorrect) state.score += 1;

  updateChoiceState(item);
  updateMetrics();

  const outcome = window.POP_EXAM_RULES.outcome(state.score, state.answered);
  if (outcome) {
    finishExam(outcome);
    return;
  }

  renderFeedback(item, isCorrect);
  elements.nextButton.disabled = false;
}

function updateChoiceState(item) {
  [...elements.choices.children].forEach((button, index) => {
    button.disabled = true;
    if (item.choices[index].isCorrect) button.classList.add("correct");
    if (index === item.selectedIndex && !item.choices[index].isCorrect) {
      button.classList.add("incorrect");
    }
  });
}

function renderFeedback(item, isCorrect) {
  elements.feedback.className = `feedback ${isCorrect ? "good" : "bad"}`;
  elements.feedback.innerHTML = `
    <strong>${isCorrect ? "Correct" : "Incorrect"}</strong>
    ${item.explanation}
    <span>Source: ${item.source}</span>
  `;
}

function nextQuestion() {
  if (state.current < EXAM_LENGTH - 1) {
    state.current += 1;
    renderQuestion();
    updateMetrics();
  }
}

function finishExam(reason) {
  state.finished = true;
  saveBest(state.score);

  const passed = state.score >= PASSING_SCORE;
  elements.examPanel.classList.add("hidden");
  elements.resultPanel.classList.remove("hidden");
  elements.resultBadge.textContent = passed ? "Passed" : "Failed";
  elements.resultBadge.classList.toggle("failed", !passed);
  elements.finalScore.textContent = `${state.score} / ${EXAM_LENGTH}`;
  elements.answeredMetric.textContent = String(state.answered);
  elements.bestMetric.textContent = String(bestScore());

  if (reason === "early-pass") {
    elements.resultTitle.textContent = `You passed score ${PASSING_SCORE} out of ${EXAM_LENGTH}.`;
    elements.resultDetail.textContent = "The exam ended automatically because the passing score was already reached before item 50.";
  } else if (reason === "early-fail") {
    elements.resultTitle.textContent = `Score ${state.score} out of ${EXAM_LENGTH}.`;
    elements.resultDetail.textContent = "The exam ended because the remaining questions can no longer reach the passing score of 45.";
  } else {
    elements.resultTitle.textContent = passed
      ? `You passed score ${state.score} out of ${EXAM_LENGTH}.`
      : `Score ${state.score} out of ${EXAM_LENGTH}.`;
    elements.resultDetail.textContent = passed
      ? "You reached the passing score for this randomized attempt."
      : "Review the missed items below, then retake a new randomized attempt.";
  }

  renderReview();
  updateMetrics();
}

function renderReview() {
  const missed = state.attempt
    .slice(0, state.answered)
    .filter((item) => item.selectedIndex !== null && !item.choices[item.selectedIndex].isCorrect);

  if (!missed.length) {
    elements.reviewList.innerHTML = `
      <div class="review-item">
        <strong>No missed items in the answered set.</strong>
        <p>Retake the exam to get a fresh randomized 50-question draw from the POP 2021 bank.</p>
      </div>
    `;
    return;
  }

  elements.reviewList.innerHTML = missed
    .map((item) => {
      const correct = item.choices.find((choice) => choice.isCorrect);
      return `
        <div class="review-item">
          <strong>${item.question}</strong>
          <p>Correct answer: ${correct.text}</p>
          <p>${item.explanation}</p>
          <p>Source: ${item.source}</p>
        </div>
      `;
    })
    .join("");
}

function resetToStart() {
  state.finished = false;
  elements.examPanel.classList.add("hidden");
  elements.resultPanel.classList.add("hidden");
  elements.startPanel.classList.remove("hidden");
  state.attempt = [];
  state.current = 0;
  state.score = 0;
  state.answered = 0;
  state.startPanelVisible = true;
  updateModeUI();
  updateMetrics();
}

elements.startButton.addEventListener("click", startExam);
elements.retakeButton.addEventListener("click", startExam);
elements.restartButton.addEventListener("click", resetToStart);
elements.nextButton.addEventListener("click", nextQuestion);
elements.examTabs.forEach((tab) => tab.addEventListener("click", () => setExamMode(tab.dataset.exam)));

state.startPanelVisible = true;
updateModeUI();
elements.bestMetric.textContent = String(bestScore());
updateMetrics();
