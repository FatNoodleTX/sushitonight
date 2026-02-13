const analyzeBtn = document.getElementById('analyzeBtn');
const backHomeBtn = document.getElementById('backHomeBtn');
const kosherModeToggle = document.getElementById('kosherModeToggle');
const heroCard = document.getElementById('heroCard');
const preflightCard = document.getElementById('preflightCard');
const statusCard = document.getElementById('statusCard');
const summaryCard = document.getElementById('summaryCard');
const matrixCard = document.getElementById('matrixCard');
const finalCard = document.getElementById('finalCard');
const siteTitle = document.getElementById('siteTitle');
const statusText = document.getElementById('statusText');
const progressBar = document.getElementById('progressBar');
const phaseText = document.getElementById('phaseText');
const deck = document.getElementById('deck');
const confidenceText = document.getElementById('confidenceText');
const finalVerdict = document.getElementById('finalVerdict');
const resultStamp = document.getElementById('resultStamp');
const moreInfoLink = document.getElementById('moreInfoLink');
const loveOverlay = document.getElementById('loveOverlay');
const promptList = document.getElementById('promptList');
const nudgeText = document.getElementById('nudgeText');
const swaySummary = document.getElementById('swaySummary');
const kosherSummaryNote = document.getElementById('kosherSummaryNote');
const preflightHint = document.getElementById('preflightHint');
const analysisSignalPill = document.getElementById('analysisSignalPill');
const analysisTimer = document.getElementById('analysisTimer');
const analysisChecklist = document.getElementById('analysisChecklist');

const metricEls = {
  taste: document.getElementById('mTasteSushi'),
  regret: document.getElementById('mRegretSushi'),
  vibe: document.getElementById('mVibeSushi'),
  clean: document.getElementById('mCleanSushi'),
  craving: document.getElementById('kpiCraving'),
  budget: document.getElementById('kpiBudget'),
  soy: document.getElementById('kpiSoy'),
  stick: document.getElementById('kpiStick')
};

const phases = [
  'Framing strategic objective...',
  'Incorporating respondent context signals...',
  'Running weighted delight optimization...',
  'Pressure-testing alternatives...',
  'Drafting final recommendation...'
];

const ANALYSIS_SIGNALS = [
  'Calibrating baseline',
  'Cross-checking appetite model',
  'Running spend sensitivity',
  'Testing logistics friction',
  'Validating confidence envelope'
];

const PROMPTS = {
  weekend: { label: 'Weekend timing', yes: 6, no: -4 },
  longDay: { label: 'Long day fatigue', yes: 5, no: -2 },
  budgetCare: { label: 'Budget sensitivity', yes: -14, no: 4 },
  wantFresh: { label: 'Fresh-food preference', yes: 11, no: -9 },
  groupMood: { label: 'Treat-yourself mood', yes: 6, no: -7 },
  babysitter: { label: 'Babysitter availability', yes: 7, no: -12 }
};

const promptState = {
  weekend: null,
  longDay: null,
  budgetCare: null,
  wantFresh: null,
  groupMood: null,
  babysitter: null
};

let isKosherMode = false;
let analysisTickTimer = null;
let analysisStartMs = 0;
let signalCursor = 0;
let overlayHideTimer = null;
const DEFAULT_TITLE = 'Should We Go Out For Sushi Tonight?';

const PROMPT_COPY = {
  normal: {
    weekend: 'Is it a weekend?',
    longDay: 'Was today unusually long?',
    budgetCare: 'Are we watching budget closely tonight?',
    wantFresh: 'Do we want something fresh and lighter?',
    groupMood: 'Is everyone in a "treat yourself" mood?',
    babysitter: 'Is a babysitter available tonight?',
    hint: 'Answer these before we begin analysis.'
  },
  kosher: {
    weekend: 'Are we in LA or NYC tonight?',
    longDay: 'Are we willing to schlep for sushi?',
    budgetCare: 'Are we okay with kosher sushi pricing tonight?',
    wantFresh: 'Do we still specifically want sushi over easier options?',
    groupMood: 'Is everyone committed enough to make this mission happen?',
    babysitter: 'Is a babysitter available tonight?',
    hint: 'Kosher Mode: price + location + logistics are weighted heavily.'
  }
};

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function setProgress(value) {
  progressBar.style.width = `${clamp(value, 0, 100)}%`;
}

