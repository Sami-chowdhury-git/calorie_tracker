window.Diary = {
  currentDate: null,
  _recentItems: [],
  _mealPhotos: {
    breakfast: 'assets/photos/breakfast.webp',
    lunch: 'assets/photos/lunch.webp',
    dinner: 'assets/photos/dinner.webp',
    snacks: 'assets/photos/snack.webp'
  },

  _createEditSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.75');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('svg-icon');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z');
    svg.appendChild(p);
    return svg;
  },

  _createTrashSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.75');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('svg-icon');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14');
    svg.appendChild(p);
    return svg;
  },

  init() {
    this.currentDate = Utils.todayStr();

    document.getElementById('diary-prev-btn').addEventListener('click', () => {
      this.currentDate = Utils.addDays(this.currentDate, -1);
      this.render();
    });
    document.getElementById('diary-next-btn').addEventListener('click', () => {
      if (this.currentDate < Utils.todayStr()) {
        this.currentDate = Utils.addDays(this.currentDate, 1);
        this.render();
      }
    });

    document.querySelectorAll('.meal-add-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('open-meal-log', {
          detail: { mealType: btn.dataset.meal, date: this.currentDate }
        }));
      });
    });

    document.getElementById('diary-copy-yesterday-btn')?.addEventListener('click', () => {
      const prevDate = Utils.addDays(this.currentDate, -1);
      const count = Store.copyDayMeals(prevDate, this.currentDate);
      if (count > 0) {
        this.render();
        if (this.currentDate === Utils.todayStr() && window.Dashboard) Dashboard.refresh();
        document.dispatchEvent(new CustomEvent('check-achievements'));
        Utils.showToast(`Copied ${count} item${count === 1 ? '' : 's'} from ${Utils.formatShortDate(prevDate)}`, 'success', 2500);
      } else {
        Utils.showToast(`No meals found on ${Utils.formatShortDate(prevDate)} to copy`, 'info', 2500);
      }
    });

    document.getElementById('diary-open-saved-meals-btn')?.addEventListener('click', () => {
      document.dispatchEvent(new CustomEvent('open-meal-log', {
        detail: { date: this.currentDate, tab: 'search' }
      }));
      setTimeout(() => {
        document.querySelector('#search-filter-chips .search-chip[data-filter="saved"]')?.click();
      }, 40);
    });

    this.initEditModal();

    document.addEventListener('meal-logged', () => this.render());
  },

  initEditModal() {
    const modal = document.getElementById('edit-food-modal');
    if (!modal) return;
    const close = () => modal.classList.add('hidden');
    document.getElementById('edit-food-close')?.addEventListener('click', close);
    document.getElementById('edit-food-cancel')?.addEventListener('click', close);
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });

    modal.querySelectorAll('.edit-scale-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const factor = parseFloat(btn.dataset.scale);
        if (!factor || !this._editingBase) return;
        const setNum = (id, val, dec = 0) => {
          const el = document.getElementById(id);
          if (!el) return;
          const scaled = (Number(val) || 0) * factor;
          el.value = dec ? (Math.round(scaled * 10) / 10) : Math.round(scaled);
        };
        setNum('edit-food-calories', this._editingBase.calories, 0);
        setNum('edit-food-protein', this._editingBase.protein, 1);
        setNum('edit-food-carbs', this._editingBase.carbs, 1);
        setNum('edit-food-fat', this._editingBase.fat, 1);
        setNum('edit-food-fiber', this._editingBase.fiber, 1);
        setNum('edit-food-sugar', this._editingBase.sugar, 1);
        setNum('edit-food-sodium', this._editingBase.sodium, 0);
        if (this._editingBase.weight_grams) {
          document.getElementById('edit-food-serving').value = `${Math.round(this._editingBase.weight_grams * factor)}g`;
        }
      });
    });

    document.getElementById('edit-food-save-btn')?.addEventListener('click', () => {
      if (!this._editingItemId) return;
      const name = document.getElementById('edit-food-name').value.trim();
      if (!name) {
        Utils.showToast('Please enter a food name', 'warning');
        return;
      }
      const calories = parseFloat(document.getElementById('edit-food-calories').value) || 0;
      const protein = parseFloat(document.getElementById('edit-food-protein').value) || 0;
      const carbs = parseFloat(document.getElementById('edit-food-carbs').value) || 0;
      const fat = parseFloat(document.getElementById('edit-food-fat').value) || 0;
      const fiber = parseFloat(document.getElementById('edit-food-fiber').value) || 0;
      const sugar = parseFloat(document.getElementById('edit-food-sugar').value) || 0;
      const sodium = parseFloat(document.getElementById('edit-food-sodium').value) || 0;

      if (calories < 0 || calories > 10000) { Utils.showToast('Calories must be between 0 and 10,000 kcal', 'warning'); return; }
      if (protein < 0 || protein > 1000) { Utils.showToast('Protein must be between 0 and 1,000g', 'warning'); return; }
      if (carbs < 0 || carbs > 1000) { Utils.showToast('Carbs must be between 0 and 1,000g', 'warning'); return; }
      if (fat < 0 || fat > 1000) { Utils.showToast('Fat must be between 0 and 1,000g', 'warning'); return; }
      if (fiber < 0 || fiber > 500) { Utils.showToast('Fiber must be between 0 and 500g', 'warning'); return; }
      if (sugar < 0 || sugar > 1000) { Utils.showToast('Sugar must be between 0 and 1,000g', 'warning'); return; }
      if (sodium < 0 || sodium > 50000) { Utils.showToast('Sodium must be between 0 and 50,000mg', 'warning'); return; }

      const updates = {
        name,
        mealType: document.getElementById('edit-food-meal').value,
        serving: document.getElementById('edit-food-serving').value.trim() || '1 serving',
        calories: Math.round(calories),
        protein: parseFloat(protein.toFixed(1)),
        carbs: parseFloat(carbs.toFixed(1)),
        fat: parseFloat(fat.toFixed(1)),
        fiber: parseFloat(fiber.toFixed(1)),
        sugar: parseFloat(sugar.toFixed(1)),
        sodium: Math.round(sodium)
      };
      Store.updateDiaryItem(this._editingItemId, updates);
      close();
      this.render();
      if (this.currentDate === Utils.todayStr() && window.Dashboard) Dashboard.refresh();
      Utils.showToast(`Updated "${name}"`, 'success', 2000);
    });
  },

  openEditModal(mealType, item) {
    const modal = document.getElementById('edit-food-modal');
    if (!modal || !item) return;
    this._editingItemId = item.id;
    this._editingBase = {
      calories: Number(item.calories) || 0,
      protein: Number(item.protein) || 0,
      carbs: Number(item.carbs) || 0,
      fat: Number(item.fat) || 0,
      fiber: Number(item.fiber) || 0,
      sugar: Number(item.sugar) || 0,
      sodium: Number(item.sodium) || 0,
      weight_grams: Number(item.weight_grams) || null
    };
    document.getElementById('edit-food-name').value = item.name || '';
    document.getElementById('edit-food-meal').value = mealType || 'breakfast';
    document.getElementById('edit-food-serving').value = item.serving || '1 serving';
    document.getElementById('edit-food-calories').value = Math.round(item.calories || 0);
    document.getElementById('edit-food-protein').value = parseFloat((Number(item.protein) || 0).toFixed(1));
    document.getElementById('edit-food-carbs').value = parseFloat((Number(item.carbs) || 0).toFixed(1));
    document.getElementById('edit-food-fat').value = parseFloat((Number(item.fat) || 0).toFixed(1));
    document.getElementById('edit-food-fiber').value = parseFloat((Number(item.fiber) || 0).toFixed(1));
    document.getElementById('edit-food-sugar').value = parseFloat((Number(item.sugar) || 0).toFixed(1));
    document.getElementById('edit-food-sodium').value = Math.round(item.sodium || 0);
    modal.classList.remove('hidden');
  },

  saveMealGroupAsPreset(mealType, items) {
    if (!Array.isArray(items) || items.length === 0) return;
    const defaultName = `My ${mealType.charAt(0).toUpperCase() + mealType.slice(1)}`;
    const name = window.prompt('Save this meal for one-tap re-logging. Enter a name:', defaultName);
    if (!name || !name.trim()) return;
    const totals = items.reduce((acc, i) => ({
      calories: acc.calories + (Number(i.calories) || 0),
      protein: acc.protein + (Number(i.protein) || 0),
      carbs: acc.carbs + (Number(i.carbs) || 0),
      fat: acc.fat + (Number(i.fat) || 0)
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
    Store.saveSavedMeal({
      name: name.trim(),
      mealType,
      items: items.map(i => ({ ...i })),
      ...totals
    });
    Utils.showToast(`Saved "${name.trim()}" to My Meals`, 'success', 2500);
  },

  renderWeekStrip() {
    const strip = document.getElementById('diary-week-strip');
    if (!strip) return;
    strip.textContent = '';

    const today = Utils.todayStr();
    // Anchor 7-day window so selected currentDate is visible without going into the future
    let endDate = Utils.addDays(this.currentDate, 3);
    if (endDate > today) endDate = today;

    for (let i = 6; i >= 0; i--) {
      const dStr = Utils.addDays(endDate, -i);
      const dObj = new Date(dStr + 'T12:00:00');
      const dayName = dObj.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3);
      const dayNum = dObj.getDate();
      const totals = Store.getDayTotals(dStr);

      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'week-day-chip';
      if (dStr === this.currentDate) chip.classList.add('active');
      if (dStr === today) chip.classList.add('is-today');
      if (totals.meals > 0) chip.classList.add('has-logs');
      chip.setAttribute('aria-label', Utils.formatDate(dStr));

      const nameSpan = document.createElement('span');
      nameSpan.className = 'wd-name';
      nameSpan.textContent = dayName;

      const numSpan = document.createElement('span');
      numSpan.className = 'wd-num';
      numSpan.textContent = String(dayNum);

      const dotSpan = document.createElement('span');
      dotSpan.className = 'wd-dot';

      chip.appendChild(nameSpan);
      chip.appendChild(numSpan);
      chip.appendChild(dotSpan);

      chip.addEventListener('click', () => {
        this.currentDate = dStr;
        this.render();
      });

      strip.appendChild(chip);
    }
  },

  render() {
    if (!this.currentDate) this.currentDate = Utils.todayStr();
    document.getElementById('diary-date').textContent = Utils.formatDiaryDate(this.currentDate);
    document.getElementById('diary-next-btn').disabled = this.currentDate >= Utils.todayStr();

    this.renderWeekStrip();

    const diary = Store.getDiary(this.currentDate);
    const t = Store.getDayTotals(this.currentDate);
    const profile = Store.getProfile() || {};
    const targetKcal = Math.max(1, Number(profile.tdee) || 2000);
    const targetP = Math.max(1, Number(profile.protein) || 150);
    const targetC = Math.max(1, Number(profile.carbs) || 200);
    const targetF = Math.max(1, Number(profile.fat) || 65);

    document.getElementById('diary-total-calories').textContent = Utils.formatNum(t.calories);
    document.getElementById('diary-total-protein').textContent = Math.round(t.protein);
    document.getElementById('diary-total-carbs').textContent = Math.round(t.carbs);
    document.getElementById('diary-total-fat').textContent = Math.round(t.fat);

    const targetLbl = document.getElementById('diary-target-calories');
    if (targetLbl) targetLbl.textContent = Utils.formatNum(targetKcal);

    const ringFill = document.getElementById('diary-ring-fill');
    if (ringFill) {
      const circ = 2 * Math.PI * 35;
      const ratio = Math.min(1, Math.max(0, t.calories / targetKcal));
      ringFill.style.strokeDasharray = `${circ.toFixed(2)}`;
      ringFill.style.strokeDashoffset = `${(circ * (1 - ratio)).toFixed(2)}`;
    }

    const barP = document.getElementById('diary-bar-protein');
    const barC = document.getElementById('diary-bar-carbs');
    const barF = document.getElementById('diary-bar-fat');
    if (barP) barP.style.width = `${Math.min(100, Math.round((t.protein / targetP) * 100))}%`;
    if (barC) barC.style.width = `${Math.min(100, Math.round((t.carbs / targetC) * 100))}%`;
    if (barF) barF.style.width = `${Math.min(100, Math.round((t.fat / targetF) * 100))}%`;

    const fiberEl = document.getElementById('diary-total-fiber');
    const sugarEl = document.getElementById('diary-total-sugar');
    const sodiumEl = document.getElementById('diary-total-sodium');
    if (fiberEl) fiberEl.textContent = `${Math.round(t.fiber * 10) / 10}g`;
    if (sugarEl) sugarEl.textContent = `${Math.round(t.sugar * 10) / 10}g`;
    if (sodiumEl) sodiumEl.textContent = `${Math.round(t.sodium)}mg`;

    const mealLabels = { breakfast: 'breakfast', lunch: 'lunch', dinner: 'dinner', snacks: 'snacks' };

    ['breakfast', 'lunch', 'dinner', 'snacks'].forEach(meal => {
      const container = document.querySelector(`.meal-group-items[data-meal="${meal}"]`);
      if (!container) return;
      container.textContent = '';
      const items = diary[meal] || [];
      const mealKcal = items.reduce((sum, x) => sum + Math.round(Number(x.calories) || 0), 0);
      const mealKcalEl = document.getElementById(`diary-kcal-${meal}`);
      if (mealKcalEl) mealKcalEl.textContent = `${Utils.formatNum(mealKcal)} kcal`;

      const headerEl = document.querySelector(`#diary-${meal} .meal-group-header`);
      headerEl?.querySelector('.meal-save-preset-btn')?.remove();
      if (items.length > 0 && headerEl) {
        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'btn btn-tertiary meal-save-preset-btn';
        saveBtn.textContent = 'Save meal';
        saveBtn.addEventListener('click', () => this.saveMealGroupAsPreset(meal, items));
        const addBtn = headerEl.querySelector('.meal-add-btn');
        if (addBtn) headerEl.insertBefore(saveBtn, addBtn);
      }

      if (items.length === 0) {
        const emptyWrap = document.createElement('div');
        emptyWrap.className = 'meal-empty-card';

        const left = document.createElement('div');
        left.className = 'meal-empty-left';

        const img = document.createElement('img');
        img.className = 'meal-empty-photo';
        img.src = this._mealPhotos[meal];
        img.width = 44;
        img.height = 44;
        img.loading = 'lazy';
        img.alt = '';

        const txt = document.createElement('span');
        txt.className = 'meal-empty-text';
        txt.textContent = `No ${mealLabels[meal]} logged yet`;

        left.appendChild(img);
        left.appendChild(txt);

        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'btn btn-tertiary';
        addBtn.textContent = 'Add food';
        addBtn.addEventListener('click', () => {
          document.dispatchEvent(new CustomEvent('open-meal-log', {
            detail: { mealType: meal, date: this.currentDate }
          }));
        });

        emptyWrap.appendChild(left);
        emptyWrap.appendChild(addBtn);
        container.appendChild(emptyWrap);
        return;
      }

      items.forEach(item => {
        const row = document.createElement('div');
        row.className = 'meal-item';
        row.dataset.id = item.id;

        const thumb = document.createElement('img');
        thumb.className = 'meal-item-thumb';
        thumb.width = 48;
        thumb.height = 48;
        thumb.loading = 'lazy';
        thumb.alt = '';
        if (item.imageDataUrl && Utils.isValidImageUrl(item.imageDataUrl)) {
          thumb.src = item.imageDataUrl;
        } else {
          thumb.src = this._mealPhotos[meal];
        }

        const info = document.createElement('div');
        info.className = 'meal-item-info';

        const nameEl = document.createElement('span');
        nameEl.className = 'meal-item-name';
        nameEl.textContent = item.name || 'Food item';

        const servEl = document.createElement('span');
        servEl.className = 'meal-item-serving';
        const microNotes = [];
        if (item.fiber) microNotes.push(`Fib ${Math.round(item.fiber * 10) / 10}g`);
        if (item.sugar) microNotes.push(`Sug ${Math.round(item.sugar * 10) / 10}g`);
        if (item.sodium) microNotes.push(`Sod ${Math.round(item.sodium)}mg`);
        const baseServing = item.serving || '1 serving';
        servEl.textContent = microNotes.length ? `${baseServing} · ${microNotes.join(' · ')}` : baseServing;

        const pcfRow = document.createElement('div');
        pcfRow.className = 'meal-item-pcf';

        const pSpan = document.createElement('span');
        pSpan.className = 'macro-tag-p';
        pSpan.textContent = `P ${Math.round(item.protein || 0)}g`;

        const cSpan = document.createElement('span');
        cSpan.className = 'macro-tag-c';
        cSpan.textContent = `C ${Math.round(item.carbs || 0)}g`;

        const fSpan = document.createElement('span');
        fSpan.className = 'macro-tag-f';
        fSpan.textContent = `F ${Math.round(item.fat || 0)}g`;

        pcfRow.appendChild(pSpan);
        pcfRow.appendChild(cSpan);
        pcfRow.appendChild(fSpan);

        info.appendChild(nameEl);
        info.appendChild(servEl);
        info.appendChild(pcfRow);

        const right = document.createElement('div');
        right.className = 'meal-item-right';

        const calsEl = document.createElement('span');
        calsEl.className = 'meal-item-cals';
        calsEl.textContent = `${Math.round(item.calories || 0)} kcal`;

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'meal-item-edit icon-btn';
        editBtn.title = 'Edit item';
        editBtn.setAttribute('aria-label', `Edit ${item.name || 'item'}`);
        editBtn.addEventListener('click', () => this.openEditModal(meal, item));
        editBtn.appendChild(this._createEditSvg());

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'meal-item-delete icon-btn';
        delBtn.title = 'Remove';
        delBtn.setAttribute('aria-label', `Remove ${item.name || 'item'}`);
        delBtn.addEventListener('click', () => this.deleteItem(this.currentDate, meal, item.id));
        delBtn.appendChild(this._createTrashSvg());

        right.appendChild(calsEl);
        right.appendChild(editBtn);
        right.appendChild(delBtn);

        row.appendChild(thumb);
        row.appendChild(info);
        row.appendChild(right);
        container.appendChild(row);
      });
    });

    this.renderRecentFoods();
  },

  deleteItem(dateStr, mealType, itemId) {
    Store.deleteDiaryItem(dateStr, mealType, itemId);
    this.render();
    if (dateStr === Utils.todayStr()) Dashboard.refresh();
    Utils.showToast('Item removed', 'info');
  },

  quickReaddRecent(index) {
    const item = this._recentItems[index];
    if (!item) return;
    const mealType = item.mealType || 'snacks';
    Store.addDiaryItem(this.currentDate, mealType, {
      name: item.name || 'Food item',
      calories: Math.round(item.calories || 0),
      protein: Number(item.protein || 0),
      carbs: Number(item.carbs || 0),
      fat: Number(item.fat || 0),
      fiber: Number(item.fiber || 0),
      sugar: Number(item.sugar || 0),
      sodium: Math.round(item.sodium || 0),
      serving: item.serving || '1 serving',
      ingredients: Array.isArray(item.ingredients) ? item.ingredients : [],
      imageDataUrl: item.imageDataUrl || null
    });
    this.render();
    if (this.currentDate === Utils.todayStr() && window.Dashboard) Dashboard.refresh();
    document.dispatchEvent(new CustomEvent('check-achievements'));
    Utils.showToast(`${item.name || 'Food item'} added to ${mealType}`, 'success', 2000);
  },

  renderRecentFoods() {
    const container = document.getElementById('recent-foods');
    if (!container) return;
    container.textContent = '';

    const recent = Store.getRecentFoods(8);
    this._recentItems = recent;

    if (recent.length === 0) {
      const p = document.createElement('p');
      p.className = 'empty-hint';
      p.textContent = 'Foods you log will appear here as chips for one-tap re-adding.';
      container.appendChild(p);
      return;
    }

    recent.forEach((item, i) => {
      const chip = document.createElement('div');
      chip.className = 'recent-food-chip';

      const detailBtn = document.createElement('button');
      detailBtn.type = 'button';
      detailBtn.className = 'recent-food-main';
      detailBtn.addEventListener('click', () => this.showRecentDetail(i));

      const nameEl = document.createElement('span');
      nameEl.className = 'ff-name';
      nameEl.textContent = item.name || 'Food item';

      const metaEl = document.createElement('span');
      metaEl.className = 'ff-cal';
      metaEl.textContent = `${Math.round(item.calories || 0)} kcal · P ${Math.round(item.protein || 0)}g`;

      detailBtn.appendChild(nameEl);
      detailBtn.appendChild(metaEl);

      const readdBtn = document.createElement('button');
      readdBtn.type = 'button';
      readdBtn.className = 'btn btn-ghost btn-sm recent-readd-btn';
      readdBtn.textContent = '+ Add';
      readdBtn.setAttribute('aria-label', `Re-add ${item.name || 'food'}`);
      readdBtn.addEventListener('click', () => this.quickReaddRecent(i));

      chip.appendChild(detailBtn);
      chip.appendChild(readdBtn);
      container.appendChild(chip);
    });
  },

  showRecentDetail(index) {
    const item = this._recentItems[index];
    if (!item) return;

    const modal = document.getElementById('recent-detail-modal');
    document.getElementById('recent-detail-title').textContent = item.name || 'Food Details';

    const imgSection = document.getElementById('recent-detail-image');
    const imgEl = document.getElementById('recent-detail-img');
    if (item.imageDataUrl && Utils.isValidImageUrl(item.imageDataUrl)) {
      imgEl.src = item.imageDataUrl;
      imgSection.classList.remove('hidden');
    } else {
      imgEl.removeAttribute('src');
      imgSection.classList.add('hidden');
    }

    const macrosContainer = document.getElementById('recent-detail-macros');
    macrosContainer.textContent = '';

    const strip = document.createElement('div');
    strip.className = 'recent-detail-strip';

    const boxes = [
      { value: String(Math.round(item.calories || 0)), label: 'kcal' },
      { value: `${parseFloat((item.protein || 0).toFixed(1))}g`, label: 'Protein' },
      { value: `${parseFloat((item.carbs || 0).toFixed(1))}g`, label: 'Carbs' },
      { value: `${parseFloat((item.fat || 0).toFixed(1))}g`, label: 'Fat' }
    ];

    boxes.forEach(b => {
      const cell = document.createElement('div');
      cell.className = 'recent-detail-cell';
      const valEl = document.createElement('span');
      valEl.className = 'recent-detail-val';
      valEl.textContent = b.value;
      const lblEl = document.createElement('span');
      lblEl.className = 'recent-detail-lbl';
      lblEl.textContent = b.label;
      cell.appendChild(valEl);
      cell.appendChild(lblEl);
      strip.appendChild(cell);
    });

    const metaEl = document.createElement('div');
    metaEl.className = 'recent-detail-meta';
    const mealName = item.mealType ? item.mealType.charAt(0).toUpperCase() + item.mealType.slice(1) : '';
    const dateName = item.date === Utils.todayStr() ? 'Today' : Utils.formatShortDate(item.date);
    metaEl.textContent = `${item.serving || '1 serving'} · ${mealName} · ${dateName}`;

    macrosContainer.appendChild(strip);
    macrosContainer.appendChild(metaEl);

    const ingContainer = document.getElementById('recent-detail-ingredients');
    ingContainer.textContent = '';

    if (item.ingredients && item.ingredients.length > 0) {
      const heading = document.createElement('div');
      heading.className = 'recent-detail-ing-head';
      heading.textContent = 'Ingredients';
      ingContainer.appendChild(heading);

      item.ingredients.forEach(ing => {
        const row = document.createElement('div');
        row.className = 'recent-detail-ing-row';

        const left = document.createElement('span');
        left.textContent = ing.name || 'Ingredient';

        const right = document.createElement('span');
        right.className = 'recent-detail-ing-vals';
        const w = ing.serving || (ing.weight_grams ? `${ing.weight_grams}g` : '');
        const p = Number(ing.protein || 0).toFixed(1);
        const c = Number(ing.carbs || 0).toFixed(1);
        const f = Number(ing.fat || 0).toFixed(1);
        right.textContent = `${w} · ${ing.calories || 0} kcal · P:${p}g C:${c}g F:${f}g`;

        row.appendChild(left);
        row.appendChild(right);
        ingContainer.appendChild(row);
      });
    } else {
      const empty = document.createElement('p');
      empty.className = 'empty-hint';
      empty.textContent = 'No ingredient breakdown available.';
      ingContainer.appendChild(empty);
    }

    modal.classList.remove('hidden');

    document.getElementById('recent-detail-close').onclick = () => modal.classList.add('hidden');
    modal.onclick = (e) => { if (e.target === modal) modal.classList.add('hidden'); };
  }
};
