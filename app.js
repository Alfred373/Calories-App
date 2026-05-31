/* ============================================
   CalorieFlow — Application Logic
   ============================================ */

(function () {
  'use strict';

  // ── Constants ──
  const STORAGE_KEY = 'calorieflow_data';
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const RING_CIRCUMFERENCE = 2 * Math.PI * 85; // ~534

  // ── State ──
  let state = loadState();
  let currentDate = new Date();
  let currentFilter = 'all';
  let entryType = 'food';
  let selectedMeal = 'breakfast';

  // ── DOM Elements ──
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // Views
  const views = {
    dashboard: $('#view-dashboard'),
    log: $('#view-log'),
    add: $('#view-add'),
    weekly: $('#view-weekly'),
    history: $('#view-history'),
  };

  // Ring
  const ringProgress = $('#ring-progress');
  const ringRemaining = $('#ring-remaining');
  const ringContainer = $('.calorie-ring-container');

  // Dashboard elements
  const totalEaten = $('#total-eaten');
  const dailyGoal = $('#daily-goal');
  const totalBurned = $('#total-burned');
  const currentDateEl = $('#current-date');

  // Meal calories
  const calBreakfast = $('#cal-breakfast');
  const calLunch = $('#cal-lunch');
  const calDinner = $('#cal-dinner');
  const calSnack = $('#cal-snack');
  const barBreakfast = $('#bar-breakfast');
  const barLunch = $('#bar-lunch');
  const barDinner = $('#bar-dinner');
  const barSnack = $('#bar-snack');

  // Log
  const foodLogList = $('#food-log-list');
  const logEmpty = $('#log-empty');
  const logDateLabel = $('#log-date-label');

  // Add form
  const addForm = $('#add-form');
  const entryName = $('#entry-name');
  const entryCalories = $('#entry-calories');
  const entryNotes = $('#entry-notes');
  const mealTypeGroup = $('#meal-type-group');
  const quickAddSection = $('#quick-add-section');

  // Weekly
  const weeklyChart = $('#weekly-chart');
  const weeklyAvg = $('#weekly-avg');
  const weeklyTotal = $('#weekly-total');
  const weeklyBest = $('#weekly-best');
  const weeklyRange = $('#weekly-range');
  const chartGoalLine = $('#chart-goal-line');

  // History
  const historyList = $('#history-list');
  const historyEmpty = $('#history-empty');

  // Settings
  const settingsModal = $('#settings-modal');
  const settingGoal = $('#setting-goal');
  const settingName = $('#setting-name');

  // Toast
  const toast = $('#toast');
  const toastIcon = $('#toast-icon');
  const toastMessage = $('#toast-message');

  // ── Initialize ──
  init();

  function init() {
    injectSVGGradient();
    bindEvents();
    renderDashboard();
    renderFoodLog();
    renderWeeklyChart();
    renderHistory();
    updateSettingsUI();
  }

  // ── SVG Gradient for Ring ──
  function injectSVGGradient() {
    const svg = $('#calorie-ring');
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
    gradient.setAttribute('id', 'ring-gradient');
    gradient.setAttribute('x1', '0%');
    gradient.setAttribute('y1', '0%');
    gradient.setAttribute('x2', '100%');
    gradient.setAttribute('y2', '100%');

    const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop1.setAttribute('offset', '0%');
    stop1.setAttribute('stop-color', '#7c5cfc');

    const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop2.setAttribute('offset', '100%');
    stop2.setAttribute('stop-color', '#b44dff');

    gradient.appendChild(stop1);
    gradient.appendChild(stop2);
    defs.appendChild(gradient);
    svg.insertBefore(defs, svg.firstChild);

    ringProgress.style.stroke = 'url(#ring-gradient)';
  }

  // ── State Management ──
  function loadState() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        return JSON.parse(data);
      }
    } catch (e) {
      console.error('Failed to load state:', e);
    }
    return getDefaultState();
  }

  function getDefaultState() {
    return {
      goal: 2000,
      userName: '',
      entries: {},
    };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save state:', e);
    }
  }

  function getDateKey(date) {
    const d = date || currentDate;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function getEntriesForDate(dateKey) {
    return state.entries[dateKey] || [];
  }

  function addEntry(entry) {
    const dateKey = getDateKey();
    if (!state.entries[dateKey]) {
      state.entries[dateKey] = [];
    }
    entry.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    entry.timestamp = new Date().toISOString();
    state.entries[dateKey].push(entry);
    saveState();
  }

  function deleteEntry(dateKey, entryId) {
    if (state.entries[dateKey]) {
      state.entries[dateKey] = state.entries[dateKey].filter((e) => e.id !== entryId);
      if (state.entries[dateKey].length === 0) {
        delete state.entries[dateKey];
      }
      saveState();
    }
  }

  // ── Date Helpers ──
  function isToday(date) {
    const today = new Date();
    return (
      date.getFullYear() === today.getFullYear() &&
      date.getMonth() === today.getMonth() &&
      date.getDate() === today.getDate()
    );
  }

  function isYesterday(date) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return (
      date.getFullYear() === yesterday.getFullYear() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getDate() === yesterday.getDate()
    );
  }

  function formatDateLabel(date) {
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    return `${DAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()}`;
  }

  function getWeekDates() {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const start = new Date(today);
    start.setDate(today.getDate() - dayOfWeek);
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      dates.push(d);
    }
    return dates;
  }

  // ── Event Binding ──
  function bindEvents() {
    // Navigation
    $$('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.view;
        switchView(view);
      });
    });

    // Date navigation
    $('#btn-prev-day').addEventListener('click', () => {
      currentDate.setDate(currentDate.getDate() - 1);
      renderDashboard();
      renderFoodLog();
    });

    $('#btn-next-day').addEventListener('click', () => {
      currentDate.setDate(currentDate.getDate() + 1);
      renderDashboard();
      renderFoodLog();
    });

    // Filter chips
    $$('.filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        currentFilter = chip.dataset.filter;
        $$('.filter-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        renderFoodLog();
      });
    });

    // Entry type toggle
    $$('.type-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        entryType = btn.dataset.type;
        $$('.type-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        mealTypeGroup.style.display = entryType === 'food' ? 'flex' : 'none';
        quickAddSection.style.display = entryType === 'food' ? 'flex' : 'none';
        entryName.placeholder = entryType === 'food' ? 'e.g. Grilled Chicken Breast' : 'e.g. Morning Run';
        entryCalories.placeholder = entryType === 'food' ? 'e.g. 350' : 'e.g. 200';
      });
    });

    // Meal chip selection
    $$('.meal-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        selectedMeal = chip.dataset.meal;
        $$('.meal-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
      });
    });

    // Quick add
    $$('.quick-add-item').forEach((item) => {
      item.addEventListener('click', () => {
        entryName.value = item.dataset.name;
        entryCalories.value = item.dataset.cal;
        entryName.focus();
      });
    });

    // Form submit
    addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleAddEntry();
    });

    // Meal row click → navigate to add with that meal selected
    $$('.meal-row').forEach((row) => {
      row.addEventListener('click', () => {
        const meal = row.dataset.meal;
        switchView('add');
        // Select the right meal chip
        selectedMeal = meal;
        $$('.meal-chip').forEach((c) => c.classList.remove('active'));
        const target = $(`.meal-chip[data-meal="${meal}"]`);
        if (target) target.classList.add('active');
        // Ensure food type is selected
        entryType = 'food';
        $$('.type-btn').forEach((b) => b.classList.remove('active'));
        $('#type-food').classList.add('active');
        mealTypeGroup.style.display = 'flex';
        quickAddSection.style.display = 'flex';
      });
    });

    // Settings
    $('#btn-settings').addEventListener('click', openSettings);
    $('#btn-close-settings').addEventListener('click', closeSettings);
    settingsModal.addEventListener('click', (e) => {
      if (e.target === settingsModal) closeSettings();
    });
    $('#btn-save-settings').addEventListener('click', handleSaveSettings);
    $('#btn-clear-data').addEventListener('click', handleClearData);
  }

  // ── View Switching ──
  function switchView(viewName) {
    Object.values(views).forEach((v) => v.classList.remove('active'));
    $$('.nav-item').forEach((n) => n.classList.remove('active'));

    if (views[viewName]) {
      views[viewName].classList.remove('active');
      // Force reflow for animation
      void views[viewName].offsetWidth;
      views[viewName].classList.add('active');
    }

    const navBtn = $(`.nav-item[data-view="${viewName}"]`);
    if (navBtn) navBtn.classList.add('active');

    // Refresh data on view switch
    if (viewName === 'dashboard') renderDashboard();
    if (viewName === 'log') renderFoodLog();
    if (viewName === 'weekly') renderWeeklyChart();
    if (viewName === 'history') renderHistory();
  }

  // ── Dashboard Rendering ──
  function renderDashboard() {
    const dateKey = getDateKey();
    const entries = getEntriesForDate(dateKey);

    // Date label
    currentDateEl.textContent = formatDateLabel(currentDate);

    // Calculate totals
    let eaten = 0;
    let burned = 0;
    const mealCals = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 };

    entries.forEach((entry) => {
      if (entry.type === 'exercise') {
        burned += entry.calories;
      } else {
        eaten += entry.calories;
        if (mealCals.hasOwnProperty(entry.meal)) {
          mealCals[entry.meal] += entry.calories;
        }
      }
    });

    const remaining = Math.max(0, state.goal - eaten + burned);
    const isOver = eaten - burned > state.goal;

    // Update ring
    const progress = Math.min(eaten / state.goal, 1);
    const offset = RING_CIRCUMFERENCE * (1 - progress);
    ringProgress.style.strokeDasharray = RING_CIRCUMFERENCE;
    ringProgress.style.strokeDashoffset = offset;

    if (isOver) {
      ringContainer.classList.add('ring-over');
      ringRemaining.textContent = '+' + (eaten - burned - state.goal);
    } else {
      ringContainer.classList.remove('ring-over');
      ringRemaining.textContent = remaining;
    }

    // Update macro cards
    totalEaten.textContent = eaten.toLocaleString();
    dailyGoal.textContent = state.goal.toLocaleString();
    totalBurned.textContent = burned.toLocaleString();

    // Update meal breakdowns
    calBreakfast.textContent = `${mealCals.breakfast} cal`;
    calLunch.textContent = `${mealCals.lunch} cal`;
    calDinner.textContent = `${mealCals.dinner} cal`;
    calSnack.textContent = `${mealCals.snack} cal`;

    // Meal bars (percentage of goal)
    const maxMealPercent = 50; // max bar width percentage
    const goalFraction = state.goal > 0 ? state.goal : 1;
    barBreakfast.style.width = `${Math.min((mealCals.breakfast / goalFraction) * 100, maxMealPercent * 2)}%`;
    barLunch.style.width = `${Math.min((mealCals.lunch / goalFraction) * 100, maxMealPercent * 2)}%`;
    barDinner.style.width = `${Math.min((mealCals.dinner / goalFraction) * 100, maxMealPercent * 2)}%`;
    barSnack.style.width = `${Math.min((mealCals.snack / goalFraction) * 100, maxMealPercent * 2)}%`;
  }

  // ── Food Log Rendering ──
  function renderFoodLog() {
    const dateKey = getDateKey();
    let entries = getEntriesForDate(dateKey);

    logDateLabel.textContent = formatDateLabel(currentDate) + "'s entries";

    if (currentFilter !== 'all') {
      entries = entries.filter((e) => {
        if (currentFilter === 'exercise') return e.type === 'exercise';
        return e.meal === currentFilter;
      });
    }

    foodLogList.innerHTML = '';

    if (entries.length === 0) {
      logEmpty.classList.add('visible');
      return;
    }

    logEmpty.classList.remove('visible');

    // Sort by timestamp, newest first
    entries.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    entries.forEach((entry) => {
      const div = document.createElement('div');
      div.className = 'log-entry';
      const isExercise = entry.type === 'exercise';
      const dotClass = isExercise ? 'exercise' : entry.meal;
      const time = new Date(entry.timestamp);
      const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const mealLabel = isExercise ? 'Exercise' : capitalize(entry.meal);

      div.innerHTML = `
        <div class="entry-meal-dot ${dotClass}"></div>
        <div class="entry-info">
          <span class="entry-name">${escapeHtml(entry.name)}</span>
          <div class="entry-meta">
            <span>${mealLabel}</span>
            <span>•</span>
            <span>${timeStr}</span>
            ${entry.notes ? `<span>•</span><span>${escapeHtml(entry.notes)}</span>` : ''}
          </div>
        </div>
        <span class="entry-cal ${isExercise ? 'exercise-cal' : ''}">${isExercise ? '-' : ''}${entry.calories}</span>
        <button class="btn-delete-entry" aria-label="Delete entry" data-id="${entry.id}">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      `;

      // Delete handler
      div.querySelector('.btn-delete-entry').addEventListener('click', () => {
        deleteEntry(dateKey, entry.id);
        renderFoodLog();
        renderDashboard();
        renderWeeklyChart();
        renderHistory();
        showToast('🗑️', 'Entry deleted');
      });

      foodLogList.appendChild(div);
    });
  }

  // ── Add Entry ──
  function handleAddEntry() {
    const name = entryName.value.trim();
    const calories = parseInt(entryCalories.value, 10);
    const notes = entryNotes.value.trim();

    if (!name || !calories || calories < 1) return;

    const entry = {
      name,
      calories,
      notes: notes || '',
      type: entryType,
      meal: entryType === 'food' ? selectedMeal : null,
    };

    addEntry(entry);

    // Reset form
    addForm.reset();
    selectedMeal = 'breakfast';
    $$('.meal-chip').forEach((c) => c.classList.remove('active'));
    $('#meal-breakfast').classList.add('active');

    // Show toast and switch to dashboard
    showToast('✅', `${entryType === 'food' ? 'Food' : 'Exercise'} logged!`);
    switchView('dashboard');
  }

  // ── Weekly Chart ──
  function renderWeeklyChart() {
    const weekDates = getWeekDates();
    const today = new Date();

    // Calculate stats
    let total = 0;
    let best = 0;
    let daysWithData = 0;
    let maxCal = state.goal;

    const dailyTotals = weekDates.map((d) => {
      const key = getDateKey(d);
      const entries = getEntriesForDate(key);
      let dayCal = 0;
      entries.forEach((e) => {
        if (e.type !== 'exercise') dayCal += e.calories;
      });
      if (dayCal > 0) daysWithData++;
      total += dayCal;
      if (dayCal > best) best = dayCal;
      if (dayCal > maxCal) maxCal = dayCal;
      return dayCal;
    });

    const avg = daysWithData > 0 ? Math.round(total / daysWithData) : 0;

    weeklyAvg.textContent = avg.toLocaleString();
    weeklyTotal.textContent = total.toLocaleString();
    weeklyBest.textContent = best.toLocaleString();

    // Week range label
    const startDate = weekDates[0];
    const endDate = weekDates[6];
    weeklyRange.textContent = `${MONTHS[startDate.getMonth()]} ${startDate.getDate()} – ${MONTHS[endDate.getMonth()]} ${endDate.getDate()}`;

    // Goal line position
    const goalPercent = maxCal > 0 ? (state.goal / maxCal) * 100 : 50;
    chartGoalLine.style.bottom = `${Math.min(goalPercent, 95)}%`;

    // Render bars
    weeklyChart.innerHTML = '';

    weekDates.forEach((d, i) => {
      const isCurrentDay =
        d.getFullYear() === today.getFullYear() &&
        d.getMonth() === today.getMonth() &&
        d.getDate() === today.getDate();

      const cal = dailyTotals[i];
      const heightPercent = maxCal > 0 ? (cal / maxCal) * 100 : 0;
      const overGoal = cal > state.goal;

      const wrap = document.createElement('div');
      wrap.className = 'chart-bar-wrap';

      wrap.innerHTML = `
        <span class="chart-bar-value">${cal > 0 ? cal : ''}</span>
        <div class="chart-bar ${overGoal ? 'over-goal' : 'under-goal'} ${isCurrentDay ? 'today' : ''}" style="height: ${Math.max(heightPercent, cal > 0 ? 3 : 0)}%"></div>
        <span class="chart-bar-label ${isCurrentDay ? 'today-label' : ''}">${DAYS[d.getDay()]}</span>
      `;

      weeklyChart.appendChild(wrap);
    });
  }

  // ── History ──
  function renderHistory() {
    const allDates = Object.keys(state.entries).sort().reverse();

    historyList.innerHTML = '';

    if (allDates.length === 0) {
      historyEmpty.classList.add('visible');
      return;
    }

    historyEmpty.classList.remove('visible');

    // Show up to 30 days
    const showDates = allDates.slice(0, 30);

    showDates.forEach((dateKey) => {
      const entries = state.entries[dateKey];
      const date = new Date(dateKey + 'T12:00:00');
      let totalCal = 0;
      let totalBurned = 0;

      entries.forEach((e) => {
        if (e.type === 'exercise') totalBurned += e.calories;
        else totalCal += e.calories;
      });

      const net = totalCal - totalBurned;
      const percent = Math.min((net / state.goal) * 100, 100);
      const isOver = net > state.goal;

      const item = document.createElement('div');
      item.className = 'history-item';
      item.innerHTML = `
        <div class="history-date-info">
          <span class="history-day">${DAYS[date.getDay()]}</span>
          <span class="history-date">${MONTHS[date.getMonth()]} ${date.getDate()}</span>
        </div>
        <div class="history-bar-container">
          <div class="history-bar ${isOver ? 'over' : 'under'}" style="width: ${Math.max(percent, 2)}%"></div>
        </div>
        <span class="history-cal">${net.toLocaleString()}</span>
      `;

      historyList.appendChild(item);
    });
  }

  // ── Settings ──
  function openSettings() {
    updateSettingsUI();
    settingsModal.classList.add('visible');
  }

  function closeSettings() {
    settingsModal.classList.remove('visible');
  }

  function updateSettingsUI() {
    settingGoal.value = state.goal;
    settingName.value = state.userName || '';
  }

  function handleSaveSettings() {
    const goal = parseInt(settingGoal.value, 10);
    if (goal && goal >= 500 && goal <= 10000) {
      state.goal = goal;
    }
    state.userName = settingName.value.trim();
    saveState();
    closeSettings();
    renderDashboard();
    renderWeeklyChart();
    renderHistory();
    showToast('⚙️', 'Settings saved!');
  }

  function handleClearData() {
    if (confirm('Are you sure? This will delete ALL your data permanently.')) {
      localStorage.removeItem(STORAGE_KEY);
      state = getDefaultState();
      saveState();
      renderDashboard();
      renderFoodLog();
      renderWeeklyChart();
      renderHistory();
      closeSettings();
      showToast('🗑️', 'All data cleared');
    }
  }

  // ── Toast ──
  let toastTimeout;
  function showToast(icon, message) {
    toastIcon.textContent = icon;
    toastMessage.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.classList.remove('visible');
    }, 2500);
  }

  // ── Utilities ──
  function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
})();
