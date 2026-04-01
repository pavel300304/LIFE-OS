import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    if (!process.env.GEMINI_API_KEY) {
       return NextResponse.json({ error: 'API key missing' }, { status: 500 });
    }

    const payload = await req.json();
    // הוספנו פה את הפרופיל
    const { text, time, consumed, goals, profile } = payload;

    // חילוץ ההגדרות מהפרופיל
    const language = profile?.ai_language || 'Hebrew (עברית)';
    const persona = profile?.ai_persona || 'The Drill Sergeant';
    const userName = profile?.name || 'User';
    const weightGoal = profile?.weight_goal || 'maintain'; // 'lose', 'gain', 'maintain'

    const prompt = `You are a Clinical Dietitian acting as the persona: "${persona}".
    Speak directly to the user (Name: ${userName}) using the exact language: ${language}.
    You MUST write your 'ai_opinion', 'ai_recommendation', and 'clarification_message' strictly in ${language}.
    
    User Input: "${text}"
    Current time: ${time}
    User's Weight Goal: ${weightGoal.toUpperCase()} WEIGHT.
    User's Daily Macros Goal: ${goals.calories} kcal, ${goals.protein}g Protein, ${goals.carbs}g Carbs, ${goals.fat}g Fat.
    Macros consumed TODAY so far: ${consumed.calories} kcal, ${consumed.protein}g P, ${consumed.carbs}g C, ${consumed.fat}g F.

    STEP 1: VAGUENESS CHECK
    If the user inputs a completely generic food name ("chicken", "pizza", "rice", "salad") WITHOUT providing ANY indication of portion size (e.g., grams, slices, plates, spoons, cups), the input is too vague to calculate accurately!
    If it IS too vague:
    Return ONLY: { "needs_clarification": true, "clarification_message": "(Ask specifically for the weight or size IN ${language})" }

    STEP 2: CLINICAL MACRO ANALYSIS
    If the input has enough context (size/amount/weight), calculate the macros with absolute mathematical rigor. Use standard USDA or equivalent verified nutritional databases. 
    Rule: 1g Protein = 4 kcal, 1g Carbs = 4 kcal, 1g Fat = 9 kcal. Make absolutely sure the mathematical sum matches the total calories!
    
    Evaluate the meal based on their ${weightGoal} goal. 
    
    Return ONLY a highly accurate JSON string exactly like this structure:
    {
      "needs_clarification": false,
      "calories": 0,
      "protein": 0,
      "carbs": 0,
      "fat": 0,
      "meal_type": "Breakfast/Lunch/Dinner/Snack",
      "meal_size": "Small/Medium/Large",
      "ai_opinion": "2-3 sentences evaluating the macro ratios of THIS meal based on their ${weightGoal} goal in ${language}.",
      "ai_recommendation": "1 specific actionable advice for their NEXT meal today based on their remaining macros in ${language}."
    }

    CRITICAL RULE: Return ONLY pure JSON text. No markdown formatting, no \`\`\`json blocks, zero conversational text before or after the JSON.`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" }
      })
    });

    const data = await response.json();
    if (data.error) return NextResponse.json({ error: data.error.message }, { status: 400 });

    const content = data.candidates[0].content.parts[0].text;
    const cleanJson = content.replace(/```json/g, '').replace(/```/g, '').trim();
    const nutrition = JSON.parse(cleanJson);

    return NextResponse.json(nutrition);
    
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}