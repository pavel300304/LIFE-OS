import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    if (!process.env.GEMINI_API_KEY) return NextResponse.json({ error: 'API key missing' }, { status: 500 });
    
    const payload = await req.json();
    const { 
      month, tasks, habits, health, workouts, finance, nutrition, journal,
      profile, history 
    } = payload;

    // חילוץ הגדרות פרופיל
    const language = profile?.ai_language || 'Hebrew (עברית)';
    const persona = profile?.ai_persona || 'The Drill Sergeant';
    const userName = profile?.name || 'User';

    // בניית הקשר היסטורי (חודשים קודמים)
    const historyContext = history && history.length > 0 
      ? `\nPAST MONTHS PERFORMANCE:\n${history.map((h: any) => `- Month: ${h.month || h.date}, Score: ${h.score}/100, Main points: ${h.summary_text?.substring(0, 250)}...`).join('\n')}`
      : "\nNo previous monthly data available.";

    const prompt = `You are acting as: "${persona}".
    Speak directly to the user (Name: ${userName}).
    You MUST write your entire response exactly in: ${language}.
    
    The user wants a GRAND MONTHLY DEBRIEF and STRATEGY SESSION for ${month}.
    
    1. PROFILE CONTEXT: 
    - Big Life Goals: ${profile?.big_goals || 'Not provided'}
    - Bio & Context: ${profile?.bio || 'Not provided'}
    
    2. CURRENT MONTH DATA (${month}):
    - Tasks & Projects Completed: ${JSON.stringify(tasks)}
    - Habit Consistency: ${JSON.stringify(habits)}
    - Health & Fitness (Workouts, Sleep, Weight): ${JSON.stringify({health, workouts})}
    - Finance (Income vs Expenses): ${JSON.stringify(finance)}
    - Nutrition Overview: ${JSON.stringify(nutrition)}
    - Monthly Reflection Journal: "${journal || 'No journal entry'}"
    
    3. HISTORICAL DATA:
    ${historyContext}
    
    YOUR MISSION:
    - Provide a deep, macro-level evaluation of their entire month based strictly on your "${persona}" persona.
    - MACRO TRENDS: Compare this month to the past months. Are they actually moving closer to their "Big Life Goals"? Identify long-term patterns (e.g., "You always start the month strong and crash on week 3").
    - BRUTAL HONESTY: Call out their excuses. If their finance or health is sabotaging their big goals, tell them directly.
    - STRATEGY FOR NEXT MONTH: Give them 2-3 major, non-negotiable focuses for the upcoming month to break plateaus or accelerate growth.
    
    Structure the response clearly (Use emojis for main points):
    1. Monthly Executive Summary (The brutal truth about this month).
    2. Trend Analysis (Comparing to past months & Big Goals alignment).
    3. Wins & Fatal Flaws.
    4. Strategic Directives for Next Month.
    
    Return ONLY a valid JSON object with the exact keys:
    "summary" (string containing your entire text evaluation),
    "score" (number from 1 to 100 representing their overall monthly performance).
    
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
    console.error("Monthly Summary API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}