window.Report = {
  getReportData(days = 7) {
    const profile = Store.getProfile() || {};
    const user = Auth.getCurrentUser() || {};
    const today = Utils.todayStr();
    const dates = [];

    if (days === 'all') {
      const logged = Store.getLoggedDates();
      if (logged.length === 0) dates.push(today);
      else {
        let curr = logged[0];
        while (curr <= today) {
          dates.push(curr);
          curr = Utils.addDays(curr, 1);
        }
      }
    } else {
      const numDays = parseInt(days, 10) || 7;
      for (let i = numDays - 1; i >= 0; i--) {
        dates.push(Utils.addDays(today, -i));
      }
    }

    const rows = dates.map(dateStr => {
      const totals = Store.getDayTotals(dateStr);
      const water = Store.getWaterLog(dateStr);
      const diary = Store.getDiary(dateStr);
      const d = new Date(dateStr + 'T12:00:00');
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      return {
        date: dateStr,
        day: dayName,
        calories: totals.calories,
        protein: Math.round(totals.protein * 10) / 10,
        carbs: Math.round(totals.carbs * 10) / 10,
        fat: Math.round(totals.fat * 10) / 10,
        fiber: Math.round(totals.fiber * 10) / 10,
        sugar: Math.round(totals.sugar * 10) / 10,
        sodium: Math.round(totals.sodium),
        water: water.total || 0,
        waterGoal: water.goal || 2500,
        meals: totals.meals,
        diary
      };
    });

    const activeDays = rows.filter(r => r.meals > 0 || r.water > 0);
    const count = activeDays.length || 1;
    const avg = {
      calories: Math.round(rows.reduce((s, r) => s + r.calories, 0) / count),
      protein: Math.round((rows.reduce((s, r) => s + r.protein, 0) / count) * 10) / 10,
      carbs: Math.round((rows.reduce((s, r) => s + r.carbs, 0) / count) * 10) / 10,
      fat: Math.round((rows.reduce((s, r) => s + r.fat, 0) / count) * 10) / 10,
      fiber: Math.round((rows.reduce((s, r) => s + r.fiber, 0) / count) * 10) / 10,
      sugar: Math.round((rows.reduce((s, r) => s + r.sugar, 0) / count) * 10) / 10,
      sodium: Math.round(rows.reduce((s, r) => s + r.sodium, 0) / count),
      water: Math.round(rows.reduce((s, r) => s + r.water, 0) / count)
    };

    const targets = Utils.calculateNutritionTargets(profile);
    const rawName = String(user.name || profile.name || 'MacroLens User').trim();
    const formattedName = rawName
      .split(/\s+/)
      .filter(Boolean)
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

    return {
      user: { name: formattedName || 'MacroLens User', email: user.email || '' },
      profile,
      targets,
      generatedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      }),
      range: days === 'all' ? 'All Time' : `Past ${days} Days`,
      rows,
      activeDaysCount: activeDays.length,
      averages: avg,
      totalMealsLogged: rows.reduce((s, r) => s + r.meals, 0)
    };
  },

  exportCSV(days = 7) {
    const data = this.getReportData(days);
    const headers = [
      'Date', 'Day', 'Calories (kcal)', 'Protein (g)', 'Carbs (g)',
      'Fat (g)', 'Fiber (g)', 'Sugar (g)', 'Sodium (mg)', 'Water (ml)', 'Meals Count'
    ];

    const lines = [
      '"MacroLens Nutrition Summary Report"',
      `"User: ${data.user.name.replace(/"/g, '""')}"`,
      `"Generated: ${data.generatedAt}"`,
      `"Period: ${data.range}"`,
      `"Personalized Daily Targets: Calories: ${data.targets.tdee} kcal | Protein: ${data.targets.protein}g | Carbs: ${data.targets.carbs}g | Fat: ${data.targets.fat}g | Fiber: ${data.targets.fiber}g | Sugar: <${data.targets.sugar}g | Sodium: <${data.targets.sodium}mg | Water: ${data.targets.water}ml"`,
      '',
      headers.join(',')
    ];

    data.rows.forEach(r => {
      lines.push([
        r.date, r.day, r.calories, r.protein, r.carbs,
        r.fat, r.fiber, r.sugar, r.sodium, r.water, r.meals
      ].join(','));
    });

    lines.push('');
    lines.push([
      'AVERAGE', '-', data.averages.calories, data.averages.protein,
      data.averages.carbs, data.averages.fat, data.averages.fiber,
      data.averages.sugar, data.averages.sodium, data.averages.water, '-'
    ].join(','));

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + encodeURIComponent(lines.join('\n'));
    const link = document.createElement('a');
    link.setAttribute('href', csvContent);
    link.setAttribute('download', `MacroLens_Report_${Utils.todayStr()}_${days}D.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    Utils.showToast(`CSV report downloaded (${data.range})`, 'success');
  },

  _drawBrandMark(doc, cx, cy, r, palette) {
    // 3-segment macro ring + geometric M monogram matching the MacroLens icon
    const drawArc = (startDeg, endDeg, rgb) => {
      doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
      doc.setLineWidth(2.4);
      const steps = 16;
      const rad = Math.PI / 180;
      let px = cx + r * Math.cos(startDeg * rad);
      let py = cy + r * Math.sin(startDeg * rad);
      for (let i = 1; i <= steps; i++) {
        const deg = startDeg + ((endDeg - startDeg) * i) / steps;
        const nx = cx + r * Math.cos(deg * rad);
        const ny = cy + r * Math.sin(deg * rad);
        doc.line(px, py, nx, ny);
        px = nx;
        py = ny;
      }
    };

    drawArc(-82, 34, palette.terracotta);
    drawArc(56, 168, palette.sage);
    drawArc(192, 260, palette.ochre);

    // Minimalist M in center
    doc.setDrawColor(palette.ink[0], palette.ink[1], palette.ink[2]);
    doc.setLineWidth(1.8);
    const s = r * 0.44;
    doc.line(cx - s, cy + s * 0.8, cx - s, cy - s * 0.8);
    doc.line(cx - s, cy - s * 0.8, cx, cy + s * 0.25);
    doc.line(cx, cy + s * 0.25, cx + s, cy - s * 0.8);
    doc.line(cx + s, cy - s * 0.8, cx + s, cy + s * 0.8);
  },

  _buildPDFDocument(jsPDFClass, data) {
    const doc = new jsPDFClass({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 36;
    const contentW = pageWidth - margin * 2;

    const P = {
      white: [255, 255, 255],
      cream: [248, 245, 240],       // #F8F5F0
      card: [250, 248, 245],        // #FAF8F5
      oat: [239, 236, 230],         // #EFECE6
      sandHead: [239, 234, 226],    // #EFEAE2
      avgTint: [247, 236, 230],     // Soft terracotta-tinted avg row
      stone: [229, 224, 216],       // #E5E0D8
      ink: [31, 29, 26],            // #1F1D1A
      muted: [107, 101, 94],        // #6B655E
      dimRow: [168, 162, 154],      // Muted text for 0-meal days
      terracotta: [200, 90, 50],    // #C85A32
      sage: [95, 141, 107],         // #5F8D6B
      ochre: [212, 154, 42]         // #D49A2A
    };

    const fmtNum = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');
    const safePct = (val, target) => Math.round((Math.max(0, Number(val) || 0) / Math.max(1, Number(target) || 1)) * 100);

    // 1. Top Brand Accent Bar
    doc.setFillColor(P.terracotta[0], P.terracotta[1], P.terracotta[2]);
    doc.rect(0, 0, pageWidth, 5, 'F');

    // 2. Editorial Header: Brand Mark + Wordmark (Left) & Metadata Pill (Right)
    this._drawBrandMark(doc, margin + 12, 39, 10.5, P);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(P.ink[0], P.ink[1], P.ink[2]);
    doc.text('MacroLens', margin + 30, 44);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(P.muted[0], P.muted[1], P.muted[2]);
    doc.text('Nutrition & Hydration Progress Report', margin + 30, 59);

    // Right Metadata Pill Block
    const metaW = 196;
    const metaH = 48;
    const metaX = pageWidth - margin - metaW;
    const metaY = 22;
    doc.setFillColor(P.cream[0], P.cream[1], P.cream[2]);
    doc.setDrawColor(P.stone[0], P.stone[1], P.stone[2]);
    doc.setLineWidth(0.75);
    doc.roundedRect(metaX, metaY, metaW, metaH, 6, 6, 'FD');

    const metaRows = [
      ['Period', data.range],
      ['User', data.user.name.length > 22 ? data.user.name.slice(0, 21) + '…' : data.user.name],
      ['Generated', data.generatedAt]
    ];
    metaRows.forEach(([k, v], idx) => {
      const ry = metaY + 14 + idx * 13;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(P.muted[0], P.muted[1], P.muted[2]);
      doc.text(k, metaX + 10, ry);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(P.ink[0], P.ink[1], P.ink[2]);
      doc.text(String(v), metaX + metaW - 10, ry, { align: 'right' });
    });

    // 3. Personalized Daily Targets — Borderless Warm Cream Summary Strip (2-row x 4-col grid)
    const stripY = 82;
    const stripH = 62;
    doc.setFillColor(P.cream[0], P.cream[1], P.cream[2]);
    doc.roundedRect(margin, stripY, contentW, stripH, 7, 7, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(P.muted[0], P.muted[1], P.muted[2]);
    doc.text('PERSONALIZED DAILY TARGETS', margin + 14, stripY + 14);

    const targetCells = [
      [
        { label: 'Calories', val: `${fmtNum(data.targets.tdee)} kcal`, dot: P.terracotta },
        { label: 'Protein', val: `${data.targets.protein}g`, dot: P.terracotta },
        { label: 'Carbs', val: `${data.targets.carbs}g`, dot: P.sage },
        { label: 'Fat', val: `${data.targets.fat}g`, dot: P.ochre }
      ],
      [
        { label: 'Hydration', val: `${fmtNum(data.targets.water)} ml`, dot: P.sage },
        { label: 'Fiber Goal', val: `${data.targets.fiber}g`, dot: P.sage },
        { label: 'Sugar Limit', val: `<${data.targets.sugar}g`, dot: P.ochre },
        { label: 'Sodium Limit', val: `<${fmtNum(data.targets.sodium)}mg`, dot: P.ochre }
      ]
    ];

    const colW = (contentW - 28) / 4;
    targetCells.forEach((rowCells, rIdx) => {
      const rowY = stripY + 31 + rIdx * 20;
      rowCells.forEach((cell, cIdx) => {
        const cx = margin + 14 + cIdx * colW;
        if (cIdx > 0) {
          doc.setDrawColor(P.stone[0], P.stone[1], P.stone[2]);
          doc.setLineWidth(0.6);
          doc.line(cx - 8, rowY - 8, cx - 8, rowY + 4);
        }
        doc.setFillColor(cell.dot[0], cell.dot[1], cell.dot[2]);
        doc.circle(cx + 3, rowY - 2.5, 2.2, 'F');

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(P.muted[0], P.muted[1], P.muted[2]);
        doc.text(cell.label, cx + 9, rowY);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(P.ink[0], P.ink[1], P.ink[2]);
        doc.text(cell.val, cx + colW - 16, rowY, { align: 'right' });
      });
    });

    // 4. Upgraded KPI Summary Cards (4 soft-tinted cards with top-accent strip & progress bars)
    const kpiY = 156;
    const kpiH = 74;
    const kpiGap = 11;
    const kpiW = (contentW - kpiGap * 3) / 4;

    const calPct = safePct(data.averages.calories, data.targets.tdee);
    const protPct = safePct(data.averages.protein, data.targets.protein);
    const waterPct = safePct(data.averages.water, data.targets.water);
    const daysCount = Math.max(1, data.rows.length);
    const activePct = safePct(data.activeDaysCount, daysCount);

    const kpis = [
      {
        label: 'AVG CALORIES',
        value: `${fmtNum(data.averages.calories)} kcal`,
        sub: `${calPct}% of daily target`,
        pct: calPct,
        accent: P.terracotta
      },
      {
        label: 'AVG PROTEIN',
        value: `${data.averages.protein}g`,
        sub: `${protPct}% of daily target`,
        pct: protPct,
        accent: P.terracotta
      },
      {
        label: 'AVG HYDRATION',
        value: `${fmtNum(data.averages.water)} ml`,
        sub: `${waterPct}% of daily goal`,
        pct: waterPct,
        accent: P.sage
      },
      {
        label: 'TOTAL MEALS',
        value: `${data.totalMealsLogged}`,
        sub: `${data.activeDaysCount} of ${daysCount} active days`,
        pct: activePct,
        accent: P.ochre
      }
    ];

    kpis.forEach((k, idx) => {
      const x = margin + idx * (kpiW + kpiGap);
      doc.setFillColor(P.card[0], P.card[1], P.card[2]);
      doc.setDrawColor(P.stone[0], P.stone[1], P.stone[2]);
      doc.setLineWidth(0.75);
      doc.roundedRect(x, kpiY, kpiW, kpiH, 6, 6, 'FD');

      // Thin colored top-accent pill inside card
      doc.setFillColor(k.accent[0], k.accent[1], k.accent[2]);
      doc.roundedRect(x + 12, kpiY + 9, 22, 3, 1.5, 1.5, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(P.muted[0], P.muted[1], P.muted[2]);
      doc.text(k.label, x + 12, kpiY + 23);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(P.ink[0], P.ink[1], P.ink[2]);
      doc.text(k.value, x + 12, kpiY + 42);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(P.muted[0], P.muted[1], P.muted[2]);
      doc.text(k.sub, x + 12, kpiY + 55);

      // Mini progress bar
      const barX = x + 12;
      const barY = kpiY + 62;
      const barW = kpiW - 24;
      doc.setFillColor(232, 227, 218);
      doc.roundedRect(barX, barY, barW, 4, 2, 2, 'F');

      const fillW = Math.max(0, Math.min(barW, (barW * Math.min(100, k.pct)) / 100));
      if (fillW > 0) {
        doc.setFillColor(k.accent[0], k.accent[1], k.accent[2]);
        doc.roundedRect(barX, barY, Math.max(4, fillW), 4, 2, 2, 'F');
      }
    });

    // 5. Visual Data Section (Side-by-Side: 7-Day Bar Chart + Macro Balance Breakdown)
    const vizY = 242;
    const vizH = 152;
    const vizGap = 12;
    const chartCardW = Math.round(contentW * 0.60);
    const macroCardW = contentW - chartCardW - vizGap;

    // 5A. Left Card: 7-Day Calorie & Hydration Vector Bar Chart
    doc.setFillColor(P.card[0], P.card[1], P.card[2]);
    doc.setDrawColor(P.stone[0], P.stone[1], P.stone[2]);
    doc.setLineWidth(0.75);
    doc.roundedRect(margin, vizY, chartCardW, vizH, 7, 7, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(P.ink[0], P.ink[1], P.ink[2]);
    doc.text('7-Day Calorie & Hydration Trend', margin + 14, vizY + 18);

    // Mini Legend
    const legY = vizY + 17;
    doc.setFillColor(P.terracotta[0], P.terracotta[1], P.terracotta[2]);
    doc.circle(margin + chartCardW - 108, legY - 2.5, 2.5, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(P.muted[0], P.muted[1], P.muted[2]);
    doc.text('Calories', margin + chartCardW - 103, legY);

    doc.setFillColor(P.sage[0], P.sage[1], P.sage[2]);
    doc.circle(margin + chartCardW - 62, legY - 2.5, 2.5, 'F');
    doc.text('Water', margin + chartCardW - 57, legY);

    const chartRows = data.rows.slice(-7);
    const plotX = margin + 16;
    const plotY = vizY + 34;
    const plotW = chartCardW - 32;
    const plotH = 92;
    const baseY = plotY + plotH;

    const targetKcal = Math.max(1, Number(data.targets.tdee) || 2000);
    const targetWater = Math.max(1, Number(data.targets.water) || 2500);
    const maxKcal = Math.max(targetKcal * 1.15, ...chartRows.map(r => r.calories || 0), 500);

    // Subtle horizontal gridlines
    doc.setDrawColor(P.oat[0], P.oat[1], P.oat[2]);
    doc.setLineWidth(0.5);
    [0.25, 0.5, 0.75, 1].forEach(frac => {
      const gy = baseY - plotH * frac;
      doc.line(plotX, gy, plotX + plotW, gy);
    });

    // Baseline
    doc.setDrawColor(P.stone[0], P.stone[1], P.stone[2]);
    doc.setLineWidth(0.75);
    doc.line(plotX, baseY, plotX + plotW, baseY);

    // Bars
    const slotW = plotW / Math.max(1, chartRows.length);
    chartRows.forEach((r, idx) => {
      const centerX = plotX + slotW * idx + slotW / 2;
      const calBarW = Math.min(16, slotW * 0.38);
      const watBarW = Math.min(8, slotW * 0.20);

      // Calorie bar (Terracotta)
      const calH = r.calories > 0 ? Math.max(3, (r.calories / maxKcal) * plotH) : 0;
      if (calH > 0) {
        doc.setFillColor(P.terracotta[0], P.terracotta[1], P.terracotta[2]);
        doc.roundedRect(centerX - calBarW / 2 - 3, baseY - calH, calBarW, calH, 2.5, 2.5, 'F');
      } else {
        doc.setFillColor(P.oat[0], P.oat[1], P.oat[2]);
        doc.roundedRect(centerX - calBarW / 2 - 3, baseY - 3, calBarW, 3, 1, 1, 'F');
      }

      // Hydration bar (Sage, scaled proportionally to water goal at target line height)
      const targetLineH = (targetKcal / maxKcal) * plotH;
      const watH = r.water > 0 ? Math.min(plotH, Math.max(3, (r.water / targetWater) * targetLineH)) : 0;
      if (watH > 0) {
        doc.setFillColor(P.sage[0], P.sage[1], P.sage[2]);
        doc.roundedRect(centerX + calBarW / 2 - 1, baseY - watH, watBarW, watH, 2, 2, 'F');
      }

      // Day label
      doc.setFont('helvetica', r.meals > 0 ? 'bold' : 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(
        r.meals > 0 ? P.ink[0] : P.muted[0],
        r.meals > 0 ? P.ink[1] : P.muted[1],
        r.meals > 0 ? P.ink[2] : P.muted[2]
      );
      doc.text(r.day, centerX, baseY + 13, { align: 'center' });
    });

    // Dashed Horizontal Target Line
    const targetY = baseY - (targetKcal / maxKcal) * plotH;
    doc.setDrawColor(P.muted[0], P.muted[1], P.muted[2]);
    doc.setLineWidth(0.9);
    if (typeof doc.setLineDashPattern === 'function') {
      doc.setLineDashPattern([3, 3], 0);
    }
    doc.line(plotX, targetY, plotX + plotW, targetY);
    if (typeof doc.setLineDashPattern === 'function') {
      doc.setLineDashPattern([], 0);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(P.muted[0], P.muted[1], P.muted[2]);
    doc.text(`Target ${fmtNum(targetKcal)} kcal`, plotX + plotW, targetY - 4, { align: 'right' });

    // 5B. Right Card: Macro Balance Breakdown
    const macroX = margin + chartCardW + vizGap;
    doc.setFillColor(P.card[0], P.card[1], P.card[2]);
    doc.setDrawColor(P.stone[0], P.stone[1], P.stone[2]);
    doc.setLineWidth(0.75);
    doc.roundedRect(macroX, vizY, macroCardW, vizH, 7, 7, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(P.ink[0], P.ink[1], P.ink[2]);
    doc.text('Macro Balance', macroX + 14, vizY + 18);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(P.muted[0], P.muted[1], P.muted[2]);
    doc.text('Average daily share & goal progress', macroX + 14, vizY + 30);

    // Horizontal stacked energy-split bar
    const pKcal = (data.averages.protein || 0) * 4;
    const cKcal = (data.averages.carbs || 0) * 4;
    const fKcal = (data.averages.fat || 0) * 9;
    const totalMacroKcal = pKcal + cKcal + fKcal;

    const stackX = macroX + 14;
    const stackY = vizY + 39;
    const stackW = macroCardW - 28;
    const stackH = 8;

    doc.setFillColor(P.oat[0], P.oat[1], P.oat[2]);
    doc.roundedRect(stackX, stackY, stackW, stackH, 3, 3, 'F');

    if (totalMacroKcal > 0) {
      const pW = (pKcal / totalMacroKcal) * stackW;
      const cW = (cKcal / totalMacroKcal) * stackW;
      const fW = Math.max(0, stackW - pW - cW);

      if (pW > 0) {
        doc.setFillColor(P.terracotta[0], P.terracotta[1], P.terracotta[2]);
        doc.rect(stackX, stackY, pW, stackH, 'F');
      }
      if (cW > 0) {
        doc.setFillColor(P.sage[0], P.sage[1], P.sage[2]);
        doc.rect(stackX + pW, stackY, cW, stackH, 'F');
      }
      if (fW > 0) {
        doc.setFillColor(P.ochre[0], P.ochre[1], P.ochre[2]);
        doc.rect(stackX + pW + cW, stackY, fW, stackH, 'F');
      }
    }

    // 3 Macro Target Progress Rows
    const pShare = totalMacroKcal > 0 ? Math.round((pKcal / totalMacroKcal) * 100) : 0;
    const cShare = totalMacroKcal > 0 ? Math.round((cKcal / totalMacroKcal) * 100) : 0;
    const fShare = totalMacroKcal > 0 ? Math.max(0, 100 - pShare - cShare) : 0;

    const macroRows = [
      {
        name: 'Protein',
        val: data.averages.protein,
        target: data.targets.protein,
        share: pShare,
        color: P.terracotta
      },
      {
        name: 'Carbs',
        val: data.averages.carbs,
        target: data.targets.carbs,
        share: cShare,
        color: P.sage
      },
      {
        name: 'Fat',
        val: data.averages.fat,
        target: data.targets.fat,
        share: fShare,
        color: P.ochre
      }
    ];

    macroRows.forEach((m, idx) => {
      const my = vizY + 64 + idx * 28;
      const pct = safePct(m.val, m.target);

      doc.setFillColor(m.color[0], m.color[1], m.color[2]);
      doc.circle(stackX + 3, my - 2.5, 2.5, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(P.ink[0], P.ink[1], P.ink[2]);
      doc.text(`${m.name} (${m.share}%)`, stackX + 10, my);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(P.muted[0], P.muted[1], P.muted[2]);
      doc.text(`${m.val}g / ${m.target}g`, stackX + stackW, my, { align: 'right' });

      // Mini bar
      doc.setFillColor(232, 227, 218);
      doc.roundedRect(stackX, my + 5, stackW, 4.5, 2, 2, 'F');
      const fw = Math.min(stackW, (stackW * Math.min(100, pct)) / 100);
      if (fw > 0) {
        doc.setFillColor(m.color[0], m.color[1], m.color[2]);
        doc.roundedRect(stackX, my + 5, Math.max(4, fw), 4.5, 2, 2, 'F');
      }
    });

    // 6. Refined Daily Breakdown Table
    const tableTitleY = 414;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(P.ink[0], P.ink[1], P.ink[2]);
    doc.text('Daily Nutrition Breakdown', margin, tableTitleY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(P.muted[0], P.muted[1], P.muted[2]);
    doc.text('Days with no logged meals are dimmed for readability', pageWidth - margin, tableTitleY, { align: 'right' });

    const tableHeaders = [
      ['Date', 'Day', 'Calories', 'Protein', 'Carbs', 'Fat', 'Fiber', 'Sugar', 'Sodium', 'Water', 'Meals']
    ];

    const tableRows = data.rows.map(r => [
      r.date, r.day, fmtNum(r.calories), `${r.protein}g`, `${r.carbs}g`,
      `${r.fat}g`, `${r.fiber}g`, `${r.sugar}g`, `${fmtNum(r.sodium)}mg`, `${fmtNum(r.water)}ml`, String(r.meals)
    ]);

    tableRows.push([
      'DAILY AVG', '—', fmtNum(data.averages.calories), `${data.averages.protein}g`,
      `${data.averages.carbs}g`, `${data.averages.fat}g`, `${data.averages.fiber}g`,
      `${data.averages.sugar}g`, `${fmtNum(data.averages.sodium)}mg`, `${fmtNum(data.averages.water)}ml`, '—'
    ]);

    if (typeof doc.autoTable === 'function') {
      doc.autoTable({
        startY: tableTitleY + 9,
        margin: { left: margin, right: margin, bottom: 48 },
        head: tableHeaders,
        body: tableRows,
        theme: 'plain',
        styles: {
          font: 'helvetica',
          fontSize: 7.5,
          cellPadding: { top: 6.5, right: 6, bottom: 6.5, left: 6 },
          lineColor: P.stone,
          lineWidth: { bottom: 0.5 }
        },
        headStyles: {
          fillColor: P.sandHead,
          textColor: P.ink,
          fontStyle: 'bold',
          fontSize: 7.5,
          halign: 'right',
          lineColor: P.stone,
          lineWidth: { top: 0.75, bottom: 1 }
        },
        bodyStyles: {
          textColor: P.ink,
          halign: 'right'
        },
        alternateRowStyles: {
          fillColor: P.card
        },
        columnStyles: {
          0: { halign: 'left', fontStyle: 'bold', cellWidth: 64 },
          1: { halign: 'left', cellWidth: 34 }
        },
        didParseCell: function(cellData) {
          if (cellData.section === 'head' && (cellData.column.index === 0 || cellData.column.index === 1)) {
            cellData.cell.styles.halign = 'left';
          }
          if (cellData.section === 'body') {
            const isAvgRow = cellData.row.index === tableRows.length - 1;
            if (isAvgRow) {
              cellData.cell.styles.fontStyle = 'bold';
              cellData.cell.styles.fillColor = P.avgTint;
              cellData.cell.styles.textColor = P.ink;
              cellData.cell.styles.lineColor = P.terracotta;
              cellData.cell.styles.lineWidth = { top: 1.1, bottom: 0.75 };
            } else {
              const srcRow = data.rows[cellData.row.index];
              if (srcRow && srcRow.meals === 0 && srcRow.water === 0) {
                cellData.cell.styles.textColor = P.dimRow;
                if (cellData.column.index === 0) cellData.cell.styles.fontStyle = 'normal';
              }
            }
          }
        }
      });
    }

    // 7. Balanced Page Footer on Every Page (with accurate "Page X of Y")
    const totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      doc.setDrawColor(P.stone[0], P.stone[1], P.stone[2]);
      doc.setLineWidth(0.75);
      doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(P.muted[0], P.muted[1], P.muted[2]);
      doc.text(
        'Generated by MacroLens  •  Track meals, macros, and water without the daily friction',
        margin,
        pageHeight - 22
      );
      doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 22, { align: 'right' });
    }

    return doc;
  },

  async exportPDF(days = 7) {
    const data = this.getReportData(days);

    let jsPDFClass = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;

    if (!jsPDFClass) {
      try {
        await this._loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
        await this._loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js');
        jsPDFClass = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
      } catch (e) {
        console.warn('Could not load jsPDF from CDN, using fallback', e);
      }
    }

    if (!jsPDFClass) {
      this._exportPDFFallback(data);
      return;
    }

    try {
      const doc = this._buildPDFDocument(jsPDFClass, data);
      const fileName = `MacroLens_Report_${Utils.todayStr()}_${days}D.pdf`;
      doc.save(fileName);
      Utils.showToast(`PDF downloaded (${fileName})`, 'success', 3500);
    } catch (err) {
      console.error('PDF generation error:', err);
      this._exportPDFFallback(data);
    }
  },

  _loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) return resolve();
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.body.appendChild(s);
    });
  },

  _exportPDFFallback(data) {
    const printContainer = document.createElement('div');
    printContainer.id = 'macrolens-print-report';

    const header = document.createElement('div');
    header.style.cssText = 'border-bottom: 2px solid #C85A32; padding-bottom: 12px; margin-bottom: 16px;';
    const title = document.createElement('h1');
    title.style.cssText = 'color:#1F1D1A; margin:0;';
    title.textContent = 'MacroLens';
    const sub = document.createElement('p');
    sub.style.cssText = 'margin:4px 0; color:#6B655E;';
    sub.textContent = 'Nutrition & Hydration Progress Report';
    const meta = document.createElement('p');
    meta.style.cssText = 'margin:4px 0; font-size:12px; color:#6B655E;';
    meta.textContent = `User: ${data.user.name} | Period: ${data.range} | Generated: ${data.generatedAt}`;

    header.appendChild(title);
    header.appendChild(sub);
    header.appendChild(meta);
    printContainer.appendChild(header);

    const table = document.createElement('table');
    table.style.cssText = 'width:100%; border-collapse:collapse; font-size:12px;';

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    headRow.style.cssText = 'background:#EFEAE2; color:#1F1D1A;';
    ['Date', 'Day', 'Calories', 'Protein', 'Carbs', 'Fat', 'Fiber', 'Sugar', 'Sodium', 'Water', 'Meals'].forEach(col => {
      const th = document.createElement('th');
      th.style.cssText = 'padding:6px; border:1px solid #E5E0D8;';
      th.textContent = col;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    data.rows.forEach(r => {
      const tr = document.createElement('tr');
      const cells = [r.date, r.day, String(r.calories), `${r.protein}g`, `${r.carbs}g`, `${r.fat}g`, `${r.fiber}g`, `${r.sugar}g`, `${r.sodium}mg`, `${r.water}ml`, String(r.meals)];
      cells.forEach((val, idx) => {
        const td = document.createElement('td');
        td.style.cssText = idx >= 2 ? 'padding:6px; border:1px solid #E5E0D8; text-align:right;' : 'padding:6px; border:1px solid #E5E0D8;';
        td.textContent = val;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    printContainer.appendChild(table);

    document.body.appendChild(printContainer);
    window.print();
    setTimeout(() => {
      if (document.getElementById('macrolens-print-report')) {
        document.body.removeChild(printContainer);
      }
    }, 1500);
  }
};
