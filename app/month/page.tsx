"use client";
import Sidebar from "../components/Sidebar";
import { useRouter } from "next/navigation";

import { supabase } from "../../lib/supabase";
import { useState, useEffect, useRef } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area } from 'recharts';

export default function MonthPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [chartsReady, setChartsReady] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => { const d = new Date(); d.setDate(1); return d.toISOString().split('T')[0]; });
  const [currentTime, setCurrentTime] = useState<number>(new Date().getHours() * 60 + new Date().getMinutes());
  
  // --- Data States ---
  const [monthlyTasks, setMonthlyTasks] = useState<any[]>([]);
  const [dailyTasks, setDailyTasks] = useState<any[]>([]); 
  const [newTaskText, setNewTaskText] = useState("");
  const [taskError, setTaskError] = useState(false);
  const [isHoveringGoals, setIsHoveringGoals] = useState(false);
  const [isAtBottomGoals, setIsAtBottomGoals] = useState(false);
  const [isHoveringHabits, setIsHoveringHabits] = useState(false);
  const [isAtBottomHabits, setIsAtBottomHabits] = useState(false);

  const [todosCompletedCount, setTodosCompletedCount] = useState(0);
  const [workoutsCount, setWorkoutsCount] = useState(0);
  const [maxWeight, setMaxWeight] = useState<number | null>(null);
  
  const [financeData, setFinanceData] = useState<any[]>([]);
  const [sleepData, setSleepData] = useState<any[]>([]);
  const [weightData, setWeightData] = useState<any[]>([]);
  const [nutritionData, setNutritionData] = useState<any[]>([]);
  const [dailyScoresData, setDailyScoresData] = useState<any[]>([]);
  const [weeklyScoresData, setWeeklyScoresData] = useState<any[]>([]);
  const [avgSleep, setAvgSleep] = useState<string>('0');
  
  const [routineMonthlyScore, setRoutineMonthlyScore] = useState(0);
  const [nightRoutineMonthlyScore, setNightRoutineMonthlyScore] = useState(0);
  const [habitStats, setHabitStats] = useState<any[]>([]);

  // --- UI States ---
  const [expandedChart, setExpandedChart] = useState<string | null>(null);

  // --- Calendar States ---
  const [events, setEvents] = useState<any[]>([]);
  const [selectedDayForModal, setSelectedDayForModal] = useState<string | null>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [newEvent, setNewEvent] = useState({ title: '', date: selectedDate, start: '09:00', end: '10:00', color: '#3b82f6' });
  const [eventError, setEventError] = useState(false);
  const [draggedEventId, setDraggedEventId] = useState<string | null>(null);
  const [resizingEventId, setResizingEventId] = useState<string | null>(null);
  const [isResizingTop, setIsResizingTop] = useState(false);
  const [dragGhost, setDragGhost] = useState<any>(null);
  const [draggedEventLayout, setDraggedEventLayout] = useState({ left: '4px', width: 'calc(100% - 8px)' });
  const [dragOffset, setDragOffset] = useState(0);

  // --- Journal & Summary ---
  const [journalText, setJournalText] = useState("");
  const [isJournalSaving, setIsJournalSaving] = useState(false);
  const [aiSummary, setAiSummary] = useState("");
  const [monthlyScore, setMonthlyScore] = useState(0);
  const [isSummarizing, setIsSummarizing] = useState(false);

  // --- Helpers ---
  const colorOptions = ['#3b82f6', '#a855f7', '#22c55e', '#eab308', '#ef4444', '#ec4899', '#f97316', '#14b8a6'];
  const startOfMonth = new Date(selectedDate); startOfMonth.setDate(1);
  const endOfMonth = new Date(selectedDate); endOfMonth.setMonth(endOfMonth.getMonth() + 1); endOfMonth.setDate(0);
  const daysInMonth = endOfMonth.getDate();
  const startStr = startOfMonth.toISOString().split('T')[0];
  const endStr = endOfMonth.toISOString().split('T')[0];
  const monthName = new Date(selectedDate).toLocaleString('en-US', { month: 'long', year: 'numeric' });

  const getStartOfWeek = (d: string) => { const date = new Date(d); date.setDate(date.getDate() - date.getDay()); return date; };

  // Month Lock Logic
  const todayForReview = new Date();
  const viewingMonthStart = new Date(startOfMonth.getFullYear(), startOfMonth.getMonth(), 1);
  const todayMonthStart = new Date(todayForReview.getFullYear(), todayForReview.getMonth(), 1);
  const isPastMonth = viewingMonthStart.getTime() < todayMonthStart.getTime();
  const isCurrentMonth = viewingMonthStart.getTime() === todayMonthStart.getTime();
  const daysInCurrentMonth = new Date(todayForReview.getFullYear(), todayForReview.getMonth() + 1, 0).getDate();
  const isLast3Days = todayForReview.getDate() >= (daysInCurrentMonth - 2);
  const isReviewUnlocked = isPastMonth || (isCurrentMonth && isLast3Days);

  const monthDaysArray = Array.from({ length: daysInMonth }).map((_, i) => {
    const d = new Date(startOfMonth); d.setDate(i + 1);
    return { isoStr: d.toISOString().split('T')[0], dayNum: d.getDate(), jsDay: d.getDay() };
  });

  const firstDayIndex = startOfMonth.getDay(); 
  const paddingDays = Array.from({ length: firstDayIndex }).map(() => null);

  useEffect(() => { 
    setIsMounted(true); 
    const t = setTimeout(() => setChartsReady(true), 250); 
    return () => clearTimeout(t); 
  }, []);
  
  useEffect(() => { const timer = setInterval(() => setCurrentTime(new Date().getHours() * 60 + new Date().getMinutes()), 60000); return () => clearInterval(timer); }, []);

  const changeMonth = (direction: number) => {
    const d = new Date(selectedDate); d.setMonth(d.getMonth() + direction); d.setDate(1);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const getScoreColor = (score: number) => { if (score >= 80) return '#22c55e'; if (score >= 50) return '#eab308'; return '#ef4444'; };

  const formatMarkdownText = (text: string) => {
    if (!text) return null;
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={index} style={{ color: 'var(--text-primary)' }}>
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  // --- Main Fetch ---
  useEffect(() => {
    const fetchMonthlyData = async () => {
      setIsLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/login');
        return;
      }
      const user = session.user;

      const [
        { data: mTasksData, error: mTasksError }, { data: dTasksData }, { data: todosData }, { data: eventsData }, { data: healthData },
        { data: routinesData }, { data: nightData }, { data: habitsData }, { data: habitLogsData },
        { data: workoutsData }, { data: nLogsData }, { data: fTransData },
        { data: scoresData, error: scoresError }, { data: weeklySummariesData }, { data: journalData }, { data: summaryData }
      ] = await Promise.all([
        supabase.from('tasks').select('*').eq('user_id', user.id).eq('view_mode', 'Month').gte('date', startStr).lte('date', endStr).order('created_at', { ascending: true }),
        supabase.from('tasks').select('*').eq('user_id', user.id).eq('view_mode', 'Day').gte('date', startStr).lte('date', endStr),
        supabase.from('todos').select('id').eq('user_id', user.id).eq('is_completed', true).gte('updated_at', `${startStr}T00:00:00`),
        supabase.from('calendar_events').select('*').eq('user_id', user.id).gte('start_time', `${startStr}T00:00:00`).lte('start_time', `${endStr}T23:59:59`).not('show_in_calendar', 'is', false),
        supabase.from('health_metrics').select('date, sleep_hours, weight').eq('user_id', user.id).gte('date', startStr).lte('date', endStr),
        supabase.from('morning_routines').select('completed_dates').eq('user_id', user.id),
        supabase.from('night_routines').select('completed_dates').eq('user_id', user.id),
        supabase.from('habits').select('*').eq('user_id', user.id),
        supabase.from('habit_logs').select('*').in('habit_id', (await supabase.from('habits').select('id').eq('user_id', user.id)).data?.map(h=>h.id) || []).gte('date', startStr).lte('date', endStr),
        supabase.from('logged_workouts').select('id').eq('user_id', user.id).gte('date', startStr).lte('date', endStr),
        supabase.from('nutrition_logs').select('date, calories, protein, carbs, fat').eq('user_id', user.id).gte('date', startStr).lte('date', endStr),
        supabase.from('finance_transactions').select('date, amount, type').eq('user_id', user.id).gte('date', startStr).lte('date', endStr),
        supabase.from('daily_ai_summaries').select('date, score').eq('user_id', user.id).gte('date', startStr).lte('date', endStr),
        supabase.from('weekly_ai_summaries').select('week_start_date, score').eq('user_id', user.id).gte('week_start_date', startStr).lte('week_start_date', endStr),
        supabase.from('monthly_journal').select('text').eq('user_id', user.id).eq('month_start_date', startStr).maybeSingle(),
        supabase.from('monthly_ai_summaries').select('summary_text, score').eq('user_id', user.id).eq('month_start_date', startStr).maybeSingle()
      ]);

      if (mTasksError) { alert("Supabase Fetch Error (monthly tasks): " + mTasksError.message); console.error("mTasksError:", mTasksError); }
      if (scoresError) { alert("Supabase Fetch Error (daily scores): " + scoresError.message); console.error("scoresError:", scoresError); }

      if (mTasksData) setMonthlyTasks(mTasksData);
      if (dTasksData) setDailyTasks(dTasksData);
      if (todosData) setTodosCompletedCount(todosData.length);
      if (eventsData) setEvents(eventsData);
      if (workoutsData) setWorkoutsCount(workoutsData.length);
      
      if (journalData) setJournalText(journalData.text); else setJournalText("");
      if (summaryData) { setAiSummary(summaryData.summary_text); setMonthlyScore(summaryData.score || 0); } else { setAiSummary(""); setMonthlyScore(0); }

      let maxW = 0;
      const hMap = new Map((healthData||[]).map(x => [x.date, x]));
      const fMap = new Map(); (fTransData||[]).forEach(t => { if(!fMap.has(t.date)) fMap.set(t.date, []); fMap.get(t.date).push(t); });
      const nMap = new Map(); (nLogsData||[]).forEach(t => { if(!nMap.has(t.date)) nMap.set(t.date, []); nMap.get(t.date).push(t); });
      const scMap = new Map((scoresData||[]).map(x => [x.date, x.score]));

      const sData = monthDaysArray.map(day => {
        const h = hMap.get(day.isoStr);
        if (h?.weight && h.weight > maxW) maxW = h.weight;
        return { day: day.dayNum, fullDate: day.isoStr, Sleep: h?.sleep_hours || 0, Weight: h?.weight || null };
      });
      setSleepData(sData); setWeightData(sData.filter(d => d.Weight !== null)); setMaxWeight(maxW > 0 ? maxW : null);

      const validSleepDays = sData.filter(d => d.Sleep > 0);
      setAvgSleep(validSleepDays.length ? (validSleepDays.reduce((a, b) => a + b.Sleep, 0) / validSleepDays.length).toFixed(1) : '0');

      const fData = monthDaysArray.map(day => {
        const dTrans = fMap.get(day.isoStr) || [];
        return { day: day.dayNum, fullDate: day.isoStr, Expense: dTrans.filter((t:any)=>t.type==='expense').reduce((s:number,t:any)=>s+Number(t.amount),0), Income: dTrans.filter((t:any)=>t.type==='income').reduce((s:number,t:any)=>s+Number(t.amount),0) };
      });
      setFinanceData(fData);

      const nData = monthDaysArray.map(day => {
        const dLogs = nMap.get(day.isoStr) || [];
        const pGrams = dLogs.reduce((s:number,t:any)=>s+Number(t.protein),0);
        const cGrams = dLogs.reduce((s:number,t:any)=>s+Number(t.carbs),0);
        const fGrams = dLogs.reduce((s:number,t:any)=>s+Number(t.fat),0);
        const cals = dLogs.reduce((s:number,t:any)=>s+Number(t.calories),0);
        return { 
           day: day.dayNum, fullDate: day.isoStr,
           Calories: cals, 
           ProteinCals: pGrams * 4, CarbsCals: cGrams * 4, FatCals: fGrams * 9,
           ProteinGrams: pGrams, CarbsGrams: cGrams, FatGrams: fGrams 
        };
      });
      setNutritionData(nData);

      const dScores = monthDaysArray.map((day: any) => {
        const sc = (scoresData || []).find((s: any) => s.date && s.date.split('T')[0] === day.isoStr);
        let scoreVal = sc ? (sc.score ?? 0) : 0;
        let hasSc = !!sc;
        
        // Fallback to localStorage if Supabase RLS blocked saving
        if (!hasSc) {
          try {
             const localData = window.localStorage.getItem(`ai_summary_${day.isoStr}`);
             if (localData) {
               const parsed = JSON.parse(localData);
               if (parsed && typeof parsed.score === 'number') {
                 scoreVal = parsed.score;
                 hasSc = true;
               }
             }
          } catch(e) {}
        }
        
        return { day: day.dayNum, fullDate: day.isoStr, Score: scoreVal, hasScore: hasSc };
      });
      console.log('[MonthPage] scoresData from Supabase:', scoresData, '| hasAny:', dScores.some(d => d.hasScore));
      setDailyScoresData(dScores);

      if (weeklySummariesData) {
         const wScores = weeklySummariesData.sort((a,b)=>new Date(a.week_start_date).getTime() - new Date(b.week_start_date).getTime()).map((w, i) => {
            const d = new Date(w.week_start_date);
            return { name: `W${i+1}`, fullDate: w.week_start_date, Date: `${d.getDate()}/${d.getMonth()+1}`, Score: w.score };
         });
         setWeeklyScoresData(wScores);
      }

      let mRoutCount = 0; let mRoutTotal = (routinesData?.length || 0) * daysInMonth;
      routinesData?.forEach(r => { mRoutCount += (r.completed_dates||[]).filter((d:string) => d.startsWith(startStr.slice(0,7))).length; });
      setRoutineMonthlyScore(mRoutTotal > 0 ? Math.round((mRoutCount/mRoutTotal)*100) : 0);

      let nRoutCount = 0; let nRoutTotal = (nightData?.length || 0) * daysInMonth;
      nightData?.forEach(r => { nRoutCount += (r.completed_dates||[]).filter((d:string) => d.startsWith(startStr.slice(0,7))).length; });
      setNightRoutineMonthlyScore(nRoutTotal > 0 ? Math.round((nRoutCount/nRoutTotal)*100) : 0);

      if (habitsData && habitLogsData) {
         const hStats = habitsData.map((h: any) => {
            const logsForHabit = habitLogsData.filter((l:any) => l.habit_id === h.id);
            let totalScore = 0;
            logsForHabit.forEach((l:any) => { if (l.status==='done') totalScore+=1; else if (l.status==='partial') totalScore += (l.progress/(h.goal_target||1)); });
            let target = h.freq_count * daysInMonth;
            if (h.freq_type === 'week') target = h.freq_count * 4.3;
            else if (h.freq_type === 'month') target = h.freq_count;
            const percent = Math.min((totalScore / target) * 100, 100);
            return { id: h.id, emoji: h.emoji, title: h.title, color: h.color, percent };
         });
         setHabitStats(hStats);
      }

      setIsLoading(false);
    };
    fetchMonthlyData();
  }, [selectedDate]);

  // --- Safe Chart Route Handler ---
  const handleChartClick = (data: any, route: string) => {
    if (!data) return;
    const clickedDate = data?.activePayload?.[0]?.payload?.fullDate || data?.payload?.fullDate || data?.fullDate;
    if (clickedDate) {
      window.location.href = route === 'dashboard' ? `/?date=${clickedDate}` : `/${route}?date=${clickedDate}`;
    }
  };

  // --- Handlers ---
  const addTask = async () => {
    if (!newTaskText.trim()) { setTaskError(true); setTimeout(() => setTaskError(false), 2000); return; }
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return;
    const { data } = await supabase.from('tasks').insert([{ text: newTaskText, date: startStr, view_mode: 'Month', user_id: user.id, is_completed: false }]).select();
    if (data) { setMonthlyTasks([...monthlyTasks, data[0]]); setNewTaskText(""); }
  };
  const toggleTaskStatus = async (id: string, currentStatus: boolean) => {
    setMonthlyTasks(monthlyTasks.map(t => t.id === id ? { ...t, is_completed: !currentStatus } : t));
    await supabase.from('tasks').update({ is_completed: !currentStatus }).eq('id', id);
  };
  const updateTaskField = (id: string, field: string, value: string) => { setMonthlyTasks(monthlyTasks.map(t => t.id === id ? { ...t, [field]: value } : t)); };
  const saveTaskFieldToCloud = async (id: string, field: string, value: string) => { await supabase.from('tasks').update({ [field]: value }).eq('id', id); };
  const deleteTask = async (id: string) => { await supabase.from('tasks').delete().eq('id', id); setMonthlyTasks(monthlyTasks.filter(t => t.id !== id)); };

  const handleJournalBlur = async () => {
     setIsJournalSaving(true);
     const { data: { user } } = await supabase.auth.getUser(); if (!user) return;
     const { data: existing } = await supabase.from('monthly_journal').select('id').eq('user_id', user.id).eq('month_start_date', startStr).maybeSingle();
     if (existing) { await supabase.from('monthly_journal').update({ text: journalText }).eq('id', existing.id); }
     else { await supabase.from('monthly_journal').insert([{ user_id: user.id, month_start_date: startStr, text: journalText }]); }
     setTimeout(() => setIsJournalSaving(false), 500);
  };

  const generateMonthlySummary = async () => {
    const hasAnyData = monthlyTasks.length > 0 || dailyTasks.length > 0 || todosCompletedCount > 0 || workoutsCount > 0 || financeData.some(d => d.Income > 0 || d.Expense > 0) || nutritionData.some(d => d.Calories > 0);
    
    if (!hasAnyData && journalText.trim() === "") {
       setAiSummary("**חסרים נתונים לסיכום**\n\nאי אפשר לסכם חודש ריק. הוסף משימות, אימונים, נתוני כספים או תזונה כדי שה-AI יוכל לנתח את הביצועים שלך.");
       setMonthlyScore(0);
       return;
    }

    setIsSummarizing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("No user found");

      // 1. שולפים את הפרופיל המלא (דמויות, שפה, יעדים)
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      // 2. שולפים היסטוריה של 6 החודשים הקודמים כדי לראות מגמות ארוכות טווח
      const { data: historyData } = await supabase
        .from('monthly_ai_summaries')
        .select('month_start_date, score, summary_text')
        .eq('user_id', user.id)
        .lt('month_start_date', startStr) // רק חודשים שלפני החודש הנוכחי
        .order('month_start_date', { ascending: false })
        .limit(6);

      // 3. אורזים הכל ל-Payload ושולחים ל-API שיצרנו
      const payload = {
        month: monthName, // שולח את שם החודש, למשל "March 2026"
        tasks: monthlyTasks.map(t=>({ text: t.text, completed: t.is_completed })),
        habits: habitStats.map(h => ({ title: h.title, completionPercent: h.percent })),
        health: { sleepAvg: avgSleep, maxWeight: maxWeight },
        workouts: workoutsCount,
        finance: { expense: financeData.reduce((s,d)=>s+d.Expense,0), income: financeData.reduce((s,d)=>s+d.Income,0) },
        nutrition: { avgCals: Math.round(nutritionData.reduce((s,d)=>s+d.Calories,0)/daysInMonth) },
        journal: journalText,
        profile: profile || {},        // הזרקת הפרופיל!
        history: historyData || []     // הזרקת ההיסטוריה!
      };

      const response = await fetch('/api/summarize-month', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(payload) 
      });
      
      if (!response.ok) { const errData = await response.text(); alert("Fetching Scores Failed: " + errData); throw new Error(errData || 'API HTTP Error ' + response.status); }
      const { summary, score } = await response.json();
      
      if (user && summary) {
         await supabase.from('monthly_ai_summaries').delete().eq('user_id', user.id).eq('month_start_date', startStr);
         await supabase.from('monthly_ai_summaries').insert([{ user_id: user.id, month_start_date: startStr, summary_text: summary, score: Number(score) }]);
      }
      setAiSummary(summary); setMonthlyScore(Number(score));
    } catch (error) { 
      console.error(error); 
      setAiSummary("**שגיאה ביצירת הסיכום**\n\nהייתה בעיה בתקשורת עם ה-AI. אנא ודא שהגדרת הכל נכון ב-Settings ונסה שוב.");
    } finally { setIsSummarizing(false); }
 };
  // --- DAY MODAL CALENDAR HANDLERS ---
  useEffect(() => { 
     if(selectedDayForModal && calendarRef.current) {
        const targetHour = Math.max(0, new Date().getHours() - 3);
        calendarRef.current.scrollTop = targetHour * 60;
     }
  }, [selectedDayForModal]);

  const handleAutoScroll = (e: React.DragEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>) => {
    const container = calendarRef.current; if (!container) return;
    const { top, bottom } = container.getBoundingClientRect(); const mouseY = e.clientY;
    if (mouseY < top + 60) container.scrollTop -= 15; else if (mouseY > bottom - 60) container.scrollTop += 15;
  };

  const handleGridDragOver = (e: React.DragEvent<HTMLDivElement>, targetDate: string) => {
    e.preventDefault(); if (!draggedEventId) return; handleAutoScroll(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const y = Math.max(0, e.clientY - rect.top - dragOffset);
    const roundedMins = Math.max(0, Math.floor(y / 15) * 15);
    const event = events.find(ev => ev.id === draggedEventId); if (!event) return;
    const start = new Date(event.start_time); const end = new Date(event.end_time);
    const durationMins = (end.getTime() - start.getTime()) / (1000 * 60);
    const newH = Math.floor(roundedMins / 60); const newM = roundedMins % 60;
    const newStartStr = `${targetDate}T${newH.toString().padStart(2, '0')}:${newM.toString().padStart(2, '0')}:00`;
    const tempEnd = new Date(new Date(newStartStr).getTime() + durationMins * 60000);
    const newEndStr = `${tempEnd.getFullYear()}-${(tempEnd.getMonth() + 1).toString().padStart(2, '0')}-${tempEnd.getDate().toString().padStart(2, '0')}T${tempEnd.getHours().toString().padStart(2, '0')}:${tempEnd.getMinutes().toString().padStart(2, '0')}:00`;
    
    setDragGhost((prev: any) => {
        if (prev && prev.top === roundedMins && prev.startStr === newStartStr) return prev;
        return { top: roundedMins, height: durationMins, startStr: newStartStr, endStr: newEndStr };
    });
  };

  const handleResizeMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!resizingEventId) return; handleAutoScroll(e);
    const rect = e.currentTarget.getBoundingClientRect(); const y = Math.max(0, e.clientY - rect.top); 
    const roundedMins = Math.max(0, Math.floor(y / 15) * 15); 
    
    setEvents(prevEvents => {
        const event = prevEvents.find(ev => ev.id === resizingEventId); if (!event) return prevEvents;
        const targetDate = event.start_time.split('T')[0]; 
        let newStartStr = event.start_time; let newEndStr = event.end_time;
        const currentStartMins = new Date(event.start_time).getHours() * 60 + new Date(event.start_time).getMinutes();
        const currentEndMins = new Date(event.end_time).getHours() * 60 + new Date(event.end_time).getMinutes();
        
        if (isResizingTop) {
           if (roundedMins < currentEndMins - 15) { const newH = Math.floor(roundedMins / 60); const newM = roundedMins % 60; newStartStr = `${targetDate}T${newH.toString().padStart(2, '0')}:${newM.toString().padStart(2, '0')}:00`; }
        } else {
           if (roundedMins > currentStartMins + 15) { const newH = Math.floor(roundedMins / 60); const newM = roundedMins % 60; newEndStr = `${targetDate}T${newH.toString().padStart(2, '0')}:${newM.toString().padStart(2, '0')}:00`; }
        }

        if (event.start_time === newStartStr && event.end_time === newEndStr) return prevEvents;
        return prevEvents.map(ev => ev.id === resizingEventId ? { ...ev, start_time: newStartStr, end_time: newEndStr } : ev);
    });
  };

  const handleEventDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault(); if (!draggedEventId || !dragGhost) return;
    const currentDragId = draggedEventId; const finalStart = dragGhost.startStr; const finalEnd = dragGhost.endStr;
    setEvents(events.map(ev => ev.id === currentDragId ? { ...ev, start_time: finalStart, end_time: finalEnd } : ev));
    setDraggedEventId(null); setDragGhost(null);
    await supabase.from('calendar_events').update({ start_time: finalStart, end_time: finalEnd }).eq('id', currentDragId);
  };

  const handleMouseUp = async () => {
    if (resizingEventId) {
      const currentResizeId = resizingEventId; const event = events.find(ev => ev.id === currentResizeId);
      setResizingEventId(null); setIsResizingTop(false);
      if (event) await supabase.from('calendar_events').update({ start_time: event.start_time, end_time: event.end_time }).eq('id', currentResizeId);
    }
  };

  const saveEvent = async () => {
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return;
    if (!newEvent.title.trim()) { setEventError(true); setTimeout(() => setEventError(false), 2000); return; }
    const eventStartStr = `${newEvent.date}T${newEvent.start}:00`;
    const eventEndStr = `${newEvent.date}T${newEvent.end}:00`;
    if (editingEventId) {
      await supabase.from('calendar_events').update({ title: newEvent.title, start_time: eventStartStr, end_time: eventEndStr, color: newEvent.color }).eq('id', editingEventId);
      setEvents(events.map(ev => ev.id === editingEventId ? { ...ev, title: newEvent.title, start_time: eventStartStr, end_time: eventEndStr, color: newEvent.color } : ev));
    } else {
      const { data } = await supabase.from('calendar_events').insert([{ user_id: user.id, title: newEvent.title, start_time: eventStartStr, end_time: eventEndStr, color: newEvent.color }]).select();
      if (data) setEvents([...events, data[0]]);
    }
    setIsEventModalOpen(false); setEditingEventId(null);
  };
  const deleteEvent = async (id: string) => { await supabase.from('calendar_events').delete().eq('id', id); setEvents(events.filter(e => e.id !== id)); setIsEventModalOpen(false); };

  // --- Calculations ---
  const completedDaily = dailyTasks.filter(t => t.is_completed).length;
  const totalDaily = dailyTasks.length;
  const dailyGoalsPercent = totalDaily > 0 ? Math.round((completedDaily / totalDaily) * 100) : 0;
  
  const totalExpense = financeData.reduce((s, d) => s + d.Expense, 0);
  const totalIncome = financeData.reduce((s, d) => s + d.Income, 0);
  const netFlow = totalIncome - totalExpense;

  const completedGoals = monthlyTasks.filter(t => t.is_completed).length;
  const totalGoals = monthlyTasks.length;
  const goalsPercent = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

  const maxDailyScore = dailyScoresData.length > 0 ? Math.max(...dailyScoresData.map(d => Number(d.Score) || 0)) : 0;
  const maxWeeklyScore = weeklyScoresData.length > 0 ? Math.max(...weeklyScoresData.map(d => Number(d.Score) || 0)) : 0;

  const hasFinanceData = financeData.some(d => d.Income > 0 || d.Expense > 0);
  const hasNutritionData = nutritionData.some(d => d.Calories > 0);
  const hasSleepData = sleepData.some(d => d.Sleep > 0);
  const hasWeightData = weightData.some(d => d.Weight > 0);

  const CircularProgress = ({ percent, color, size = 24 }: { percent: number, color: string, size?: number }) => (
    <div style={{ width: `${size}px`, height: `${size}px`, borderRadius: '50%', background: `conic-gradient(${color} ${percent * 3.6}deg, var(--border-subtle) 0deg)`, border: `1px solid rgba(255,255,255,0.1)`, flexShrink: 0 }} />
  );

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const isWeek = payload[0]?.payload?.name?.startsWith('W');
      const hasNutrition = payload[0]?.payload?.ProteinCals !== undefined; 

      return (
        <div style={{ backgroundColor: 'rgba(15, 15, 19, 0.95)', border: '1px solid var(--border-medium)', padding: '12px', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)', zIndex: 10000 }}>
          <p style={{ color: 'var(--text-secondary)', margin: '0 0 8px 0', fontWeight: 'bold', fontSize: '13px' }}>{isWeek ? payload[0].payload.name : `Day ${label}`}</p>
          {payload.map((entry: any, index: number) => {
            let displayValue = entry.value;
            let displayName = entry.name;
            if (entry.name === 'ProteinCals' || entry.name === 'Protein') { displayName = 'Protein'; displayValue = entry.payload.ProteinGrams + 'g'; }
            if (entry.name === 'CarbsCals' || entry.name === 'Carbs') { displayName = 'Carbs'; displayValue = entry.payload.CarbsGrams + 'g'; }
            if (entry.name === 'FatCals' || entry.name === 'Fat') { displayName = 'Fat'; displayValue = entry.payload.FatGrams + 'g'; }
            if (entry.name === 'Sleep') { displayValue = entry.value + 'h'; }
            if (entry.name === 'Weight') { displayValue = entry.value + 'kg'; }
            if (entry.name === 'Calories') { displayValue = entry.value + ' kcal'; }
            if (entry.name === 'Income' || entry.name === 'Expense') { displayValue = '₪' + entry.value; }

            return (
              <p key={index} style={{ color: entry.color, margin: '4px 0 0 0', fontSize: '13px', fontWeight: 'bold' }}>
                {displayName}: {displayValue}
              </p>
            );
          })}
          
          {hasNutrition && (
             <p style={{ color: '#3b82f6', margin: '8px 0 0 0', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)', fontSize: '13px', fontWeight: 'bold' }}>
               Total: {payload[0].payload.Calories} kcal
             </p>
          )}
          {(payload[0].name === 'Income' || payload[0].name === 'Expense' || hasNutrition || payload[0].name === 'Score') && (
             <p style={{ color: 'var(--text-muted)', margin: '8px 0 0 0', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)', fontSize: '10px', textTransform: 'uppercase' }}>Click to view data</p>
          )}
        </div>
      );
    } return null;
  };

  // Expanded Chart Renders
  const renderExpandedChart = () => {
    if (!expandedChart) return null;
    return (
      <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 15, 19, 0.95)', zIndex: 9999, display: 'flex', flexDirection: 'column', padding: '40px' }}>
         <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ color: 'var(--text-primary)', margin: 0, textTransform: 'uppercase', letterSpacing: '1px' }}>{expandedChart} Overview</h2>
            <button onClick={() => setExpandedChart(null)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: 'var(--text-primary)', padding: '12px 24px', borderRadius: '12px', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold', transition: 'all 0.2s' }} onMouseEnter={e=>e.currentTarget.style.backgroundColor='rgba(255,255,255,0.2)'} onMouseLeave={e=>e.currentTarget.style.backgroundColor='rgba(255,255,255,0.1)'}>Close ✕</button>
         </div>
         <div style={{ flex: 1, width: '100%', minHeight: 0 }}>
            {expandedChart === 'finance' && (
              <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={financeData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }} onClick={(state: any) => handleChartClick(state, 'finance')} style={{cursor: 'pointer', outline: 'none'}}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                    <XAxis dataKey="day" stroke="#94a3b8" fontSize={14} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={14} tickLine={false} axisLine={false} tickFormatter={(v) => `₪${v}`} />
                    <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'var(--border-subtle)' }} wrapperStyle={{ pointerEvents: 'none' }} />
                    <Bar dataKey="Income" fill="#22c55e" radius={[4, 4, 0, 0]} maxBarSize={60} onClick={(data: any) => handleChartClick(data, 'finance')} />
                    <Bar dataKey="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={60} onClick={(data: any) => handleChartClick(data, 'finance')} />
                 </BarChart>
              </ResponsiveContainer>
            )}
            {expandedChart === 'nutrition' && (
              <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={nutritionData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }} onClick={(state: any) => handleChartClick(state, 'nutrition')} style={{cursor: 'pointer', outline: 'none'}}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                    <XAxis dataKey="day" stroke="#94a3b8" fontSize={14} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={14} tickLine={false} axisLine={false} />
                    <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'var(--border-subtle)' }} wrapperStyle={{ pointerEvents: 'none' }} />
                    <Bar dataKey="ProteinCals" name="Protein" stackId="a" fill="#ef4444" maxBarSize={60} onClick={(data: any) => handleChartClick(data, 'nutrition')} />
                    <Bar dataKey="CarbsCals" name="Carbs" stackId="a" fill="#22c55e" maxBarSize={60} onClick={(data: any) => handleChartClick(data, 'nutrition')} />
                    <Bar dataKey="FatCals" name="Fat" stackId="a" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={60} onClick={(data: any) => handleChartClick(data, 'nutrition')} />
                 </BarChart>
              </ResponsiveContainer>
            )}
            {expandedChart === 'sleep' && (
              <ResponsiveContainer width="100%" height="100%">
                 <LineChart data={sleepData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }} onClick={(state: any) => handleChartClick(state, 'dashboard')} style={{cursor: 'pointer', outline: 'none'}}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                    <XAxis dataKey="day" stroke="#94a3b8" fontSize={14} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={14} tickLine={false} axisLine={false} domain={[0, 'dataMax + 2']} />
                    <RechartsTooltip content={<CustomTooltip />} wrapperStyle={{ pointerEvents: 'none' }} />
                    <Line type="monotone" dataKey="Sleep" stroke="#3b82f6" strokeWidth={4} activeDot={{ onClick: (e: any, payload: any) => handleChartClick(payload, 'dashboard'), r: 10, cursor: 'pointer' } as any} />
                 </LineChart>
              </ResponsiveContainer>
            )}
            {expandedChart === 'weight' && (
              <ResponsiveContainer width="100%" height="100%">
                 <LineChart data={weightData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }} onClick={(state: any) => handleChartClick(state, 'dashboard')} style={{cursor: 'pointer', outline: 'none'}}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                    <XAxis dataKey="day" stroke="#94a3b8" fontSize={14} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={14} tickLine={false} axisLine={false} domain={['dataMin - 2', 'dataMax + 2']} />
                    <RechartsTooltip content={<CustomTooltip />} wrapperStyle={{ pointerEvents: 'none' }} />
                    <Line type="monotone" dataKey="Weight" stroke="#818cf8" strokeWidth={4} activeDot={{ onClick: (e: any, payload: any) => handleChartClick(payload, 'dashboard'), r: 10, cursor: 'pointer' } as any} />
                 </LineChart>
              </ResponsiveContainer>
            )}
         </div>
      </div>
    );
  };

  return (
    <div onMouseUp={handleMouseUp} style={{ display: 'flex', backgroundColor: 'var(--bg-main)', minHeight: '100vh', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>
      {isLoading && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--bg-main)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <style>{`@keyframes pulseGlow { 0%, 100% { opacity: 1; text-shadow: 0 0 20px rgba(34, 197, 94, 0.4); transform: scale(1); } 50% { opacity: 0.7; text-shadow: 0 0 10px rgba(34, 197, 94, 0.1); transform: scale(0.98); } } @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
          <h1 style={{ color: '#22c55e', fontSize: '48px', fontWeight: 'bold', letterSpacing: '-2px', margin: '0 0 30px 0', animation: 'pulseGlow 2s ease-in-out infinite' }}>LIFE OS</h1>
          <div style={{ width: '40px', height: '40px', border: '3px solid rgba(34, 197, 94, 0.1)', borderTopColor: '#22c55e', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        </div>
      )}

      {/* EXPANDED CHART MODAL */}
      {renderExpandedChart()}

     {/* SIDEBAR - Hover to Expand */}
     <Sidebar />

      <main className="main-content" style={{ marginLeft: isSidebarOpen ? '260px' : '80px', transition: 'margin-left 0.3s ease', flex: 1, padding: '40px 60px', backgroundImage: 'radial-gradient(circle at top right, #1e1b4b22, #0f0f13)', minHeight: '100vh', overflowY: 'auto', overflowX: 'hidden' }}>  
        {/* NAV */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', marginBottom: '30px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button onClick={() => changeMonth(-1)} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', cursor: 'pointer', padding: '10px 15px', borderRadius: '12px', fontSize: '18px', transition: 'all 0.2s' }}>←</button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', backgroundColor: 'var(--bg-card)', padding: '12px 24px', borderRadius: '16px', border: '1px solid rgba(59, 130, 246, 0.3)', boxShadow: '0 0 15px rgba(59, 130, 246, 0.1)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span style={{ fontSize: '18px', fontWeight: '700', letterSpacing: '1px', color: 'var(--text-primary)', textTransform: 'uppercase' }}>{monthName}</span>
                {monthlyScore > 0 && <span style={{ fontSize: '13px', fontWeight: '900', color: getScoreColor(monthlyScore), marginTop: '2px' }}>AI Score: {monthlyScore}/100</span>}
              </div>
              <div 
                onClick={(e) => {const input = e.currentTarget.querySelector('input'); (input as any)?.showPicker(); }}
                style={{ position: 'relative', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(59, 130, 246, 0.15)', padding: '8px', borderRadius: '10px', transition: 'all 0.2s', zIndex: 10 }}
              >
                <span style={{ fontSize: '16px' }}>📅</span>
                <input type="month" value={selectedDate.slice(0,7)} onChange={(e) => { const d = new Date(e.target.value); d.setDate(1); setSelectedDate(d.toISOString().split('T')[0]); }} style={{ position: 'absolute', opacity: 0, width: '1px', height: '1px', pointerEvents: 'none', border: 0, padding: 0 }} />
              </div>
            </div>
            <button onClick={() => changeMonth(1)} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', cursor: 'pointer', padding: '10px 15px', borderRadius: '12px', fontSize: '18px', transition: 'all 0.2s' }}>→</button>
          </div>
          <div style={{ display: 'flex', gap: '4px', backgroundColor: 'var(--bg-input)', padding: '4px', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <button onClick={() => router.push('/')} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: '600', backgroundColor: 'transparent', color: 'var(--text-muted)', transition: 'all 0.3s ease' }} onMouseEnter={e => e.currentTarget.style.color = 'white'} onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}>Day</button>
            <button onClick={() => router.push('/week')} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: '600', backgroundColor: 'transparent', color: 'var(--text-muted)', transition: 'all 0.3s ease' }} onMouseEnter={e => e.currentTarget.style.color = 'white'} onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}>Week</button>
            <button style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', cursor: 'default', fontSize: '13px', fontWeight: '600', backgroundColor: 'rgba(34, 197, 94, 0.15)', color: '#22c55e', transition: 'all 0.3s ease' }}>Month</button>
          </div>
        </div>

        <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '16px' }}>
          
          {/* ROW 1: MONTHLY GOALS (4) + AI DAILY (4) + AI WEEKLY (4) */}
          <div 
            style={{ gridColumn: 'span 4', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '20px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', position: 'relative' }}
            onMouseEnter={() => setIsHoveringGoals(true)}
            onMouseLeave={() => setIsHoveringGoals(false)}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: '#22c55e', textTransform: 'uppercase', letterSpacing: '1px' }}>Monthly Goals</h3>
            </div>
            
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <input type="text" value={newTaskText} onChange={(e) => setNewTaskText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addTask()} placeholder={taskError ? "Empty!" : "Add a macro goal..."} style={{ flex: 1, backgroundColor: taskError ? 'rgba(239,68,68,0.1)' : 'rgba(15, 15, 19, 0.6)', border: taskError ? '1px solid #ef4444' : '1px solid var(--border-subtle)', borderRadius: '12px', padding: '12px 16px', color: taskError ? '#ef4444' : 'white', outline: 'none', fontSize: '14px', transition: 'all 0.3s', minWidth: 0 }} />
              <button onClick={addTask} style={{ width: '45px', height: '45px', backgroundColor: '#22c55e', color: 'var(--bg-main)', border: 'none', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontWeight: 'bold', fontSize: '24px', flexShrink: 0 }}>+</button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1, position: 'relative', minHeight: '200px' }}>
              <div 
                onScroll={(e) => {
                  const target = e.target as HTMLDivElement;
                  setIsAtBottomGoals(Math.abs(target.scrollHeight - target.clientHeight - target.scrollTop) < 2);
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto', height: '200px', paddingRight: '4px', scrollbarWidth: 'none', paddingBottom: '20px' }}
              >
                {monthlyTasks.map((task) => (
                  <div key={task.id} style={{ backgroundColor: 'rgba(15, 15, 19, 0.4)', borderRadius: '16px', padding: '16px', border: '1px solid rgba(255,255,255,0.03)', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '8px', transition: 'all 0.2s' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div onClick={() => toggleTaskStatus(task.id, task.is_completed)} style={{ width: '22px', height: '22px', borderRadius: '6px', border: '2px solid #22c55e', cursor: 'pointer', backgroundColor: task.is_completed ? '#22c55e' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.2s' }}>
                        {task.is_completed && <span style={{ color: 'var(--bg-main)', fontSize: '14px', fontWeight: 'bold' }}>✓</span>}
                      </div>
                      <input value={task.text} onChange={(e) => updateTaskField(task.id, 'text', e.target.value)} onBlur={(e) => saveTaskFieldToCloud(task.id, 'text', e.target.value)} style={{ flex: 1, background: 'none', border: 'none', color: task.is_completed ? 'var(--text-muted)' : 'var(--text-secondary)', outline: 'none', textDecoration: task.is_completed ? 'line-through' : 'none', opacity: task.is_completed ? 0.7 : 1, fontSize: '15px', fontWeight: '600', minWidth: 0, transition: 'all 0.2s' }} />
                      <button onClick={() => deleteTask(task.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '14px', opacity: 0.3, transition: 'all 0.2s' }} onMouseEnter={e=>e.currentTarget.style.opacity='1'} onMouseLeave={e=>e.currentTarget.style.opacity='0.3'}>🗑️</button>
                    </div>
                    <textarea placeholder="Action steps / Details..." value={task.description || ''} onChange={(e) => updateTaskField(task.id, 'description', e.target.value)} onBlur={(e) => saveTaskFieldToCloud(task.id, 'description', e.target.value)} style={{ width: '100%', boxSizing: 'border-box', background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '13px', paddingLeft: '34px', outline: 'none', resize: 'none', minHeight: '24px', fontFamily: 'inherit' }} />
                  </div>
                ))}
                {monthlyTasks.length === 0 && <div style={{ color: 'var(--text-muted)', fontSize: '14px', textAlign: 'center', padding: '40px 0' }}>No goals set for this month.</div>}
              </div>
              
              {/* GRADIENT SCROLL INDICATOR */}
              {monthlyTasks.length > 2 && !isAtBottomGoals && (
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '50px', background: 'linear-gradient(to top, rgba(30, 41, 59, 1) 10%, transparent)', pointerEvents: 'none', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '10px', color: '#22c55e', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold', opacity: isHoveringGoals ? 1 : 0, transition: 'opacity 0.3s' }}>
                   ↓ Scroll
                </div>
              )}
            </div>

            {/* PROGRESS BAR */}
            <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ flex: 1, height: '6px', backgroundColor: 'var(--border-subtle)', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ width: `${goalsPercent}%`, height: '100%', backgroundColor: '#22c55e', borderRadius: '3px', transition: 'width 0.5s ease-out' }} />
              </div>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-muted)' }}>{completedGoals} / {totalGoals}</div>
            </div>
          </div>

          <div style={{ gridColumn: 'span 4', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '20px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                   <h3 style={{ margin: 0, fontSize: '16px', color: '#a855f7', textTransform: 'uppercase', letterSpacing: '1px' }}>AI Daily Scores</h3>
                   {maxDailyScore > 0 && <span style={{ fontSize: '12px', color: '#a855f7', fontWeight: 'bold', background: 'rgba(168, 85, 247, 0.1)', padding: '4px 10px', borderRadius: '12px' }}>Peak: {maxDailyScore}</span>}
                </div>
                <span style={{ fontSize: '10px', color: 'var(--text-muted)', maxWidth: '150px', textAlign: 'right', lineHeight: '1.4' }}>
                  * To see scores, generate a <strong>Daily Summary</strong> on the main Day page.
                </span>
             </div>
             <div style={{ flex: 1, minHeight: '260px', width: '100%' }}>
                 {chartsReady && (
                   <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                      <AreaChart data={dailyScoresData} margin={{ top: 28, right: 10, left: -20, bottom: 0 }} onClick={(state: any) => handleChartClick(state, 'dashboard')} style={{cursor: 'pointer', outline: 'none'}}>
                         <defs>
                            <linearGradient id="monthColorScore" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#a855f7" stopOpacity={0.35}/>
                              <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                            </linearGradient>
                         </defs>
                         <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                         <XAxis dataKey="day" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} minTickGap={10} />
                         <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                         <RechartsTooltip content={<CustomTooltip />} wrapperStyle={{ pointerEvents: 'none' }} />
                         <Area
                           type="monotone"
                           dataKey="Score"
                           stroke="#a855f7"
                           strokeWidth={3}
                           fillOpacity={1}
                           fill="url(#monthColorScore)"
                           label={(props: any) => {
                             const { x, y, value, index } = props;
                             if (!dailyScoresData[index]?.hasScore && value === 0) return null;
                             // Only show label every 5 days to avoid clutter in month view
                             if (index % 3 !== 0 && index !== dailyScoresData.length - 1) return null;
                             const color = value >= 80 ? '#22c55e' : value >= 50 ? '#eab308' : '#ef4444';
                             return (
                               <text x={x} y={y - 8} fill={color} fontSize={10} fontWeight="bold" textAnchor="middle">
                                 {value}
                               </text>
                             );
                           }}
                           dot={(props: any) => {
                             const { cx, cy, index } = props;
                             const d = dailyScoresData[index];
                             if (!d?.hasScore && d.Score === 0) return <circle key={`mdot-${index}`} cx={cx} cy={cy} r={2} fill="rgba(168,85,247,0.15)" stroke="none" />;
                             const color = d.Score >= 80 ? '#22c55e' : d.Score >= 50 ? '#eab308' : '#ef4444';
                             return (
                               <g key={`mdot-g-${index}`}>
                                 <circle cx={cx} cy={cy} r={6} fill={color} fillOpacity={0.2} />
                                 <circle cx={cx} cy={cy} r={4} fill={color} stroke="white" strokeWidth={1.5} />
                               </g>
                             );
                           }}
                           activeDot={{ onClick: (e: any, payload: any) => handleChartClick(payload, 'dashboard'), cursor: 'pointer', r: 6 } as any}
                         />
                      </AreaChart>
                   </ResponsiveContainer>
                 )}
             </div>
          </div>

          <div style={{ gridColumn: 'span 4', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '20px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                   <h3 style={{ margin: 0, fontSize: '16px', color: '#a855f7', textTransform: 'uppercase', letterSpacing: '1px' }}>AI Weekly Scores</h3>
                   {maxWeeklyScore > 0 && <span style={{ fontSize: '12px', color: '#a855f7', fontWeight: 'bold', background: 'rgba(168, 85, 247, 0.1)', padding: '4px 10px', borderRadius: '12px' }}>Peak: {maxWeeklyScore}</span>}
                </div>
                <span style={{ fontSize: '10px', color: 'var(--text-muted)', maxWidth: '150px', textAlign: 'right', lineHeight: '1.4' }}>
                  * To see scores, generate a <strong>Weekly Summary</strong> on the main Week page.
                </span>
             </div>
             <div style={{ flex: 1, minHeight: '260px', width: '100%' }}>
               {weeklyScoresData.some(d => d.Score > 0) ? (
                 chartsReady && (
                   <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                      <AreaChart data={weeklyScoresData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} onClick={(state: any) => handleChartClick(state, 'week')} style={{cursor: 'pointer', outline: 'none'}}>
                         <defs>
                            <linearGradient id="colorWeeklyScore" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                            </linearGradient>
                         </defs>
                         <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                         <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                         <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                         <RechartsTooltip content={<CustomTooltip />} wrapperStyle={{ pointerEvents: 'none' }} />
                         <Area type="monotone" dataKey="Score" stroke="#a855f7" strokeWidth={3} fillOpacity={1} fill="url(#colorWeeklyScore)" activeDot={{ onClick: (e: any, payload: any) => handleChartClick(payload, 'week'), cursor: 'pointer', r: 6 } as any} />
                      </AreaChart>
                   </ResponsiveContainer>
                 )
               ) : (
                 <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '16px' }}>
                    <span style={{ fontSize: '24px', opacity: 0.5, marginBottom: '8px' }}>📅</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: '500' }}>No weekly scores yet</span>
                 </div>
               )}
             </div>
          </div>

          {/* ROW 2: HABITS (6) + KPIs (6) */}
          <div 
             style={{ gridColumn: 'span 6', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '20px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', position: 'relative' }}
             onMouseEnter={() => setIsHoveringHabits(true)}
             onMouseLeave={() => setIsHoveringHabits(false)}
          >
             <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', color: '#14b8a6', textTransform: 'uppercase', letterSpacing: '1px' }}>Habit Performance</h3>
             <div style={{ display: 'flex', flexDirection: 'column', flex: 1, position: 'relative', minHeight: '180px' }}>
               <div 
                  onScroll={(e) => {
                    const target = e.target as HTMLDivElement;
                    setIsAtBottomHabits(Math.abs(target.scrollHeight - target.clientHeight - target.scrollTop) < 2);
                  }}
                  style={{ display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto', height: '180px', paddingRight: '4px', scrollbarWidth: 'none', paddingBottom: '16px' }}
               >
                  {habitStats.map(h => (
                     <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.02)', padding: '12px 16px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.03)', flexShrink: 0 }}>
                        <div style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', paddingRight: '8px' }}>{h.emoji} {h.title}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                           <span style={{ fontSize: '13px', color: h.color, fontWeight: '800' }}>{Math.round(h.percent)}%</span>
                           <CircularProgress percent={h.percent} color={h.color} size={28} />
                        </div>
                     </div>
                  ))}
                  {habitStats.length === 0 && <div style={{ color: 'var(--text-muted)', fontSize: '14px', textAlign: 'center', padding: '20px 0' }}>No habits tracked.</div>}
               </div>

               {/* GRADIENT SCROLL INDICATOR FOR HABITS */}
               {habitStats.length > 3 && !isAtBottomHabits && (
                 <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '40px', background: 'linear-gradient(to top, rgba(30, 41, 59, 1) 10%, transparent)', pointerEvents: 'none', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '5px', color: '#14b8a6', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold', opacity: isHoveringHabits ? 1 : 0, transition: 'opacity 0.3s' }}>
                    ↓ Scroll
                 </div>
               )}
             </div>
          </div>

          <div style={{ gridColumn: 'span 6', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
             {/* GOALS HIT */}
             <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '20px', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px', letterSpacing: '0.5px' }}>Goals Hit</div>
                  <div style={{ fontSize: '28px', fontWeight: '900', color: '#22c55e' }}>{completedDaily}<span style={{fontSize:'16px', color:'var(--text-muted)'}}>/{totalDaily}</span></div>
                </div>
                <CircularProgress percent={dailyGoalsPercent} color="#22c55e" size={45} />
             </div>
             
             {/* TO-DO'S */}
             <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '20px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px', letterSpacing: '0.5px' }}>To-Do's Crushed</div>
                <div style={{ fontSize: '28px', fontWeight: '900', color: '#a855f7' }}>{todosCompletedCount}</div>
             </div>

             {/* WORKOUTS (REDESIGNED) */}
             <div 
               style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '20px', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', transition: 'all 0.2s' }}
               onClick={() => router.push('/fitness')}
               onMouseEnter={e => e.currentTarget.style.backgroundColor = 'rgba(30, 41, 59, 0.6)'}
               onMouseLeave={e => e.currentTarget.style.backgroundColor = 'var(--bg-card)'}
             >
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px', letterSpacing: '0.5px' }}>Workouts</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                     <span style={{ fontSize: '32px', fontWeight: '900', color: '#0A84FF', lineHeight: 1 }}>{workoutsCount}</span>
                  </div>
                </div>
                <div style={{ width: '48px', height: '48px', borderRadius: '16px', backgroundColor: 'rgba(10, 132, 255, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', border: '1px solid rgba(10, 132, 255, 0.3)' }}>
                  🏋️‍♂️
                </div>
             </div>

             {/* ROUTINES (REDESIGNED) */}
             <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '20px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '12px', letterSpacing: '0.5px' }}>Routines Avg</div>
                <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
                   <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                         <CircularProgress percent={routineMonthlyScore} color="#f59e0b" size={40} /> 
                         <span style={{ position: 'absolute', color: 'var(--text-primary)', fontSize: '11px', fontWeight: 'bold' }}>{routineMonthlyScore}%</span>
                      </div>
                      <span style={{color: 'var(--text-muted)', fontWeight: 'bold', fontSize: '10px', letterSpacing: '0.5px'}}>MORNING</span>
                   </div>
                   <div style={{ width: '1px', height: '30px', backgroundColor: 'rgba(255,255,255,0.1)' }}></div>
                   <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                         <CircularProgress percent={nightRoutineMonthlyScore} color="#818cf8" size={40} /> 
                         <span style={{ position: 'absolute', color: 'var(--text-primary)', fontSize: '11px', fontWeight: 'bold' }}>{nightRoutineMonthlyScore}%</span>
                      </div>
                      <span style={{color: 'var(--text-muted)', fontWeight: 'bold', fontSize: '10px', letterSpacing: '0.5px'}}>NIGHT</span>
                   </div>
                </div>
             </div>
          </div>

          {/* ROW 3: MONTHLY CALENDAR GRID */}
          <div style={{ gridColumn: 'span 12', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
               <h3 style={{ margin: 0, fontSize: '16px', color: '#3b82f6', textTransform: 'uppercase' }}>Monthly Calendar - {monthName}</h3>
            </div>
            
            <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', backgroundColor: 'var(--border-subtle)', padding: '1px', borderRadius: '16px', overflow: 'hidden' }}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                 <div key={d} style={{ backgroundColor: 'var(--bg-main)', padding: '10px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px', fontWeight: 'bold' }}>{d}</div>
              ))}
              
              {paddingDays.map((_, i) => <div key={`pad-${i}`} style={{ backgroundColor: 'var(--bg-main)', minHeight: '100px' }} />)}
              
              {monthDaysArray.map((day, dIdx) => {
                 const dayEvents = events.filter(e => e.start_time.startsWith(day.isoStr)).sort((a,b)=>new Date(a.start_time).getTime()-new Date(b.start_time).getTime());
                 const isToday = day.isoStr === new Date().toISOString().split('T')[0];
                 return (
                  <div 
                    key={`${day.isoStr}-${dIdx}`} 
                    onClick={() => setSelectedDayForModal(day.isoStr)}
                    style={{ backgroundColor: isToday ? 'rgba(34, 197, 94, 0.05)' : 'var(--bg-main)', minHeight: '100px', padding: '8px', cursor: 'pointer', transition: 'all 0.2s', borderTop: isToday ? '2px solid #22c55e' : 'none' }}
                    onMouseEnter={e => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.02)'}
                    onMouseLeave={e => e.currentTarget.style.backgroundColor = isToday ? 'rgba(34, 197, 94, 0.05)' : 'var(--bg-main)'}
                  >
                     <div style={{ color: isToday ? '#22c55e' : 'var(--text-secondary)', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>{day.dayNum}</div>
                     <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {dayEvents.slice(0, 3).map(ev => (
                           <div key={ev.id} style={{ backgroundColor: ev.color || '#3b82f6', color: 'var(--text-primary)', fontSize: '9px', padding: '2px 4px', borderRadius: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 'bold' }}>
                              {ev.title}
                           </div>
                        ))}
                        {dayEvents.length > 3 && <div style={{ color: 'var(--text-muted)', fontSize: '10px', textAlign: 'center' }}>+{dayEvents.length - 3} more</div>}
                     </div>
                  </div>
                 )
              })}
            </div>
          </div>

          {/* ROW 4: FINANCE & NUTRITION */}
          <div style={{ gridColumn: 'span 6', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '20px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                <h3 style={{ margin: 0, fontSize: '16px', color: '#eab308', textTransform: 'uppercase', letterSpacing: '1px' }}>Cash Flow (Month)</h3>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                   <div style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '16px', marginBottom: '4px' }}>
                        <div><span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 'bold' }}>Earned</span><div style={{ fontSize: '16px', color: '#22c55e', fontWeight: 'bold' }}>₪{totalIncome.toLocaleString()}</div></div>
                        <div><span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 'bold' }}>Spent</span><div style={{ fontSize: '16px', color: '#ef4444', fontWeight: 'bold' }}>₪{totalExpense.toLocaleString()}</div></div>
                      </div>
                      <div style={{ paddingTop: '4px', borderTop: '1px solid var(--border-subtle)' }}>
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 'bold' }}>Net Flow </span>
                        <span style={{ fontSize: '16px', color: netFlow >= 0 ? '#22c55e' : '#ef4444', fontWeight: 'bold' }}>{netFlow >= 0 ? '+' : ''}₪{netFlow.toLocaleString()}</span>
                      </div>
                   </div>
                   {hasFinanceData && <button onClick={() => setExpandedChart('finance')} style={{ background: 'var(--border-subtle)', border: 'none', color: 'var(--text-muted)', padding: '4px 10px', borderRadius: '8px', fontSize: '11px', cursor: 'pointer', transition: 'all 0.2s', marginTop: '2px' }} onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,0.1)'} onMouseLeave={e=>e.currentTarget.style.background='var(--border-subtle)'}>⤢ Expand</button>}
                </div>
             </div>
             <div style={{ flex: 1, minHeight: '200px', width: '100%' }}>
               {hasFinanceData ? (
                 chartsReady && (
                   <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                      <BarChart data={financeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} onClick={(state: any) => handleChartClick(state, 'finance')} style={{cursor: 'pointer', outline: 'none'}}>
                         <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                         <XAxis dataKey="day" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} minTickGap={10} />
                         <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `₪${v}`} />
                         <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} wrapperStyle={{ pointerEvents: 'none' }} />
                        <Bar dataKey="Income" fill="#22c55e" radius={[4, 4, 0, 0]} maxBarSize={15} onClick={(data: any) => handleChartClick(data, 'finance')} />
                        <Bar dataKey="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={15} onClick={(data: any) => handleChartClick(data, 'finance')} />
                      </BarChart>
                   </ResponsiveContainer>
                 )
               ) : (
                 <div onClick={() => router.push('/finance')} style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '16px', cursor: 'pointer', transition: 'all 0.2s' }} onMouseEnter={e=>e.currentTarget.style.backgroundColor='rgba(255,255,255,0.02)'} onMouseLeave={e=>e.currentTarget.style.backgroundColor='transparent'}>
                    <span style={{ fontSize: '24px', opacity: 0.5, marginBottom: '8px' }}>💰</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: '500' }}>No finance data. Click to add.</span>
                 </div>
               )}
             </div>
          </div>

          <div style={{ gridColumn: 'span 6', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '20px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
               <h3 style={{ margin: 0, fontSize: '16px', color: '#22c55e', textTransform: 'uppercase', letterSpacing: '1px' }}>Nutrition Overview</h3>
               {hasNutritionData && <button onClick={() => setExpandedChart('nutrition')} style={{ background: 'var(--border-subtle)', border: 'none', color: 'var(--text-muted)', padding: '4px 10px', borderRadius: '8px', fontSize: '11px', cursor: 'pointer', transition: 'all 0.2s' }} onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,0.1)'} onMouseLeave={e=>e.currentTarget.style.background='var(--border-subtle)'}>⤢ Expand</button>}
             </div>
             <div style={{ flex: 1, minHeight: '200px', width: '100%' }}>
               {hasNutritionData ? (
                 chartsReady && (
                   <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                     <BarChart data={nutritionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} onClick={(state: any) => handleChartClick(state, 'nutrition')} style={{cursor: 'pointer', outline: 'none'}}>
                         <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                         <XAxis dataKey="day" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} minTickGap={10} />
                         <YAxis yAxisId="left" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                         <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} wrapperStyle={{ pointerEvents: 'none' }} />
                        <Bar yAxisId="left" dataKey="ProteinCals" name="Protein" stackId="a" fill="#ef4444" maxBarSize={20} onClick={(data: any) => handleChartClick(data, 'nutrition')} />
                        <Bar yAxisId="left" dataKey="CarbsCals" name="Carbs" stackId="a" fill="#22c55e" maxBarSize={20} onClick={(data: any) => handleChartClick(data, 'nutrition')} />
                        <Bar yAxisId="left" dataKey="FatCals" name="Fat" stackId="a" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={20} onClick={(data: any) => handleChartClick(data, 'nutrition')} />
                      </BarChart>
                   </ResponsiveContainer>
                 )
               ) : (
                 <div onClick={() => router.push('/nutrition')} style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '16px', cursor: 'pointer', transition: 'all 0.2s' }} onMouseEnter={e=>e.currentTarget.style.backgroundColor='rgba(255,255,255,0.02)'} onMouseLeave={e=>e.currentTarget.style.backgroundColor='transparent'}>
                    <span style={{ fontSize: '24px', opacity: 0.5, marginBottom: '8px' }}>🥗</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: '500' }}>No nutrition logged. Click to add.</span>
                 </div>
               )}
             </div>
          </div>

          {/* ROW 5: SLEEP & WEIGHT */}
          <div style={{ gridColumn: 'span 6', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '20px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                   <h3 style={{ margin: 0, fontSize: '16px', color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '1px' }}>Sleep (Hours)</h3>
                   {hasSleepData && <span style={{ fontSize: '12px', color: '#3b82f6', fontWeight: 'bold', background: 'rgba(59,130,246,0.1)', padding: '4px 10px', borderRadius: '12px' }}>Avg: {avgSleep}h</span>}
                </div>
                {hasSleepData && <button onClick={() => setExpandedChart('sleep')} style={{ background: 'var(--border-subtle)', border: 'none', color: 'var(--text-muted)', padding: '4px 10px', borderRadius: '8px', fontSize: '11px', cursor: 'pointer', transition: 'all 0.2s' }} onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,0.1)'} onMouseLeave={e=>e.currentTarget.style.background='var(--border-subtle)'}>⤢ Expand</button>}
             </div>
             <div style={{ flex: 1, minHeight: '180px', width: '100%' }}>
               {hasSleepData ? (
                 chartsReady && (
                   <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                      <LineChart data={sleepData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} onClick={(state: any) => handleChartClick(state, 'dashboard')} style={{cursor: 'pointer', outline: 'none'}}>
                         <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                         <XAxis dataKey="day" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} minTickGap={10} />
                         <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} domain={[0, 'dataMax + 2']} />
                         <RechartsTooltip content={<CustomTooltip />} wrapperStyle={{ pointerEvents: 'none' }} />
                         <Line type="monotone" dataKey="Sleep" stroke="#3b82f6" strokeWidth={2} dot={{ r: 2, fill: 'var(--bg-main)', stroke: '#3b82f6', strokeWidth: 2 }} activeDot={{ onClick: (e: any, payload: any) => handleChartClick(payload, 'dashboard'), cursor: 'pointer', r: 6 } as any} />
                      </LineChart>
                   </ResponsiveContainer>
                 )
               ) : (
                 <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '16px' }}>
                    <span style={{ fontSize: '24px', opacity: 0.5, marginBottom: '8px' }}>🛌</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: '500' }}>No sleep data tracked yet</span>
                 </div>
               )}
             </div>
          </div>

          <div style={{ gridColumn: 'span 6', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '20px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                   <h3 style={{ margin: 0, fontSize: '16px', color: '#818cf8', textTransform: 'uppercase', letterSpacing: '1px' }}>Weight (Kg)</h3>
                   {maxWeight && <span style={{ fontSize: '12px', color: '#ef4444', fontWeight: 'bold', background: 'rgba(239,68,68,0.1)', padding: '4px 10px', borderRadius: '12px' }}>Peak: {maxWeight}kg</span>}
                </div>
                {hasWeightData && <button onClick={() => setExpandedChart('weight')} style={{ background: 'var(--border-subtle)', border: 'none', color: 'var(--text-muted)', padding: '4px 10px', borderRadius: '8px', fontSize: '11px', cursor: 'pointer', transition: 'all 0.2s' }} onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,0.1)'} onMouseLeave={e=>e.currentTarget.style.background='var(--border-subtle)'}>⤢ Expand</button>}
             </div>
             <div style={{ flex: 1, minHeight: '180px', width: '100%' }}>
               {hasWeightData ? (
                 chartsReady && (
                   <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                      <LineChart data={weightData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} onClick={(state: any) => handleChartClick(state, 'dashboard')} style={{cursor: 'pointer', outline: 'none'}}>
                         <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                         <XAxis dataKey="day" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} minTickGap={10} />
                         <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} domain={['dataMin - 2', 'dataMax + 2']} />
                         <RechartsTooltip content={<CustomTooltip />} wrapperStyle={{ pointerEvents: 'none' }} />
                         <Line type="monotone" dataKey="Weight" stroke="#818cf8" strokeWidth={2} dot={{ r: 2, fill: 'var(--bg-main)', stroke: '#818cf8', strokeWidth: 2 }} activeDot={{ onClick: (e: any, payload: any) => handleChartClick(payload, 'dashboard'), cursor: 'pointer', r: 6 } as any} />
                      </LineChart>
                   </ResponsiveContainer>
                 )
               ) : (
                 <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '16px' }}>
                    <span style={{ fontSize: '24px', opacity: 0.5, marginBottom: '8px' }}>⚖️</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: '500' }}>No weight data tracked yet</span>
                 </div>
               )}
             </div>
          </div>

          {/* ROW 6: MONTHLY REVIEW ZONE (LOCKED) */}
          <div style={{ gridColumn: '1 / -1', position: 'relative', display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '50px' }}>
            
            {!isReviewUnlocked && (
              <div style={{ position: 'absolute', inset: 0, zIndex: 20, backdropFilter: 'blur(6px)', backgroundColor: 'var(--bg-input)', borderRadius: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border-subtle)' }}>
                <span style={{ fontSize: '48px', marginBottom: '16px' }}>🔒</span>
                <h3 style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '20px', letterSpacing: '1px', textTransform: 'uppercase' }}>Locked Until Month End</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '8px' }}>Monthly Review & Debrief open during the last 3 days of the month.</p>
              </div>
            )}

            <div style={{ backgroundColor: 'rgba(236, 72, 153, 0.05)', borderRadius: '24px', padding: '30px', border: '1px solid rgba(236, 72, 153, 0.2)', opacity: isReviewUnlocked ? 1 : 0.4, pointerEvents: isReviewUnlocked ? 'auto' : 'none' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ margin: 0, fontSize: '18px', color: '#ec4899', textTransform: 'uppercase', letterSpacing: '1px' }}>Month-End Review</h3>
                  <div style={{ fontSize: '12px', color: isJournalSaving ? '#ec4899' : 'var(--text-muted)' }}>{isJournalSaving ? 'Saving...' : 'Saved'}</div>
               </div>
               <div style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '16px', lineHeight: '1.6' }}>
                  <strong>Prompt:</strong> Zoom out. Look at the 30 days above. Did you move closer to your macro goals? What is the ONE massive focus for next month?
               </div>
               <textarea 
                  value={journalText} onChange={(e) => setJournalText(e.target.value)} onBlur={handleJournalBlur}
                  placeholder="Write your monthly reflection here..."
                  style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '16px', padding: '16px', color: 'var(--text-primary)', outline: 'none', fontSize: '14px', resize: 'vertical', minHeight: '150px', fontFamily: 'inherit', lineHeight: '1.6' }}
               />
            </div>

            <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)', opacity: isReviewUnlocked ? 1 : 0.4, pointerEvents: isReviewUnlocked ? 'auto' : 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <h3 style={{ margin: 0, fontSize: '20px', color: '#a855f7', textTransform: 'uppercase', letterSpacing: '1px' }}>🧠 AI Monthly Debrief</h3>
                    <button onClick={generateMonthlySummary} disabled={isSummarizing} style={{ backgroundColor: 'rgba(168, 85, 247, 0.1)', color: '#a855f7', border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '12px', padding: '10px 20px', cursor: isSummarizing ? 'wait' : 'pointer', fontWeight: 'bold', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ animation: isSummarizing ? 'spin 1s linear infinite' : 'none', display: 'inline-block' }}>🔄</span> {isSummarizing ? 'Analyzing Month...' : 'Generate Monthly Summary'}
                    </button>
                </div>

                {isSummarizing ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', padding: '40px 0', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ width: '40px', height: '40px', border: '3px solid rgba(168, 85, 247, 0.2)', borderTopColor: '#a855f7', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                      <div style={{ color: '#a855f7', fontSize: '14px', fontWeight: 'bold' }}>Processing 30 days of data...</div>
                  </div>
                ) : (
                    aiSummary ? (
                      <div dir="ltr" style={{ position: 'relative', backgroundColor: 'rgba(255,255,255,0.02)', padding: '30px', borderRadius: '16px', border: '1px solid var(--border-subtle)' }}>
                         {monthlyScore > 0 && (
                            <div style={{ position: 'absolute', top: '30px', right: '30px', textAlign: 'center', backgroundColor: 'rgba(0,0,0,0.6)', padding: '10px 20px', borderRadius: '16px', border: '1px solid var(--border-subtle)', zIndex: 10 }}>
                               <div style={{ color: 'var(--text-muted)', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px' }}>Monthly Score</div>
                               <div style={{ color: getScoreColor(monthlyScore), fontSize: '32px', fontWeight: '900' }}>{monthlyScore}<span style={{fontSize: '14px', color: 'var(--text-muted)'}}>/100</span></div>
                            </div>
                         )}
                        <div style={{ color: 'var(--text-primary)', fontSize: '16px', lineHeight: '1.8', fontFamily: 'system-ui, -apple-system, sans-serif', paddingRight: monthlyScore > 0 ? '120px' : '0', whiteSpace: 'pre-wrap' }}>
                             {formatMarkdownText(aiSummary)}
                         </div>
                      </div>
                    ) : (
                       <div style={{ color: 'var(--text-muted)', fontSize: '14px', textAlign: 'center', padding: '40px 0' }}>Click to analyze your macro trends for the month.</div>
                    )
                )}
            </div>
          </div>

        </div>

        {/* --- WEEK MODAL --- */}
        {selectedDayForModal && (() => {
          const modalStartOfWeek = getStartOfWeek(selectedDayForModal);
          const modalWeekDays = Array.from({ length: 7 }).map((_, i) => {
             const d = new Date(modalStartOfWeek); d.setDate(d.getDate() + i);
             return { isoStr: d.toISOString().split('T')[0], shortName: d.toLocaleDateString('en-US', { weekday: 'short' }), dateDisplay: `${d.getDate()}/${d.getMonth()+1}` };
          });
          return (
            <div onClick={() => setSelectedDayForModal(null)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
               <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: '1200px', height: '85vh', backgroundColor: 'var(--bg-main)', borderRadius: '24px', border: '1px solid var(--border-medium)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                  <div style={{ padding: '20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.02)' }}>
                     <h3 style={{ margin: 0, color: '#3b82f6', fontSize: '18px' }}>
                        {monthName} | Week of {modalWeekDays[0].dateDisplay} - {modalWeekDays[6].dateDisplay}
                     </h3>
                     <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={() => { setEditingEventId(null); setNewEvent({ title: '', date: selectedDayForModal, start: '09:00', end: '10:00', color: '#3b82f6' }); setIsEventModalOpen(true); }} style={{ backgroundColor: '#3b82f6', color: 'var(--text-primary)', border: 'none', borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}>+ New Event</button>
                        <button onClick={() => setSelectedDayForModal(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '18px', cursor: 'pointer' }}>✕</button>
                     </div>
                  </div>
                  
                  <div ref={calendarRef} style={{ flex: 1, overflowY: 'auto', overflowX: 'auto', position: 'relative', display: 'flex', backgroundColor: 'var(--bg-main)' }}>
                     <div style={{ width: '45px', flexShrink: 0, borderRight: '1px solid var(--border-subtle)', position: 'sticky', left: 0, backgroundColor: 'var(--bg-main)', zIndex: 30, height: '1477px' }}>
                       <div style={{ height: '37px', borderBottom: '1px solid var(--border-subtle)' }}></div>
                       <div style={{ position: 'relative', height: '1440px' }}>
                         {Array.from({ length: 24 }).map((_, hour) => (
                           <div key={`modal-time-${hour}`} style={{ position: 'absolute', top: `${hour * 60}px`, left: 0, right: 0, height: '60px', borderTop: '1px solid var(--border-subtle)', boxSizing: 'border-box' }}>
                             <div style={{ fontSize: '10px', color: 'var(--text-muted)', textAlign: 'center', backgroundColor: 'var(--bg-main)', width: 'fit-content', margin: '-7px auto 0 auto', padding: '0 2px' }}>{hour.toString().padStart(2, '0')}:00</div>
                           </div>
                         ))}
                       </div>
                     </div>

                     {modalWeekDays.map(day => {
                        const dayEvents = events.filter(e => e.start_time.startsWith(day.isoStr));
                        
                        // Sweep-Line Algorithm for Events (No overlap fixed)
                        const getProcessedEvents = (eventsArr: any[]) => {
                            if (!eventsArr || eventsArr.length === 0) return [];
                            const clonedEvents = eventsArr.map(ev => ({ ...ev }));
                            const sorted = clonedEvents.sort((a, b) => {
                                const startA = new Date(a.start_time).getTime();
                                const startB = new Date(b.start_time).getTime();
                                if (startA !== startB) return startA - startB;
                                const endA = new Date(a.end_time).getTime();
                                const endB = new Date(b.end_time).getTime();
                                return endB - endA;
                            });

                            const clusters: any[][] = [];
                            let currentCluster: any[] = [];
                            let clusterEnd = 0;

                            sorted.forEach(ev => {
                                const start = new Date(ev.start_time).getTime();
                                const end = new Date(ev.end_time).getTime();
                                if (currentCluster.length === 0) { currentCluster.push(ev); clusterEnd = end; }
                                else if (start < clusterEnd) { currentCluster.push(ev); clusterEnd = Math.max(clusterEnd, end); }
                                else { clusters.push(currentCluster); currentCluster = [ev]; clusterEnd = end; }
                            });
                            if (currentCluster.length > 0) clusters.push(currentCluster);

                            const processed: any[] = [];
                            clusters.forEach(cluster => {
                                const columns: any[][] = [];
                                cluster.forEach(ev => {
                                    let placed = false;
                                    for (let i = 0; i < columns.length; i++) {
                                        const lastInCol = columns[i][columns[i].length - 1];
                                        if (new Date(lastInCol.end_time).getTime() <= new Date(ev.start_time).getTime()) {
                                            columns[i].push(ev); ev.colIndex = i; placed = true; break;
                                        }
                                    }
                                    if (!placed) { ev.colIndex = columns.length; columns.push([ev]); }
                                });
                                const totalColsInCluster = columns.length;
                                cluster.forEach(ev => { ev.totalCols = totalColsInCluster; processed.push(ev); });
                            });
                            return processed;
                        };

                        const processedModalEvents = getProcessedEvents(dayEvents);
                        const isToday = day.isoStr === new Date().toISOString().split('T')[0];
                        
                        return (
                          <div key={day.isoStr} style={{ flex: 1, minWidth: '140px', borderRight: '1px solid var(--border-subtle)', position: 'relative', height: '1477px' }}>
                            <div style={{ position: 'sticky', top: 0, zIndex: 25, backgroundColor: isToday ? 'rgba(34, 197, 94, 0.15)' : 'var(--bg-main)', color: isToday ? '#22c55e' : 'var(--text-secondary)', textAlign: 'center', fontSize: '12px', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)', fontWeight: isToday ? 'bold' : 'normal' }}>
                              {`${day.shortName} ${day.dateDisplay}`}
                            </div>
                            <div style={{ position: 'relative', height: '1440px', cursor: resizingEventId ? 'ns-resize' : 'default' }} onDragOver={(e) => handleGridDragOver(e, day.isoStr)} onDrop={handleEventDrop} onMouseMove={handleResizeMove}>
                              {Array.from({ length: 24 }).map((_, hour) => (
                                <div key={`bg-${day.isoStr}-${hour}`} style={{ position: 'absolute', top: `${hour * 60}px`, left: 0, width: '100%', height: '1px', backgroundColor: 'var(--border-subtle)', pointerEvents: 'none' }} />
                              ))}
                              {isToday && (
                                <>
                                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: `${currentTime}px`, backgroundColor: 'rgba(34, 197, 94, 0.05)', zIndex: 1 }} />
                                  <div style={{ position: 'absolute', top: `${currentTime}px`, left: 0, right: 0, height: '2px', backgroundColor: '#22c55e', zIndex: 15 }} />
                                </>
                              )}
                              {draggedEventId && dragGhost && dragGhost.startStr.startsWith(day.isoStr) && (
                                <div style={{ position: 'absolute', top: `${dragGhost.top}px`, left: draggedEventLayout.left, width: draggedEventLayout.width, height: `${dragGhost.height}px`, backgroundColor: events.find(e => e.id === draggedEventId)?.color || '#3b82f6', borderRadius: '8px', padding: '6px', color: 'var(--text-primary)', zIndex: 50, opacity: 0.8, border: '2px dashed white', pointerEvents: 'none', boxSizing: 'border-box', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
                                  <div style={{ fontSize: '10px', fontWeight: 'bold' }}>{dragGhost.startStr.split('T')[1].slice(0,5)} - {dragGhost.endStr.split('T')[1].slice(0,5)}</div>
                                </div>
                              )}
                              {processedModalEvents.map(event => {
                                  const start = new Date(event.start_time); const end = new Date(event.end_time);
                                  const top = (start.getHours() * 60 + start.getMinutes()); const height = ((end.getTime() - start.getTime()) / (1000 * 60));
                                  const cols = event.totalCols || 1; const colIdx = event.colIndex || 0;
                                  const widthPercentage = `calc((100% / ${cols}) - 6px)`;
                                  const leftPosition = `calc(((100% / ${cols}) * ${colIdx}) + 3px)`;

                                  return (
                                    <div key={event.id} draggable={!resizingEventId} onDragStart={(e) => { e.stopPropagation(); setDraggedEventId(event.id); const rect = e.currentTarget.getBoundingClientRect(); setDragOffset(e.clientY - rect.top); setDraggedEventLayout({ left: leftPosition, width: widthPercentage }); const canvas = document.createElement('canvas'); canvas.width = 1; canvas.height = 1; e.dataTransfer.setDragImage(canvas, 0, 0); e.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => { setDraggedEventId(null); setDragGhost(null); }} style={{ position: 'absolute', top: `${top}px`, left: leftPosition, width: widthPercentage, height: `${height}px`, backgroundColor: event.color || '#3b82f6', borderRadius: '8px', color: 'var(--text-primary)', zIndex: draggedEventId === event.id ? 1 : 10, opacity: draggedEventId === event.id ? 0.4 : 1, border: '1px solid rgba(0,0,0,0.3)', boxShadow: '0 2px 5px rgba(0,0,0,0.5)', padding: '4px 6px', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxSizing: 'border-box' }}>
                                      <div onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); setResizingEventId(event.id); setIsResizingTop(true); }} style={{ height: '8px', cursor: 'ns-resize', width: '100%', flexShrink: 0 }} />
                                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', overflow: 'hidden' }}>
                                         <div style={{ fontWeight: 'bold', fontSize: '10px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'flex', justifyContent: 'space-between' }}>
                                           <span>{event.title}</span>
                                           <div style={{ display: 'flex', gap: '4px' }}>
                                              <span onClick={(e) => { e.stopPropagation(); setEditingEventId(event.id); setNewEvent({ title: event.title, date: event.start_time.split('T')[0], start: event.start_time.split('T')[1].slice(0,5), end: event.end_time.split('T')[1].slice(0,5), color: event.color || '#3b82f6' }); setIsEventModalOpen(true); }} style={{ cursor: 'pointer', fontSize: '10px' }}>✏️</span>
                                              <span onClick={(e) => { e.stopPropagation(); deleteEvent(event.id); }} style={{ cursor: 'pointer', fontSize: '10px' }}>✕</span>
                                           </div>
                                         </div>
                                         <div style={{ opacity: 0.8, fontSize: '9px' }}>{start.getHours().toString().padStart(2,'0')}:{start.getMinutes().toString().padStart(2,'0')}</div>
                                      </div>
                                      <div onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); setResizingEventId(event.id); setIsResizingTop(false); }} style={{ height: '8px', cursor: 'ns-resize', width: '100%', flexShrink: 0 }} />
                                    </div>
                                  )
                              })}
                            </div>
                          </div>
                        );
                     })}
                  </div>
               </div>
            </div>
          );
        })()}

        {/* --- EVENT MODAL --- */}
        {isEventModalOpen && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div style={{ backgroundColor: 'var(--bg-main)', width: '100%', maxWidth: '350px', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-medium)', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ margin: '0 0 20px 0', color: 'var(--text-primary)', fontSize: '18px' }}>{editingEventId ? 'Edit Event' : 'Add Event'}</h3>
              <input type="text" placeholder={eventError ? "Title is required!" : "Event Title"} value={newEvent.title} onChange={(e) => setNewEvent({...newEvent, title: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: eventError ? 'rgba(239, 68, 68, 0.1)' : '#2c2c2e', border: eventError ? '1px solid #ef4444' : 'none', borderRadius: '12px', color: eventError ? '#ef4444' : 'white', padding: '12px', fontSize: '14px', marginBottom: '16px', outline: 'none' }} />
              <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Date</label>
                  <input type="date" value={newEvent.date} onChange={(e) => setNewEvent({...newEvent, date: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '12px', outline: 'none', cursor: 'pointer' }} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Start</label>
                  <input type="time" value={newEvent.start} onChange={(e) => setNewEvent({...newEvent, start: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '16px', outline: 'none', cursor: 'pointer' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>End</label>
                  <input type="time" value={newEvent.end} onChange={(e) => setNewEvent({...newEvent, end: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '16px', outline: 'none', cursor: 'pointer' }} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
                {colorOptions.map(color => (
                  <div key={color} onClick={() => setNewEvent({...newEvent, color})} style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: color, cursor: 'pointer', border: newEvent.color === color ? '2px solid white' : '2px solid transparent', transition: 'all 0.2s' }} />
                ))}
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={() => setIsEventModalOpen(false)} style={{ flex: 1, background: 'none', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                <button onClick={saveEvent} style={{ flex: 2, backgroundColor: newEvent.color, color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold' }}>Save</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}