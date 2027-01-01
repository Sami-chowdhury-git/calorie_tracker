window.Dashboard = {
  _mealFallbackPhotos: {
    breakfast: 'assets/photos/breakfast.webp',
    lunch: 'assets/photos/lunch.webp',
    dinner: 'assets/photos/dinner.webp',
    snacks: 'assets/photos/snack.webp'
  },

  _capitalizeName(raw) {
    const first = String(raw || 'there').trim().split(/\s+/)[0] || 'there';
    return first.charAt(0).toUpperCase() + first.slice(1);
  },

  init() {
    const openLogger = (tab) => {
      document.dispatchEvent(new CustomEvent('open-meal-log', {
        detail: { date: Utils.todayStr(), ...(tab ? { tab } : {}) }
      }));
    };

    document.getElementById('quick-add-btn')?.addEventListener('click', () => openLogger());
    document.getElementById('dash-log-shortcut-btn')?.addEventListener('click', () => openLogger());
    document.getElementById('dash-scan-photo-btn')?.addEventListener('click', () => openLogger('image'));
    document.getElementById('dash-scan-barcode-btn')?.addEventListener('click', () => openLogger('barcode'));
    document.getElementById('dash-quick-manual-btn')?.addEventListener('click', () => openLogger('manual'));

    document.getElementById('dash-view-diary-btn')?.addEventListener('click', () => {
      document.dispatchEvent(new CustomEvent('navigate', { detail: { view: 'diary' } }));
    });
    document.getElementById('dash-view-badges-btn')?.addEventListener('click', () => {
      document.dispatchEvent(new CustomEvent('navigate', { detail: { view: 'achievements' } }));
    });

    document.getElementById('dash-edit-macros-btn')?.addEventListener('click', () => {
      const form = document.getElementById('custom-macros-form');
      const isHidden = form.classList.contains('hidden');
      form.classList.toggle('hidden');
      if (isHidden) {
        const profile = Store.getProfile();
        if (profile) {
          document.getElementById('custom-calories').value = profile.tdee || '';
          document.getElementById('custom-protein').value = profile.protein || '';
          document.getElementById('custom-carbs').value = profile.carbs || '';
          document.getElementById('custom-fat').value = profile.fat || '';
        }
      }
    });

    document.getElementById('custom-macros-save-btn')?.addEventListener('click', () => {
      const calories = parseInt(document.getElementById('custom-calories').value, 10);
      const proteinRaw = document.getElementById('custom-protein').value.trim();
      const carbsRaw = document.getElementById('custom-carbs').value.trim();
      const fatRaw = document.getElementById('custom-fat').value.trim();
      const protein = proteinRaw === '' ? null : parseInt(proteinRaw, 10);
      const carbs = carbsRaw === '' ? null : parseInt(carbsRaw, 10);
      const fat = fatRaw === '' ? null : parseInt(fatRaw, 10);

      if (isNaN(calories) || calories < 800 || calories > 8000) {
        Utils.showToast('Calories must be between 800 and 8,000 kcal', 'warning');
        return;
      }
      if (protein !== null && (isNaN(protein) || protein < 0 || protein > 500)) {
        Utils.showToast('Protein target must be between 0 and 500g', 'warning');
        return;
      }
      if (carbs !== null && (isNaN(carbs) || carbs < 0 || carbs > 800)) {
        Utils.showToast('Carbs target must be between 0 and 800g', 'warning');
        return;
      }
      if (fat !== null && (isNaN(fat) || fat < 0 || fat > 300)) {
        Utils.showToast('Fat target must be between 0 and 300g', 'warning');
        return;
      }

      const profile = Store.getProfile();
      if (!profile) return;

      profile.tdee = calories;
      if (protein !== null && protein > 0) profile.protein = protein;
      if (carbs !== null && carbs > 0) profile.carbs = carbs;
      if (fat !== null && fat > 0) profile.fat = fat;

      Store.saveProfile(profile);
      document.getElementById('custom-macros-form').classList.add('hidden');
      Utils.showToast(`Custom macros saved. Target: ${calories} kcal`, 'success');
      this.refresh();
    });

    document.querySelectorAll('.water-btn[data-ml]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ml = parseInt(btn.dataset.ml, 10);
        const today = Utils.todayStr();
        Store.addWater(today, ml);
        this.renderWaterTracker();
        Utils.showToast(`Added +${ml}ml water`, 'success', 2000);
      });
    });

    document.getElementById('water-custom-btn')?.addEventListener('click', () => {
      const input = window.prompt('Enter water amount in ml (e.g. 350):', '250');
      if (input !== null && input.trim() !== '') {
        const ml = parseInt(input, 10);
        if (!isNaN(ml) && ml > 0 && ml <= 5000) {
          const today = Utils.todayStr();
          Store.addWater(today, ml);
          this.renderWaterTracker();
          Utils.showToast(`Added +${ml}ml water`, 'success', 2000);
        } else {
          Utils.showToast('Please enter a valid amount (1 to 5000 ml)', 'warning');
        }
      }
    });

    document.getElementById('water-reset-btn')?.addEventListener('click', () => {
      const today = Utils.todayStr();
      Store.resetWaterForDate(today);
      this.renderWaterTracker();
      Utils.showToast('Water reset for today', 'info', 2000);
    });
  },

  refresh() {
    const profile = Store.getProfile();
    if (!profile) return;
    const session = Auth.getCurrentUser();

    const firstName = this._capitalizeName(session?.name || profile.name);
    const formattedToday = Utils.formatDate(Utils.todayStr());
    document.getElementById('greeting-text').textContent = `${Utils.getGreeting()}, ${firstName}`;
    document.getElementById('current-date').textContent = formattedToday;
    const headerDateEl = document.getElementById('header-today-date');
    if (headerDateEl) headerDateEl.textContent = formattedToday;

    const t = Store.getDayTotals(Utils.todayStr());
    const target = Math.max(1, Number(profile.tdee) || 2000);
    const remaining = Math.max(0, target - t.calories);
    const overAmount = t.calories > target ? t.calories - target : 0;

    const remainEl = document.getElementById('calories-remaining');
    if (remainEl) Utils.animateNumber(remainEl, overAmount > 0 ? overAmount : remaining, 400);

    const statusEl = document.getElementById('calorie-budget-status');
    if (statusEl) {
      statusEl.textContent = overAmount > 0 ? 'kcal over target' : 'kcal remaining';
    }

    document.getElementById('calories-consumed').textContent = Utils.formatNum(t.calories);
    document.getElementById('calories-target').textContent = Utils.formatNum(target);

    this.renderHeroRing(t.calories, target);
    this.renderSplitCalorieBar(t, target);
    this.updateMacro('protein', t.protein, profile.protein);
    this.updateMacro('carbs', t.carbs, profile.carbs);
    this.updateMacro('fat', t.fat, profile.fat);

    const targets = Utils.calculateNutritionTargets(profile);
    this.renderMicronutrients(t, targets);
    this.renderWaterTracker(targets);

    const streaks = Store.getComputedStreaks();
    document.getElementById('meals-logged-count').textContent = t.meals;
    document.getElementById('dash-streak-count').textContent = streaks.currentStreak;
    const streakHeroNum = document.getElementById('dash-streak-hero-num');
    const streakHeroUnit = document.getElementById('dash-streak-hero-unit');
    if (streakHeroNum) streakHeroNum.textContent = streaks.currentStreak;
    if (streakHeroUnit) streakHeroUnit.textContent = streaks.currentStreak === 1 ? 'day' : 'days';
    const ach = Store.getAchievements();
    document.getElementById('dash-badges-count').textContent = Object.values(ach).filter(b => b.unlocked).length;

    this.renderMealsPreview();
    this.renderMiniTrend(target);
  },

  renderHeroRing(consumed, target) {
    const ring = document.getElementById('hero-calorie-ring-fill');
    if (!ring) return;
    const radius = 92;
    const circumference = 2 * Math.PI * radius;
    const ratio = Math.max(0, consumed / Math.max(target, 1));
    const clamped = Math.min(1, ratio);
    ring.style.strokeDasharray = `${circumference.toFixed(2)}`;
    ring.style.strokeDashoffset = `${(circumference * (1 - clamped)).toFixed(2)}`;
    ring.classList.toggle('near-limit', ratio >= 0.85 && ratio <= 1);
    ring.classList.toggle('over-limit', ratio > 1);
  },

  renderSplitCalorieBar(totals, target) {
    const pRaw = Math.max(0, Number(totals.protein) || 0) * 4;
    const cRaw = Math.max(0, Number(totals.carbs) || 0) * 4;
    const fRaw = Math.max(0, Number(totals.fat) || 0) * 9;
    const macroKcalSum = pRaw + cRaw + fRaw;
    const scale = macroKcalSum > 0 && totals.calories > 0 ? totals.calories / macroKcalSum : 1;

    const pKcal = Math.round(pRaw * scale);
    const cKcal = Math.round(cRaw * scale);
    const fKcal = Math.round(fRaw * scale);
    const denom = Math.max(target, totals.calories, 1);

    const pPct = Math.min(100, (pKcal / denom) * 100);
    const cPct = Math.min(100 - pPct, (cKcal / denom) * 100);
    const fPct = Math.min(100 - pPct - cPct, (fKcal / denom) * 100);

    const pEl = document.getElementById('split-cal-protein');
    const cEl = document.getElementById('split-cal-carbs');
    const fEl = document.getElementById('split-cal-fat');
    if (pEl) pEl.style.width = `${pPct.toFixed(1)}%`;
    if (cEl) cEl.style.width = `${cPct.toFixed(1)}%`;
    if (fEl) fEl.style.width = `${fPct.toFixed(1)}%`;

    const pTxt = document.getElementById('split-kcal-p');
    const cTxt = document.getElementById('split-kcal-c');
    const fTxt = document.getElementById('split-kcal-f');
    if (pTxt) pTxt.textContent = Utils.formatNum(pKcal);
    if (cTxt) cTxt.textContent = Utils.formatNum(cKcal);
    if (fTxt) fTxt.textContent = Utils.formatNum(fKcal);
  },

  renderMicronutrients(totals, targets) {
    const profile = Store.getProfile();
    const t = targets || Utils.calculateNutritionTargets(profile);

    const fiberEl = document.getElementById('fiber-consumed');
    const sugarEl = document.getElementById('sugar-consumed');
    const sodiumEl = document.getElementById('sodium-consumed');

    const fiberTargetEl = document.getElementById('fiber-target');
    const sugarTargetEl = document.getElementById('sugar-target');
    const sodiumTargetEl = document.getElementById('sodium-target');

    const fiberBar = document.getElementById('fiber-bar-fill');
    const sugarBar = document.getElementById('sugar-bar-fill');
    const sodiumBar = document.getElementById('sodium-bar-fill');

    const fiber = Math.round((totals.fiber || 0) * 10) / 10;
    const sugar = Math.round((totals.sugar || 0) * 10) / 10;
    const sodium = Math.round(totals.sodium || 0);

    const fiberTarget = t.fiber || 28;
    const sugarLimit = t.sugar || 50;
    const sodiumLimit = t.sodium || 2300;

    if (fiberEl) fiberEl.textContent = fiber;
    if (sugarEl) sugarEl.textContent = sugar;
    if (sodiumEl) sodiumEl.textContent = sodium;

    if (fiberTargetEl) fiberTargetEl.textContent = `${fiberTarget}g`;
    if (sugarTargetEl) sugarTargetEl.textContent = `<${sugarLimit}g`;
    if (sodiumTargetEl) sodiumTargetEl.textContent = `<${sodiumLimit}mg`;

    if (fiberBar) {
      const pct = Math.min(100, Math.round((fiber / fiberTarget) * 100));
      fiberBar.style.width = `${pct}%`;
    }
    if (sugarBar) {
      const pct = Math.min(100, Math.round((sugar / sugarLimit) * 100));
      sugarBar.style.width = `${pct}%`;
      sugarBar.classList.toggle('exceeded', sugar > sugarLimit);
    }
    if (sodiumBar) {
      const pct = Math.min(100, Math.round((sodium / sodiumLimit) * 100));
      sodiumBar.style.width = `${pct}%`;
      sodiumBar.classList.toggle('exceeded', sodium > sodiumLimit);
    }
  },

  renderWaterTracker(targets) {
    const today = Utils.todayStr();
    const water = Store.getWaterLog(today);
    const profile = Store.getProfile();
    const t = targets || Utils.calculateNutritionTargets(profile);
    const goal = Math.max(1, t.water || water.goal || Store.getWaterGoal() || 2500);
    const total = water.total || 0;

    const currentEl = document.getElementById('water-current');
    const goalEl = document.getElementById('water-goal-display');
    const barEl = document.getElementById('water-progress-bar');
    const segsEl = document.getElementById('water-segments');
    const badgeEl = document.getElementById('water-percent-badge');

    if (currentEl) Utils.animateNumber(currentEl, total, 400);
    if (goalEl) goalEl.textContent = Utils.formatNum(goal);

    const pct = Math.min(100, Math.round((total / goal) * 100));
    if (barEl) barEl.style.width = `${pct}%`;

    if (segsEl) {
      const totalSegs = 10;
      if (segsEl.children.length !== totalSegs) {
        segsEl.textContent = '';
        for (let i = 0; i < totalSegs; i++) {
          const seg = document.createElement('span');
          seg.className = 'water-seg';
          const fill = document.createElement('span');
          fill.className = 'water-seg-fill';
          seg.appendChild(fill);
          segsEl.appendChild(seg);
        }
      }
      segsEl.setAttribute('aria-valuenow', String(pct));
      const perSeg = 100 / totalSegs;
      for (let i = 0; i < totalSegs; i++) {
        const segStart = i * perSeg;
        const fillPct = Math.max(0, Math.min(100, ((pct - segStart) / perSeg) * 100));
        const fill = segsEl.children[i]?.firstElementChild;
        if (fill) fill.style.width = `${fillPct}%`;
      }
    }

    if (badgeEl) {
      badgeEl.textContent = `${pct}%`;
      badgeEl.classList.toggle('goal-reached', pct >= 100);
    }
  },

  updateMacro(macro, consumed, target) {
    const safeTarget = Math.max(1, Math.round(Number(target) || 1));
    const safeConsumed = Math.round(Number(consumed) || 0);
    const pct = Math.round((safeConsumed / safeTarget) * 100);
    const barPct = Math.min(100, pct);

    const consEl = document.getElementById(`${macro}-consumed`);
    const targEl = document.getElementById(`${macro}-target`);
    const pctEl = document.getElementById(`${macro}-pct`);
    const barEl = document.getElementById(`${macro}-bar-fill`);

    if (consEl) consEl.textContent = safeConsumed;
    if (targEl) targEl.textContent = safeTarget;
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (barEl) {
      barEl.style.width = `${barPct}%`;
      barEl.classList.toggle('exceeded', pct > 100);
    }
  },

  renderMealsPreview() {
    const diary = Store.getDiary(Utils.todayStr());
    const container = document.getElementById('dash-meals-list');
    if (!container) return;
    container.textContent = '';

    const all = [];
    ['breakfast', 'lunch', 'dinner', 'snacks'].forEach(m => {
      diary[m].forEach(item => all.push({ ...item, meal: m }));
    });

    if (all.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state-mini';
      const msg = document.createElement('p');
      msg.textContent = 'No meals logged yet today. Use Log food above to add your first meal.';
      empty.appendChild(msg);
      container.appendChild(empty);
      return;
    }

    all.slice(-6).forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'meal-preview-item';
      row.style.animationDelay = `${idx * 35}ms`;

      const thumb = document.createElement('img');
      thumb.className = 'meal-preview-thumb';
      thumb.width = 48;
      thumb.height = 48;
      thumb.loading = 'lazy';
      thumb.alt = '';
      if (item.imageDataUrl && Utils.isValidImageUrl(item.imageDataUrl)) {
        thumb.src = item.imageDataUrl;
      } else {
        thumb.src = this._mealFallbackPhotos[item.meal] || 'assets/photos/breakfast.webp';
      }

      const info = document.createElement('div');
      info.className = 'meal-preview-info';

      const nameEl = document.createElement('span');
      nameEl.className = 'meal-preview-name';
      nameEl.textContent = item.name || 'Food item';

      const metaEl = document.createElement('div');
      metaEl.className = 'meal-preview-meta';

      const mealEl = document.createElement('span');
      mealEl.className = 'meal-preview-slot';
      mealEl.textContent = item.meal;

      const pTag = document.createElement('span');
      pTag.className = 'macro-tag-p';
      pTag.textContent = `P ${Math.round(item.protein || 0)}g`;

      const cTag = document.createElement('span');
      cTag.className = 'macro-tag-c';
      cTag.textContent = `C ${Math.round(item.carbs || 0)}g`;

      const fTag = document.createElement('span');
      fTag.className = 'macro-tag-f';
      fTag.textContent = `F ${Math.round(item.fat || 0)}g`;

      metaEl.appendChild(mealEl);
      metaEl.appendChild(pTag);
      metaEl.appendChild(cTag);
      metaEl.appendChild(fTag);

      info.appendChild(nameEl);
      info.appendChild(metaEl);

      const calsEl = document.createElement('span');
      calsEl.className = 'meal-preview-cals';
      calsEl.textContent = `${Math.round(item.calories || 0)} kcal`;

      row.appendChild(thumb);
      row.appendChild(info);
      row.appendChild(calsEl);
      container.appendChild(row);
    });
  },

  renderMiniTrend(target) {
    const container = document.getElementById('dash-mini-trend');
    const avgEl = document.getElementById('dash-trend-avg');
    if (!container) return;
    container.textContent = '';

    const days = [];
    let loggedSum = 0;
    let loggedCount = 0;
    let maxVal = target;

    for (let i = 6; i >= 0; i--) {
      const dStr = Utils.addDays(Utils.todayStr(), -i);
      const t = Store.getDayTotals(dStr);
      const dObj = new Date(dStr + 'T12:00:00');
      const shortDay = dObj.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
      if (t.calories > maxVal) maxVal = t.calories;
      if (t.meals > 0) {
        loggedSum += t.calories;
        loggedCount++;
      }
      days.push({
        label: shortDay,
        cals: t.calories,
        isToday: i === 0
      });
    }

    if (avgEl) {
      avgEl.textContent = loggedCount > 0
        ? `Avg ${Utils.formatNum(Math.round(loggedSum / loggedCount))} kcal`
        : `Target ${Utils.formatNum(target)} kcal`;
    }

    const chartBox = document.createElement('div');
    chartBox.className = 'mini-trend-bars';

    const targetPct = Math.min(100, Math.round((target / Math.max(maxVal, 1)) * 100));
    const targetLine = document.createElement('div');
    targetLine.className = 'mini-trend-target-line';
    targetLine.style.bottom = `${targetPct}%`;
    chartBox.appendChild(targetLine);

    days.forEach(d => {
      const col = document.createElement('div');
      col.className = `mini-trend-col ${d.isToday ? 'is-today' : ''}`;

      const barTrack = document.createElement('div');
      barTrack.className = 'mini-trend-track';

      const fill = document.createElement('div');
      fill.className = `mini-trend-fill ${d.cals > target ? 'over' : ''}`;
      const hPct = d.cals > 0 ? Math.max(6, Math.round((d.cals / Math.max(maxVal, 1)) * 100)) : 0;
      fill.style.height = `${hPct}%`;
      barTrack.appendChild(fill);

      const lbl = document.createElement('span');
      lbl.className = 'mini-trend-day';
      lbl.textContent = d.label;

      col.appendChild(barTrack);
      col.appendChild(lbl);
      chartBox.appendChild(col);
    });

    container.appendChild(chartBox);
  }
};
