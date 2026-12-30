window.Analytics = {
  calorieChart: null,
  weightChart: null,
  weightPeriod: 7,

  _getThemePalette() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const styles = getComputedStyle(document.documentElement);
    const val = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
    return {
      isDark,
      ink: val('--ink', isDark ? '#F3EEE3' : '#111111'),
      muted: val('--ink-muted', isDark ? '#A8A296' : '#5C564E'),
      accent: val('--accent', '#D9541E'),
      accentSoft: val('--accent-soft', 'rgba(217, 84, 30, 0.14)'),
      surface: val('--surface', isDark ? '#1B1B1B' : '#FFFFFF'),
      bg: val('--bg', isDark ? '#111111' : '#F3EEE3'),
      hairline: val('--hairline', isDark ? 'rgba(243, 238, 227, 0.10)' : 'rgba(17, 17, 17, 0.09)')
    };
  },

  init() {
    document.getElementById('weight-period-7')?.addEventListener('click', () => {
      this.weightPeriod = 7;
      document.getElementById('weight-period-7')?.classList.add('active');
      document.getElementById('weight-period-30')?.classList.remove('active');
      this.renderWeightChart();
    });

    document.getElementById('weight-period-30')?.addEventListener('click', () => {
      this.weightPeriod = 30;
      document.getElementById('weight-period-30')?.classList.add('active');
      document.getElementById('weight-period-7')?.classList.remove('active');
      this.renderWeightChart();
    });

    document.getElementById('weight-empty-focus-btn')?.addEventListener('click', () => {
      document.getElementById('weight-input')?.focus();
    });

    document.getElementById('weight-log-btn')?.addEventListener('click', () => {
      const profile = Store.getProfile();
      const unit = profile?.weightUnit === 'lbs' ? 'lbs' : 'kg';
      const rawVal = parseFloat(document.getElementById('weight-input').value);
      const minW = unit === 'lbs' ? 44 : 20;
      const maxW = unit === 'lbs' ? 660 : 300;
      if (!rawVal || rawVal < minW || rawVal > maxW) {
        Utils.showToast(`Enter a valid weight (${minW} to ${maxW} ${unit})`, 'warning');
        return;
      }

      const weightKg = unit === 'lbs' ? window.Nutrition.lbsToKg(rawVal) : rawVal;
      const today = Utils.todayStr();
      Store.recordWeight(today, weightKg);
      document.getElementById('weight-input').value = '';

      this.renderWeightChart();
      this.renderSummaryStats();
      Utils.showToast(`Weight logged (${rawVal} ${unit})`, 'success');
      document.dispatchEvent(new CustomEvent('check-achievements'));
    });

    const exportModal = document.getElementById('export-report-modal');
    document.getElementById('export-report-btn')?.addEventListener('click', () => {
      if (exportModal) exportModal.classList.remove('hidden');
    });

    document.getElementById('export-modal-close')?.addEventListener('click', () => {
      if (exportModal) exportModal.classList.add('hidden');
    });

    exportModal?.addEventListener('click', (e) => {
      if (e.target === exportModal) exportModal.classList.add('hidden');
    });

    document.getElementById('export-csv-action-btn')?.addEventListener('click', () => {
      const range = document.getElementById('export-range-select')?.value || 7;
      if (window.Report) window.Report.exportCSV(range);
      if (exportModal) exportModal.classList.add('hidden');
    });

    document.getElementById('export-pdf-action-btn')?.addEventListener('click', () => {
      const range = document.getElementById('export-range-select')?.value || 7;
      if (window.Report) window.Report.exportPDF(range);
      if (exportModal) exportModal.classList.add('hidden');
    });

    document.getElementById('inline-export-csv-btn')?.addEventListener('click', () => {
      const range = document.getElementById('inline-export-range')?.value || 7;
      if (window.Report) window.Report.exportCSV(range);
    });

    document.getElementById('inline-export-pdf-btn')?.addEventListener('click', () => {
      const range = document.getElementById('inline-export-range')?.value || 7;
      if (window.Report) window.Report.exportPDF(range);
    });

    document.addEventListener('meal-logged', () => this.refresh());

    // Observe data-theme changes so charts re-theme automatically
    const observer = new MutationObserver(() => {
      if (document.getElementById('analytics-view')?.classList.contains('active')) {
        this.renderCalorieChart();
        this.renderWeightChart();
      }
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  },

  refresh() {
    const profile = Store.getProfile();
    const unit = profile?.weightUnit === 'lbs' ? 'lbs' : 'kg';
    const wInput = document.getElementById('weight-input');
    if (wInput) {
      wInput.placeholder = `Enter weight (${unit})`;
      wInput.min = unit === 'lbs' ? '44' : '20';
      wInput.max = unit === 'lbs' ? '660' : '300';
    }
    this.renderCalorieChart();
    this.renderWeightChart();
    this.renderSummaryStats();
    this.renderAdaptiveTarget();
  },

  renderAdaptiveTarget() {
    const body = document.getElementById('adaptive-body');
    const pill = document.getElementById('adaptive-status-pill');
    const sub = document.getElementById('adaptive-subtitle');
    if (!body || !window.Nutrition?.computeAdaptiveTarget) return;

    const profile = Store.getProfile();
    if (!profile) return;

    const todayStr = Utils.todayStr();
    const dailyTotalsByDate = {};
    for (let i = 0; i < 21; i++) {
      const d = Utils.addDays(todayStr, -i);
      dailyTotalsByDate[d] = Store.getDayTotals(d);
    }
    const weightLogs = Store.getWeightLog();
    const res = window.Nutrition.computeAdaptiveTarget({ profile, dailyTotalsByDate, weightLogs, todayStr });

    body.textContent = '';

    if (!res.ready) {
      if (pill) {
        pill.textContent = 'Learning';
        pill.classList.remove('ready');
      }
      if (sub) {
        sub.textContent = 'Log food for at least 7 days and weigh in twice across 7+ days to calculate your true daily burn.';
      }
      const progRow = document.createElement('div');
      progRow.className = 'adaptive-progress-row';

      const makeChip = (label, val) => {
        const box = document.createElement('div');
        box.className = 'adaptive-metric-box';
        const v = document.createElement('strong');
        v.className = 't-num';
        v.textContent = val;
        const l = document.createElement('span');
        l.className = 't-label';
        l.textContent = label;
        box.appendChild(v);
        box.appendChild(l);
        return box;
      };

      progRow.appendChild(makeChip('Food days logged (21d)', `${Math.min(res.loggedDays, res.minLoggedDays)} / ${res.minLoggedDays}`));
      progRow.appendChild(makeChip('Weigh-ins logged', `${Math.min(res.weighIns, res.minWeighIns)} / ${res.minWeighIns}`));
      progRow.appendChild(makeChip('Weight span', `${Math.min(res.spanDays, res.minSpanDays)} / ${res.minSpanDays} days`));
      body.appendChild(progRow);
      return;
    }

    if (pill) {
      pill.textContent = `${res.confidence}% confidence`;
      pill.classList.add('ready');
    }
    const unit = profile.weightUnit === 'lbs' ? 'lbs' : 'kg';
    const wDelta = unit === 'lbs' ? window.Nutrition.kgToLbs(res.weightChangeKg) : res.weightChangeKg;
    if (sub) {
      sub.textContent = `Based on ${res.loggedDays} logged days (avg ${Utils.formatNum(res.avgIntake)} kcal) and ${wDelta > 0 ? '+' : ''}${wDelta} ${unit} over ${res.spanDays} days.`;
    }

    const grid = document.createElement('div');
    grid.className = 'adaptive-metrics-grid';

    const makeMetric = (label, value, note) => {
      const box = document.createElement('div');
      box.className = 'adaptive-metric-box';
      const l = document.createElement('span');
      l.className = 't-label';
      l.textContent = label;
      const v = document.createElement('strong');
      v.className = 'adaptive-metric-val t-num';
      v.textContent = value;
      const n = document.createElement('span');
      n.className = 't-label';
      n.textContent = note;
      box.appendChild(l);
      box.appendChild(v);
      box.appendChild(n);
      return box;
    };

    grid.appendChild(makeMetric('Estimated real burn', `${Utils.formatNum(res.estimatedTdee)} kcal`, 'Observed TDEE'));
    grid.appendChild(makeMetric(
      'Recommended target',
      `${Utils.formatNum(res.recommendedCalories)} kcal`,
      `${res.delta >= 0 ? '+' : ''}${res.delta} kcal vs current`
    ));
    grid.appendChild(makeMetric(
      'Suggested macros',
      `P ${res.macros.protein}g · C ${res.macros.carbs}g · F ${res.macros.fat}g`,
      `Tailored for ${profile.goal || 'maintain'}`
    ));

    body.appendChild(grid);

    if (Math.abs(res.delta) >= 20) {
      const applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.id = 'apply-adaptive-btn';
      applyBtn.className = 'btn btn-primary btn-sm';
      applyBtn.textContent = `Apply ${Utils.formatNum(res.recommendedCalories)} kcal target`;
      applyBtn.addEventListener('click', () => {
        const p = Store.getProfile();
        if (!p) return;
        p.tdee = res.recommendedCalories;
        p.protein = res.macros.protein;
        p.carbs = res.macros.carbs;
        p.fat = res.macros.fat;
        Store.saveProfile(p);
        if (window.Dashboard) Dashboard.refresh();
        this.refresh();
        Utils.showToast(`Adaptive target applied: ${Utils.formatNum(res.recommendedCalories)} kcal`, 'success', 3000);
      });
      body.appendChild(applyBtn);
    }
  },

  renderCalorieChart() {
    const canvas = document.getElementById('calorie-chart-canvas');
    if (!canvas || typeof Chart === 'undefined') return;
    const ctx = canvas.getContext('2d');
    const profile = Store.getProfile();
    if (!profile) return;

    const p = this._getThemePalette();
    const fontFamily = "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif";
    const labels = [], consumed = [], targets = [];
    for (let i = 6; i >= 0; i--) {
      const d = Utils.addDays(Utils.todayStr(), -i);
      labels.push(Utils.getDayName(d));
      const t = Store.getDayTotals(d);
      consumed.push(t.calories);
      targets.push(profile.tdee);
    }

    if (this.calorieChart) this.calorieChart.destroy();
    this.calorieChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            type: 'bar',
            label: 'Consumed',
            data: consumed,
            backgroundColor: p.accent,
            borderWidth: 0,
            borderRadius: 8,
            borderSkipped: false,
            barPercentage: 0.56,
            order: 2
          },
          {
            type: 'line',
            label: 'Daily target',
            data: targets,
            borderColor: p.ink,
            borderDash: [6, 5],
            borderWidth: 1.75,
            pointRadius: 0,
            pointHoverRadius: 0,
            fill: false,
            tension: 0,
            order: 1
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 360, easing: 'easeOutQuart' },
        plugins: {
          legend: {
            labels: {
              color: p.ink,
              font: { family: fontFamily, size: 12, weight: '600' },
              boxWidth: 12,
              padding: 16
            }
          },
          tooltip: {
            backgroundColor: p.ink,
            titleColor: p.bg,
            bodyColor: p.bg,
            cornerRadius: 10,
            padding: 10
          },
          datalabels: false
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { color: p.muted, font: { family: fontFamily, size: 11, weight: '600' } }
          },
          y: {
            grid: { color: p.hairline },
            border: { display: false },
            ticks: { color: p.muted, font: { family: fontFamily, size: 11, weight: '600' } },
            beginAtZero: true
          }
        }
      }
    });
  },

  renderWeightChart() {
    const canvas = document.getElementById('weight-chart-canvas');
    const emptyEl = document.getElementById('weight-empty-state');
    const chartSubtitle = document.getElementById('weight-chart-subtitle');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const profile = Store.getProfile();
    const unit = profile?.weightUnit === 'lbs' ? 'lbs' : 'kg';
    const log = Store.getWeightLog();
    const cutoff = Utils.addDays(Utils.todayStr(), -this.weightPeriod);
    const filtered = log.filter(e => e.date >= cutoff).sort((a, b) => a.date.localeCompare(b.date));
    const p = this._getThemePalette();
    const fontFamily = "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif";

    if (this.weightChart) {
      this.weightChart.destroy();
      this.weightChart = null;
    }

    if (filtered.length === 0) {
      if (emptyEl) emptyEl.classList.remove('hidden');
      if (chartSubtitle) chartSubtitle.textContent = 'Log your weight below to see a trend';
      return;
    }

    if (emptyEl) emptyEl.classList.add('hidden');
    if (typeof Chart === 'undefined') return;

    const labels = filtered.map(e => {
      const d = new Date(e.date + 'T12:00:00');
      return `${d.getMonth() + 1}/${d.getDate()}`;
    });
    const weights = filtered.map(e => (unit === 'lbs' ? window.Nutrition.kgToLbs(e.weight) : e.weight));

    if (chartSubtitle) {
      if (filtered.length >= 2) {
        const change = (weights[weights.length - 1] - weights[0]).toFixed(1);
        const changeText = change > 0 ? `+${change}` : change;
        chartSubtitle.textContent = `Latest: ${weights[weights.length - 1]} ${unit} (${changeText} ${unit} over ${this.weightPeriod}D)`;
      } else {
        chartSubtitle.textContent = `Latest: ${weights[0]} ${unit}`;
      }
    }

    this.weightChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: `Weight (${unit})`,
          data: weights,
          borderColor: p.ink,
          backgroundColor: p.surface,
          borderWidth: 2.25,
          fill: false,
          tension: 0.35,
          pointBackgroundColor: p.surface,
          pointBorderColor: p.ink,
          pointBorderWidth: 2.25,
          pointRadius: 5,
          pointHoverRadius: 7
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 360, easing: 'easeOutQuart' },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: p.ink,
            titleColor: p.bg,
            bodyColor: p.bg,
            cornerRadius: 10,
            padding: 10
          }
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { color: p.muted, font: { family: fontFamily, size: 11, weight: '600' } }
          },
          y: {
            grid: { color: p.hairline },
            border: { display: false },
            ticks: { color: p.muted, font: { family: fontFamily, size: 11, weight: '600' } }
          }
        }
      }
    });
  },

  renderSummaryStats() {
    const profile = Store.getProfile();
    if (!profile) return;
    const unit = profile?.weightUnit === 'lbs' ? 'lbs' : 'kg';

    let totalC = 0, totalP = 0, days = 0;
    for (let i = 0; i < 7; i++) {
      const t = Store.getDayTotals(Utils.addDays(Utils.todayStr(), -i));
      if (t.meals > 0) { totalC += t.calories; totalP += t.protein; days++; }
    }
    const avgC = days > 0 ? Math.round(totalC / days) : 0;
    const avgP = days > 0 ? Math.round(totalP / days) : 0;

    let lastTotalC = 0, lastDays = 0;
    for (let i = 7; i < 14; i++) {
      const t = Store.getDayTotals(Utils.addDays(Utils.todayStr(), -i));
      if (t.meals > 0) { lastTotalC += t.calories; lastDays++; }
    }
    const lastAvgC = lastDays > 0 ? Math.round(lastTotalC / lastDays) : 0;

    let consistent = 0;
    for (let i = 0; i < 7; i++) {
      const t = Store.getDayTotals(Utils.addDays(Utils.todayStr(), -i));
      if (t.meals > 0 && Math.abs(t.calories - profile.tdee) / profile.tdee <= 0.15) consistent++;
    }
    const consistencyPct = days > 0 ? Math.round((consistent / 7) * 100) : 0;

    document.getElementById('avg-calories').textContent = avgC > 0 ? `${Utils.formatNum(avgC)} kcal` : '--';
    document.getElementById('avg-protein').textContent = avgP > 0 ? `${avgP} g` : '--';

    // Weight change stat on 3rd card (with consistency preserved in detail)
    const log = Store.getWeightLog().slice().sort((a, b) => a.date.localeCompare(b.date));
    const weightStatEl = document.getElementById('consistency-score');
    const conDetail = document.getElementById('consistency-detail');

    if (log.length >= 2) {
      const firstW = unit === 'lbs' ? window.Nutrition.kgToLbs(log[0].weight) : log[0].weight;
      const lastW = unit === 'lbs' ? window.Nutrition.kgToLbs(log[log.length - 1].weight) : log[log.length - 1].weight;
      const diff = (lastW - firstW).toFixed(1);
      if (weightStatEl) weightStatEl.textContent = `${diff > 0 ? '+' : ''}${diff} ${unit}`;
      if (conDetail) conDetail.textContent = days > 0 ? `Target consistency: ${consistencyPct}%` : `Latest: ${lastW} ${unit}`;
    } else if (log.length === 1) {
      const onlyW = unit === 'lbs' ? window.Nutrition.kgToLbs(log[0].weight) : log[0].weight;
      if (weightStatEl) weightStatEl.textContent = `${onlyW} ${unit}`;
      if (conDetail) conDetail.textContent = 'Log a second weigh-in to track delta';
    } else {
      if (weightStatEl) weightStatEl.textContent = days > 0 ? `${consistencyPct}%` : '--';
      if (conDetail) conDetail.textContent = log.length === 0 ? 'No weigh-ins logged yet' : 'Within 15% of calorie target';
    }

    const calChange = document.getElementById('avg-cal-change');
    if (calChange) {
      if (lastAvgC > 0 && avgC > 0) {
        const pct = Math.round(((avgC - lastAvgC) / lastAvgC) * 100);
        calChange.textContent = `${pct >= 0 ? '+' : ''}${pct}% vs prior week`;
      } else {
        calChange.textContent = days > 0 ? `${days} logged ${days === 1 ? 'day' : 'days'} this week` : 'Last 7 logged days';
      }
    }

    const protChange = document.getElementById('avg-prot-change');
    if (protChange) {
      if (profile.protein && avgP > 0) {
        const diff = avgP - profile.protein;
        protChange.textContent = `${diff >= 0 ? '+' : ''}${diff}g vs ${profile.protein}g target`;
      } else {
        protChange.textContent = `Target ${profile.protein || 150}g / day`;
      }
    }
  }
};