function formatElapsed(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function formatResultStamp(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  const hours = String(date.getUTCHours()).padStart(2, '0');
  const minutes = String(date.getUTCMinutes()).padStart(2, '0');
  const seconds = String(date.getUTCSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds} UTC`;
}

function formatHebrewDate(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-u-ca-hebrew', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(date);
  } catch (_err) {
    return '';
  }
}

function renderAnalysisChecklist(completed = -1) {
  if (!analysisChecklist) {
    return;
  }
  analysisChecklist.innerHTML = '';
  phases.forEach((step, idx) => {
    const li = document.createElement('li');
    li.textContent = step;
    if (idx <= completed) {
      li.classList.add('done');
    }
    analysisChecklist.appendChild(li);
  });
}

function stopAnalysisLiveFeed() {
  if (analysisTickTimer) {
    clearInterval(analysisTickTimer);
    analysisTickTimer = null;
  }
}

function resetAnalysisLiveFeed() {
  stopAnalysisLiveFeed();
  analysisStartMs = 0;
  signalCursor = 0;
  if (analysisSignalPill) {
    analysisSignalPill.textContent = ANALYSIS_SIGNALS[0];
  }
  if (analysisTimer) {
    analysisTimer.textContent = '00:00';
  }
  renderAnalysisChecklist(-1);
}

function startAnalysisLiveFeed() {
  resetAnalysisLiveFeed();
  analysisStartMs = Date.now();
  analysisTickTimer = setInterval(() => {
    if (analysisTimer) {
      analysisTimer.textContent = formatElapsed(Date.now() - analysisStartMs);
    }
    signalCursor = (signalCursor + 1) % ANALYSIS_SIGNALS.length;
    if (analysisSignalPill) {
      analysisSignalPill.textContent = ANALYSIS_SIGNALS[signalCursor];
    }
  }, 680);
}

function resetPromptSelections() {
  Object.keys(promptState).forEach((key) => {
    promptState[key] = null;
  });

  promptList.querySelectorAll('.toggle').forEach((button) => {
    button.classList.remove('active');
    button.setAttribute('aria-pressed', 'false');
  });
}

function openLoveOverlay() {
  if (overlayHideTimer) {
    clearTimeout(overlayHideTimer);
    overlayHideTimer = null;
  }
  document.body.classList.add('info-open');
  if (loveOverlay) {
    loveOverlay.setAttribute('aria-hidden', 'false');
    loveOverlay.classList.remove('hidden');
  }
}

function closeLoveOverlay() {
  document.body.classList.remove('info-open');
  if (loveOverlay) {
    loveOverlay.setAttribute('aria-hidden', 'true');
    overlayHideTimer = setTimeout(() => {
      loveOverlay.classList.add('hidden');
      overlayHideTimer = null;
    }, 260);
  }
}

function applyPromptCopy() {
  const copy = isKosherMode ? PROMPT_COPY.kosher : PROMPT_COPY.normal;
  if (preflightHint) {
    preflightHint.textContent = copy.hint;
  }

  promptList.querySelectorAll('.prompt').forEach((card) => {
    const id = card.dataset.promptId;
    const text = copy[id];
    const p = card.querySelector('p');
    if (text && p) {
      p.textContent = text;
    }
  });
}

function applyKosherModeUI() {
  document.body.classList.toggle('kosher-mode', isKosherMode);
  if (kosherModeToggle) {
    kosherModeToggle.checked = isKosherMode;
  }
  if (siteTitle) {
    siteTitle.textContent = DEFAULT_TITLE;
  }
  document.title = DEFAULT_TITLE;
  applyPromptCopy();
  if (kosherSummaryNote) {
    kosherSummaryNote.classList.toggle('hidden', !isKosherMode);
  }
}

async function showStage(el) {
  if (!el) {
    return;
  }
  el.classList.remove('hidden', 'flow-exit');
  void el.offsetWidth;
  el.classList.add('flow-visible');
  await wait(390);
}

async function hideStage(el) {
  if (!el || el.classList.contains('hidden')) {
    return;
  }
  el.classList.remove('flow-visible');
  el.classList.add('flow-exit');
  await wait(250);
  el.classList.remove('flow-exit');
  el.classList.add('hidden');
}

function hideStageImmediate(el) {
  if (!el) {
    return;
  }
  el.classList.remove('flow-visible', 'flow-exit');
  el.classList.add('hidden');
}

async function runIntroSequence() {
  hideStageImmediate(heroCard);
  hideStageImmediate(preflightCard);
  hideStageImmediate(statusCard);
  hideStageImmediate(summaryCard);
  hideStageImmediate(matrixCard);
  hideStageImmediate(finalCard);
  deck.classList.add('hidden');
  deck.setAttribute('aria-hidden', 'true');

  await wait(120);
  await showStage(heroCard);
  await wait(120);
  await showStage(preflightCard);
}

async function goHome() {
  document.body.classList.remove('analyzing');
  analyzeBtn.disabled = false;
  statusText.textContent = 'Idle';
  phaseText.textContent = 'Awaiting executive mandate.';
  setProgress(0);
  resetAnalysisLiveFeed();
  if (resultStamp) {
    resultStamp.textContent = 'Result stamped: --';
  }

  hideStageImmediate(statusCard);
  hideStageImmediate(summaryCard);
  hideStageImmediate(matrixCard);
  hideStageImmediate(finalCard);
  deck.classList.add('hidden');
  deck.setAttribute('aria-hidden', 'true');

  await runIntroSequence();
}

function initPromptToggles() {
  const promptCards = promptList.querySelectorAll('.prompt');

  promptCards.forEach((card) => {
    const promptId = card.dataset.promptId;
    const buttons = card.querySelectorAll('.toggle');

    buttons.forEach((button) => {
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => {
        buttons.forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });

        button.classList.add('active');
        button.setAttribute('aria-pressed', 'true');
        promptState[promptId] = button.dataset.value;
        nudgeText.textContent = '';
      });
    });
  });
}

function allPromptsAnswered() {
  return Object.values(promptState).every((value) => value === 'yes' || value === 'no');
}

function computePromptInfluence() {
  let influence = 0;
  const contributions = [];
  let forceNo = false;

  Object.entries(promptState).forEach(([id, answer]) => {
    const config = PROMPTS[id];
    if (!config || !answer) {
      return;
    }

    const delta = answer === 'yes' ? config.yes : config.no;
    influence += delta;
    contributions.push({ label: config.label, delta });
  });

  // Add a few combination effects so outcomes can swing both ways.
  if (promptState.budgetCare === 'yes' && promptState.groupMood === 'no') {
    influence -= 8;
    contributions.push({ label: 'Cost caution consensus', delta: -8 });
  }
  if (promptState.budgetCare === 'yes' && promptState.weekend === 'no') {
    influence -= 6;
    contributions.push({ label: 'Weeknight budget pressure', delta: -6 });
  }
  if (promptState.wantFresh === 'no' && promptState.groupMood === 'no') {
    influence -= 7;
    contributions.push({ label: 'Low appetite for sushi profile', delta: -7 });
  }
  if (promptState.weekend === 'yes' && promptState.groupMood === 'yes') {
    influence += 4;
    contributions.push({ label: 'Treat-night alignment', delta: 4 });
  }
  if (promptState.babysitter === 'no' && promptState.weekend === 'yes') {
    influence -= 5;
    contributions.push({ label: 'Weekend logistics constraint', delta: -5 });
  }
  if (promptState.babysitter === 'no') {
    forceNo = true;
    contributions.push({ label: 'Childcare hard constraint', delta: -999 });
  }

  if (isKosherMode) {
    if (promptState.weekend === 'no') {
      influence -= 15;
      contributions.push({ label: 'Outside LA/NYC availability gap', delta: -15 });
    }
    if (promptState.longDay === 'no') {
      influence -= 10;
      contributions.push({ label: 'Schlep resistance', delta: -10 });
    }
    if (promptState.budgetCare === 'yes') {
      influence -= 10;
      contributions.push({ label: 'Kosher price pressure', delta: -10 });
    }
    if (promptState.weekend === 'yes' && promptState.longDay === 'yes' && promptState.budgetCare === 'no') {
      influence += 8;
      contributions.push({ label: 'Kosher logistics aligned', delta: 8 });
    }
    if (promptState.weekend === 'no' && promptState.longDay === 'no') {
      forceNo = true;
      contributions.push({ label: 'Kosher access hard constraint', delta: -999 });
    }
  }

  return { influence, contributions, forceNo };
}

function renderSwaySummary(contributions, influence) {
  const direction = influence >= 0 ? 'toward sushi' : 'away from sushi';
  const top = contributions
    .slice()
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 2)
    .map((item) => `${item.label} (${item.delta > 0 ? '+' : ''}${item.delta})`)
    .join(' • ');

  swaySummary.textContent = `Prompt influence: ${influence > 0 ? '+' : ''}${influence} points ${direction}. Key drivers: ${top || 'none'}.`;
}

function applyKpiTone(element, value) {
  element.classList.remove('warn', 'bad');
  if (value < 40) {
    element.classList.add('bad');
  } else if (value < 62) {
    element.classList.add('warn');
  }
}

async function runAnalysis() {
  if (!allPromptsAnswered()) {
    nudgeText.textContent = 'Please answer all context signals so the recommendation can be appropriately overfit.';
    return;
  }

  const { influence, contributions, forceNo } = computePromptInfluence();

  analyzeBtn.disabled = true;
  document.body.classList.add('analyzing');
  await hideStage(heroCard);
  await hideStage(preflightCard);
  hideStageImmediate(summaryCard);
  hideStageImmediate(matrixCard);
  hideStageImmediate(finalCard);
  deck.classList.add('hidden');
  deck.setAttribute('aria-hidden', 'true');

  statusText.textContent = 'Running';
  phaseText.textContent = phases[0];
  startAnalysisLiveFeed();
  await showStage(statusCard);
  nudgeText.textContent = '';

  setProgress(0);

  for (let i = 0; i < phases.length; i += 1) {
    phaseText.textContent = phases[i];
    renderAnalysisChecklist(i);
    setProgress(((i + 1) / phases.length) * 78);
    await wait(550 + rand(120, 280));
  }

  const sushi = {
    taste: clamp(rand(68, 90) + Math.round(influence * 0.55), 35, 99),
    regret: clamp(rand(62, 88) + Math.round(influence * 0.5), 30, 99),
    vibe: clamp(rand(64, 90) + Math.round(influence * 0.6), 30, 99),
    clean: clamp(rand(60, 86) + Math.round(influence * 0.35), 28, 99)
  };

  metricEls.taste.textContent = sushi.taste;
  metricEls.regret.textContent = sushi.regret;
  metricEls.vibe.textContent = sushi.vibe;
  metricEls.clean.textContent = sushi.clean;

  const noScenario = forceNo || influence <= -12;
  const craving = noScenario
    ? clamp(rand(16, 54) + Math.round(influence * 0.22), 6, 65)
    : clamp(rand(58, 90) + Math.round(influence * 0.65), 15, 99);
  const budget = noScenario
    ? clamp(rand(22, 58) - Math.round(influence * 0.1), 8, 70)
    : clamp(rand(58, 90) - Math.round(influence * 0.35), 10, 99);
  const soy = noScenario
    ? clamp(rand(18, 56) + Math.round(influence * 0.16), 8, 68)
    : clamp(rand(54, 90) + Math.round(influence * 0.45), 15, 99);
  const stick = noScenario
    ? clamp(rand(20, 60) + Math.round(influence * 0.12), 10, 70)
    : clamp(rand(52, 88) + Math.round(influence * 0.25), 15, 99);

  metricEls.craving.textContent = `${craving}%`;
  metricEls.budget.textContent = `${budget}%`;
  metricEls.soy.textContent = `${soy}%`;
  metricEls.stick.textContent = `${stick}%`;
  applyKpiTone(metricEls.craving, craving);
  applyKpiTone(metricEls.budget, budget);
  applyKpiTone(metricEls.soy, soy);
  applyKpiTone(metricEls.stick, stick);

  const rawConfidence = Math.round(
    sushi.taste * 0.33 +
    sushi.regret * 0.27 +
    sushi.vibe * 0.25 +
    sushi.clean * 0.15
  );
  const confidence = forceNo
    ? clamp(Math.round(rawConfidence * 0.42), 18, 45)
    : rawConfidence;
  const decisionScore = forceNo
    ? clamp(Math.round(confidence + influence * 0.35), 0, 60)
    : Math.round(confidence + influence * 0.85);

  confidenceText.textContent = `${confidence}%`;
  renderSwaySummary(contributions, influence);

  await wait(420);
  setProgress(100);
  statusText.textContent = 'Complete';
  phaseText.textContent = 'Analysis finalized. Recommendation approved for dinner committee circulation.';
  renderAnalysisChecklist(phases.length - 1);
  stopAnalysisLiveFeed();

  let verdictLine = 'Leaning yes on sushi. Proceed unless a strong pizza coalition emerges.';
  let isNoDecision = false;
  if (forceNo) {
    verdictLine = 'Hold on sushi tonight. Babysitter unavailable, so recommendation is a hard no.';
    isNoDecision = true;
  } else if (decisionScore >= 86) {
    verdictLine = 'Yes. Get sushi tonight. Immediate action recommended.';
  } else if (decisionScore <= 70) {
    verdictLine = 'Hold on sushi tonight. Reassess lower-cost or comfort-heavy alternatives.';
    isNoDecision = true;
  } else if (decisionScore <= 78) {
    verdictLine = 'Borderline call. Sushi is not the lead option tonight unless mood shifts.';
  }

  finalVerdict.textContent = verdictLine;
  finalVerdict.classList.toggle('no', isNoDecision);
  if (resultStamp) {
    const now = new Date();
    const utcStamp = formatResultStamp(now);
    const hebrewStamp = isKosherMode ? formatHebrewDate(now) : '';
    resultStamp.textContent = hebrewStamp
      ? `Result stamped: ${utcStamp} | Hebrew date: ${hebrewStamp}`
      : `Result stamped: ${utcStamp}`;
  }

  await hideStage(statusCard);
  document.body.classList.remove('analyzing');
  deck.classList.remove('hidden');
  deck.setAttribute('aria-hidden', 'false');
  await showStage(summaryCard);
  await wait(140);
  await showStage(matrixCard);
  await wait(100);
  await showStage(finalCard);
  analyzeBtn.disabled = false;
}

initPromptToggles();
resetAnalysisLiveFeed();
runIntroSequence();
analyzeBtn.addEventListener('click', runAnalysis);
if (backHomeBtn) {
  backHomeBtn.addEventListener('click', goHome);
}
if (kosherModeToggle) {
  kosherModeToggle.addEventListener('change', () => {
    isKosherMode = kosherModeToggle.checked;
    resetPromptSelections();
    applyKosherModeUI();
    nudgeText.textContent = isKosherMode
      ? 'Kosher Mode enabled. Context questions updated.'
      : 'Kosher Mode disabled.';
  });
}
applyKosherModeUI();

if (moreInfoLink) {
  moreInfoLink.addEventListener('click', (event) => {
    event.preventDefault();
    openLoveOverlay();
  });
}

if (loveOverlay) {
  loveOverlay.addEventListener('click', closeLoveOverlay);
}

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && document.body.classList.contains('info-open')) {
    closeLoveOverlay();
  }
});
