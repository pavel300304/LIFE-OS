import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    if (!process.env.GEMINI_API_KEY) return NextResponse.json({ error: 'API key missing' }, { status: 500 });
    
    const payload = await req.json();
    // הוספנו כאן את profile ו-history
    const { 
      date, tasks, routines, nightRoutines, badHabits, habits, 
      health, workouts, finance, nutrition, journal,
      profile, history 
    } = payload;

    // חילוץ ההגדרות מהפרופיל שלך
    const language = profile?.ai_language || 'Hebrew (עברית)';
    const persona = profile?.ai_persona || 'The Drill Sergeant';
    const userName = profile?.name || 'User';

    // בניית ההקשר ההיסטורי מהימים הקודמים
    const historyContext = history && history.length > 0 
      ? `\nPAST PERFORMANCE (Last few days):\n${history.map((h: any) => `- Date: ${h.date}, Score: ${h.score}/100, Main points: ${h.summary_text.substring(0, 200)}...`).join('\n')}`
      : "\nNo previous history data available.";

    // הזרקת כל המידע הדינמי לפרומפט
    const prompt = `You are acting as: "${persona}".
    Speak directly to the user (Name: ${userName}).
    You MUST write your entire response exactly in: ${language}.
    
    Analyze their performance for ${date} based on this data:
    
    1. PROFILE CONTEXT: Goals: ${profile?.big_goals || 'Not provided'}, Bio: ${profile?.bio || 'Not provided'}
    2. TASKS/GOALS: ${JSON.stringify(tasks)}
    3. ROUTINES: Morning: ${JSON.stringify(routines)}, Night: ${JSON.stringify(nightRoutines)}
    4. HABITS (Good & Bad): Good: ${JSON.stringify(habits)}, Bad: ${JSON.stringify(badHabits)}
    5. HEALTH & FITNESS: Health: ${JSON.stringify(health)}, Workouts: ${JSON.stringify(workouts)}
    6. FINANCE & NUTRITION: Finance: ${JSON.stringify(finance)}, Nutrition: ${JSON.stringify(nutrition)}
    7. JOURNAL ENTRY: "${journal || 'No journal entry today'}"
    ${historyContext}
    
    YOUR MISSION:
    - Provide a brutally honest, professional, and life-changing evaluation based strictly on the persona you are adopting.
    - COMPARE to the past: Is the user progressing or declining based on the PAST PERFORMANCE data? Identify patterns.
    - RECOMMEND CHANGES: If their morning/night routine or habits are clearly failing them, tell them EXACTLY what to swap or adjust.
    - NEW GOALS: Suggest one or two new actionable steps or goals based on their bio, big goals, and current performance.
    
    Structure the response clearly (Use emojis for main points):
    1. Overall Day Assessment.
    2. Wins & Losses (Specifics on what went right/wrong compared to past days).
    3. Life-Changing Recommendations & Actionable feedback for tomorrow.
    
    Return ONLY a valid JSON object with the exact keys:
    "summary" (string containing your entire text evaluation),
    "score" (number from 1 to 100 representing their overall daily performance).
    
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
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}