import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: 'API key missing' }, { status: 500 });
    }
    
    const payload = await req.json();
    const { logs, consumed, goals, date, profile, history } = payload;

    // חילוץ ההגדרות מהפרופיל עם ערכי ברירת מחדל למקרה שחסר
    const language = profile?.ai_language || 'Hebrew (עברית)';
    const persona = profile?.ai_persona || 'The Drill Sergeant';
    const userName = profile?.name || 'User';

    // בניית טקסט ההיסטוריה כדי שה-AI יוכל להשוות התקדמות
    const historyText = history && history.length > 0 
      ? `\nHere is the user's past nutrition performance (from newest to oldest). Compare today to these past days:\n${history.map((h: any) => `- Date: ${h.date} | Score: ${h.score}/100 | Summary: ${h.summary_text}`).join('\n')}`
      : "\nNo previous nutrition history available yet.";

    const prompt = `You are acting as: "${persona}".
    Speak directly to the user (Name: ${userName}).
    You MUST write your entire response exactly in: ${language}.
    
    The user wants an END-OF-DAY NUTRITION DEBRIEF for ${date}.
    
    USER PROFILE & MINDSET:
    - Current Weight: ${profile?.weight || 'Unknown'} kg
    - Main Goal: ${profile?.weight_goal || 'Unknown'} (lose / gain / maintain)
    - Big Life Goals: ${profile?.big_goals || 'None'}
    - Personal Context/Bio: ${profile?.bio || 'None'}
    
    TODAY'S ACTUAL DATA:
    - Target Macros: ${goals.calories} kcal, ${goals.protein}g P, ${goals.carbs}g C, ${goals.fat}g F.
    - Consumed Macros: ${consumed.calories} kcal, ${consumed.protein}g P, ${consumed.carbs}g C, ${consumed.fat}g F.
    - Meals Logged Today: ${JSON.stringify(logs.map((l:any) => ({time: l.created_at, food: l.food_text, kcal: l.calories})), null, 2)}
    ${historyText}
    
    YOUR TASK:
    1. Adopt your "${persona}" persona entirely. Use its tone, attitude, and style.
    2. Analyze today's food choices and macro hits/misses based on their personal goals.
    3. COMPARE today to their history. Are they improving? Are they repeating the same bad habits? Acknowledge their streak.
    4. Give ONE actionable tip for tomorrow.
    
    Format the text cleanly with short paragraphs. Use **bolding** for key concepts.
    
    Return ONLY a valid JSON object with the exact keys:
    "summary" (string containing your entire text evaluation),
    "score" (number from 1 to 100 representing their overall daily nutritional performance).
    
    CRITICAL RULE: Return ONLY pure JSON. No markdown codeblocks (\`\`\`json) wrapping the response.`;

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
    const result = JSON.parse(cleanJson);

    return NextResponse.json({ summary: result.summary, score: result.score });
  } catch (error: any) {
    console.error("Nutrition Summary API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}