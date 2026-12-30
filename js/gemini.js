window.Gemini = {
  async _fetch(body) {
    const res = await fetch('/api/gemini', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    return res;
  },

  _normalize(item) {
    const qty = item.quantity || 1;
    return {
      food: {
        name: item.name || 'Unknown Food',
        aliases: [],
        category: 'ai-detected',
        calories: Math.round((item.calories || 0) / qty),
        protein: parseFloat(((item.protein || 0) / qty).toFixed(1)),
        carbs: parseFloat(((item.carbs || 0) / qty).toFixed(1)),
        fat: parseFloat(((item.fat || 0) / qty).toFixed(1)),
        fiber: parseFloat(((item.fiber || item.fiber_g || 0) / qty).toFixed(1)),
        sugar: parseFloat(((item.sugar || item.sugar_g || 0) / qty).toFixed(1)),
        sodium: Math.round((item.sodium || item.sodium_mg || 0) / qty),
        serving: item.serving || (item.weight_grams ? `${item.weight_grams}g` : '1 serving'),
        weight_grams: item.weight_grams || null,
        unit: 'serving'
      },
      ingredients: Array.isArray(item.ingredients)
        ? item.ingredients.map(ing => ({
            name: ing.name || 'Unknown',
            quantity: ing.quantity || 1,
            calories: Math.round(ing.calories || 0),
            protein: parseFloat((ing.protein || 0).toFixed(1)),
            carbs: parseFloat((ing.carbs || 0).toFixed(1)),
            fat: parseFloat((ing.fat || 0).toFixed(1)),
            fiber: parseFloat((ing.fiber || ing.fiber_g || 0).toFixed(1)),
            sugar: parseFloat((ing.sugar || ing.sugar_g || 0).toFixed(1)),
            sodium: Math.round(ing.sodium || ing.sodium_mg || 0),
            serving: ing.serving || (ing.weight_grams ? `${ing.weight_grams}g` : '1 serving'),
            weight_grams: ing.weight_grams || null
          }))
        : [],
      quantity: qty,
      totalCalories: Math.round(item.calories || 0),
      totalProtein: parseFloat((item.protein || 0).toFixed(1)),
      totalCarbs: parseFloat((item.carbs || 0).toFixed(1)),
      totalFat: parseFloat((item.fat || 0).toFixed(1)),
      totalFiber: parseFloat(((item.fiber || item.fiber_g || 0)).toFixed(1)),
      totalSugar: parseFloat(((item.sugar || item.sugar_g || 0)).toFixed(1)),
      totalSodium: Math.round(item.sodium || item.sodium_mg || 0)
    };
  },

  _parseJSON(text) {
    if (!text) return null;
    const trimmed = text.trim();
    const cleaned = trimmed.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();
    try {
      return JSON.parse(cleaned);
    } catch (e) {
      const braceMatch = trimmed.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
      if (braceMatch) {
        try {
          return JSON.parse(braceMatch[0]);
        } catch (e2) {
          console.error('Failed to parse extracted JSON brace match:', braceMatch[0], e2);
        }
      }
      console.error('JSON parsing failed for text:', text, e);
      throw e;
    }
  },

  _handleHttpError(status) {
    if (status === 401) Utils.showToast('Please sign in again to use AI features.', 'warning', 4000);
    else if (status === 413) Utils.showToast('Image payload too large: try a smaller photo.', 'warning', 4000);
    else if (status === 429) Utils.showToast('Rate limit reached. Please wait a moment and try again.', 'error', 5000);
  },

  async analyzeText(mealDescription) {
    const prompt = `You are a certified nutrition expert. Analyze the meal description below and calculate accurate nutritional values from your knowledge.

Meal: "${mealDescription}"

Return ONLY a valid JSON array. No markdown, no explanation, no code fences. Each element:
[
  {
    "name": "Food item name",
    "quantity": 1,
    "calories": 150,
    "protein": 10.0,
    "carbs": 20.0,
    "fat": 5.0,
    "fiber": 3.0,
    "sugar": 2.0,
    "sodium": 220,
    "weight_grams": 200,
    "serving": "200g"
  }
]

Rules:
- calories/protein/carbs/fat/fiber/sugar/sodium are the TOTAL for the stated quantity.
- fiber (g), sugar (g), sodium (mg).
- Parse quantity from the text (e.g. "3 eggs" -> quantity: 3).
- ALWAYS include "weight_grams": the total weight in grams for the item.
- "serving" should be the weight (e.g. "200g", "150g"), NOT "1 serving".
- Use USDA-based nutritional values and accurate Bangladeshi / South Asian culinary portions (e.g. 1 cup cooked white rice/bhat = 150g ~195 kcal, 1 medium atta roti = 40g ~118 kcal, 1 paratha = 80g ~258 kcal, 1 bowl masoor dal = 150g ~135 kcal, 1 plate kacchi/chicken biryani = 350g ~565-640 kcal, 100g aloo bhorta ~138 kcal, 1 piece rui/ilish fish curry ~150-160g, 6 pcs fuchka ~285 kcal, 50g chanachur ~263 kcal; account for typical mustard/soybean oil or ghee used in bhuna and curries).
- Calories/sodium must be whole numbers. Macros/fiber/sugar can have 1 decimal place.`;

    try {
      const res = await this._fetch({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 2048, responseMimeType: 'application/json' }
      });

      if (!res.ok) {
        console.error('Gemini text error:', res.status, await res.text());
        this._handleHttpError(res.status);
        return null;
      }

      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) return null;

      let items = this._parseJSON(text);
      if (items && !Array.isArray(items)) {
        if (Array.isArray(items.items)) items = items.items;
        else if (Array.isArray(items.food)) items = items.food;
        else if (Array.isArray(items.data)) items = items.data;
        else if (items.name || items.error) items = [items];
      }
      if (!Array.isArray(items) || items.length === 0) return null;
      return items.map(i => this._normalize(i));
    } catch (err) {
      console.error('Gemini text analysis failed:', err);
      return null;
    }
  },

  async analyzeImage(fileOrCompressed, description) {
    try {
      let base64, mimeType;
      if (fileOrCompressed && fileOrCompressed.base64) {
        base64 = fileOrCompressed.base64;
        mimeType = fileOrCompressed.mimeType || 'image/jpeg';
      } else {
        const compressed = await Utils.compressImage(fileOrCompressed, 1024, 0.8);
        base64 = compressed.base64;
        mimeType = compressed.mimeType;
      }

      const descPart = description && description.trim()
        ? `\n\nUSER DESCRIPTION (ingredients the camera can't see): "${description.trim()}"
IMPORTANT: Factor these described ingredients into your analysis. They ARE part of this meal.`
        : '';

      const prompt = `You are a certified nutrition expert with computer vision. Analyze this food image.${descPart}

IMPORTANT RULES:
1. Calculate ALL nutritional values yourself using USDA-standard reference data. Always provide your best expert estimate.
2. Even if the image is blurry, dark, or unclear, try your BEST to identify the food. Use visual cues like color, shape, texture, plate type, and context.
3. If a USER DESCRIPTION is provided above, use it as strong guidance. The description tells you what the food IS: trust it even if the image is ambiguous. Combine visual analysis with the description.
4. ONLY return the error response if there is genuinely NO food at all in the image (e.g. a photo of a car, a blank wall, etc.).
5. FOR PACKAGED/BRANDED PRODUCTS: Read the brand name, product name, and volume/weight from the packaging. Use standard published nutritional data for that specific product and size. Do NOT guess: use real data.
6. CRITICAL SANITY CHECK - Use these reference calorie densities to verify your estimates:
   - Water/zero-cal drinks: 0 kcal
   - Sodas/colas/juice drinks: 40-50 kcal per 100ml (so 300ml = 120-150 kcal)
   - Fruits & vegetables: 20-60 kcal per 100g
   - Rice, bread, grains: 100-150 kcal per 100g (cooked)
   - Chicken, fish, lean meat: 150-200 kcal per 100g
   - Red meat: 200-280 kcal per 100g
   - Cheese: 300-400 kcal per 100g
   - Nuts: 550-650 kcal per 100g
   - Oils, butter, ghee: 800-900 kcal per 100g
   - Bangladeshi / South Asian dishes: cooked bhat/rice 130 kcal/100g, masoor dal 90 kcal/100g, atta roti ~118 kcal/piece (40g), paratha ~258 kcal/piece (80g), bhuna/curry gravies include cooking oil (~150-240 kcal/100g), kacchi/biryani/tehari ~165-185 kcal/100g, chanachur/fried snacks ~500-540 kcal/100g
   If your calculated calories are drastically outside these ranges, RECHECK your estimate.

If there is absolutely NO food and NO description, return:
[{"error": "No food detected in this image. Please try a food photo."}]

Otherwise return a JSON array:
[
  {
    "name": "Dish name (e.g. Chicken Biryani)",
    "quantity": 1,
    "calories": 650,
    "protein": 35.0,
    "carbs": 70.0,
    "fat": 22.0,
    "fiber": 6.0,
    "sugar": 4.0,
    "sodium": 850,
    "weight_grams": 400,
    "serving": "400g",
    "ingredients": [
      {
        "name": "Basmati Rice",
        "quantity": 1,
        "calories": 260,
        "protein": 5.0,
        "carbs": 55.0,
        "fat": 1.0,
        "fiber": 1.5,
        "sugar": 0.2,
        "sodium": 5,
        "weight_grams": 200,
        "serving": "200g"
      }
    ]
  }
]

Rules:
- ALWAYS include "weight_grams": estimated weight in grams for EVERY item and ingredient.
- Include fiber (g), sugar (g), sodium (mg).
- "serving" MUST be the weight (e.g. "400g", "150g"), NEVER "1 serving" or "1 plate".
- Identify the main DISH name: not individual ingredients as top-level items.
- Provide ingredient breakdown for complex dishes. Simple foods (apple) can have empty [].
- Estimate portion size visually. Typical plate is ~400-600g.
- Calories/sodium whole number, macros/fiber/sugar 1 decimal.
- Return ONLY the JSON array. No markdown.`;

      const res = await this._fetch({
        contents: [{
          parts: [
            { text: prompt },
            { inlineData: { mimeType, data: base64 } }
          ]
        }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 4096, responseMimeType: 'application/json' }
      });

      if (!res.ok) {
        console.error('Gemini Vision error:', res.status, await res.text());
        this._handleHttpError(res.status);
        return null;
      }

      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) return null;

      let items = this._parseJSON(text);
      if (items && !Array.isArray(items)) {
        if (Array.isArray(items.items)) items = items.items;
        else if (Array.isArray(items.food)) items = items.food;
        else if (Array.isArray(items.data)) items = items.data;
        else if (items.name || items.error) items = [items];
      }
      if (!Array.isArray(items) || items.length === 0) return null;
      if (items[0]?.error) return items;

      return items.map(i => this._normalize(i));
    } catch (err) {
      console.error('Gemini image analysis failed:', err);
      return null;
    }
  },

  async analyzeNutritionLabel(fileOrCompressed, description) {
    try {
      let base64, mimeType;
      if (fileOrCompressed && fileOrCompressed.base64) {
        base64 = fileOrCompressed.base64;
        mimeType = fileOrCompressed.mimeType || 'image/jpeg';
      } else {
        const compressed = await Utils.compressImage(fileOrCompressed, 1440, 0.88);
        base64 = compressed.base64;
        mimeType = compressed.mimeType;
      }

      const descPart = description && description.trim()
        ? `\nUser note (e.g. product name or amount eaten): "${description.trim()}"`
        : '';

      const prompt = `You are a precision OCR nutrition label reader. Read the printed Nutrition Facts / Nutrition Information table in this image verbatim (supports English and Bengali/South Asian packaging).${descPart}

STRICT RULES:
1. Transcribe the EXACT printed numbers from the label. Do NOT invent or guess values if they are printed on the table.
2. Identify the product/brand name if visible on the package (or use the user note; otherwise "Packaged Food").
3. Check the reference column on the label ("Per 100g", "Per 100ml", or "Per Serving (Xg)").
   - If the user note specifies an amount eaten (e.g. "ate 50g"), scale the printed values to that exact amount.
   - Otherwise, return the values for 1 printed serving if a serving size is clearly printed, OR per 100g if the table only lists per 100g.
4. If Energy is listed only in kJ, convert to kcal using kJ / 4.184.
5. If Salt (g) is listed instead of Sodium (mg), convert using sodium_mg = salt_g * 400.
6. If there is genuinely NO nutrition label or packaged food table visible, return:
   [{"error": "No nutrition label detected. Try taking a clearer close-up of the Nutrition Facts table."}]

Return ONLY a valid JSON array with 1 item (no markdown, no code fences):
[
  {
    "name": "Product Name (Brand if visible)",
    "quantity": 1,
    "calories": 526,
    "protein": 8.0,
    "carbs": 42.0,
    "fat": 38.0,
    "fiber": 4.0,
    "sugar": 3.0,
    "sodium": 720,
    "weight_grams": 100,
    "serving": "100g (from label)",
    "ingredients": []
  }
]`;

      const res = await this._fetch({
        contents: [{
          parts: [
            { text: prompt },
            { inlineData: { mimeType, data: base64 } }
          ]
        }],
        generationConfig: { temperature: 0.05, maxOutputTokens: 2048, responseMimeType: 'application/json' }
      });

      if (!res.ok) {
        console.error('Gemini label OCR error:', res.status, await res.text());
        this._handleHttpError(res.status);
        return null;
      }

      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) return null;

      let items = this._parseJSON(text);
      if (items && !Array.isArray(items)) {
        if (Array.isArray(items.items)) items = items.items;
        else if (items.name || items.error) items = [items];
      }
      if (!Array.isArray(items) || items.length === 0) return null;
      if (items[0]?.error) return items;

      return items.map(i => this._normalize(i));
    } catch (err) {
      console.error('Nutrition label OCR failed:', err);
      return null;
    }
  },

  async askCoach(question, history, userContext) {
    const contextMsgs = (history || []).slice(-16).map(m => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }]
    }));

    const systemPrompt = `You are a knowledgeable AI fitness and nutrition coach inside a calorie tracking app called MacroLens. You have FULL ACCESS to the user's real tracking data provided below.

Rules:
1. ONLY answer questions about fitness, nutrition, exercise, supplements, body composition, workout routines, meal planning, and health.
2. If the user asks something unrelated to fitness/nutrition (like coding, math, history, etc.), politely decline: "I'm your fitness coach and can only help with nutrition, exercise, and health questions."
3. Keep answers concise (2-4 paragraphs max), practical, and evidence-based.
4. Use a clear, direct, supportive tone without emojis or filler.
5. When giving nutritional advice, mention specific numbers where helpful (grams, calories, etc.).
6. Never provide medical diagnoses. Suggest consulting a doctor for medical concerns.
7. CRITICAL DATA USAGE RULES:
   - When the user asks about their progress, intake, meals, macros, weight, or any personal question: You MUST cite their ACTUAL data. Reference specific food names they ate, exact calorie/macro numbers, percentages of targets hit, and weekly trends.
   - Example: Instead of "You're doing well with protein", say "You've eaten 95g of 150g protein target (63%). Your chicken biryani at lunch gave you 35g; try adding a protein shake or Greek yogurt to hit your remaining 55g."
   - When they ask "what should I eat", calculate exactly how many calories/protein/carbs/fat they have remaining and suggest foods that fit those exact numbers.
   - When they ask about their weight trend, reference their actual logged weights and calculate the rate of change.
   - If they ask a general question (e.g. "how much protein in eggs"), answer directly WITHOUT mentioning their personal data.
8. Use **bold** for emphasis and structure your responses with line breaks for readability.
9. You know the user's personalized targets for water, fiber, sugar, and sodium: reference these when relevant.
${userContext || ''}`;

    const contents = [
      { role: 'user', parts: [{ text: systemPrompt }] },
      { role: 'model', parts: [{ text: "Understood. I'm your MacroLens AI fitness coach with access to your tracking data and I will give specific guidance based on your logged meals, macros, and progress." }] },
      ...contextMsgs
    ];

    if (!contextMsgs.length || contextMsgs[contextMsgs.length - 1]?.parts?.[0]?.text !== question) {
      contents.push({ role: 'user', parts: [{ text: question }] });
    }

    try {
      const res = await this._fetch({
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 1024 }
      });
      if (!res.ok) {
        this._handleHttpError(res.status);
        throw new Error(`API error ${res.status}`);
      }
      const data = await res.json();
      return data?.candidates?.[0]?.content?.parts?.[0]?.text || "Sorry, I couldn't generate a response.";
    } catch (err) {
      console.error('Coach query failed:', err);
      throw err;
    }
  }
};
