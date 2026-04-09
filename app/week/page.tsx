"use client";
import Sidebar from "../components/Sidebar";
import { useRouter } from "next/navigation";

import { supabase } from "../../lib/supabase";
import { useState, useEffect, useRef } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, LineChart, Line, ComposedChart, AreaChart, Area } from 'recharts';

export default function WeekPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [currentTime, setCurrentTime] = useState<number>(new Date().getHours() * 60 + new Date().getMinutes());

  // Goals UI helpers (match month behavior)
  const [isHoveringGoals, setIsHoveringGoals] = useState(false);
  const [isAtBottomGoals, setIsAtBottomGoals] = useState(false);

  // --- Data States ---
  const [weeklyTasks, setWeeklyTasks] = useState<any[]>([]);
  const [dailyTasks, setDailyTasks] = useState<any[]>([]);
  const [newTaskText, setNewTaskText] = useState("");
  const [taskError, setTaskError] = useState(false);
  const [todosCompletedCount, setTodosCompletedCount] = useState(0);
  const [workoutsCount, setWorkoutsCount] = useState(0);
  const [maxWeight, setMaxWeight] = useState<number | null>(null);
  const [avgSleep, setAvgSleep] = useState<string | null>(null);

  const [financeData, setFinanceData] = useState<any[]>([]);
  const [sleepData, setSleepData] = useState<any[]>([]);
  const [weightData, setWeightData] = useState<any[]>([]);
  const [nutritionData, setNutritionData] = useState<any[]>([]);
  const [dailyScoresData, setDailyScoresData] = useState<any[]>([]);

  const [routineStats, setRoutineStats] = useState<any[]>([]);
  const [nightRoutineStats, setNightRoutineStats] = useState<any[]>([]);
  const [habitStats, setHabitStats] = useState<any[]>([]);
  const [badHabits, setBadHabits] = useState<any[]>([]);

  // --- Calendar States ---
  const calendarRef = useRef<HTMLDivElement>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [newEvent, setNewEvent] = useState({ title: '', date: selectedDate, start: '09:00', end: '10:00', color: '#3b82f6' });
  const [eventError, setEventError] = useState(false);

  const [draggedEventId, setDraggedEventId] = useState<string | null>(null);
  const [resizingEventId, setResizingEventId] = useState<string | null>(null);
  const [isResizingTop, setIsResizingTop] = useState(false);
  const [dragGhost, setDragGhost] = useState<any>(null);
  const [dragOffset, setDragOffset] = useState(0);

  // --- Journal & Summary ---
  const [journalText, setJournalText] = useState("");
  const [isJournalSaving, setIsJournalSaving] = useState(false);
  const [aiSummary, setAiSummary] = useState("");
  const [weeklyScore, setWeeklyScore] = useState(0);
  const [isSummarizing, setIsSummarizing] = useState(false);

  // --- Helpers ---
  const colorOptions = ['#3b82f6', '#a855f7', '#22c55e', '#eab308', '#ef4444', '#ec4899', '#f97316', '#14b8a6'];
  const getStartOfWeek = (d: string) => { const date = new Date(d); date.setDate(date.getDate() - date.getDay()); return date; };
  const getEndOfWeek = (d: string) => { const date = new Date(d); date.setDate(date.getDate() + (6 - date.getDay())); return date; };
  const formatDateDisplay = (dateStr: string) => { const date = new Date(dateStr); return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`; };

  const currentStartOfWeek = getStartOfWeek(selectedDate);
  const currentEndOfWeek = getEndOfWeek(selectedDate);
  const startStr = currentStartOfWeek.toISOString().split('T')[0];
  const endStr = currentEndOfWeek.toISOString().split('T')[0];

  const weekDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(currentStartOfWeek); d.setDate(d.getDate() + i);
    return { isoStr: d.toISOString().split('T')[0], shortName: d.toLocaleDateString('en-US', { weekday: 'short' }), dateDisplay: `${d.getDate()}/${d.getMonth() + 1}` };
  });

  const todayForReview = new Date();
  const todayStartOfWeek = getStartOfWeek(todayForReview.toISOString().split('T')[0]);
  const isPastWeek = currentStartOfWeek.getTime() < todayStartOfWeek.getTime();
  const isCurrentWeek = currentStartOfWeek.getTime() === todayStartOfWeek.getTime();
  const isRealWeekend = todayForReview.getDay() === 5 || todayForReview.getDay() === 6;
  const isReviewUnlocked = isPastWeek || (isCurrentWeek && isRealWeekend);

  useEffect(() => { const timer = setInterval(() => setCurrentTime(new Date().getHours() * 60 + new Date().getMinutes()), 60000); return () => clearInterval(timer); }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (calendarRef.current) {
        const currentHour = new Date().getHours();
        const targetHour = Math.max(0, currentHour - 3);
        calendarRef.current.scrollTop = targetHour * 60;
      }
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const formatMarkdownText = (text: string) => {
    if (!text) return null;
    return text.split('\n').map((line, i) => {
      if (line.trim() === '') return <div key={i} style={{ height: '16px' }} />;
      const parts = line.split(/(\*\*.*?\*\*)/g);
      const isHeading = line.trim().startsWith('**') && line.trim().endsWith('**');
      return (
        <div key={i} style={{ marginBottom: isHeading ? '12px' : '8px', marginTop: isHeading && i > 0 ? '24px' : '0', paddingRight: isHeading ? '0' : '16px', borderRight: isHeading ? 'none' : '2px solid rgba(168, 85, 247, 0.3)', color: isHeading ? '#c084fc' : 'var(--text-secondary)', fontSize: isHeading ? '18px' : '15px' }}>
          {parts.map((part, index) => {
            if (part.startsWith('**') && part.endsWith('**')) return <strong key={index} style={{ fontWeight: '900', letterSpacing: '0.5px', color: '#c084fc' }}>{part.slice(2, -2)}</strong>;
            return <span key={index}>{part}</span>;
          })}
        </div>
      );
    });
  };

  const getScoreColor = (score: number) => { if (score >= 80) return '#22c55e'; if (score >= 50) return '#eab308'; return '#ef4444'; };

  // Navigate from charts to the specific day.
  const handleDayChartClick = (data: any, route: 'finance' | 'nutrition' | 'dashboard') => {
    const clickedDate =
      data?.activePayload?.[0]?.payload?.fullDate ??
      data?.payload?.fullDate ??
      data?.fullDate ??
      null;

    if (!clickedDate) return;

    if (route === 'dashboard') {
      router.push(`/?date=${encodeURIComponent(clickedDate)}`);
    } else {
      router.push(`/${route}?date=${encodeURIComponent(clickedDate)}`);
    }
  };

  // Reusable No Data Fallback UI
  const NoDataFallback = ({ message, icon }: { message: string, icon: string }) => (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', backgroundColor: 'rgba(255,255,255,0.01)', borderRadius: '16px', border: '1px dashed var(--border-subtle)' }}>
      <span style={{ fontSize: '24px', marginBottom: '8px', opacity: 0.5 }}>{icon}</span>
      <span style={{ fontSize: '13px', fontWeight: '500' }}>{message}</span>
    </div>
  );

  // --- Main Fetch ---
  useEffect(() => {
    const fetchWeeklyData = async () => {
      setIsLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/login');
        return;
      }
      const user = session.user;

      const [
        { data: weeklyTasksData, error: weeklyTasksError }, { data: dailyTasksData }, { data: todosData }, { data: eventsData }, { data: healthData },
        { data: routinesData }, { data: nightData }, { data: habitsData }, { data: habitLogsData },
        { data: badHabitsData }, { data: workoutsData }, { data: nLogsData }, { data: fTransData },
        { data: scoresData, error: scoresError }, { data: journalData }, { data: summaryData }
      ] = await Promise.all([
        supabase.from('tasks').select('*').eq('user_id', user.id).eq('view_mode', 'Week').gte('date', startStr).lte('date', endStr).order('created_at', { ascending: true }),
        supabase.from('tasks').select('*').eq('user_id', user.id).eq('view_mode', 'Day').gte('date', startStr).lte('date', endStr),
        supabase.from('todos').select('id, is_completed').eq('user_id', user.id).eq('is_completed', true),
        supabase.from('calendar_events').select('*').eq('user_id', user.id).gte('start_time', `${startStr}T00:00:00`).lte('start_time', `${endStr}T23:59:59`).not('show_in_calendar', 'is', false),
        supabase.from('health_metrics').select('date, sleep_hours, weight').eq('user_id', user.id).gte('date', startStr).lte('date', endStr),
        supabase.from('morning_routines').select('*').eq('user_id', user.id),
        supabase.from('night_routines').select('*').eq('user_id', user.id),
        supabase.from('habits').select('*').eq('user_id', user.id),
        supabase.from('habit_logs').select('*').in('habit_id', (await supabase.from('habits').select('id').eq('user_id', user.id)).data?.map(h => h.id) || []).gte('date', startStr).lte('date', endStr),
        supabase.from('bad_habits').select('*').eq('user_id', user.id),
        supabase.from('logged_workouts').select('id, date').eq('user_id', user.id).gte('date', startStr).lte('date', endStr),
        supabase.from('nutrition_logs').select('date, calories, protein, carbs, fat').eq('user_id', user.id).gte('date', startStr).lte('date', endStr),
        supabase.from('finance_transactions').select('date, amount, type').eq('user_id', user.id).gte('date', startStr).lte('date', endStr),
        supabase.from('daily_ai_summaries').select('date, score').eq('user_id', user.id).gte('date', startStr).lte('date', endStr),
        supabase.from('weekly_journal').select('text').eq('user_id', user.id).eq('week_start_date', startStr).maybeSingle(),
        supabase.from('weekly_ai_summaries').select('summary_text, score').eq('user_id', user.id).eq('week_start_date', startStr).maybeSingle()
      ]);

      if (weeklyTasksError) { alert("Supabase Fetch Error (weekly tasks): " + weeklyTasksError.message); console.error("weeklyTasksError:", weeklyTasksError); }
      if (scoresError) { alert("Supabase Fetch Error (daily scores): " + scoresError.message); console.error("scoresError:", scoresError); }

      if (weeklyTasksData) setWeeklyTasks(weeklyTasksData);
      if (dailyTasksData) setDailyTasks(dailyTasksData);
      if (todosData) setTodosCompletedCount(todosData.length);
      if (eventsData) setEvents(eventsData);
      if (workoutsData) setWorkoutsCount(workoutsData.length);
      if (badHabitsData) setBadHabits(badHabitsData);

      if (journalData) setJournalText(journalData.text); else setJournalText("");
      if (summaryData) { setAiSummary(summaryData.summary_text); setWeeklyScore(summaryData.score || 0); } else { setAiSummary(""); setWeeklyScore(0); }

      let maxW = 0;
      const sData = weekDays.map((day: any) => {
        const h = (healthData || []).find((x: any) => x.date === day.isoStr);
        if (h?.weight && h.weight > maxW) maxW = h.weight;
        return { day: day.shortName, date: day.dateDisplay, fullDate: day.isoStr, Sleep: h?.sleep_hours || 0, Weight: h?.weight || null };
      });
      setSleepData(sData);
      setWeightData(sData.filter((d: any) => d.Weight !== null));
      setMaxWeight(maxW > 0 ? maxW : null);

      const validSleeps = (healthData || []).filter((h: any) => h.sleep_hours && Number(h.sleep_hours) > 0);
      if (validSleeps.length > 0) {
        const sum = validSleeps.reduce((acc: number, h: any) => acc + Number(h.sleep_hours), 0);
        setAvgSleep((sum / validSleeps.length).toFixed(1));
      } else {
        setAvgSleep(null);
      }

      const fData = weekDays.map((day: any) => {
        const dTrans = (fTransData || []).filter((t: any) => t.date === day.isoStr);
        return {
          day: day.shortName,
          date: day.dateDisplay,
          fullDate: day.isoStr,
          Expense: dTrans.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + Number(t.amount), 0),
          Income: dTrans.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + Number(t.amount), 0),
        };
      });
      setFinanceData(fData);

      const nData = weekDays.map((day: any) => {
        const dLogs = (nLogsData || []).filter((t: any) => t.date === day.isoStr);

        const protein = dLogs.reduce((s: number, t: any) => s + Number(t.protein), 0);
        const carbs = dLogs.reduce((s: number, t: any) => s + Number(t.carbs), 0);
        const fat = dLogs.reduce((s: number, t: any) => s + Number(t.fat), 0);

        const proteinCals = protein * 4;
        const carbsCals = carbs * 4;
        const fatCals = fat * 9;
        const totalMacroCals = proteinCals + carbsCals + fatCals;

        return {
          day: day.shortName,
          date: day.dateDisplay,
          fullDate: day.isoStr,
          Calories: totalMacroCals,
          Protein: protein,
          Carbs: carbs,
          Fat: fat,
          ProteinCals: proteinCals,
          CarbsCals: carbsCals,
          FatCals: fatCals,
        };
      });
      setNutritionData(nData);

      const dScores = weekDays.map((day: any) => {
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
        
        return { day: day.shortName, date: day.dateDisplay, fullDate: day.isoStr, Score: scoreVal, hasScore: hasSc };
      });
      console.log('[WeekPage] scoresData from Supabase:', scoresData, '| mapped dScores:', dScores);
      setDailyScoresData(dScores);

      const rStats = weekDays.map((day: any) => {
        const total = routinesData?.length || 0;
        if (total === 0) return { day: day.shortName, date: day.isoStr, percent: 0 };
        const completed = routinesData?.filter((r: any) => (r.completed_dates || []).includes(day.isoStr)).length || 0;
        return { day: day.shortName, date: day.isoStr, percent: (completed / total) * 100 };
      });
      setRoutineStats(rStats);

      const nrStats = weekDays.map((day: any) => {
        const total = nightData?.length || 0;
        if (total === 0) return { day: day.shortName, date: day.isoStr, percent: 0 };
        const completed = nightData?.filter((r: any) => (r.completed_dates || []).includes(day.isoStr)).length || 0;
        return { day: day.shortName, date: day.isoStr, percent: (completed / total) * 100 };
      });
      setNightRoutineStats(nrStats);

      if (habitsData && habitLogsData) {
        const hStats = habitsData.map((h: any) => {
          const logsForHabit = habitLogsData.filter((l: any) => l.habit_id === h.id);
          let weeklyTotalScore = 0;
          const daysProgress = weekDays.map((day: any) => {
            const l = logsForHabit.find((x: any) => x.date === day.isoStr);
            let percent = 0;
            if (l?.status === 'done') { percent = 100; weeklyTotalScore += 1; }
            else if (l?.status === 'partial') {
              percent = Math.min((l.progress / (h.goal_target || 1)) * 100, 100);
              weeklyTotalScore += (l.progress / (h.goal_target || 1));
            }
            return { date: day.isoStr, percent };
          });
          const target = h.freq_type === 'day' ? (h.freq_count * 7) : h.freq_count;
          const weeklyPercent = Math.min((weeklyTotalScore / target) * 100, 100);
          return { id: h.id, emoji: h.emoji, title: h.title, color: h.color, days: daysProgress, weeklyPercent };
        });
        setHabitStats(hStats);
      }

      setIsLoading(false);
    };
    fetchWeeklyData();
  }, [selectedDate]);

  // --- Handlers ---
  const addTask = async () => {
    if (!newTaskText.trim()) { setTaskError(true); setTimeout(() => setTaskError(false), 2000); return; }
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return;
    const { data } = await supabase.from('tasks').insert([{ text: newTaskText, date: startStr, view_mode: 'Week', user_id: user.id, is_completed: false }]).select();
    if (data) { setWeeklyTasks([...weeklyTasks, data[0]]); setNewTaskText(""); }
  };
  const toggleTaskStatus = async (id: string, currentStatus: boolean) => {
    setWeeklyTasks(weeklyTasks.map(t => t.id === id ? { ...t, is_completed: !currentStatus } : t));
    await supabase.from('tasks').update({ is_completed: !currentStatus }).eq('id', id);
  };
  const updateTaskField = (id: string, field: string, value: string) => { setWeeklyTasks(weeklyTasks.map(t => t.id === id ? { ...t, [field]: value } : t)); };
  const saveTaskFieldToCloud = async (id: string, field: string, value: string) => { await supabase.from('tasks').update({ [field]: value }).eq('id', id); };
  const deleteTask = async (id: string) => { await supabase.from('tasks').delete().eq('id', id); setWeeklyTasks(weeklyTasks.filter(t => t.id !== id)); };

  const handleJournalBlur = async () => {
    setIsJournalSaving(true);
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return;
    const { data: existing } = await supabase.from('weekly_journal').select('id').eq('user_id', user.id).eq('week_start_date', startStr).maybeSingle();
    if (existing) { await supabase.from('weekly_journal').update({ text: journalText }).eq('id', existing.id); }
    else { await supabase.from('weekly_journal').insert([{ user_id: user.id, week_start_date: startStr, text: journalText }]); }
    setTimeout(() => setIsJournalSaving(false), 500);
  };

  // --- Calendar Handlers ---
  const handleAutoScroll = (e: React.DragEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>) => {
    const container = calendarRef.current; if (!container) return;
    const { top, bottom } = container.getBoundingClientRect(); const mouseY = e.clientY;
    if (mouseY < top + 60) container.scrollTop -= 15; else if (mouseY > bottom - 60) container.scrollTop += 15;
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
    setIsEventModalOpen(false); setEditingEventId(null); setNewEvent({ title: '', date: selectedDate, start: '09:00', end: '10:00', color: '#3b82f6' });
  };
  const deleteEvent = async (id: string) => { await supabase.from('calendar_events').delete().eq('id', id); setEvents(events.filter(e => e.id !== id)); setIsEventModalOpen(false); };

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
    setDragGhost({ top: roundedMins, height: durationMins, startStr: newStartStr, endStr: newEndStr });
  };
  const handleResizeMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!resizingEventId) return; handleAutoScroll(e);
    const rect = e.currentTarget.getBoundingClientRect(); const y = Math.max(0, e.clientY - rect.top);
    const roundedMins = Math.max(0, Math.floor(y / 15) * 15);
    const event = events.find(ev => ev.id === resizingEventId); if (!event) return;
    const targetDate = event.start_time.split('T')[0];
    let newStartStr = event.start_time; let newEndStr = event.end_time;
    const currentStartMins = new Date(event.start_time).getHours() * 60 + new Date(event.start_time).getMinutes();
    const currentEndMins = new Date(event.end_time).getHours() * 60 + new Date(event.end_time).getMinutes();
    if (isResizingTop) {
      if (roundedMins < currentEndMins - 15) { const newH = Math.floor(roundedMins / 60); const newM = roundedMins % 60; newStartStr = `${targetDate}T${newH.toString().padStart(2, '0')}:${newM.toString().padStart(2, '0')}:00`; }
    } else {
      if (roundedMins > currentStartMins + 15) { const newH = Math.floor(roundedMins / 60); const newM = roundedMins % 60; newEndStr = `${targetDate}T${newH.toString().padStart(2, '0')}:${newM.toString().padStart(2, '0')}:00`; }
    }
    setEvents(events.map(ev => ev.id === resizingEventId ? { ...ev, start_time: newStartStr, end_time: newEndStr } : ev));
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

  const getProcessedEvents = (eventsArr: any[]) => {
    if (!eventsArr || eventsArr.length === 0) return [];
    const clonedEvents = eventsArr.map((ev: any) => ({ ...ev }));
    const sorted = clonedEvents.sort((a: any, b: any) => {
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

    sorted.forEach((ev: any) => {
      const start = new Date(ev.start_time).getTime();
      const end = new Date(ev.end_time).getTime();
      if (currentCluster.length === 0) {
        currentCluster.push(ev);
        clusterEnd = end;
      } else if (start < clusterEnd) {
        currentCluster.push(ev);
        clusterEnd = Math.max(clusterEnd, end);
      } else {
        clusters.push(currentCluster);
        currentCluster = [ev];
        clusterEnd = end;
      }
    });

    if (currentCluster.length > 0) clusters.push(currentCluster);

    const processed: any[] = [];
    clusters.forEach((cluster: any[]) => {
      const columns: any[][] = [];
      cluster.forEach((ev: any) => {
        let placed = false;
        for (let i = 0; i < columns.length; i++) {
          const lastInCol = columns[i][columns[i].length - 1];
          if (new Date(lastInCol.end_time).getTime() <= new Date(ev.start_time).getTime()) {
            columns[i].push(ev);
            ev.colIndex = i;
            placed = true;
            break;
          }
        }
        if (!placed) {
          ev.colIndex = columns.length;
          columns.push([ev]);
        }
      });
      const totalColsInCluster = columns.length;
      cluster.forEach((ev: any) => {
        ev.totalCols = totalColsInCluster;
        processed.push(ev);
      });
    });
    return processed;
  };

  // --- AI Summarize ---
  const generateWeeklySummary = async () => {
    setIsSummarizing(true);
    try {
      const hasAnyData =
        weeklyTasks.length > 0 ||
        dailyTasks.length > 0 ||
        todosCompletedCount > 0 ||
        workoutsCount > 0 ||
        financeData.some(d => Number(d.Income) > 0 || Number(d.Expense) > 0) ||
        nutritionData.some(d => Number(d.Calories) > 0) ||
        sleepData.some(d => Number(d.Sleep) > 0) ||
        routineStats.some(r => Number(r.percent) > 0) ||
        nightRoutineStats.some(r => Number(r.percent) > 0) ||
        habitStats.length > 0 ||
        badHabits.length > 0 ||
        journalText.trim() !== "";

      if (!hasAnyData) {
        setAiSummary("**חסרים נתונים לסיכום שבועי**\n\nאי אפשר ליצור סיכום בלי פעילות. הוסף משימות, תזונה/כספים, אימונים או כתוב journal, ואז נסה שוב.");
        setWeeklyScore(0);
        return;
      }

      const payload = {
        weekStart: startStr,
        tasks: dailyTasks.map(t => ({ text: t.text, completed: t.is_completed })),
        todosDone: todosCompletedCount,
        workouts: workoutsCount,
        health: sleepData.map((d) => ({ day: d.day, sleep: d.Sleep, weight: weightData.find(w => w.day === d.day)?.Weight || null })),
        routines: routineStats,
        nightRoutines: nightRoutineStats,
        habits: habitStats.map(h => ({ title: h.title, days: h.days })),
        badHabits: badHabits.map(h => ({ text: h.text, brokenThisWeek: new Date(h.start_date) >= currentStartOfWeek })),
        finance: financeData,
        nutrition: nutritionData,
        dailyScores: dailyScoresData,
        journal: journalText
      };
      const response = await fetch('/api/weekly-summary', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!response.ok) { const errData = await response.text(); alert("Fetching Scores Failed: " + errData); throw new Error(errData || 'API HTTP Error ' + response.status); }
      const { summary, score } = await response.json();
      const numScore = Number(score) || 0;

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('weekly_ai_summaries').delete().eq('user_id', user.id).eq('week_start_date', startStr);
        await supabase.from('weekly_ai_summaries').insert([{ user_id: user.id, week_start_date: startStr, summary_text: summary, score: numScore }]);
      }
      setAiSummary(summary); setWeeklyScore(numScore);
    } catch (error) {
      console.error(error);
      setAiSummary("**שגיאה ביצירת הסיכום**\n\nהייתה בעיה בתקשורת עם ה-AI. אנא נסה שוב מאוחר יותר.");
      setWeeklyScore(0);
    } finally {
      setIsSummarizing(false);
    }
  };

  const CircularProgress = ({ percent, color, size = 24 }: { percent: number, color: string, size?: number }) => (
    <div style={{ width: `${size}px`, height: `${size}px`, borderRadius: '50%', background: `conic-gradient(${color} ${percent * 3.6}deg, var(--border-subtle) 0deg)`, border: `1px solid rgba(255,255,255,0.1)`, flexShrink: 0 }} />
  );

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ backgroundColor: 'rgba(15, 15, 19, 0.95)', border: '1px solid var(--border-medium)', padding: '12px', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
          <p style={{ color: 'var(--text-secondary)', margin: '0 0 8px 0', fontWeight: 'bold', fontSize: '13px' }}>{label}</p>
          {payload.map((entry: any, index: number) => {
            let displayValue: any = entry.value;
            let displayColor = entry.color;
            if (entry.name === 'Sleep') displayValue = `${entry.value}h`;
            else if (entry.name === 'Weight') displayValue = `${entry.value}kg`;
            else if (entry.name === 'Score') {
              const scoreColor = entry.value >= 80 ? '#22c55e' : entry.value >= 50 ? '#eab308' : '#ef4444';
              displayColor = scoreColor;
              displayValue = `${entry.value}/100`;
            }
            else if (entry.name === 'Calories') displayValue = `${entry.value} kcal`;
            else if (entry.name.match(/Protein|Carbs|Fat/)) displayValue = `${entry.value} kcal`;
            else displayValue = `₪${entry.value}`;
            return (
              <p key={index} style={{ color: displayColor, margin: '4px 0 0 0', fontSize: '13px', fontWeight: 'bold' }}>
                {entry.name}: {displayValue}
              </p>
            );
          })}
        </div>
      );
    }
    return null;
  };


  const completedDaily = dailyTasks.filter(t => t.is_completed).length;
  const totalDaily = dailyTasks.length;
  const dailyGoalsPercent = totalDaily > 0 ? Math.round((completedDaily / totalDaily) * 100) : 0;

  const totalExpense = financeData.reduce((s, d) => s + d.Expense, 0);
  const totalIncome = financeData.reduce((s, d) => s + d.Income, 0);
  const netFlow = totalIncome - totalExpense;

  const completedGoals = weeklyTasks.filter(t => t.is_completed).length;
  const totalGoals = weeklyTasks.length;
  const goalsPercent = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;
  const startOfWeekStr = formatDateDisplay(startStr);
  const endOfWeekStr = formatDateDisplay(endStr);

  return (
    <div onMouseUp={handleMouseUp} style={{ display: 'flex', backgroundColor: 'var(--bg-main)', minHeight: '100vh', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>
      {isLoading && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--bg-main)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <h1 style={{ color: '#22c55e', fontSize: '48px', fontWeight: 'bold', letterSpacing: '-2px', margin: '0 0 30px 0', animation: 'pulseGlow 2s ease-in-out infinite' }}>LIFE OS</h1>
          <div style={{ width: '40px', height: '40px', border: '3px solid rgba(34, 197, 94, 0.1)', borderTopColor: '#22c55e', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        </div>
      )}

      {/* SIDEBAR - Hover to Expand */}
      <Sidebar />

      <main className="main-content" style={{ marginLeft: isSidebarOpen ? '260px' : '80px', transition: 'margin-left 0.3s ease', flex: 1, padding: '40px 60px', backgroundImage: 'radial-gradient(circle at top right, #1e1b4b22, #0f0f13)', minHeight: '100vh', overflowY: 'auto', overflowX: 'hidden' }}>

        {/* HEADER & NAV */}
        <div className="page-header" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', marginBottom: '50px' }}>
          <div className="date-controls" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button onClick={() => { setSelectedDate(new Date(currentStartOfWeek.setDate(currentStartOfWeek.getDate() - 7)).toISOString().split('T')[0]); }} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', cursor: 'pointer', padding: '10px 15px', borderRadius: '12px', fontSize: '18px', transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--border-subtle)'} onMouseLeave={e => e.currentTarget.style.backgroundColor = 'var(--bg-card)'}>←</button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', backgroundColor: 'var(--bg-card)', padding: '12px 24px', borderRadius: '16px', border: '1px solid rgba(59, 130, 246, 0.3)', boxShadow: '0 0 15px rgba(59, 130, 246, 0.1)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span style={{ fontSize: '18px', fontWeight: '700', letterSpacing: '1px', color: 'var(--text-primary)' }}>{startOfWeekStr} - {endOfWeekStr}</span>
                {weeklyScore > 0 && <span style={{ fontSize: '13px', fontWeight: '900', color: getScoreColor(weeklyScore), marginTop: '2px' }}>AI Score: {weeklyScore}/100</span>}
              </div>
              <div
                onClick={(e) => {
                  const input = e.currentTarget.querySelector('input');
                  (input as any)?.showPicker();
                }}
                style={{ position: 'relative', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(59, 130, 246, 0.15)', padding: '8px', borderRadius: '10px', transition: 'all 0.2s', zIndex: 10 }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = 'rgba(59, 130, 246, 0.25)'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = 'rgba(59, 130, 246, 0.15)'}
              >
                <span style={{ fontSize: '16px' }}>📅</span>
                <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} style={{ position: 'absolute', opacity: 0, width: '1px', height: '1px', pointerEvents: 'none', border: 0, padding: 0 }} />
              </div>
            </div>
            <button onClick={() => { setSelectedDate(new Date(currentStartOfWeek.setDate(currentStartOfWeek.getDate() + 7)).toISOString().split('T')[0]); }} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', cursor: 'pointer', padding: '10px 15px', borderRadius: '12px', fontSize: '18px', transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--border-subtle)'} onMouseLeave={e => e.currentTarget.style.backgroundColor = 'var(--bg-card)'}>→</button>
          </div>
          <div style={{ display: 'flex', gap: '4px', backgroundColor: 'var(--bg-input)', padding: '4px', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <button onClick={() => router.push('/')} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: '600', backgroundColor: 'transparent', color: 'var(--text-muted)', transition: 'all 0.3s ease' }} onMouseEnter={e => e.currentTarget.style.color = 'white'} onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}>Day</button>
            <button style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', cursor: 'default', fontSize: '13px', fontWeight: '600', backgroundColor: 'rgba(34, 197, 94, 0.15)', color: '#22c55e', transition: 'all 0.3s ease' }}>Week</button>
            <button onClick={() => router.push('/month')} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: '600', backgroundColor: 'transparent', color: 'var(--text-muted)', transition: 'all 0.3s ease' }} onMouseEnter={e => e.currentTarget.style.color = 'white'} onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}>Month</button>
          </div>
        </div>

        <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '24px' }}>

          {/* WEEKLY GOALS & AI SCORE */}
          <div
            style={{ gridColumn: 'span 6', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative' }}
            onMouseEnter={() => setIsHoveringGoals(true)}
            onMouseLeave={() => setIsHoveringGoals(false)}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: '#22c55e', textTransform: 'uppercase', letterSpacing: '1px' }}>Weekly Goals</h3>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input type="text" value={newTaskText} onChange={(e) => setNewTaskText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addTask()} placeholder={taskError ? "Goal cannot be empty!" : "Add a goal for this week..."} style={{ flex: 1, backgroundColor: taskError ? 'rgba(239,68,68,0.1)' : 'rgba(15, 15, 19, 0.6)', border: taskError ? '1px solid #ef4444' : '1px solid #262626', borderRadius: '12px', padding: '10px 12px', color: taskError ? '#ef4444' : 'white', outline: 'none', fontSize: '13px', transition: 'all 0.3s' }} />
              <button onClick={addTask} style={{ backgroundColor: '#22c55e', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '0 20px', cursor: 'pointer', fontWeight: 'bold' }}>Add</button>
            </div>
            <div
              onScroll={(e) => {
                const target = e.target as HTMLDivElement;
                setIsAtBottomGoals(Math.abs(target.scrollHeight - target.clientHeight - target.scrollTop) < 2);
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto', height: '200px', paddingRight: '4px', scrollbarWidth: 'none', paddingBottom: '20px' }}
            >
              {weeklyTasks.map((task) => (
                <div key={task.id} style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '12px', padding: '12px', border: '1px solid var(--border-subtle)', flexShrink: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      onClick={() => toggleTaskStatus(task.id, task.is_completed)}
                      style={{ width: '18px', height: '18px', borderRadius: '6px', border: '2px solid #22c55e', cursor: 'pointer', backgroundColor: task.is_completed ? '#22c55e' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                    >
                      {task.is_completed && <span style={{ fontSize: '12px' }}>✓</span>}
                    </div>
                    <input
                      value={task.text}
                      onChange={(e) => updateTaskField(task.id, 'text', e.target.value)}
                      onBlur={(e) => saveTaskFieldToCloud(task.id, 'text', e.target.value)}
                      style={{ flex: 1, background: 'none', border: 'none', color: 'var(--text-secondary)', outline: 'none', textDecoration: task.is_completed ? 'line-through' : 'none', opacity: task.is_completed ? 0.5 : 1, fontSize: '14px', fontWeight: '500', minWidth: 0 }}
                    />
                    <button onClick={() => deleteTask(task.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '14px', opacity: 0.4 }}>🗑️</button>
                  </div>
                  <textarea
                    placeholder="Action steps / Details..."
                    value={task.description || ''}
                    onChange={(e) => updateTaskField(task.id, 'description', e.target.value)}
                    onBlur={(e) => saveTaskFieldToCloud(task.id, 'description', e.target.value)}
                    style={{ width: '100%', boxSizing: 'border-box', background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '12px', marginTop: '8px', paddingLeft: '30px', outline: 'none', resize: 'none', minHeight: '40px' }}
                  />
                </div>
              ))}
              {weeklyTasks.length === 0 && (
                <div style={{ color: 'var(--text-muted)', fontSize: '14px', textAlign: 'center', padding: '40px 0' }}>
                  No goals set for this week.
                </div>
              )}
            </div>

            {/* GRADIENT SCROLL INDICATOR */}
            {weeklyTasks.length > 2 && !isAtBottomGoals && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: '50px',
                  background: 'linear-gradient(to top, rgba(30, 41, 59, 1) 10%, transparent)',
                  pointerEvents: 'none',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  paddingBottom: '10px',
                  color: '#22c55e',
                  fontSize: '10px',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  fontWeight: 'bold',
                  opacity: isHoveringGoals ? 1 : 0,
                  transition: 'opacity 0.3s',
                }}
              >
                ↓ Scroll
              </div>
            )}

            {/* PROGRESS BAR */}
            <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ flex: 1, height: '6px', backgroundColor: 'var(--border-subtle)', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ width: `${goalsPercent}%`, height: '100%', backgroundColor: '#22c55e', borderRadius: '3px', transition: 'width 0.5s ease-out' }} />
              </div>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-muted)' }}>{completedGoals} / {totalGoals}</div>
            </div>
          </div>

          <div style={{ gridColumn: 'span 6', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h3 style={{ margin: 0, fontSize: '16px', color: '#a855f7', textTransform: 'uppercase', letterSpacing: '1px' }}>AI Daily Scores</h3>
                {dailyScoresData.some(d => d.hasScore) && (
                  <span style={{ fontSize: '12px', color: '#a855f7', fontWeight: 'bold', background: 'rgba(168, 85, 247, 0.1)', padding: '4px 10px', borderRadius: '12px' }}>
                    Avg: {Math.round(dailyScoresData.filter(d => d.hasScore).reduce((s: number, d: any) => s + d.Score, 0) / Math.max(1, dailyScoresData.filter(d => d.hasScore).length))}
                  </span>
                )}
              </div>
              <span style={{ fontSize: '10px', color: 'var(--text-muted)', maxWidth: '150px', textAlign: 'right', lineHeight: '1.4' }}>
                * To see scores, generate a <strong>Daily Summary</strong> on the main Day page.
              </span>
            </div>
            <div style={{ width: '100%', flex: 1, minHeight: '150px', minWidth: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyScoresData} margin={{ top: 28, right: 10, left: -20, bottom: 0 }} onClick={(e: any) => { if (e && e.activePayload) handleDayChartClick(e, 'dashboard'); }} style={{ cursor: 'pointer' }}>
                  <defs>
                    <linearGradient id="weekColorScore" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a855f7" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                  <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="Score"
                    stroke="#a855f7"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#weekColorScore)"
                    label={(props: any) => {
                      const { x, y, value, index } = props;
                      if (!dailyScoresData[index]?.hasScore && value === 0) return null;
                      const color = value >= 80 ? '#22c55e' : value >= 50 ? '#eab308' : '#ef4444';
                      return (
                        <text x={x} y={y - 10} fill={color} fontSize={11} fontWeight="bold" textAnchor="middle">
                          {value}
                        </text>
                      );
                    }}
                    dot={(props: any) => {
                      const { cx, cy, index } = props;
                      const d = dailyScoresData[index];
                      if (!d?.hasScore && d.Score === 0) return <circle key={`dot-${index}`} cx={cx} cy={cy} r={3} fill="rgba(168,85,247,0.2)" stroke="none" />;
                      const color = d.Score >= 80 ? '#22c55e' : d.Score >= 50 ? '#eab308' : '#ef4444';
                      return (
                        <g key={`dot-g-${index}`}>
                          <circle cx={cx} cy={cy} r={8} fill={color} fillOpacity={0.2} />
                          <circle cx={cx} cy={cy} r={5} fill={color} stroke="white" strokeWidth={1.5} />
                        </g>
                      );
                    }}
                    activeDot={{ onClick: (e: any, payload: any) => handleDayChartClick(payload, 'dashboard'), cursor: 'pointer', r: 8, fill: '#a855f7' } as any}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* KPI ROW */}
          <div style={{ gridColumn: 'span 3', backgroundColor: 'var(--bg-card)', borderRadius: '20px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px' }}>Daily Goals Success</div>
              <div style={{ fontSize: '28px', fontWeight: '900', color: '#22c55e' }}>{completedDaily}<span style={{ fontSize: '16px', color: 'var(--text-muted)' }}>/{totalDaily}</span></div>
            </div>
            <CircularProgress percent={dailyGoalsPercent} color="#22c55e" size={50} />
          </div>

          <div style={{ gridColumn: 'span 3', backgroundColor: 'var(--bg-card)', borderRadius: '20px', padding: '24px', border: '1px solid var(--border-subtle)' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px' }}>To-Do's Crushed (Total)</div>
            <div style={{ fontSize: '28px', fontWeight: '900', color: '#a855f7' }}>{todosCompletedCount}</div>
          </div>

          <div style={{ gridColumn: 'span 3', backgroundColor: 'var(--bg-card)', borderRadius: '20px', padding: '24px', border: '1px solid var(--border-subtle)' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px' }}>Workouts This Week</div>
            <div style={{ fontSize: '28px', fontWeight: '900', color: '#0A84FF' }}>{workoutsCount}</div>
          </div>

          <div style={{ gridColumn: 'span 3', backgroundColor: 'var(--bg-card)', borderRadius: '20px', padding: '24px', border: '1px solid var(--border-subtle)', overflowY: 'auto', maxHeight: '100px', scrollbarWidth: 'none' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '8px' }}>Bad Habits Status</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {badHabits.map(h => {
                const days = Math.max(0, Math.floor((new Date().getTime() - new Date(h.start_date).getTime()) / (1000 * 60 * 60 * 24)));
                const createdDay = h.created_at ? h.created_at.split('T')[0] : null;
                const brokenThisWeek = (new Date(h.start_date) >= currentStartOfWeek) && (h.start_date !== createdDay);
                const breakDay = new Date(h.start_date).toLocaleDateString('en-US', { weekday: 'short' });
                return (
                  <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 'bold', color: brokenThisWeek ? '#ef4444' : '#22c55e' }}>
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--text-secondary)' }}>{h.text}</span>
                    <span>{brokenThisWeek ? `Broken on ${breakDay} ❌` : `${days}d Clean ✅`}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* MASTER CALENDAR WEEKLY VIEW */}
          <div style={{ gridColumn: 'span 12', height: '600px', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: '#3b82f6', textTransform: 'uppercase' }}>Weekly Schedule</h3>
              <button onClick={() => { setEditingEventId(null); setNewEvent({ title: '', date: selectedDate, start: '09:00', end: '10:00', color: '#3b82f6' }); setIsEventModalOpen(true); }} style={{ backgroundColor: '#3b82f6', color: 'var(--text-primary)', border: 'none', borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}>+ New Event</button>
            </div>

            <div ref={calendarRef} style={{ flex: 1, borderRadius: '16px', overflowY: 'auto', overflowX: 'auto', backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-subtle)', display: 'flex', position: 'relative' }}>
              <div style={{ width: '45px', flexShrink: 0, borderRight: '1px solid var(--border-subtle)', position: 'sticky', left: 0, backgroundColor: 'var(--bg-main)', zIndex: 30, height: '1477px' }}>
                <div style={{ height: '37px', borderBottom: '1px solid var(--border-subtle)' }}></div>
                <div style={{ position: 'relative', height: '1440px' }}>
                  {Array.from({ length: 24 }).map((_, hour) => (
                    <div key={`time-${hour}`} style={{ position: 'absolute', top: `${hour * 60}px`, left: 0, right: 0, height: '60px', borderTop: '1px solid var(--border-subtle)', boxSizing: 'border-box' }}>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', textAlign: 'center', backgroundColor: 'var(--bg-main)', width: 'fit-content', margin: '-7px auto 0 auto', padding: '0 2px' }}>
                        {hour.toString().padStart(2, '0')}:00
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {weekDays.map(day => {
                const dayEventsRaw = events.filter(ev => ev.start_time.startsWith(day.isoStr));
                const processedDayEvents = getProcessedEvents(dayEventsRaw);
                const isToday = day.isoStr === new Date().toISOString().split('T')[0];
                return (
                  <div key={day.isoStr} style={{ flex: 1, minWidth: '140px', borderRight: '1px solid var(--border-subtle)', position: 'relative', height: '1477px' }}>
                    <div style={{ position: 'sticky', top: 0, zIndex: 25, backgroundColor: isToday ? 'rgba(34, 197, 94, 0.15)' : 'var(--bg-main)', color: isToday ? '#22c55e' : 'var(--text-secondary)', textAlign: 'center', fontSize: '12px', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)', fontWeight: isToday ? 'bold' : 'normal' }}>
                      {`${day.shortName} ${day.dateDisplay}`}
                    </div>
                    <div style={{ position: 'relative', height: '1440px', cursor: resizingEventId ? 'ns-resize' : 'default' }} onDragOver={(e) => handleGridDragOver(e, day.isoStr)} onDrop={handleEventDrop} onMouseMove={handleResizeMove}>
                      {Array.from({ length: 24 }).map((_, hour) => (
                        <div
                          key={`bg-${day.isoStr}-${hour}`}
                          style={{ position: 'absolute', top: `${hour * 60}px`, left: 0, width: '100%', height: '1px', backgroundColor: 'var(--border-subtle)', pointerEvents: 'none' }}
                        />
                      ))}
                      {isToday && (
                        <>
                          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: `${currentTime}px`, backgroundColor: 'rgba(34, 197, 94, 0.05)', zIndex: 1 }} />
                          <div style={{ position: 'absolute', top: `${currentTime}px`, left: 0, right: 0, height: '2px', backgroundColor: '#22c55e', zIndex: 15 }} />
                        </>
                      )}
                      {draggedEventId && dragGhost && dragGhost.startStr.startsWith(day.isoStr) && (
                        <div style={{ position: 'absolute', top: `${dragGhost.top}px`, left: '4px', right: '4px', height: `${dragGhost.height}px`, backgroundColor: events.find(e => e.id === draggedEventId)?.color || '#3b82f6', borderRadius: '8px', padding: '6px', color: 'var(--text-primary)', zIndex: 5, opacity: 0.4, border: '2px dashed rgba(255,255,255,0.5)', pointerEvents: 'none' }}>
                          <div style={{ fontSize: '9px', fontWeight: 'bold' }}>{dragGhost.startStr.split('T')[1].slice(0, 5)} - {dragGhost.endStr.split('T')[1].slice(0, 5)}</div>
                        </div>
                      )}
                      {processedDayEvents.map(event => {
                        const start = new Date(event.start_time); const end = new Date(event.end_time);
                        const top = (start.getHours() * 60 + start.getMinutes()); const height = ((end.getTime() - start.getTime()) / (1000 * 60));
                        const widthPercentage = `calc((100% - 8px) / ${event.totalCols || 1})`;
                        const leftPosition = `calc(4px + (((100% - 8px) / ${event.totalCols || 1}) * ${event.colIndex || 0}))`;
                        return (
                          <div key={event.id} draggable={!resizingEventId} onDragStart={(e) => { e.stopPropagation(); setDraggedEventId(event.id); const rect = e.currentTarget.getBoundingClientRect(); setDragOffset(e.clientY - rect.top); const img = new Image(); img.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; e.dataTransfer.setDragImage(img, 0, 0); e.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => { setDraggedEventId(null); setDragGhost(null); }} style={{ position: 'absolute', top: `${top}px`, left: leftPosition, width: widthPercentage, height: `${height}px`, backgroundColor: event.color || '#3b82f6', borderRadius: '8px', color: 'var(--text-primary)', zIndex: 10, boxShadow: '0 2px 5px rgba(0,0,0,0.2)', borderLeft: '3px solid rgba(255,255,255,0.4)', padding: '4px 6px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                            <div onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); setResizingEventId(event.id); setIsResizingTop(true); }} style={{ height: '8px', cursor: 'ns-resize', width: '100%', flexShrink: 0 }} />
                            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', overflow: 'hidden' }}>
                              <div style={{ fontWeight: 'bold', fontSize: '10px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'flex', justifyContent: 'space-between' }}>
                                <span>{event.title}</span>
                                <div style={{ display: 'flex', gap: '4px' }}>
                                  <span onClick={(e) => { e.stopPropagation(); setEditingEventId(event.id); setNewEvent({ title: event.title, date: event.start_time.split('T')[0], start: event.start_time.split('T')[1].slice(0, 5), end: event.end_time.split('T')[1].slice(0, 5), color: event.color || '#3b82f6' }); setIsEventModalOpen(true); }} style={{ cursor: 'pointer', fontSize: '10px' }}>✏️</span>
                                  <span onClick={(e) => { e.stopPropagation(); deleteEvent(event.id); }} style={{ cursor: 'pointer', fontSize: '10px' }}>✕</span>
                                </div>
                              </div>
                              <div style={{ opacity: 0.8, fontSize: '9px' }}>{start.getHours().toString().padStart(2, '0')}:{start.getMinutes().toString().padStart(2, '0')}</div>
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

          {/* FINANCE & NUTRITION */}
          <div style={{ gridColumn: 'span 6', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: '#eab308', textTransform: 'uppercase', letterSpacing: '1px' }}>Cash Flow</h3>
              <div style={{ textAlign: 'right' }}>
                <div style={{ display: 'flex', gap: '16px', marginBottom: '4px' }}>
                  <div><span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 'bold' }}>Total Earned</span><div style={{ fontSize: '16px', color: '#22c55e', fontWeight: 'bold' }}>₪{totalIncome.toLocaleString()}</div></div>
                  <div><span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 'bold' }}>Total Spent</span><div style={{ fontSize: '16px', color: '#ef4444', fontWeight: 'bold' }}>₪{totalExpense.toLocaleString()}</div></div>
                </div>
                <div style={{ paddingTop: '4px', borderTop: '1px solid var(--border-subtle)' }}>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 'bold' }}>Net Flow </span>
                  <span style={{ fontSize: '16px', color: netFlow >= 0 ? '#22c55e' : '#ef4444', fontWeight: 'bold' }}>{netFlow >= 0 ? '+' : ''}₪{netFlow.toLocaleString()}</span>
                </div>
              </div>
            </div>
            <div style={{ width: '100%', height: 250, minWidth: 0, minHeight: 0 }}>
              {financeData.some(d => d.Expense > 0 || d.Income > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={financeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                    <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `₪${v}`} />
                    <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                    <Bar dataKey="Income" fill="#22c55e" radius={[4, 4, 0, 0]} maxBarSize={30} onClick={(e) => handleDayChartClick(e, 'finance')} style={{ cursor: 'pointer' }} />
                    <Bar dataKey="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={30} onClick={(e) => handleDayChartClick(e, 'finance')} style={{ cursor: 'pointer' }} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <NoDataFallback icon="💸" message="No financial transactions logged." />}
            </div>
          </div>

          <div style={{ gridColumn: 'span 6', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <h3 style={{ margin: '0 0 24px 0', fontSize: '16px', color: '#22c55e', textTransform: 'uppercase', letterSpacing: '1px' }}>Nutrition Overview</h3>
            <div style={{ width: '100%', height: 250, minWidth: 0, minHeight: 0 }}>
              {nutritionData.some(d => d.Calories > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={nutritionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                    <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis
                      yAxisId="left"
                      stroke="#64748b"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => `${v} kcal`}
                    />
                    <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                    <Bar
                      yAxisId="left"
                      dataKey="ProteinCals"
                      name="Protein"
                      stackId="a"
                      fill="#ef4444"
                      radius={[0, 0, 4, 4]}
                      maxBarSize={30}
                      onClick={(e) => handleDayChartClick(e, 'nutrition')}
                      style={{ cursor: 'pointer' }}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="CarbsCals"
                      name="Carbs"
                      stackId="a"
                      fill="#22c55e"
                      maxBarSize={30}
                      onClick={(e) => handleDayChartClick(e, 'nutrition')}
                      style={{ cursor: 'pointer' }}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="FatCals"
                      name="Fat"
                      stackId="a"
                      fill="#f59e0b"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={30}
                      onClick={(e) => handleDayChartClick(e, 'nutrition')}
                      style={{ cursor: 'pointer' }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : <NoDataFallback icon="🥗" message="No nutrition data logged." />}
            </div>
          </div>

          {/* SLEEP & WEIGHT */}
          <div style={{ gridColumn: 'span 6', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '1px' }}>Sleep (Hours)</h3>
              {avgSleep && <span style={{ fontSize: '12px', color: '#3b82f6', fontWeight: 'bold', background: 'rgba(59,130,246,0.1)', padding: '4px 10px', borderRadius: '12px' }}>Avg: {avgSleep}h</span>}
            </div>
            <div style={{ width: '100%', height: 250, minWidth: 0, minHeight: 0 }}>
              {sleepData.some(d => d.Sleep > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sleepData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                    <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} domain={[0, 'dataMax + 2']} />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="Sleep" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, fill: 'var(--bg-main)', stroke: '#3b82f6', strokeWidth: 2 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : <NoDataFallback icon="🛌" message="No sleep hours logged." />}
            </div>
          </div>

          <div style={{ gridColumn: 'span 6', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: '#818cf8', textTransform: 'uppercase', letterSpacing: '1px' }}>Weight (Kg)</h3>
              {maxWeight && <span style={{ fontSize: '12px', color: '#ef4444', fontWeight: 'bold', background: 'rgba(239, 68, 68, 0.1)', padding: '4px 10px', borderRadius: '12px' }}>Peak: {maxWeight}kg</span>}
            </div>
            <div style={{ width: '100%', height: 250, minWidth: 0, minHeight: 0 }}>
              {weightData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weightData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                    <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} domain={['dataMin - 2', 'dataMax + 2']} />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="Weight" stroke="#818cf8" strokeWidth={3} dot={{ r: 4, fill: 'var(--bg-main)', stroke: '#818cf8', strokeWidth: 2 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : <NoDataFallback icon="⚖️" message="No weight recorded this week." />}
            </div>
          </div>

          {/* ROUTINES & HABITS TABLES */}
          <div style={{ gridColumn: 'span 4', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', color: '#f59e0b', textTransform: 'uppercase' }}>Morning Routine</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {routineStats.map((s, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.02)', padding: '8px 12px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 'bold' }}>{s.day} {s.date.split('-').reverse().slice(0, 2).join('/')}</span>
                  <CircularProgress percent={s.percent} color="#f59e0b" size={18} />
                </div>
              ))}
            </div>
          </div>

          <div style={{ gridColumn: 'span 4', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', color: '#818cf8', textTransform: 'uppercase' }}>Night Routine</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {nightRoutineStats.map((s, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.02)', padding: '8px 12px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 'bold' }}>{s.day} {s.date.split('-').reverse().slice(0, 2).join('/')}</span>
                  <CircularProgress percent={s.percent} color="#818cf8" size={18} />
                </div>
              ))}
            </div>
          </div>

          <div style={{ gridColumn: 'span 4', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', overflowX: 'auto' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', color: '#14b8a6', textTransform: 'uppercase' }}>Habit Tracker</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', minWidth: '300px' }}>
              <div style={{ display: 'flex', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
                <div style={{ flex: 1.5, fontSize: '10px', color: 'var(--text-muted)' }}>HABIT</div>
                {weekDays.map(d => <div key={d.isoStr} style={{ flex: 1, textAlign: 'center', fontSize: '10px', color: 'var(--text-muted)' }}>{d.shortName}</div>)}
                <div style={{ flex: 1, textAlign: 'center', fontSize: '10px', color: '#14b8a6', fontWeight: 'bold' }}>WEEKLY</div>
              </div>
              {habitStats.map(h => (
                <div key={h.id} style={{ display: 'flex', alignItems: 'center' }}>
                  <div style={{ flex: 1.5, fontSize: '12px', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', paddingRight: '8px' }}>{h.emoji} {h.title}</div>
                  {h.days.map((d: any, i: number) => (
                    <div key={i} style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
                      <CircularProgress percent={d.percent} color={h.color} size={14} />
                    </div>
                  ))}
                  <div style={{ flex: 1, display: 'flex', justifyContent: 'center', borderLeft: '1px solid rgba(255,255,255,0.1)' }}>
                    <CircularProgress percent={h.weeklyPercent} color={h.color} size={18} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ======================================================== */}
          {/* WEEKLY REVIEW ZONE (LOCKED OUTSIDE WEEKEND FOR CURRENT)  */}
          {/* ======================================================== */}
          <div style={{ gridColumn: '1 / -1', position: 'relative', display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '50px' }}>

            {/* LOCK OVERLAY */}
            {!isReviewUnlocked && (
              <div style={{ position: 'absolute', inset: 0, zIndex: 20, backdropFilter: 'blur(6px)', backgroundColor: 'var(--bg-input)', borderRadius: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border-subtle)' }}>
                <span style={{ fontSize: '48px', marginBottom: '16px' }}>🔒</span>
                <h3 style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '20px', letterSpacing: '1px', textTransform: 'uppercase' }}>Locked Until Weekend</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '8px' }}>Review & Debrief for the current week open on Friday and Saturday.</p>
              </div>
            )}

            {/* WEEKEND JOURNAL */}
            <div style={{ backgroundColor: 'rgba(236, 72, 153, 0.05)', borderRadius: '24px', padding: '30px', border: '1px solid rgba(236, 72, 153, 0.2)', opacity: isReviewUnlocked ? 1 : 0.4, pointerEvents: isReviewUnlocked ? 'auto' : 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#ec4899', textTransform: 'uppercase', letterSpacing: '1px' }}>Weekly Review & Journal</h3>
                <div style={{ fontSize: '12px', color: isJournalSaving ? '#ec4899' : 'var(--text-muted)' }}>{isJournalSaving ? 'Saving...' : 'Saved'}</div>
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '16px', lineHeight: '1.6' }}>
                <strong>Prompt:</strong> Review the data above. Where did you excel? Where did you fall short? What is the ONE main focus for the upcoming week?
              </div>
              <textarea
                value={journalText} onChange={(e) => setJournalText(e.target.value)} onBlur={handleJournalBlur}
                placeholder="Write your weekly reflection here..."
                style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '16px', padding: '16px', color: 'var(--text-primary)', outline: 'none', fontSize: '14px', resize: 'vertical', minHeight: '150px', fontFamily: 'inherit', lineHeight: '1.6' }}
              />
            </div>

            {/* AI WEEKLY DEBRIEF */}
            <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)', opacity: isReviewUnlocked ? 1 : 0.4, pointerEvents: isReviewUnlocked ? 'auto' : 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ margin: 0, fontSize: '20px', color: '#a855f7', textTransform: 'uppercase', letterSpacing: '1px' }}>🧠 AI Weekly Debrief</h3>
                <button onClick={generateWeeklySummary} disabled={isSummarizing} style={{ backgroundColor: 'rgba(168, 85, 247, 0.1)', color: '#a855f7', border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '12px', padding: '10px 20px', cursor: isSummarizing ? 'wait' : 'pointer', fontWeight: 'bold', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ animation: isSummarizing ? 'spin 1s linear infinite' : 'none', display: 'inline-block' }}>🔄</span> {isSummarizing ? 'Analyzing Week...' : 'Generate Weekly Summary'}
                </button>
              </div>

              {isSummarizing ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', padding: '40px 0', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ width: '40px', height: '40px', border: '3px solid rgba(168, 85, 247, 0.2)', borderTopColor: '#a855f7', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                  <div style={{ color: '#a855f7', fontSize: '14px', fontWeight: 'bold' }}>Processing your entire week...</div>
                </div>
              ) : (
                aiSummary ? (
                  <div dir="ltr" style={{ position: 'relative', backgroundColor: 'rgba(255,255,255,0.02)', padding: '30px', borderRadius: '16px', border: '1px solid var(--border-subtle)' }}>
                    {weeklyScore > 0 && (
                      <div style={{ position: 'absolute', top: '30px', right: '30px', textAlign: 'center', backgroundColor: 'rgba(0,0,0,0.6)', padding: '10px 20px', borderRadius: '16px', border: '1px solid var(--border-subtle)', zIndex: 10 }}>
                        <div style={{ color: 'var(--text-muted)', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px' }}>Weekly Score</div>
                        <div style={{ color: getScoreColor(weeklyScore), fontSize: '32px', fontWeight: '900' }}>{weeklyScore}<span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>/100</span></div>
                      </div>
                    )}
                    <div style={{ color: 'var(--text-primary)', fontSize: '16px', lineHeight: '1.8', fontFamily: 'system-ui, -apple-system, sans-serif', paddingRight: weeklyScore > 0 ? '120px' : '0' }}>
                      {formatMarkdownText(aiSummary)}
                    </div>
                  </div>
                ) : (
                  <div style={{ color: 'var(--text-muted)', fontSize: '14px', textAlign: 'center', padding: '40px 0' }}>Click the button to get your brutal, elite-level weekly performance review.</div>
                )
              )}
            </div>
          </div>

        </div>
        {/* --- EVENT MODAL --- */}
        {isEventModalOpen && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div style={{ backgroundColor: 'var(--bg-main)', width: '100%', maxWidth: '350px', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-medium)', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ margin: '0 0 20px 0', color: 'var(--text-primary)', fontSize: '18px' }}>{editingEventId ? 'Edit Event' : 'Add Event'}</h3>

              <input type="text" placeholder={eventError ? "Title is required!" : "Event Title"} value={newEvent.title} onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: eventError ? 'rgba(239, 68, 68, 0.1)' : '#2c2c2e', border: eventError ? '1px solid #ef4444' : 'none', borderRadius: '12px', color: eventError ? '#ef4444' : 'white', padding: '12px', fontSize: '14px', marginBottom: '16px', outline: 'none' }} />

              <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Date</label>
                  <input type="date" value={newEvent.date} onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '12px', outline: 'none', cursor: 'pointer' }} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Start</label>
                  <input type="time" value={newEvent.start} onChange={(e) => setNewEvent({ ...newEvent, start: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '16px', outline: 'none', cursor: 'pointer' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>End</label>
                  <input type="time" value={newEvent.end} onChange={(e) => setNewEvent({ ...newEvent, end: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '16px', outline: 'none', cursor: 'pointer' }} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
                {colorOptions.map(color => (
                  <div key={color} onClick={() => setNewEvent({ ...newEvent, color })} style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: color, cursor: 'pointer', border: newEvent.color === color ? '2px solid white' : '2px solid transparent', transition: 'all 0.2s' }} />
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