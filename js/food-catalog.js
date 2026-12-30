/* ==========================================================================
   MacroLens — Curated Food Catalog (Bangladeshi, South Asian & Everyday)
   + Live Open Food Facts v2 Search Helper
   ========================================================================== */

window.FoodCatalog = (() => {
  const ITEMS = [
    // Bangladeshi & South Asian Staples (Format: English Name (Bangla Name))
    { name: 'Steamed White Rice (Bhat)', aliases: ['bhat', 'rice', 'sada bhat', 'cooked rice'], tag: 'South Asian', serving: '150g (1 cup)', weight_grams: 150, calories: 195, protein: 4.0, carbs: 42.5, fat: 0.4, fiber: 0.6, sugar: 0.1, sodium: 2 },
    { name: 'Red Lentil Soup (Masoor Dal)', aliases: ['dal', 'daal', 'lentil', 'moshur dal', 'masoor dal', 'patla dal'], tag: 'South Asian', serving: '150g (1 bowl)', weight_grams: 150, calories: 135, protein: 8.5, carbs: 20.0, fat: 2.2, fiber: 4.8, sugar: 1.5, sodium: 320 },
    { name: 'Whole Wheat Flatbread (Ruti)', aliases: ['roti', 'ruti', 'chapati', 'atta ruti'], tag: 'South Asian', serving: '40g (1 medium)', weight_grams: 40, calories: 118, protein: 3.6, carbs: 23.0, fat: 1.2, fiber: 3.2, sugar: 0.4, sodium: 95 },
    { name: 'Pan-Fried Flatbread (Paratha)', aliases: ['paratha', 'porota', 'teler porota', 'plain paratha'], tag: 'South Asian', serving: '80g (1 piece)', weight_grams: 80, calories: 258, protein: 5.5, carbs: 36.0, fat: 10.2, fiber: 2.8, sugar: 1.0, sodium: 240 },
    { name: 'Mutton Biryani (Kacchi Biryani)', aliases: ['kacchi', 'biryani', 'biriyani', 'mutton biryani'], tag: 'South Asian', serving: '350g (1 plate)', weight_grams: 350, calories: 640, protein: 28.0, carbs: 66.0, fat: 29.0, fiber: 3.0, sugar: 3.5, sodium: 920 },
    { name: 'Chicken Biryani (Morog Polao)', aliases: ['chicken biryani', 'morog polao', 'polao'], tag: 'South Asian', serving: '350g (1 plate)', weight_grams: 350, calories: 565, protein: 30.0, carbs: 64.0, fat: 20.5, fiber: 2.8, sugar: 3.0, sodium: 860 },
    { name: 'Spiced Beef Rice (Beef Tehari)', aliases: ['tehari', 'beef tehari', 'khichuri'], tag: 'South Asian', serving: '320g (1 plate)', weight_grams: 320, calories: 580, protein: 26.0, carbs: 60.0, fat: 26.0, fiber: 2.5, sugar: 2.0, sodium: 840 },
    { name: 'Spiced Lentil Rice (Bhuna Khichuri)', aliases: ['khichuri', 'bhuna khichuri', 'letka khichuri'], tag: 'South Asian', serving: '280g (1 bowl)', weight_grams: 280, calories: 445, protein: 12.5, carbs: 62.0, fat: 16.0, fiber: 5.2, sugar: 2.0, sodium: 610 },
    { name: 'Mashed Potato (Aloo Bhorta)', aliases: ['bhorta', 'alu bhorta', 'aloo bhorta', 'potato'], tag: 'South Asian', serving: '100g', weight_grams: 100, calories: 138, protein: 2.4, carbs: 21.0, fat: 5.0, fiber: 2.2, sugar: 1.2, sodium: 280 },
    { name: 'Eggplant Mash (Begun Bhorta)', aliases: ['begun bhorta', 'bhorta', 'eggplant', 'baingan'], tag: 'South Asian', serving: '100g', weight_grams: 100, calories: 112, protein: 1.8, carbs: 9.5, fat: 7.5, fiber: 3.4, sugar: 3.5, sodium: 260 },
    { name: 'Hilsa in Mustard (Shorshe Ilish)', aliases: ['ilish', 'hilsa', 'shorshe ilish', 'fish'], tag: 'South Asian', serving: '150g (1 piece + gravy)', weight_grams: 150, calories: 365, protein: 24.0, carbs: 3.5, fat: 28.0, fiber: 0.8, sugar: 0.6, sodium: 440 },
    { name: 'Rui Fish Curry (Rui Macher Jhol)', aliases: ['rui', 'rohu', 'fish curry', 'mach', 'macher jhol'], tag: 'South Asian', serving: '160g (1 piece + gravy)', weight_grams: 160, calories: 225, protein: 22.0, carbs: 5.5, fat: 12.5, fiber: 1.0, sugar: 1.2, sodium: 480 },
    { name: 'Chicken Curry (Murgir Mangsho)', aliases: ['chicken bhuna', 'chicken curry', 'murgi', 'mangsho'], tag: 'South Asian', serving: '180g (1 bowl)', weight_grams: 180, calories: 315, protein: 28.0, carbs: 7.5, fat: 19.0, fiber: 1.6, sugar: 2.5, sodium: 620 },
    { name: 'Beef Curry (Gorur Mangsho)', aliases: ['beef bhuna', 'beef curry', 'goru', 'kala bhuna'], tag: 'South Asian', serving: '160g (1 bowl)', weight_grams: 160, calories: 385, protein: 27.0, carbs: 6.0, fat: 28.0, fiber: 1.2, sugar: 1.8, sodium: 660 },
    { name: 'Egg Curry (Dim Bhuna)', aliases: ['dim', 'dim bhuna', 'egg curry'], tag: 'South Asian', serving: '140g (1 egg + gravy)', weight_grams: 140, calories: 215, protein: 10.5, carbs: 6.5, fat: 16.5, fiber: 1.2, sugar: 2.2, sodium: 430 },
    { name: 'Prawn Coconut Curry (Chingri Malai Curry)', aliases: ['chingri', 'prawn', 'shrimp', 'malai curry'], tag: 'South Asian', serving: '160g', weight_grams: 160, calories: 275, protein: 21.0, carbs: 7.0, fat: 18.0, fiber: 1.0, sugar: 3.0, sodium: 540 },
    { name: 'Crispy Hollow Puri (Fuchka)', aliases: ['fuchka', 'phuchka', 'panipuri', 'golgappa'], tag: 'South Asian', serving: '180g (6 pcs with tok)', weight_grams: 180, calories: 285, protein: 7.5, carbs: 44.0, fat: 9.0, fiber: 5.5, sugar: 4.0, sodium: 580 },
    { name: 'Spiced Chickpea Bowl (Chotpoti)', aliases: ['chotpoti', 'chatpati', 'chickpea'], tag: 'South Asian', serving: '220g (1 plate)', weight_grams: 220, calories: 310, protein: 12.5, carbs: 46.0, fat: 8.5, fiber: 9.0, sugar: 4.5, sodium: 640 },
    { name: 'Spiced Potato Pastry (Singara)', aliases: ['singara', 'shingara', 'samosa'], tag: 'South Asian', serving: '75g (1 pc)', weight_grams: 75, calories: 215, protein: 4.2, carbs: 26.0, fat: 10.5, fiber: 2.2, sugar: 1.2, sodium: 340 },
    { name: 'Spiced Crispy Snack Mix (Ruchi BBQ Chanachur)', aliases: ['chanachur', 'ruchi', 'bombay mix', 'bhujia'], tag: 'South Asian', serving: '50g', weight_grams: 50, calories: 263, protein: 4.0, carbs: 21.0, fat: 19.0, fiber: 2.5, sugar: 2.0, sodium: 360 },
    { name: 'Puffed Rice (Muri)', aliases: ['muri', 'puffed rice', 'jhalmuri'], tag: 'South Asian', serving: '40g (2 cups)', weight_grams: 40, calories: 156, protein: 3.0, carbs: 34.5, fat: 0.4, fiber: 0.8, sugar: 0.2, sodium: 8 },
    { name: 'Spiced Puffed Rice (Jhalmuri)', aliases: ['jhalmuri', 'muri', 'snack'], tag: 'South Asian', serving: '100g (1 paper cone)', weight_grams: 100, calories: 245, protein: 5.5, carbs: 38.0, fat: 8.0, fiber: 3.2, sugar: 2.0, sodium: 420 },
    { name: 'Sweet Yogurt (Mishti Doi)', aliases: ['mishti doi', 'doi', 'sweet yogurt', 'curd'], tag: 'South Asian', serving: '100g', weight_grams: 100, calories: 155, protein: 4.5, carbs: 22.0, fat: 5.5, fiber: 0, sugar: 19.0, sodium: 55 },
    { name: 'Sweet Cottage Cheese Ball (Roshogolla)', aliases: ['roshogolla', 'rasgulla', 'mishti', 'sweet'], tag: 'South Asian', serving: '55g (1 pc)', weight_grams: 55, calories: 125, protein: 2.8, carbs: 25.0, fat: 1.6, fiber: 0, sugar: 22.0, sodium: 20 },
    { name: 'Spiced Grilled Chicken (Tandoori Chicken)', aliases: ['tandoori', 'grill chicken', 'grilled chicken', 'tikka'], tag: 'South Asian', serving: '180g (1 quarter)', weight_grams: 180, calories: 290, protein: 36.0, carbs: 4.5, fat: 14.0, fiber: 0.8, sugar: 1.5, sodium: 620 },
    { name: 'Oven-Baked Flatbread (Naan)', aliases: ['naan', 'butter naan', 'nan ruti', 'plain naan'], tag: 'South Asian', serving: '95g (1 piece)', weight_grams: 95, calories: 275, protein: 8.2, carbs: 48.0, fat: 5.2, fiber: 2.0, sugar: 3.0, sodium: 420 },
    { name: 'Chickpea Curry (Chana Masala)', aliases: ['chana', 'chola', 'chana masala', 'boot'], tag: 'South Asian', serving: '180g (1 bowl)', weight_grams: 180, calories: 245, protein: 11.0, carbs: 34.0, fat: 7.5, fiber: 8.5, sugar: 4.0, sodium: 490 },
    { name: 'Cottage Cheese Curry (Paneer Butter Masala)', aliases: ['paneer', 'ponir', 'paneer masala'], tag: 'South Asian', serving: '180g (1 bowl)', weight_grams: 180, calories: 360, protein: 14.5, carbs: 14.0, fat: 28.0, fiber: 2.2, sugar: 6.5, sodium: 580 },
    { name: 'Crispy Rice Crepe (Masala Dosa)', aliases: ['dosa', 'masala dosa'], tag: 'South Asian', serving: '180g (1 dosa)', weight_grams: 180, calories: 320, protein: 7.0, carbs: 48.0, fat: 11.0, fiber: 4.0, sugar: 2.0, sodium: 460 },
    { name: 'Milk Tea (Dudh Cha)', aliases: ['cha', 'chai', 'dudh cha', 'milk tea'], tag: 'South Asian', serving: '150ml (1 cup)', weight_grams: 150, calories: 85, protein: 2.2, carbs: 13.0, fat: 2.6, fiber: 0, sugar: 11.0, sodium: 32 },

    // Everyday International Staples
    { name: 'Banana (Medium)', aliases: ['banana', 'kola', 'sagor kola'], tag: 'Everyday', serving: '118g (1 medium)', weight_grams: 118, calories: 105, protein: 1.3, carbs: 27.0, fat: 0.4, fiber: 3.1, sugar: 14.4, sodium: 1 },
    { name: 'Apple (Medium)', aliases: ['apple', 'apel'], tag: 'Everyday', serving: '182g (1 medium)', weight_grams: 182, calories: 95, protein: 0.5, carbs: 25.0, fat: 0.3, fiber: 4.4, sugar: 19.0, sodium: 2 },
    { name: 'Boiled Egg (Large)', aliases: ['egg', 'boiled egg', 'dim', 'siddho dim'], tag: 'Everyday', serving: '50g (1 large)', weight_grams: 50, calories: 78, protein: 6.3, carbs: 0.6, fat: 5.3, fiber: 0, sugar: 0.6, sodium: 62 },
    { name: '2-Egg Omelette', aliases: ['omelette', 'omlet', 'dim bhaji', 'fried egg'], tag: 'Everyday', serving: '120g (2 eggs)', weight_grams: 120, calories: 210, protein: 13.0, carbs: 1.5, fat: 16.5, fiber: 0.2, sugar: 0.8, sodium: 260 },
    { name: 'Grilled Chicken Breast', aliases: ['chicken breast', 'grilled chicken', 'lean chicken'], tag: 'Everyday', serving: '150g', weight_grams: 150, calories: 248, protein: 46.5, carbs: 0, fat: 5.4, fiber: 0, sugar: 0, sodium: 110 },
    { name: 'Rolled Oats (Dry)', aliases: ['oats', 'oatmeal', 'quaker'], tag: 'Everyday', serving: '50g (1/2 cup)', weight_grams: 50, calories: 190, protein: 6.8, carbs: 33.5, fat: 3.4, fiber: 5.0, sugar: 0.5, sodium: 2 },
    { name: 'Greek Yogurt (Plain)', aliases: ['greek yogurt', 'yogurt', 'tok doi'], tag: 'Everyday', serving: '170g (1 cup)', weight_grams: 170, calories: 110, protein: 17.0, carbs: 6.0, fat: 1.5, fiber: 0, sugar: 5.5, sodium: 60 },
    { name: 'Peanut Butter', aliases: ['peanut butter', 'pb', 'badam'], tag: 'Everyday', serving: '32g (2 tbsp)', weight_grams: 32, calories: 190, protein: 8.0, carbs: 6.0, fat: 16.0, fiber: 2.0, sugar: 3.0, sodium: 140 },
    { name: 'Whole Wheat Bread (2 slices)', aliases: ['bread', 'toast', 'pauruti', 'brown bread'], tag: 'Everyday', serving: '60g (2 slices)', weight_grams: 60, calories: 156, protein: 7.2, carbs: 26.0, fat: 2.4, fiber: 4.0, sugar: 3.2, sodium: 280 },
    { name: 'Whole Milk (1 glass)', aliases: ['milk', 'dudh'], tag: 'Everyday', serving: '250ml', weight_grams: 250, calories: 152, protein: 8.0, carbs: 12.0, fat: 8.0, fiber: 0, sugar: 12.0, sodium: 105 },
    { name: 'Roasted Almonds', aliases: ['almonds', 'kath badam', 'nuts'], tag: 'Everyday', serving: '28g (handful)', weight_grams: 28, calories: 164, protein: 6.0, carbs: 6.1, fat: 14.2, fiber: 3.5, sugar: 1.2, sodium: 1 },
    { name: 'Whey Protein (1 scoop)', aliases: ['whey', 'protein shake', 'protein powder'], tag: 'Everyday', serving: '32g (1 scoop)', weight_grams: 32, calories: 120, protein: 24.0, carbs: 3.0, fat: 1.5, fiber: 0.5, sugar: 1.5, sodium: 130 },
    { name: 'Baked Salmon Fillet', aliases: ['salmon', 'fish'], tag: 'Everyday', serving: '150g', weight_grams: 150, calories: 312, protein: 33.0, carbs: 0, fat: 19.0, fiber: 0, sugar: 0, sodium: 90 },
    { name: 'Sweet Potato (Boiled)', aliases: ['sweet potato', 'mishti alu'], tag: 'Everyday', serving: '150g', weight_grams: 150, calories: 129, protein: 2.4, carbs: 30.0, fat: 0.2, fiber: 4.5, sugar: 6.3, sodium: 54 },
    { name: 'Avocado (Half)', aliases: ['avocado'], tag: 'Everyday', serving: '75g (1/2 fruit)', weight_grams: 75, calories: 120, protein: 1.5, carbs: 6.4, fat: 11.0, fiber: 5.0, sugar: 0.5, sodium: 5 }
  ];

  function searchLocal(query, limit = 12) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return ITEMS.slice(0, limit);
    const terms = q.split(/\s+/).filter(Boolean);
    const scored = [];
    for (const item of ITEMS) {
      const hay = `${item.name} ${item.aliases.join(' ')} ${item.tag}`.toLowerCase();
      let score = 0;
      if (item.name.toLowerCase().startsWith(q)) score += 100;
      else if (item.name.toLowerCase().includes(q)) score += 60;
      else if (item.aliases.some(a => a.includes(q))) score += 50;
      else if (terms.every(t => hay.includes(t))) score += 30;
      if (score > 0) scored.push({ item, score });
    }
    return scored.sort((a, b) => b.score - a.score).slice(0, limit).map(s => s.item);
  }

  async function searchOpenFoodFacts(query, limit = 8) {
    const q = String(query || '').trim();
    if (q.length < 2) return [];
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=${limit}&fields=product_name,product_name_en,generic_name,brands,serving_size,serving_quantity,serving_quantity_unit,nutriments`;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
      if (!res.ok) return [];
      const data = await res.json();
      const products = Array.isArray(data?.products) ? data.products : [];
      const out = [];
      for (const p of products) {
        if (!p || (!p.product_name && !p.product_name_en && !p.generic_name)) continue;
        const parsed = window.Nutrition ? window.Nutrition.computeBarcodeNutrition(p) : null;
        if (parsed && parsed.food && (parsed.food.calories > 0 || parsed.food.protein > 0 || parsed.food.carbs > 0)) {
          out.push({
            name: parsed.food.name,
            tag: 'Open Food Facts',
            serving: parsed.food.serving,
            weight_grams: parsed.food.weight_grams || 100,
            calories: parsed.food.calories,
            protein: parsed.food.protein,
            carbs: parsed.food.carbs,
            fat: parsed.food.fat,
            fiber: parsed.food.fiber || 0,
            sugar: parsed.food.sugar || 0,
            sodium: parsed.food.sodium || 0
          });
        }
      }
      return out;
    } catch {
      return [];
    }
  }

  function toParsedItem(entry) {
    return {
      food: {
        name: entry.name,
        aliases: [],
        category: entry.tag === 'Open Food Facts' ? 'packaged' : 'catalog',
        calories: Math.round(entry.calories || 0),
        protein: Number(entry.protein || 0),
        carbs: Number(entry.carbs || 0),
        fat: Number(entry.fat || 0),
        fiber: Number(entry.fiber || 0),
        sugar: Number(entry.sugar || 0),
        sodium: Math.round(entry.sodium || 0),
        serving: entry.serving || `${entry.weight_grams || 100}g`,
        weight_grams: entry.weight_grams || 100,
        unit: 'serving'
      },
      ingredients: [],
      quantity: 1,
      totalCalories: Math.round(entry.calories || 0),
      totalProtein: Number(entry.protein || 0),
      totalCarbs: Number(entry.carbs || 0),
      totalFat: Number(entry.fat || 0),
      totalFiber: Number(entry.fiber || 0),
      totalSugar: Number(entry.sugar || 0),
      totalSodium: Math.round(entry.sodium || 0)
    };
  }

  return {
    ITEMS,
    searchLocal,
    searchOpenFoodFacts,
    toParsedItem
  };
})();
