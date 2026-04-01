"use client";
import Sidebar from "../components/Sidebar";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect, Suspense } from "react";
import { supabase } from "../../lib/supabase";

function NutritionContent() {
  const router = useRouter(); 
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const searchParams = useSearchParams();
  const dateFromUrl = searchParams.get("date");

  useEffect(() => {
    if (dateFromUrl && /^\d{4}-\d{2}-\d{2}$/.test(dateFromUrl)) {
      setSelectedDate(dateFromUrl);
      window.history.replaceState({}, '', '/nutrition');
    }
  }, [dateFromUrl]);

  const formatDateDisplay = (dateStr: string) => {
    const date = new Date(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#22c55e';
    if (score >= 50) return '#eab308';
    return '#ef4444';
  };

  // --- States ---
  // ברירת מחדל מאופסת כדי לראות אם יש משיכה אמיתית מ-Supabase
  const [goals, setGoals] = useState({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  const [isGoalsModalOpen, setIsGoalsModalOpen] = useState(false);
  const [editGoals, setEditGoals] = useState({ calories: 0, protein: 0, carbs: 0, fat: 0 });

  const [logs, setLogs] = useState<any[]>([]);
  const [dailyScore, setDailyScore] = useState(0);
  
  // AI Logging
  const [foodInput, setFoodInput] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiClarificationAlert, setAiClarificationAlert] = useState("");

  // Manual Logging
  const [inputMode, setInputMode] = useState<'ai' | 'manual'>('ai');
  const [manualLog, setManualLog] = useState({ name: '', calories: '', protein: '', carbs: '', fat: '' });

  // Edit Log Modal
  const [editingLog, setEditingLog] = useState<any>(null);

  // Diary Scroll UI States
  const [isHoveringDiary, setIsHoveringDiary] = useState(false);
  const [isAtBottomDiary, setIsAtBottomDiary] = useState(false);

  const [dailySummary, setDailySummary] = useState("");
  const [isSummarizing, setIsSummarizing] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/login'); return; }
      if (user) {
        const logsPromise = supabase.from('nutrition_logs').select('*').eq('user_id', user.id).eq('date', selectedDate).order('created_at', { ascending: false });
        // פה הוא מחפש את התגית "permanent" שיצרנו הרגע בהרשמה!
        const goalsPromise = supabase.from('user_nutrition_goals').select('*').eq('user_id', user.id).in('date_key', ['permanent', selectedDate]);
        const summaryPromise = supabase.from('nutrition_summaries').select('score, summary_text').eq('user_id', user.id).eq('date', selectedDate).maybeSingle();
        
        const [{data: logsData}, {data: goalsData}, {data: summaryData}] = await Promise.all([logsPromise, goalsPromise, summaryPromise]);
        
        if (logsData) setLogs(logsData);
        
        if (summaryData) {
           setDailyScore(Number(summaryData.score) || 0);
           setDailySummary(summaryData.summary_text || "");
        } else {
           setDailyScore(0);
           setDailySummary("");
        }
        
        // הגדרת יעדים מהמסד נתונים
        let currentGoals = { calories: 2000, protein: 150, carbs: 200, fat: 70 }; // פולבק במקרה קיצון
        if (goalsData && goalsData.length > 0) {
           const perm = goalsData.find(g => g.date_key === 'permanent');
           const today = goalsData.find(g => g.date_key === selectedDate);
           if (perm) currentGoals = { ...currentGoals, ...perm };
           if (today) currentGoals = { ...currentGoals, ...today };
        }
        setGoals(currentGoals);
        setEditGoals(currentGoals);
      }
      setAiClarificationAlert("");
      setIsLoading(false);
    };
    fetchData();
  }, [selectedDate, router]);

  const consumed = logs.reduce((acc, log) => ({
    calories: acc.calories + (Number(log.protein) * 4 + Number(log.carbs) * 4 + Number(log.fat) * 9),
    protein: acc.protein + Number(log.protein),
    carbs: acc.carbs + Number(log.carbs),
    fat: acc.fat + Number(log.fat),
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

  const remaining = {
    calories: Math.max(0, goals.calories - consumed.calories),
    protein: Math.max(0, goals.protein - consumed.protein),
    carbs: Math.max(0, goals.carbs - consumed.carbs),
    fat: Math.max(0, goals.fat - consumed.fat),
  };

  // --- Handlers ---
  const analyzeFoodWithAI = async (text: string) => {
    setIsAnalyzing(true); setAiClarificationAlert("");
    try {
      const currentTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      const response = await fetch('/api/analyze-food', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, time: currentTime, consumed, goals })
      });
      if (!response.ok) throw new Error('API request failed');
      const result = await response.json();

      if (result.needs_clarification) {
          setAiClarificationAlert(result.clarification_message);
          setIsAnalyzing(false); return;
      }
      const { calories, protein, carbs, fat, meal_type, meal_size, ai_opinion, ai_recommendation } = result;
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from('nutrition_logs').insert([{
          user_id: user.id, date: selectedDate, food_text: text, 
          calories: calories || 0, protein: protein || 0, carbs: carbs || 0, fat: fat || 0,
          meal_type: meal_type || 'Snack', meal_size: meal_size || 'Snack',
          ai_opinion: ai_opinion || 'Good job tracking your food!', ai_recommendation: ai_recommendation || 'Keep it balanced for your next meal.'
        }]).select().single();
        if (data) setLogs([data, ...logs].sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
      }
      setFoodInput("");
    } catch (error) { 
      console.error(error); 
      setAiClarificationAlert("אופס! הייתה בעיה בתקשורת עם ה-AI. נסה שוב."); 
    } finally { setIsAnalyzing(false); }
  };

  const addManualLog = async () => {
    if (!manualLog.name.trim()) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from('nutrition_logs').insert([{
        user_id: user.id, date: selectedDate, food_text: manualLog.name,
        calories: Number(manualLog.calories) || 0, protein: Number(manualLog.protein) || 0,
        carbs: Number(manualLog.carbs) || 0, fat: Number(manualLog.fat) || 0,
        meal_type: 'Manual', meal_size: 'Custom',
        ai_opinion: 'Manually logged meal.', ai_recommendation: 'Keep tracking your daily intake.'
      }]).select().single();
      if (data) setLogs([data, ...logs].sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
      setManualLog({ name: '', calories: '', protein: '', carbs: '', fat: '' });
    }
  };

  const deleteLog = async (id: string) => {
    await supabase.from('nutrition_logs').delete().eq('id', id);
    setLogs(logs.filter(l => l.id !== id));
  };

  const openEditModal = (log: any) => {
    const d = new Date(log.created_at);
    const timeStr = `${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`;
    setEditingLog({
      id: log.id, food_text: log.food_text,
      calories: log.calories, protein: log.protein, carbs: log.carbs, fat: log.fat,
      time: timeStr, date: log.date
    });
  };

  const saveEditedLog = async () => {
    if (!editingLog) return;
    const newTimestamp = new Date(`${editingLog.date}T${editingLog.time}:00`).toISOString();
    const { data, error } = await supabase.from('nutrition_logs').update({
       food_text: editingLog.food_text, calories: editingLog.calories,
       protein: editingLog.protein, carbs: editingLog.carbs, fat: editingLog.fat,
       created_at: newTimestamp
    }).eq('id', editingLog.id).select().single();

    if (data) {
       setLogs(logs.map(l => l.id === editingLog.id ? data : l).sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
    }
    setEditingLog(null);
  };

  const generateDailySummary = async () => {
    setIsSummarizing(true);
    try {
      const response = await fetch('/api/summarize-day', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logs, consumed, goals, date: selectedDate })
      });
      if (!response.ok) throw new Error('API failed');
      const result = await response.json();
      
      const finalSummary = result.daily_summary || result.summary || "";
      let finalScore = Number(result.score);
      
      const scoreMatch = finalSummary.match(/(\d{1,3})\s*\/\s*100/);
      if (scoreMatch && scoreMatch[1]) {
          finalScore = Number(scoreMatch[1]);
      } else if (!finalScore || isNaN(finalScore)) {
          const calPercent = Math.min((consumed.calories / goals.calories) * 100, 100);
          const proPercent = Math.min((consumed.protein / goals.protein) * 100, 100);
          finalScore = Math.round((calPercent * 0.4) + (proPercent * 0.6));
          if (finalScore === 0 && logs.length > 0) finalScore = 75; 
      }

      setDailySummary(finalSummary);
      setDailyScore(finalScore);
      
      const { data: { user } } = await supabase.auth.getUser();
      if (user && finalSummary) {
         await supabase.from('nutrition_summaries').delete().eq('user_id', user.id).eq('date', selectedDate);
         const { error: dbError } = await supabase.from('nutrition_summaries').insert([{ 
           user_id: user.id, date: selectedDate, 
           summary_text: finalSummary, score: finalScore 
         }]);
         if (dbError) throw new Error('DB_SAVE_FAILED');
      }
    } catch (error: any) { 
      console.error(error); 
      setDailySummary("**שגיאת מערכת!** 🚨\n\nלא הצלחנו לייצר או לשמור את הסיכום.");
      setDailyScore(0);
    } finally { 
      setIsSummarizing(false); 
    }
  };

  const saveGoalsToDB = async (isPermanent: boolean) => {
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return;
    const dateKey = isPermanent ? 'permanent' : selectedDate;
    await supabase.from('user_nutrition_goals').upsert({ user_id: user.id, date_key: dateKey, calories: editGoals.calories, protein: editGoals.protein, carbs: editGoals.carbs, fat: editGoals.fat }, { onConflict: 'user_id, date_key' });
    setGoals(editGoals); setIsGoalsModalOpen(false);
  };

  const changeDate = (direction: number) => {
    const date = new Date(selectedDate); date.setDate(date.getDate() + direction);
    setSelectedDate(date.toISOString().split('T')[0]);
  };

  const formatMarkdownText = (text: string) => {
    if (!text) return null;
    return text.split('\n').map((line, i) => {
      if (line.trim() === '') return <div key={i} style={{ height: '16px' }} />;
      const parts = line.split(/(\*\*.*?\*\*)/g);
      const isHeading = line.trim().startsWith('**') && line.trim().endsWith('**');

      return (
        <div key={i} style={{
          marginBottom: isHeading ? '12px' : '8px',
          marginTop: isHeading && i > 0 ? '24px' : '0',
          paddingRight: isHeading ? '0' : '16px',
          borderRight: isHeading ? 'none' : '2px solid rgba(245, 158, 11, 0.4)',
          color: isHeading ? '#fcd34d' : 'var(--text-secondary)',
          fontSize: isHeading ? '18px' : '15px',
          lineHeight: '1.6'
        }}>
          {parts.map((part, index) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={index} style={{ fontWeight: '900', letterSpacing: '0.5px', color: '#fcd34d' }}>{part.slice(2, -2)}</strong>;
            }
            return <span key={index}>{part}</span>;
          })}
        </div>
      );
    });
  };

  const formatMarkdownBold = (text: string) => {
    if (!text) return null; const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) return <strong key={index} style={{ color: 'var(--text-primary)' }}>{part.slice(2, -2)}</strong>;
      return <span key={index}>{part}</span>;
    });
  };

  const getProgressBar = (current: number, target: number, color: string) => {
    const percent = target > 0 ? Math.min((current / target) * 100, 100) : 0;
    return (
      <div style={{ width: '100%', height: '8px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '4px', marginTop: '12px', overflow: 'hidden' }}>
        <div style={{ width: `${percent}%`, height: '100%', backgroundColor: color, borderRadius: '4px', transition: 'width 0.5s ease-out', boxShadow: `0 0 10px ${color}` }} />
      </div>
    );
  };

  if (isLoading) return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--bg-main)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <style>{`@keyframes pulseGlow { 0%, 100% { opacity: 1; text-shadow: 0 0 20px rgba(34, 197, 94, 0.4); transform: scale(1); } 50% { opacity: 0.7; text-shadow: 0 0 10px rgba(34, 197, 94, 0.1); transform: scale(0.98); } } @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      <h1 style={{ color: '#22c55e', fontSize: '48px', fontWeight: 'bold', letterSpacing: '-2px', margin: '0 0 30px 0', animation: 'pulseGlow 2s ease-in-out infinite' }}>LIFE OS</h1>
      <div style={{ width: '40px', height: '40px', border: '3px solid rgba(34, 197, 94, 0.1)', borderTopColor: '#22c55e', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
    </div>
  );

  const latestLog = logs[0];
  const displayOpinion = latestLog?.ai_opinion || "Log your first meal so I can analyze your progress.";
  const displayRecommendation = latestLog?.ai_recommendation || "Waiting for your input...";

  return (
    <div style={{ display: 'flex', backgroundColor: 'var(--bg-main)', minHeight: '100vh', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>
      
      <Sidebar />

      <main className="main-content" style={{ marginLeft: isSidebarOpen ? '260px' : '80px', transition: 'margin-left 0.3s ease', flex: 1, padding: '40px 60px', backgroundImage: 'radial-gradient(circle at top right, #064e3b22, #0f0f13)', minHeight: '100vh', overflowY: 'auto' }}>
        
        <div className="mobile-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '40px' }}>
          <div>
            <h2 style={{ fontSize: '32px', margin: '0 0 8px 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '16px' }}>
              Daily Fuel & Macros
              <button onClick={() => { setEditGoals(goals); setIsGoalsModalOpen(true); }} style={{ fontSize: '14px', background: 'var(--border-subtle)', border: '1px solid var(--border-medium)', color: 'var(--text-muted)', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.backgroundColor='rgba(255,255,255,0.1)'} onMouseLeave={e => e.currentTarget.style.backgroundColor='var(--border-subtle)'}>⚙️ Edit Goals</button>
            </h2>
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>Track your food precisely. Keep your macros aligned with your physical goals.</p>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button onClick={() => changeDate(-1)} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', cursor: 'pointer', padding: '10px 15px', borderRadius: '12px', fontSize: '18px', transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.backgroundColor='var(--border-subtle)'} onMouseLeave={e => e.currentTarget.style.backgroundColor='var(--bg-card)'}>←</button>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--bg-card)', padding: '10px 14px', borderRadius: '16px', border: '1px solid rgba(34, 197, 94, 0.3)', boxShadow: '0 0 15px rgba(34, 197, 94, 0.1)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                 <span style={{ fontSize: '16px', fontWeight: '700', letterSpacing: '1px', color: 'var(--text-primary)' }}>{formatDateDisplay(selectedDate)}</span>
                 {dailyScore > 0 && <span style={{ fontSize: '12px', fontWeight: '900', color: getScoreColor(dailyScore), marginTop: '4px' }}>Food Score: {dailyScore}/100</span>}
              </div>
              <div 
                onClick={(e) => { const input = e.currentTarget.querySelector('input') as any; if (isCalendarOpen) { input?.blur(); setIsCalendarOpen(false); } else { input?.showPicker(); setIsCalendarOpen(true); } }}
                style={{ position: 'relative', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(34, 197, 94, 0.15)', padding: '8px', borderRadius: '10px', transition: 'all 0.2s' }}
              >
                <span style={{ fontSize: '16px' }}>📅</span>
                <input type="date" value={selectedDate} onChange={(e) => { setSelectedDate(e.target.value); setIsCalendarOpen(false); }} onBlur={() => setIsCalendarOpen(false)} style={{ position: 'absolute', opacity: 0, inset: 0, cursor: 'pointer' }} />
              </div>
            </div>

            <button onClick={() => changeDate(1)} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', cursor: 'pointer', padding: '10px 15px', borderRadius: '12px', fontSize: '18px', transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.backgroundColor='var(--border-subtle)'} onMouseLeave={e => e.currentTarget.style.backgroundColor='var(--bg-card)'}>→</button>
          </div>
        </div>

        <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', marginBottom: '40px' }}>
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '8px' }}>Calories</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}><span style={{ fontSize: '36px', fontWeight: '900', color: 'var(--text-primary)' }}>{consumed.calories.toFixed(0)}</span><span style={{ fontSize: '15px', color: 'var(--text-muted)' }}>/ {goals.calories}</span></div>
            {getProgressBar(consumed.calories, goals.calories, '#3b82f6')}
            <div style={{ fontSize: '13px', color: '#3b82f6', marginTop: '10px', fontWeight: 'bold' }}>{remaining.calories.toFixed(0)} left</div>
          </div>
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '8px' }}>Protein</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}><span style={{ fontSize: '36px', fontWeight: '900', color: 'var(--text-primary)' }}>{consumed.protein.toFixed(1)}</span><span style={{ fontSize: '15px', color: 'var(--text-muted)' }}>/ {goals.protein}g</span></div>
            {getProgressBar(consumed.protein, goals.protein, '#ef4444')}
            <div style={{ fontSize: '13px', color: '#ef4444', marginTop: '10px', fontWeight: 'bold' }}>{remaining.protein.toFixed(1)}g left</div>
          </div>
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '8px' }}>Carbs</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}><span style={{ fontSize: '36px', fontWeight: '900', color: 'var(--text-primary)' }}>{consumed.carbs.toFixed(1)}</span><span style={{ fontSize: '15px', color: 'var(--text-muted)' }}>/ {goals.carbs}g</span></div>
            {getProgressBar(consumed.carbs, goals.carbs, '#22c55e')}
            <div style={{ fontSize: '13px', color: '#22c55e', marginTop: '10px', fontWeight: 'bold' }}>{remaining.carbs.toFixed(1)}g left</div>
          </div>
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '8px' }}>Fat</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}><span style={{ fontSize: '36px', fontWeight: '900', color: 'var(--text-primary)' }}>{consumed.fat.toFixed(1)}</span><span style={{ fontSize: '15px', color: 'var(--text-muted)' }}>/ {goals.fat}g</span></div>
            {getProgressBar(consumed.fat, goals.fat, '#f59e0b')}
            <div style={{ fontSize: '13px', color: '#f59e0b', marginTop: '10px', fontWeight: 'bold' }}>{remaining.fat.toFixed(1)}g left</div>
          </div>
        </div>

        <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '30px', marginBottom: '50px', alignItems: 'stretch' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                 <h3 style={{ margin: 0, fontSize: '18px', color: '#22c55e', display: 'flex', alignItems: 'center', gap: '10px' }}>
                   {inputMode === 'ai' ? <span style={{ animation: isAnalyzing ? 'pulseGlow 1s infinite' : 'none' }}>✨ AI Meal Logger</span> : <span>✍️ Manual Log</span>}
                 </h3>
                 <div style={{ display: 'flex', backgroundColor: 'var(--bg-card-hover)', borderRadius: '12px', padding: '4px' }}>
                    <button onClick={() => setInputMode('ai')} style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer', backgroundColor: inputMode === 'ai' ? '#22c55e' : 'transparent', color: inputMode === 'ai' ? 'var(--bg-main)' : 'var(--text-muted)', transition: 'all 0.2s' }}>AI Track</button>
                    <button onClick={() => setInputMode('manual')} style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer', backgroundColor: inputMode === 'manual' ? '#3b82f6' : 'transparent', color: inputMode === 'manual' ? 'var(--bg-main)' : 'var(--text-muted)', transition: 'all 0.2s' }}>Manual</button>
                 </div>
              </div>

              {inputMode === 'ai' ? (
                 <>
                   <div style={{ display: 'flex', gap: '12px' }}>
                     <input 
                       type="text" disabled={isAnalyzing}
                       placeholder="e.g., 200g chicken breast and a cup of rice..." 
                       value={foodInput} onChange={(e) => setFoodInput(e.target.value)} 
                       onKeyDown={(e) => e.key === 'Enter' && foodInput && analyzeFoodWithAI(foodInput)}
                       style={{ flex: 1, backgroundColor: 'var(--bg-card)', border: '1px solid rgba(34, 197, 94, 0.3)', borderRadius: '16px', padding: '16px 20px', color: 'var(--text-primary)', outline: 'none', fontSize: '15px' }} 
                     />
                     <button 
                       disabled={!foodInput || isAnalyzing} onClick={() => analyzeFoodWithAI(foodInput)} 
                       style={{ backgroundColor: '#22c55e', color: 'var(--bg-main)', border: 'none', borderRadius: '16px', padding: '0 30px', cursor: isAnalyzing ? 'wait' : 'pointer', fontWeight: 'bold', fontSize: '16px', transition: 'all 0.2s', opacity: (!foodInput || isAnalyzing) ? 0.5 : 1 }}
                     >
                       {isAnalyzing ? '...' : 'Log'}
                     </button>
                   </div>
                   {aiClarificationAlert && (
                      <div style={{ color: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '16px', borderRadius: '12px', marginTop: '16px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 'bold', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                         🤖 AI: {aiClarificationAlert}
                      </div>
                   )}
                   <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '16px', textAlign: 'center' }}>⚠️ AI-generated macro estimates may require your review.</div>
                 </>
              ) : (
                 <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <input type="text" placeholder="Food name (e.g. Protein Shake)" value={manualLog.name} onChange={e => setManualLog({...manualLog, name: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-card)', border: '1px solid rgba(59, 130, 246, 0.3)', borderRadius: '12px', padding: '16px', color: 'var(--text-primary)', outline: 'none', fontSize: '15px' }} />
                    <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
                       <div><label style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 'bold' }}>Calories</label><input type="number" placeholder="0" value={manualLog.calories} onChange={e => setManualLog({...manualLog, calories: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '12px', color: 'var(--text-primary)', outline: 'none', fontSize: '15px' }} /></div>
                       <div><label style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 'bold' }}>Protein (g)</label><input type="number" placeholder="0" value={manualLog.protein} onChange={e => setManualLog({...manualLog, protein: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '12px', color: 'var(--text-primary)', outline: 'none', fontSize: '15px' }} /></div>
                       <div><label style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 'bold' }}>Carbs (g)</label><input type="number" placeholder="0" value={manualLog.carbs} onChange={e => setManualLog({...manualLog, carbs: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '12px', color: 'var(--text-primary)', outline: 'none', fontSize: '15px' }} /></div>
                       <div><label style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 'bold' }}>Fat (g)</label><input type="number" placeholder="0" value={manualLog.fat} onChange={e => setManualLog({...manualLog, fat: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '12px', color: 'var(--text-primary)', outline: 'none', fontSize: '15px' }} /></div>
                    </div>
                    <button disabled={!manualLog.name} onClick={addManualLog} style={{ backgroundColor: '#3b82f6', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '16px', cursor: !manualLog.name ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '16px', opacity: !manualLog.name ? 0.5 : 1 }}>Add Manual Log</button>
                 </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
              <div style={{ backgroundColor: 'rgba(168, 85, 247, 0.05)', borderRadius: '24px', padding: '24px', border: '1px solid rgba(168, 85, 247, 0.2)' }}>
                <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#a855f7', textTransform: 'uppercase', letterSpacing: '1px' }}>🧠 AI Opinion</h3>
                <div style={{ color: 'var(--text-secondary)', fontSize: '15px', lineHeight: '1.6', margin: 0 }}>{formatMarkdownBold(displayOpinion)}</div>
              </div>
              <div style={{ backgroundColor: 'rgba(10, 132, 255, 0.05)', borderRadius: '24px', padding: '24px', border: '1px solid rgba(10, 132, 255, 0.2)' }}>
                <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#0A84FF', textTransform: 'uppercase', letterSpacing: '1px' }}>🎯 Next Meal Recommendation</h3>
                <div style={{ color: 'var(--text-secondary)', fontSize: '15px', lineHeight: '1.6', margin: 0 }}>{formatMarkdownBold(displayRecommendation)}</div>
              </div>
            </div>
          </div>

          <div 
             onMouseEnter={() => setIsHoveringDiary(true)}
             onMouseLeave={() => setIsHoveringDiary(false)}
             style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, position: 'relative', overflow: 'hidden' }}
          >
            <h3 style={{ margin: '0 0 20px 0', fontSize: '20px', color: 'var(--text-primary)', flexShrink: 0 }}>Today's Diary</h3>
            <div 
               onScroll={(e) => {
                 const target = e.target as HTMLDivElement;
                 setIsAtBottomDiary(Math.abs(target.scrollHeight - target.clientHeight - target.scrollTop) < 2);
               }}
               style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: '10px', scrollbarWidth: 'none', paddingBottom: '20px' }}
            >
              {logs.map((log) => {
                 const d = new Date(log.created_at);
                 const timeStr = `${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`;
                 return (
                  <div key={log.id} style={{ backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: '16px', padding: '16px', border: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexShrink: 0 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                         <span style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                           {timeStr} • {log.meal_type}
                         </span>
                      </div>
                      <div style={{ color: 'var(--text-primary)', fontWeight: 'bold', fontSize: '16px', marginBottom: '10px' }}>{log.food_text}</div>
                      <div style={{ gap: '16px', fontSize: '13px', fontWeight: 'bold', backgroundColor: 'var(--bg-card-hover)', padding: '8px 12px', borderRadius: '10px', display: 'inline-flex' }}>
                        <span style={{ color: '#3b82f6' }}>{log.calories} kcal</span>
                        <span style={{ color: '#ef4444' }}>{log.protein}g P</span>
                        <span style={{ color: '#22c55e' }}>{log.carbs}g C</span>
                        <span style={{ color: '#f59e0b' }}>{log.fat}g F</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', marginLeft: '12px' }}>
                      <button onClick={() => openEditModal(log)} style={{ background: 'var(--border-subtle)', color: 'var(--text-secondary)', border: 'none', width: '32px', height: '32px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s', fontSize: '14px' }}>✏️</button>
                      <button onClick={() => deleteLog(log.id)} style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: 'none', width: '32px', height: '32px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s', fontSize: '14px' }}>✕</button>
                    </div>
                  </div>
                 )
              })}
              {logs.length === 0 && <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '40px', fontSize: '15px' }}>No food logged today. Start fueling.</div>}
            </div>

            {logs.length > 4 && !isAtBottomDiary && (
               <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '60px', background: 'linear-gradient(to top, rgba(30, 41, 59, 1) 15%, transparent)', pointerEvents: 'none', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '15px', color: '#3b82f6', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold', opacity: isHoveringDiary ? 1 : 0, transition: 'opacity 0.3s' }}>
                  ↓ Scroll for more
               </div>
            )}
          </div>
        </div>

        <div style={{ gridColumn: '1 / -1', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)', marginBottom: '50px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '1px' }}>📊 End of Day Summary</h3>
                <button onClick={generateDailySummary} disabled={isSummarizing || logs.length === 0} style={{ backgroundColor: '#f59e0b', color: 'var(--bg-main)', border: 'none', borderRadius: '12px', padding: '12px 24px', cursor: (isSummarizing || logs.length === 0) ? 'not-allowed' : 'pointer', fontWeight: 'bold', transition: 'all 0.2s', opacity: (isSummarizing || logs.length === 0) ? 0.5 : 1 }}>
                    {isSummarizing ? 'Analyzing Entire Day...' : 'Generate Daily Summary'}
                </button>
            </div>
            {dailySummary ? (
                <div dir="rtl" style={{ color: 'var(--text-secondary)', fontSize: '15px', lineHeight: '1.8', backgroundColor: 'rgba(255,255,255,0.02)', padding: '30px', borderRadius: '16px', border: '1px solid var(--border-subtle)' }}>
                    {formatMarkdownText(dailySummary)}
                </div>
            ) : (
                <div style={{ color: 'var(--text-muted)', fontSize: '14px', textAlign: 'center', padding: '30px 0' }}>
                    Click the button to get a ruthless, professional evaluation of your entire day's nutrition.
                </div>
            )}
        </div>

        {editingLog && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div style={{ backgroundColor: 'var(--bg-main)', width: '100%', maxWidth: '450px', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-medium)', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ margin: '0 0 24px 0', color: 'var(--text-primary)', fontSize: '20px', textAlign: 'center' }}>Edit Meal</h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>Meal Description</label>
                  <input type="text" value={editingLog.food_text} onChange={(e) => setEditingLog({...editingLog, food_text: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-medium)', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', outline: 'none', fontSize: '14px' }} />
                </div>
                
                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>Time of Meal</label>
                  <input type="time" value={editingLog.time} onChange={(e) => setEditingLog({...editingLog, time: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-medium)', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', outline: 'none', fontSize: '14px' }} />
                </div>

                <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '8px' }}>
                  <div>
                    <label style={{ fontSize: '12px', color: '#3b82f6', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>Calories</label>
                    <input type="number" value={editingLog.calories} onChange={(e) => setEditingLog({...editingLog, calories: Number(e.target.value)})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: '1px solid #3b82f6', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', outline: 'none', fontWeight: 'bold' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', color: '#ef4444', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>Protein (g)</label>
                    <input type="number" value={editingLog.protein} onChange={(e) => setEditingLog({...editingLog, protein: Number(e.target.value)})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: '1px solid #ef4444', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', outline: 'none', fontWeight: 'bold' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', color: '#22c55e', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>Carbs (g)</label>
                    <input type="number" value={editingLog.carbs} onChange={(e) => setEditingLog({...editingLog, carbs: Number(e.target.value)})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: '1px solid #22c55e', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', outline: 'none', fontWeight: 'bold' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', color: '#f59e0b', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>Fat (g)</label>
                    <input type="number" value={editingLog.fat} onChange={(e) => setEditingLog({...editingLog, fat: Number(e.target.value)})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: '1px solid #f59e0b', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', outline: 'none', fontWeight: 'bold' }} />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '30px' }}>
                <button onClick={() => setEditingLog(null)} style={{ flex: 1, backgroundColor: 'transparent', color: 'var(--text-muted)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                <button onClick={saveEditedLog} style={{ flex: 2, backgroundColor: '#3b82f6', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold' }}>Save Changes</button>
              </div>
            </div>
          </div>
        )}

        {isGoalsModalOpen && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div style={{ backgroundColor: 'var(--bg-main)', width: '100%', maxWidth: '400px', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-medium)', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ margin: '0 0 24px 0', color: 'var(--text-primary)', fontSize: '20px', textAlign: 'center' }}>Adjust Daily Goals</h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ color: 'var(--text-muted)', fontSize: '14px', fontWeight: 'bold' }}>Calories (kcal)</label>
                  <input type="number" value={editGoals.calories} onChange={(e) => setEditGoals({...editGoals, calories: Number(e.target.value)})} style={{ width: '120px', backgroundColor: 'var(--bg-input)', border: '1px solid #3b82f6', borderRadius: '10px', color: 'var(--text-primary)', padding: '10px', outline: 'none', textAlign: 'right', fontWeight: 'bold' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ color: 'var(--text-muted)', fontSize: '14px', fontWeight: 'bold' }}>Protein (g)</label>
                  <input type="number" value={editGoals.protein} onChange={(e) => setEditGoals({...editGoals, protein: Number(e.target.value)})} style={{ width: '120px', backgroundColor: 'var(--bg-input)', border: '1px solid #ef4444', borderRadius: '10px', color: 'var(--text-primary)', padding: '10px', outline: 'none', textAlign: 'right', fontWeight: 'bold' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ color: 'var(--text-muted)', fontSize: '14px', fontWeight: 'bold' }}>Carbs (g)</label>
                  <input type="number" value={editGoals.carbs} onChange={(e) => setEditGoals({...editGoals, carbs: Number(e.target.value)})} style={{ width: '120px', backgroundColor: 'var(--bg-input)', border: '1px solid #22c55e', borderRadius: '10px', color: 'var(--text-primary)', padding: '10px', outline: 'none', textAlign: 'right', fontWeight: 'bold' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ color: 'var(--text-muted)', fontSize: '14px', fontWeight: 'bold' }}>Fat (g)</label>
                  <input type="number" value={editGoals.fat} onChange={(e) => setEditGoals({...editGoals, fat: Number(e.target.value)})} style={{ width: '120px', backgroundColor: 'var(--bg-input)', border: '1px solid #f59e0b', borderRadius: '10px', color: 'var(--text-primary)', padding: '10px', outline: 'none', textAlign: 'right', fontWeight: 'bold' }} />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '30px' }}>
                <button onClick={() => saveGoalsToDB(true)} style={{ backgroundColor: '#3b82f6', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold', transition: 'all 0.2s' }}>Save as Permanent Default</button>
                <button onClick={() => saveGoalsToDB(false)} style={{ backgroundColor: 'rgba(34, 197, 94, 0.15)', color: '#22c55e', border: '1px solid rgba(34, 197, 94, 0.3)', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold', transition: 'all 0.2s' }}>Change Just For Today</button>
                <button onClick={() => setIsGoalsModalOpen(false)} style={{ background: 'none', color: 'var(--text-muted)', border: 'none', marginTop: '5px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }}>Cancel</button>
              </div>
            </div>
          </div>
        )}

      </main>

      <style>{`
        @keyframes pulseGlow { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.5; transform: scale(1.05); } }
      `}</style>
    </div>
  );
}

export default function NutritionPageWrapper() {
  return (
    <Suspense fallback={
      <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--bg-main)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <style>{`@keyframes pulseGlow { 0%, 100% { opacity: 1; text-shadow: 0 0 20px rgba(34, 197, 94, 0.4); transform: scale(1); } 50% { opacity: 0.7; text-shadow: 0 0 10px rgba(34, 197, 94, 0.1); transform: scale(0.98); } } @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        <h1 style={{ color: '#22c55e', fontSize: '48px', fontWeight: 'bold', letterSpacing: '-2px', margin: '0 0 30px 0', animation: 'pulseGlow 2s ease-in-out infinite' }}>LIFE OS</h1>
        <div style={{ width: '40px', height: '40px', border: '3px solid rgba(34, 197, 94, 0.1)', borderTopColor: '#22c55e', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    }>
      <NutritionContent />
    </Suspense>
  );
}