window.Diary = {
  currentDate: null,
  _recentItems: [],

  _createTrashSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.5');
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

    document.addEventListener('meal-logged', () => this.render());
  },

  render() {
    if (!this.currentDate) this.currentDate = Utils.todayStr();
    document.getElementById('diary-date').textContent = Utils.formatDiaryDate(this.currentDate);
    document.getElementById('diary-next-btn').disabled = this.currentDate >= Utils.todayStr();

    const diary = Store.getDiary(this.currentDate);
    const t = Store.getDayTotals(this.currentDate);

    document.getElementById('diary-total-calories').textContent = Utils.formatNum(t.calories);
    document.getElementById('diary-total-protein').textContent = Math.round(t.protein);
    document.getElementById('diary-total-carbs').textContent = Math.round(t.carbs);
    document.getElementById('diary-total-fat').textContent = Math.round(t.fat);

    const fiberEl = document.getElementById('diary-total-fiber');
    const sugarEl = document.getElementById('diary-total-sugar');
    const sodiumEl = document.getElementById('diary-total-sodium');
    if (fiberEl) fiberEl.textContent = `${Math.round(t.fiber * 10) / 10}g`;
    if (sugarEl) sugarEl.textContent = `${Math.round(t.sugar * 10) / 10}g`;
    if (sodiumEl) sodiumEl.textContent = `${Math.round(t.sodium)}mg`;

    ['breakfast', 'lunch', 'dinner', 'snacks'].forEach(meal => {
      const container = document.querySelector(`.meal-group-items[data-meal="${meal}"]`);
      container.textContent = '';
      const items = diary[meal];
      if (items.length === 0) {
        const emptyP = document.createElement('p');
        emptyP.className = 'meal-empty';
        emptyP.textContent = 'No items logged.';
        container.appendChild(emptyP);
        return;
      }

      items.forEach(item => {
        const row = document.createElement('div');
        row.className = 'meal-item';
        row.dataset.id = item.id;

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

        info.appendChild(nameEl);
        info.appendChild(servEl);

        const macroCols = document.createElement('div');
        macroCols.className = 'meal-item-macro-cols';

        const makeCol = (val, lbl) => {
          const col = document.createElement('div');
          col.className = 'meal-macro-col';
          const vEl = document.createElement('span');
          vEl.className = 'macro-col-val';
          vEl.textContent = `${Math.round(val || 0)}g`;
          const lEl = document.createElement('span');
          lEl.className = 'macro-col-lbl';
          lEl.textContent = lbl;
          col.appendChild(vEl);
          col.appendChild(lEl);
          return col;
        };

        macroCols.appendChild(makeCol(item.protein, 'P'));
        macroCols.appendChild(makeCol(item.carbs, 'C'));
        macroCols.appendChild(makeCol(item.fat, 'F'));

        const calsEl = document.createElement('span');
        calsEl.className = 'meal-item-cals';
        calsEl.textContent = `${Math.round(item.calories || 0)} kcal`;

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'meal-item-delete icon-btn';
        delBtn.title = 'Remove';
        delBtn.setAttribute('aria-label', `Remove ${item.name || 'item'}`);
        delBtn.addEventListener('click', () => this.deleteItem(this.currentDate, meal, item.id));
        delBtn.appendChild(this._createTrashSvg());

        row.appendChild(info);
        row.appendChild(macroCols);
        row.appendChild(calsEl);
        row.appendChild(delBtn);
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
      p.textContent = 'Your recently logged foods will appear here.';
      container.appendChild(p);
      return;
    }

    recent.forEach((item, i) => {
      const dateLabel = item.date === Utils.todayStr() ? 'Today' : Utils.formatShortDate(item.date);
      const row = document.createElement('div');
      row.className = 'recent-food-row';

      const detailBtn = document.createElement('button');
      detailBtn.type = 'button';
      detailBtn.className = 'recent-food-main';
      detailBtn.addEventListener('click', () => this.showRecentDetail(i));

      const nameEl = document.createElement('span');
      nameEl.className = 'ff-name';
      nameEl.textContent = item.name || 'Food item';

      const metaEl = document.createElement('span');
      metaEl.className = 'ff-cal';
      metaEl.textContent = `${Math.round(item.calories || 0)} kcal · P ${Math.round(item.protein || 0)}g · ${dateLabel}`;

      detailBtn.appendChild(nameEl);
      detailBtn.appendChild(metaEl);

      const readdBtn = document.createElement('button');
      readdBtn.type = 'button';
      readdBtn.className = 'btn btn-ghost btn-sm recent-readd-btn';
      readdBtn.textContent = '+ Re-add';
      readdBtn.setAttribute('aria-label', `Re-add ${item.name || 'food'}`);
      readdBtn.addEventListener('click', () => this.quickReaddRecent(i));

      row.appendChild(detailBtn);
      row.appendChild(readdBtn);
      container.appendChild(row);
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
      empty.className = 'meal-empty';
      empty.textContent = 'No ingredient breakdown available.';
      ingContainer.appendChild(empty);
    }

    modal.classList.remove('hidden');

    document.getElementById('recent-detail-close').onclick = () => modal.classList.add('hidden');
    modal.onclick = (e) => { if (e.target === modal) modal.classList.add('hidden'); };
  }
};
