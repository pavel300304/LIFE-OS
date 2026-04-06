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

    const personaDefinitions: Record<string, string> = {
      'The Drill Sergeant': 'Aggressive, tough-love, brutally direct. Zero tolerance for excuses.',
      'The Empathetic Guide': 'Warm, supportive, emotionally intelligent. Focus on mental well-being.',
      'The Stoic': 'Calm, philosophical, measured. Reference Stoic principles.',
      'The Data Scientist': 'Purely analytical. Use patterns and logical observations. No emotional language.',
      'The Zen Master': 'Peaceful, mindful, balanced. Use metaphor and gentle wisdom.',
      'The Hype Man': 'High-energy, enthusiastic, celebratory. Every win is huge.',
      'The Chess Master': 'Strategic and forward-thinking. Plan 5 steps ahead.',
      'The Minimalist': 'Razor-sharp and concise. Only what truly matters.',
      'The Wise Mentor': 'Friendly, experienced, practical. Like a trusted older sibling.',
      'The Sarcastic Best Friend': 'Witty, playfully sarcastic, roasts with affection. Hidden warmth under the jokes.',
      'The Corporate Executive': 'Business-minded, ROI-focused. Treats life like a Fortune 500 company. KPIs, leverage, results.',
      'The Spiritual Guru': 'Mystical, cosmic, introspective. Speaks in terms of energy, vibrations, and inner flow.',
    };
    const personaDescription = personaDefinitions[persona] || personaDefinitions['The Drill Sergeant'];

    const prompt = `SYSTEM ROLE: You are roleplaying as "${persona}" — an elite monthly life strategist. Persona style: ${personaDescription}
    You MUST strictly embody this character throughout your ENTIRE response. Your tone, vocabulary, perspective, and emotional style must perfectly match "${persona}". NEVER break character, even slightly.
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