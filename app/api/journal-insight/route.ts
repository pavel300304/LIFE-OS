import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: 'API key missing' }, { status: 500 });
    }
    
    const payload = await req.json();
    const { text, type, history } = payload;

    // בניית טקסט ההיסטוריה כדי שה-AI יוכל להשוות
    const historyText = history && history.length > 0 
      ? `\n\nHere are the user's PREVIOUS journal entries (from newest to oldest). Use them to compare against the current entry:\n${history.map((h: string, i: number) => `[Past Entry ${i+1}]: "${h}"`).join('\n')}`
      : "\n\nNo previous entries available yet.";

    const prompt = `You are an elite, hyper-analytical, and slightly ruthless Life Coach and Psychologist.
    The user wants a psychological and mindset analysis of their current ${type} journal entry.
    
    Current Entry:
    "${text}"
    ${historyText}
    
    Your Task:
    1. Analyze their current mindset, highlighting blind spots or positive mental shifts.
    2. COMPARE their current entry to their past entries (if provided). Explicitly note where they have PROGRESSED, or point out patterns where they are STUCK.
    3. Give ONE actionable, tough-love piece of advice to break their plateau or maintain their momentum.
    
    IMPORTANT RULES:
    - Write the response ENTIRELY IN HEBREW (עברית).
    - Maintain a sharp, direct, and elite coaching tone.
    - Format the text cleanly with short paragraphs. Use **bolding** for key concepts.
    
    Return ONLY a valid JSON object with the exact key:
    "insight" (string containing your entire text evaluation).
    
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

    return NextResponse.json({ insight: result.insight });
  } catch (error: any) {
    console.error("Journal Insight API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}