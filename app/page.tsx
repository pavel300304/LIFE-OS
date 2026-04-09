"use client";
import Sidebar from "./components/Sidebar";
import { useRouter } from "next/navigation";

import { supabase } from "../lib/supabase";
import { useState, useEffect, useRef, useCallback } from "react";

export default function Home() {
  const router = useRouter();

  // ==========================================
  // 1. STATE & VARIABLES
  // ==========================================
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false); // הסטייט החדש לטלפון!
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [viewMode, setViewMode] = useState("Day");
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  // האזנה ל-URL
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const dateFromUrl = params.get('date');
      if (dateFromUrl) {
        setSelectedDate(dateFromUrl);
        setViewMode("Day");
        window.history.replaceState({}, '', '/');
      }
    }
  }, []);

  const [taskError, setTaskError] = useState(false);
  const [todoError, setTodoError] = useState(false);
  const [eventError, setEventError] = useState(false);
  const [routineError, setRoutineError] = useState(false);

  // Morning Routines
  const [routines, setRoutines] = useState<any[]>([]);
  const [newRoutineText, setNewRoutineText] = useState("");
  const [isRoutinesExpanded, setIsRoutinesExpanded] = useState(false);
  const [isHoveringRoutines, setIsHoveringRoutines] = useState(false);
  const [isAtBottomRoutines, setIsAtBottomRoutines] = useState(false);
  const [draggedRoutineId, setDraggedRoutineId] = useState<string | null>(null);
  const [dragOverRoutineId, setDragOverRoutineId] = useState<string | null>(null);

  // Night Routines
  const [nightRoutines, setNightRoutines] = useState<any[]>([]);
  const [newNightRoutineText, setNewNightRoutineText] = useState("");
  const [isNightRoutinesExpanded, setIsNightRoutinesExpanded] = useState(false);
  const [nightRoutineError, setNightRoutineError] = useState(false);
  const [isHoveringNightRoutines, setIsHoveringNightRoutines] = useState(false);
  const [isAtBottomNightRoutines, setIsAtBottomNightRoutines] = useState(false);
  const [draggedNightRoutineId, setDraggedNightRoutineId] = useState<string | null>(null);
  const [dragOverNightRoutineId, setDragOverNightRoutineId] = useState<string | null>(null);

  // Tasks
  const [tasks, setTasks] = useState<any[]>([]);
  const [newTaskText, setNewTaskText] = useState("");
  const [isGoalsExpanded, setIsGoalsExpanded] = useState(false);
  const [isHoveringGoals, setIsHoveringGoals] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverTaskId, setDragOverTaskId] = useState<string | null>(null);

  // Bad Habits
  const [habitError, setHabitError] = useState(false);
  const [badHabits, setBadHabits] = useState<any[]>([]);
  const [newHabitText, setNewHabitText] = useState("");
  const [newHabitDate, setNewHabitDate] = useState(selectedDate);
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [isHabitsExpanded, setIsHabitsExpanded] = useState(false);
  const [isHoveringBadHabits, setIsHoveringBadHabits] = useState(false);
  const [isAtBottomBadHabits, setIsAtBottomBadHabits] = useState(false);

  // Advanced Habits
  const [habits, setHabits] = useState<any[]>([]);
  const [isHabitsTrackerExpanded, setIsHabitsTrackerExpanded] = useState(false);
  const [isHabitModalOpen, setIsHabitModalOpen] = useState(false);
  const [newHabitConfig, setNewHabitConfig] = useState({ title: '', emoji: '🎯', color: '#14b8a6', freq_count: 1, freq_type: 'day', goal_type: 'boolean', goal_target: 1, goal_unit: 'times' });
  const [advHabitError, setAdvHabitError] = useState(false);
  const [draggedAdvHabitId, setDraggedAdvHabitId] = useState<string | null>(null);
  const [dragOverAdvHabitId, setDragOverAdvHabitId] = useState<string | null>(null);
  const [habitInputs, setHabitInputs] = useState<Record<string, number>>({});
  const habitEmojis = ['🎯', '📚', '🏋️', '💧', '🏃', '🧘', '🥗', '🍏', '🥑', '🥩', '💻', '📵', '🚭', '🛌', '☀️', '🌙', '📝', '📖', '🎧', '🧠', '🎨', '🎸', '💰', '📈', '🚀', '💊', '🧹', '🦷', '🚿', '🚴', '🏊', '🚶'];
  const [isHoveringAdvHabits, setIsHoveringAdvHabits] = useState(false);
  const [isAtBottomAdvHabits, setIsAtBottomAdvHabits] = useState(false);

  // Gratitude & Health
  const [gratitude, setGratitude] = useState<any>({ id: null, text1: '', text2: '', text3: '' });
  const [isGratitudeExpanded, setIsGratitudeExpanded] = useState(false);
  const [healthMetrics, setHealthMetrics] = useState<any>({ id: null, sleep_hours: '', weight: '', sleep_quality: null });
  const [previousWeight, setPreviousWeight] = useState<{ weight: number, date: string } | null>(null);
  const [weeklySleepAvg, setWeeklySleepAvg] = useState<string>('--');
  const [isHealthExpanded, setIsHealthExpanded] = useState(false);

  // Todos
  const [todos, setTodos] = useState<any[]>([]);
  const [newTodoText, setNewTodoText] = useState("");
  const [isTodosExpanded, setIsTodosExpanded] = useState(false);
  const [isHoveringTodos, setIsHoveringTodos] = useState(false);
  const [isAtBottomTodos, setIsAtBottomTodos] = useState(false);
  const [draggedTodoId, setDraggedTodoId] = useState<string | null>(null);
  const [dragOverTodoId, setDragOverTodoId] = useState<string | null>(null);
  const [clockState, setClockState] = useState<{ target: 'todo' | 'eventStart' | 'eventEnd', id?: string, date: string, h: string, m: string, mode: 'h' | 'm' } | null>(null);

  // Calendar
  const [events, setEvents] = useState<any[]>([]);
  const [isCalendarExpanded, setIsCalendarExpanded] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [newEvent, setNewEvent] = useState({ title: '', start: '09:00', end: '10:00', color: '#3b82f6' });
  const [draggedEventId, setDraggedEventId] = useState<string | null>(null);
  const [resizingEventId, setResizingEventId] = useState<string | null>(null);
  const [isResizingTop, setIsResizingTop] = useState(false);
  const [dragGhost, setDragGhost] = useState<{ top: number, height: number, startStr: string, endStr: string } | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [currentTime, setCurrentTime] = useState<number>(new Date().getHours() * 60 + new Date().getMinutes());

  // Fitness & Nutrition
  const [workouts, setWorkouts] = useState<any[]>([]);
  const [isFitnessExpanded, setIsFitnessExpanded] = useState(false);
  const [isWorkoutModalOpen, setIsWorkoutModalOpen] = useState(false);
  const [newWorkoutConfig, setNewWorkoutConfig] = useState({ name: '', type: 'Strength', emoji: '🏋️' });
  const [plannedWorkouts, setPlannedWorkouts] = useState<any[]>([]);
  const [isPlannedModalOpen, setIsPlannedModalOpen] = useState(false);
  const [editingPlannedId, setEditingPlannedId] = useState<string | null>(null);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduleConfig, setScheduleConfig] = useState({ name: '', type: 'Strength', emoji: '🏋️', date: selectedDate, start: '', end: '', addToCalendar: true });

  const [nutritionLogs, setNutritionLogs] = useState<any[]>([]);
  const [nutritionGoals, setNutritionGoals] = useState({ calories: 3500, protein: 175, carbs: 525, fat: 85 });
  const [userProfile, setUserProfile] = useState<any>(null);
  const [miniFoodInput, setMiniFoodInput] = useState("");
  const [isMiniAnalyzing, setIsMiniAnalyzing] = useState(false);
  const [miniAiClarificationAlert, setMiniAiClarificationAlert] = useState("");
  const [isHoveringNutrition, setIsHoveringNutrition] = useState(false);
  const [isAtBottomNutrition, setIsAtBottomNutrition] = useState(false);

  // DASHBOARD FINANCE
  const [financeAccounts, setFinanceAccounts] = useState<any[]>([]);
  const [financeCategories, setFinanceCategories] = useState<any[]>([]);
  const [financeTransactions, setFinanceTransactions] = useState<any[]>([]);
  const [financeForm, setFinanceForm] = useState({ type: 'expense', amount: '', account_id: '', category_id: '', note: '' });
  const [isFinanceExpanded, setIsFinanceExpanded] = useState(false);
  const [isHoveringDashboardFinance, setIsHoveringDashboardFinance] = useState(false);
  const [isAtBottomDashboardFinance, setIsAtBottomDashboardFinance] = useState(false);

  // JOURNAL & DAILY SUMMARY
  const [journalEntry, setJournalEntry] = useState<{ id: string | null, text: string }>({ id: null, text: '' });
  const [isJournalExpanded, setIsJournalExpanded] = useState(false);

  const [dailySummary, setDailySummary] = useState("");
  const [dailyScore, setDailyScore] = useState(0);
  const [isDailySummarizing, setIsDailySummarizing] = useState(false);

  const calendarRef = useRef<HTMLDivElement>(null);
  const gratitudeLoadedRef = useRef(false);
  const healthLoadedRef = useRef(false);
  const colorOptions = ['#3b82f6', '#a855f7', '#22c55e', '#eab308', '#ef4444', '#ec4899', '#f97316', '#14b8a6'];

  // ==========================================
  // HELPERS & LIFECYCLE
  // ==========================================
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.getHours() * 60 + now.getMinutes());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // תיקון זליגת הזיכרון (Memory Leak Fix)
  // Note: logic is inlined here to avoid stale-closure on `events` & `resizingEventId`
  useEffect(() => {
    const handleGlobalMouseUp = async () => {
      if (!resizingEventId) return;
      const currentResizeId = resizingEventId;
      setResizingEventId(null);
      setIsResizingTop(false);
      setEvents(prev => {
        const event = prev.find(ev => ev.id === currentResizeId);
        if (event) {
          supabase.from('calendar_events').update({ start_time: event.start_time, end_time: event.end_time }).eq('id', currentResizeId);
        }
        return prev;
      });
    };
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, [resizingEventId]);

  useEffect(() => {
    // Scroll the calendar so the current hour (minus 1h) is visible at the top of the viewport.
    // This prevents the grid from appearing "shifted" when entering at different times of day.
    const timer = setTimeout(() => {
      if (calendarRef.current) {
        const nowMins = new Date().getHours() * 60 + new Date().getMinutes();
        calendarRef.current.scrollTop = Math.max(0, nowMins - 60);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const getWeekDays = (dateStr: string) => {
    const curr = new Date(dateStr);
    const first = curr.getDate() - curr.getDay();
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(curr.setDate(first + i));
      return new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
    });
  };

  const handleDragScroll = (e: React.DragEvent<HTMLDivElement>) => {
    const container = e.currentTarget;
    const { top, bottom } = container.getBoundingClientRect();
    if (e.clientY < top + 50) container.scrollTop -= 10;
    else if (e.clientY > bottom - 50) container.scrollTop += 10;
  };

  const handleAutoScroll = (e: React.DragEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>) => {
    const container = calendarRef.current;
    if (!container) return;
    const { top, bottom } = container.getBoundingClientRect();
    const mouseY = e.clientY;
    if (mouseY < top + 60) container.scrollTop -= 15;
    else if (mouseY > bottom - 60) container.scrollTop += 15;
  };

  const clearDataImmediately = () => {
    setTasks([]); setTodos([]);
    if (viewMode === "Day") {
      gratitudeLoadedRef.current = false;
      healthLoadedRef.current = false;
      setGratitude({ id: null, text1: '', text2: '', text3: '' });
      setHealthMetrics({ id: null, sleep_hours: '', weight: '', sleep_quality: null });
      setPreviousWeight(null); setWeeklySleepAvg('--');
      setJournalEntry({ id: null, text: '' });
      setDailySummary(""); setDailyScore(0);
    }
  };

  const changeDate = (direction: number) => {
    clearDataImmediately();
    const date = new Date(selectedDate);
    if (viewMode === "Day") date.setDate(date.getDate() + direction);
    else if (viewMode === "Week") date.setDate(date.getDate() + (direction * 7));
    else if (viewMode === "Month") date.setMonth(date.getMonth() + direction);
    else if (viewMode === "Year") date.setFullYear(date.getFullYear() + direction);
    setSelectedDate(date.toISOString().split('T')[0]);
  };

  const formatDateDisplay = (dateStr: string) => {
    const date = new Date(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const formatMarkdownText = useCallback((text: string) => {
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
          borderRight: isHeading ? 'none' : '2px solid rgba(168, 85, 247, 0.3)',
          color: isHeading ? '#c084fc' : 'var(--text-secondary)',
          fontSize: isHeading ? '18px' : '15px'
        }}>
          {parts.map((part, index) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={index} style={{ fontWeight: '900', letterSpacing: '0.5px', color: '#c084fc' }}>{part.slice(2, -2)}</strong>;
            }
            return <span key={index}>{part}</span>;
          })}
        </div>
      );
    });
  }, []);

  const getScoreColor = useCallback((score: number) => {
    if (score >= 80) return '#22c55e';
    if (score >= 50) return '#eab308';
    return '#ef4444';
  }, []);
  // ==========================================
  // DATABASE LOGIC (Supabase)
  // ==========================================

  // -- Tasks --
  const addTask = async () => {
    if (!newTaskText.trim()) { setTaskError(true); setTimeout(() => setTaskError(false), 2000); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('tasks').insert([{ text: newTaskText, date: selectedDate, view_mode: viewMode, user_id: user.id, is_completed: false }]).select();
    if (data) { setTasks([...tasks, data[0]]); setNewTaskText(""); }
  };
  const toggleTaskStatus = async (id: string, currentStatus: boolean) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, is_completed: !currentStatus } : t));
    const { error } = await supabase.from('tasks').update({ is_completed: !currentStatus }).eq('id', id);
    if (!error && !currentStatus) { new Audio('/sounds/success.mp3').play().catch(() => { }); }
  };
  const updateTaskField = (id: string, field: string, value: string) => { setTasks(tasks.map(t => t.id === id ? { ...t, [field]: value } : t)); };
  const saveTaskFieldToCloud = async (id: string, field: string, value: string) => { await supabase.from('tasks').update({ [field]: value }).eq('id', id); };
  const deleteTask = async (id: string) => { await supabase.from('tasks').delete().eq('id', id); setTasks(tasks.filter(t => t.id !== id)); };
  const handleDrop = async (targetId: string) => {
    if (!draggedTaskId || draggedTaskId === targetId) { setDragOverTaskId(null); return; }
    const draggedIndex = tasks.findIndex(t => t.id === draggedTaskId);
    const targetIndex = tasks.findIndex(t => t.id === targetId);
    const newTasks = [...tasks];
    const [draggedTask] = newTasks.splice(draggedIndex, 1);
    newTasks.splice(targetIndex, 0, draggedTask);
    setTasks(newTasks); setDraggedTaskId(null); setDragOverTaskId(null);
    await Promise.all(newTasks.map((task, index) => supabase.from('tasks').update({ position: index }).eq('id', task.id)));
  };

  // -- Todos --
  const addTodo = async () => {
    if (!newTodoText.trim()) { setTodoError(true); setTimeout(() => setTodoError(false), 2000); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const textToAdd = newTodoText;
    setNewTodoText("");
    const { data, error } = await supabase.from('todos').insert([{ text: textToAdd, date: selectedDate, user_id: user.id, is_completed: false }]).select().single();
    if (data && !error) { setTodos(prev => [...prev, data]); }
    else if (error) { console.error('addTodo error:', error); alert('Supabase Error: ' + error.message); setNewTodoText(textToAdd); }
  };
  const toggleTodoStatus = async (id: string, currentStatus: boolean) => {
    setTodos(todos.map(t => t.id === id ? { ...t, is_completed: !currentStatus } : t));
    await supabase.from('todos').update({ is_completed: !currentStatus }).eq('id', id);
  };
  const updateTodoField = (id: string, field: string, value: string) => { setTodos(todos.map(t => t.id === id ? { ...t, [field]: value } : t)); };
  const saveTodoFieldToCloud = async (id: string, field: string, value: string | null) => { await supabase.from('todos').update({ [field]: value }).eq('id', id); };
  const deleteTodo = async (id: string) => { await supabase.from('todos').delete().eq('id', id); setTodos(todos.filter(t => t.id !== id)); };
  const handleTodoDrop = async (targetId: string) => {
    if (!draggedTodoId || draggedTodoId === targetId) { setDragOverTodoId(null); return; }
    const draggedIndex = todos.findIndex(t => t.id === draggedTodoId);
    const targetIndex = todos.findIndex(t => t.id === targetId);
    const newTodos = [...todos];
    const [draggedTodo] = newTodos.splice(draggedIndex, 1);
    newTodos.splice(targetIndex, 0, draggedTodo);
    setTodos(newTodos); setDraggedTodoId(null); setDragOverTodoId(null);
    await Promise.all(newTodos.map((todo, index) => supabase.from('todos').update({ position: index }).eq('id', todo.id)));
  };

  // -- Health & Gratitude --
  const saveAllGratitude = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const payload = { text1: gratitude.text1 || null, text2: gratitude.text2 || null, text3: gratitude.text3 || null };
    if (!payload.text1 && !payload.text2 && !payload.text3) return;
    const { data: existing } = await supabase.from('daily_gratitude').select('id').eq('user_id', user.id).eq('date', selectedDate).maybeSingle();
    let data, error;
    if (existing) {
      ({ data, error } = await supabase.from('daily_gratitude').update(payload).eq('id', existing.id).select().single());
    } else {
      ({ data, error } = await supabase.from('daily_gratitude').insert([{ user_id: user.id, date: selectedDate, ...payload }]).select().single());
    }
    if (error) { console.error("Save Error (Gratitude):", error); }
    else if (data && !gratitude.id) setGratitude((prev: any) => ({ ...prev, id: data.id }));
  };
  const saveAllHealthMetrics = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const sleepVal = healthMetrics.sleep_hours === '' ? null : parseFloat(healthMetrics.sleep_hours);
    const weightVal = healthMetrics.weight === '' ? null : parseFloat(healthMetrics.weight);
    const qualityVal = healthMetrics.sleep_quality ?? null;
    if (sleepVal === null && weightVal === null && qualityVal === null) return;
    const payload: any = { sleep_hours: sleepVal, weight: weightVal, sleep_quality: qualityVal };
    const { data: existing } = await supabase.from('health_metrics').select('id').eq('user_id', user.id).eq('date', selectedDate).maybeSingle();
    let data, error;
    if (existing) {
      ({ data, error } = await supabase.from('health_metrics').update(payload).eq('id', existing.id).select().single());
    } else {
      ({ data, error } = await supabase.from('health_metrics').insert([{ user_id: user.id, date: selectedDate, ...payload }]).select().single());
    }
    if (error) { console.error("Save Error (Health Metrics):", error); return; }
    if (data && !healthMetrics.id) setHealthMetrics((prev: any) => ({ ...prev, id: data.id }));
    if (weightVal) {
      await supabase.from('user_profiles').update({ weight: weightVal }).eq('id', user.id);
      const { data: profile } = await supabase.from('user_profiles').select('*').eq('id', user.id).single();
      if (profile && profile.height && profile.age) {
        const w = weightVal, h = profile.height, a = profile.age;
        const gender = profile.gender || 'male';
        const activityLevel = profile.activity_level || 1;
        const weightGoal = profile.weight_goal || 'maintain';
        const kgPerMonth = profile.kg_per_month || 0;
        let bmr = (10 * w) + (6.25 * h) - (5 * a);
        bmr += gender === 'male' ? 5 : -161;
        const multipliers: Record<number, number> = { 1: 1.2, 2: 1.375, 3: 1.55, 4: 1.725, 5: 1.9 };
        let dailyCalories = bmr * (multipliers[activityLevel] || 1.2);
        const dailyCalorieDiff = (kgPerMonth * 7700) / 30;
        if (weightGoal === 'lose') dailyCalories -= dailyCalorieDiff;
        if (weightGoal === 'gain') dailyCalories += dailyCalorieDiff;
        if (dailyCalories < 1200) dailyCalories = 1200;
        const protein = w * 2.2;
        const fat = (dailyCalories * 0.25) / 9;
        const carbs = (dailyCalories - (protein * 4) - (fat * 9)) / 4;
        await supabase.from('user_profiles').update({ target_calories: Math.round(dailyCalories), target_protein: Math.round(protein), target_carbs: Math.round(carbs), target_fat: Math.round(fat) }).eq('id', user.id);
        setNutritionGoals({ calories: Math.round(dailyCalories), protein: Math.round(protein), carbs: Math.round(carbs), fat: Math.round(fat) });
      }
    }
  };

  // Debounced auto-save for Gratitude (skips initial mount AND data load via ref)
  useEffect(() => {
    if (!gratitudeLoadedRef.current) { gratitudeLoadedRef.current = true; return; }
    const captured = { ...gratitude };
    const capturedDate = selectedDate;
    const timer = setTimeout(async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const payload = { text1: captured.text1 || null, text2: captured.text2 || null, text3: captured.text3 || null };
      if (!payload.text1 && !payload.text2 && !payload.text3) return;
      const { data: existing } = await supabase.from('daily_gratitude').select('id').eq('user_id', user.id).eq('date', capturedDate).maybeSingle();
      let data, error;
      if (existing) {
        ({ data, error } = await supabase.from('daily_gratitude').update(payload).eq('id', existing.id).select().single());
      } else {
        ({ data, error } = await supabase.from('daily_gratitude').insert([{ user_id: user.id, date: capturedDate, ...payload }]).select().single());
      }
      if (error) { console.error("Save Error (Gratitude Auto):", error); }
      else if (data && !captured.id) setGratitude((prev: any) => ({ ...prev, id: data.id }));
    }, 800);
    return () => clearTimeout(timer);
  }, [gratitude]);

  // Debounced auto-save for Health Metrics (skips initial mount AND data load via ref)
  useEffect(() => {
    if (!healthLoadedRef.current) { healthLoadedRef.current = true; return; }
    const captured = { ...healthMetrics };
    const capturedDate = selectedDate;
    const timer = setTimeout(async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const sleepVal = captured.sleep_hours === '' ? null : parseFloat(captured.sleep_hours);
      const weightVal = captured.weight === '' ? null : parseFloat(captured.weight);
      const qualityVal = captured.sleep_quality ?? null;
      if (sleepVal === null && weightVal === null && qualityVal === null) return;
      const payload: any = { sleep_hours: sleepVal, weight: weightVal, sleep_quality: qualityVal };
      const { data: existing } = await supabase.from('health_metrics').select('id').eq('user_id', user.id).eq('date', capturedDate).maybeSingle();
      let data, error;
      if (existing) {
        ({ data, error } = await supabase.from('health_metrics').update(payload).eq('id', existing.id).select().single());
      } else {
        ({ data, error } = await supabase.from('health_metrics').insert([{ user_id: user.id, date: capturedDate, ...payload }]).select().single());
      }
      if (error) { console.error("Save Error (Health Auto):", error); return; }
      if (data && !captured.id) setHealthMetrics((prev: any) => ({ ...prev, id: data.id }));
      if (weightVal) {
        await supabase.from('user_profiles').update({ weight: weightVal }).eq('id', user.id);
        const { data: profile } = await supabase.from('user_profiles').select('*').eq('id', user.id).single();
        if (profile && profile.height && profile.age) {
          const w = weightVal, h = profile.height, a = profile.age;
          const gender = profile.gender || 'male';
          const activityLevel = profile.activity_level || 1;
          const weightGoal = profile.weight_goal || 'maintain';
          const kgPerMonth = profile.kg_per_month || 0;
          let bmr = (10 * w) + (6.25 * h) - (5 * a);
          bmr += gender === 'male' ? 5 : -161;
          const multipliers: Record<number, number> = { 1: 1.2, 2: 1.375, 3: 1.55, 4: 1.725, 5: 1.9 };
          let dailyCalories = bmr * (multipliers[activityLevel] || 1.2);
          const dailyCalorieDiff = (kgPerMonth * 7700) / 30;
          if (weightGoal === 'lose') dailyCalories -= dailyCalorieDiff;
          if (weightGoal === 'gain') dailyCalories += dailyCalorieDiff;
          if (dailyCalories < 1200) dailyCalories = 1200;
          const protein = w * 2.2;
          const fat = (dailyCalories * 0.25) / 9;
          const carbs = (dailyCalories - (protein * 4) - (fat * 9)) / 4;
          await supabase.from('user_profiles').update({ target_calories: Math.round(dailyCalories), target_protein: Math.round(protein), target_carbs: Math.round(carbs), target_fat: Math.round(fat) }).eq('id', user.id);
          setNutritionGoals({ calories: Math.round(dailyCalories), protein: Math.round(protein), carbs: Math.round(carbs), fat: Math.round(fat) });
        }
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [healthMetrics]);

  const saveSleepQuality = async (rating: number) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setHealthMetrics((prev: any) => ({ ...prev, sleep_quality: rating }));
    const { data: existing } = await supabase.from('health_metrics').select('id').eq('user_id', user.id).eq('date', selectedDate).maybeSingle();
    let error;
    if (existing) {
      ({ error } = await supabase.from('health_metrics').update({ sleep_quality: rating }).eq('id', existing.id));
    } else {
      ({ error } = await supabase.from('health_metrics').insert([{ user_id: user.id, date: selectedDate, sleep_quality: rating }]));
    }
    if (error) { console.error("Save Error (Sleep Quality):", error); }
  };

  // -- Calendar Events --
  const saveEvent = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    if (!newEvent.title.trim()) { setEventError(true); setTimeout(() => setEventError(false), 2000); return; }
    // Build local Date objects from the user's input so that .toISOString()
    // converts to UTC correctly – this prevents the +3 h Israel offset bug
    // when Supabase stores/returns timestamptz values.
    const padTime = (t: string) => t.split(':').map(p => p.padStart(2, '0')).join(':');
    const [startH, startM] = padTime(newEvent.start).split(':');
    const [endH, endM] = padTime(newEvent.end).split(':');
    const startLocal = new Date(selectedDate);
    startLocal.setHours(parseInt(startH), parseInt(startM), 0, 0);
    const endLocal = new Date(selectedDate);
    endLocal.setHours(parseInt(endH), parseInt(endM), 0, 0);
    const startStr = startLocal.toISOString();
    const endStr = endLocal.toISOString();
    if (editingEventId) {
      await supabase.from('calendar_events').update({ title: newEvent.title, start_time: startStr, end_time: endStr, color: newEvent.color }).eq('id', editingEventId);
      setEvents(events.map(ev => ev.id === editingEventId ? { ...ev, title: newEvent.title, start_time: startStr, end_time: endStr, color: newEvent.color } : ev));
    } else {
      const { data } = await supabase.from('calendar_events').insert([{ user_id: user.id, title: newEvent.title, start_time: startStr, end_time: endStr, color: newEvent.color }]).select();
      if (data) setEvents([...events, data[0]]);
    }
    setIsEventModalOpen(false); setEditingEventId(null); setNewEvent({ title: '', start: '09:00', end: '10:00', color: '#3b82f6' });
  };
  const deleteEvent = async (id: string) => {
    await supabase.from('calendar_events').delete().eq('id', id);
    setEvents(events.filter(e => e.id !== id));
    setIsEventModalOpen(false);
  };
  const handleGridDragOver = (e: React.DragEvent<HTMLDivElement>, targetDate: string) => {
    e.preventDefault(); if (!draggedEventId) return; handleAutoScroll(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const y = Math.max(0, e.clientY - rect.top - dragOffset);
    const roundedMins = Math.max(0, Math.floor(y / 15) * 15);
    const event = events.find(ev => ev.id === draggedEventId);
    if (!event) return;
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
    const rect = e.currentTarget.getBoundingClientRect();
    const y = Math.max(0, e.clientY - rect.top);
    const roundedMins = Math.max(0, Math.floor(y / 15) * 15);
    const event = events.find(ev => ev.id === resizingEventId);
    if (!event) return;
    const targetDate = event.start_time.split('T')[0];
    let newStartStr = event.start_time; let newEndStr = event.end_time;
    const currentStartMins = new Date(event.start_time).getHours() * 60 + new Date(event.start_time).getMinutes();
    const currentEndMins = new Date(event.end_time).getHours() * 60 + new Date(event.end_time).getMinutes();
    if (isResizingTop) {
      if (roundedMins < currentEndMins - 15) {
        const newH = Math.floor(roundedMins / 60); const newM = roundedMins % 60;
        newStartStr = `${targetDate}T${newH.toString().padStart(2, '0')}:${newM.toString().padStart(2, '0')}:00`;
      }
    } else {
      if (roundedMins > currentStartMins + 15) {
        const newH = Math.floor(roundedMins / 60); const newM = roundedMins % 60;
        newEndStr = `${targetDate}T${newH.toString().padStart(2, '0')}:${newM.toString().padStart(2, '0')}:00`;
      }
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

  // -- Morning Routines --
  const addRoutine = async () => {
    if (!newRoutineText.trim()) { setRoutineError(true); setTimeout(() => setRoutineError(false), 2000); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('morning_routines').insert([{ text: newRoutineText, user_id: user.id, is_completed: false }]).select();
    if (data) { setRoutines([...routines, data[0]]); setNewRoutineText(""); }
  };
  const toggleRoutineStatus = async (id: string, routine: any) => {
    const dates = routine.completed_dates || []; const isDoneToday = dates.includes(selectedDate);
    const newDates = isDoneToday ? dates.filter((d: string) => d !== selectedDate) : [...dates, selectedDate];
    setRoutines(routines.map(r => r.id === id ? { ...r, completed_dates: newDates } : r));
    const { error } = await supabase.from('morning_routines').update({ completed_dates: newDates }).eq('id', id);
    if (!error && !isDoneToday) { new Audio('/sounds/success.mp3').play().catch(() => { }); }
  };
  const updateRoutineField = (id: string, field: string, value: string) => { setRoutines(routines.map(r => r.id === id ? { ...r, [field]: value } : r)); };
  const saveRoutineFieldToCloud = async (id: string, field: string, value: string) => { await supabase.from('morning_routines').update({ [field]: value }).eq('id', id); };
  const deleteRoutine = async (id: string) => { await supabase.from('morning_routines').delete().eq('id', id); setRoutines(routines.filter(r => r.id !== id)); };
  const handleRoutineDrop = async (targetId: string) => {
    if (!draggedRoutineId || draggedRoutineId === targetId) { setDragOverRoutineId(null); return; }
    const draggedIndex = routines.findIndex(r => r.id === draggedRoutineId);
    const targetIndex = routines.findIndex(r => r.id === targetId);
    const newRoutines = [...routines]; const [draggedRoutine] = newRoutines.splice(draggedIndex, 1);
    newRoutines.splice(targetIndex, 0, draggedRoutine);
    setRoutines(newRoutines); setDraggedRoutineId(null); setDragOverRoutineId(null);
    await Promise.all(newRoutines.map((routine, index) => supabase.from('morning_routines').update({ position: index }).eq('id', routine.id)));
  };

  // -- Night Routines --
  const addNightRoutine = async () => {
    if (!newNightRoutineText.trim()) { setNightRoutineError(true); setTimeout(() => setNightRoutineError(false), 2000); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('night_routines').insert([{ text: newNightRoutineText, user_id: user.id, is_completed: false }]).select();
    if (data) { setNightRoutines([...nightRoutines, data[0]]); setNewNightRoutineText(""); }
  };
  const toggleNightRoutineStatus = async (id: string, routine: any) => {
    const dates = routine.completed_dates || []; const isDoneToday = dates.includes(selectedDate);
    const newDates = isDoneToday ? dates.filter((d: string) => d !== selectedDate) : [...dates, selectedDate];
    setNightRoutines(nightRoutines.map(r => r.id === id ? { ...r, completed_dates: newDates } : r));
    const { error } = await supabase.from('night_routines').update({ completed_dates: newDates }).eq('id', id);
    if (!error && !isDoneToday) { new Audio('/sounds/success.mp3').play().catch(() => { }); }
  };
  const updateNightRoutineField = (id: string, field: string, value: string) => { setNightRoutines(nightRoutines.map(r => r.id === id ? { ...r, [field]: value } : r)); };
  const saveNightRoutineFieldToCloud = async (id: string, field: string, value: string) => { await supabase.from('night_routines').update({ [field]: value }).eq('id', id); };
  const deleteNightRoutine = async (id: string) => { await supabase.from('night_routines').delete().eq('id', id); setNightRoutines(nightRoutines.filter(r => r.id !== id)); };
  const handleNightRoutineDrop = async (targetId: string) => {
    if (!draggedNightRoutineId || draggedNightRoutineId === targetId) { setDragOverNightRoutineId(null); return; }
    const draggedIndex = nightRoutines.findIndex(r => r.id === draggedNightRoutineId);
    const targetIndex = nightRoutines.findIndex(r => r.id === targetId);
    const newRoutines = [...nightRoutines]; const [draggedRoutine] = newRoutines.splice(draggedIndex, 1);
    newRoutines.splice(targetIndex, 0, draggedRoutine);
    setNightRoutines(newRoutines); setDraggedNightRoutineId(null); setDragOverNightRoutineId(null);
    await Promise.all(newRoutines.map((routine, index) => supabase.from('night_routines').update({ position: index }).eq('id', routine.id)));
  };

  // -- Bad Habits --
  const addBadHabit = async () => {
    if (!newHabitText.trim() || !newHabitDate) { setHabitError(true); setTimeout(() => setHabitError(false), 2000); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('bad_habits').insert([{ text: newHabitText, start_date: newHabitDate, user_id: user.id }]).select();
    if (data) { setBadHabits([...badHabits, data[0]]); setNewHabitText(""); }
  };
  const getDaysPassed = (dateStr: string) => {
    const start = new Date(dateStr); start.setHours(0, 0, 0, 0);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const diff = today.getTime() - start.getTime();
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  };
  const resetHabit = async (id: string) => {
    const todayStr = new Date().toISOString().split('T')[0];
    setBadHabits(badHabits.map(h => h.id === id ? { ...h, start_date: todayStr } : h));
    await supabase.from('bad_habits').update({ start_date: todayStr }).eq('id', id);
  };
  const saveEditedHabit = async (id: string, newText: string, newDate: string) => {
    setBadHabits(badHabits.map(h => h.id === id ? { ...h, text: newText, start_date: newDate } : h)); setEditingHabitId(null);
    await supabase.from('bad_habits').update({ text: newText, start_date: newDate }).eq('id', id);
  };
  const deleteHabit = async (id: string) => { await supabase.from('bad_habits').delete().eq('id', id); setBadHabits(badHabits.filter(h => h.id !== id)); };

  // -- Advanced Habits --
  const addAdvancedHabit = async () => {
    if (!newHabitConfig.title.trim()) { setAdvHabitError(true); setTimeout(() => setAdvHabitError(false), 2000); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('habits').insert([{ ...newHabitConfig, user_id: user.id }]).select();
    if (data) { setHabits([...habits, { ...data[0], logs: {} }]); setIsHabitModalOpen(false); setNewHabitConfig({ title: '', emoji: '🎯', color: '#14b8a6', freq_count: 1, freq_type: 'day', goal_type: 'boolean', goal_target: 1, goal_unit: 'times' }); }
  };
  const updateHabitLog = async (habitId: string, status: string, progress: number) => {
    setHabits(habits.map(h => h.id === habitId ? { ...h, logs: { ...h.logs, [selectedDate]: { status, progress } } } : h));
    const { data: existing } = await supabase.from('habit_logs').select('id').eq('habit_id', habitId).eq('date', selectedDate).maybeSingle();
    if (existing) { await supabase.from('habit_logs').update({ status, progress }).eq('id', existing.id); }
    else { await supabase.from('habit_logs').insert([{ habit_id: habitId, date: selectedDate, status, progress }]); }
  };
  const deleteAdvancedHabit = async (id: string) => { await supabase.from('habits').delete().eq('id', id); setHabits(habits.filter(h => h.id !== id)); };
  const handleAdvHabitDrop = async (targetId: string) => {
    if (!draggedAdvHabitId || draggedAdvHabitId === targetId) { setDragOverAdvHabitId(null); return; }
    const draggedIndex = habits.findIndex(h => h.id === draggedAdvHabitId);
    const targetIndex = habits.findIndex(h => h.id === targetId);
    const newHabits = [...habits]; const [draggedHabit] = newHabits.splice(draggedIndex, 1);
    newHabits.splice(targetIndex, 0, draggedHabit);
    setHabits(newHabits); setDraggedAdvHabitId(null); setDragOverAdvHabitId(null);
    await Promise.all(newHabits.map((h, i) => supabase.from('habits').update({ position: i }).eq('id', h.id)));
  };

  // -- Fitness Logic --
  const logSimpleWorkout = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase.from('logged_workouts').insert([{ user_id: user.id, name: newWorkoutConfig.name || newWorkoutConfig.type, workout_type: newWorkoutConfig.type, emoji: newWorkoutConfig.emoji, date: selectedDate }]).select().single();
    if (error) { alert("Workout Save Error: " + error.message); console.error(error); return; }
    if (data) {
      setWorkouts(prev => [data, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      setIsWorkoutModalOpen(false); setNewWorkoutConfig({ name: '', type: 'Strength', emoji: '🏋️' });
    }
  };

  const scheduleNextWorkout = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const hasTime = scheduleConfig.start !== '' && scheduleConfig.end !== '';
    const startStr = hasTime ? `${scheduleConfig.date}T${scheduleConfig.start}:00` : `${scheduleConfig.date}T00:00:00`;
    const endStr = hasTime ? `${scheduleConfig.date}T${scheduleConfig.end}:00` : `${scheduleConfig.date}T23:59:59`;
    const title = `${scheduleConfig.emoji} ${scheduleConfig.name || scheduleConfig.type}`;
    const payload = {
      user_id: user.id, title: title, start_time: startStr, end_time: endStr, color: '#0A84FF', is_fitness: true, show_in_calendar: hasTime ? scheduleConfig.addToCalendar : false, has_time: hasTime
    };

    if (editingPlannedId) {
      const { data } = await supabase.from('calendar_events').update(payload).eq('id', editingPlannedId).select().single();
      if (data) {
        const updatedList = plannedWorkouts.map(w => w.id === editingPlannedId ? data : w).sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
        setPlannedWorkouts(updatedList); setEvents(events.map(e => e.id === editingPlannedId ? data : e));
      }
    } else {
      const { data } = await supabase.from('calendar_events').insert([payload]).select().single();
      if (data) {
        const updatedList = [...plannedWorkouts, data].sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
        setPlannedWorkouts(updatedList); if (payload.show_in_calendar) setEvents([...events, data]);
      }
    }
    setIsScheduleModalOpen(false); setEditingPlannedId(null);
    setScheduleConfig({ name: '', type: 'Strength', emoji: '🏋️', date: selectedDate, start: '', end: '', addToCalendar: true });
  };

  const deletePlannedWorkout = async (id: string) => {
    await supabase.from('calendar_events').delete().eq('id', id);
    setPlannedWorkouts(plannedWorkouts.filter(w => w.id !== id)); setEvents(events.filter(e => e.id !== id));
  };

  // -- Nutrition Logic --
  const logMiniFoodWithAI = async (text: string) => {
    setIsMiniAnalyzing(true);
    setMiniAiClarificationAlert("");
    try {
      const currentTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      const consumed = nutritionLogs.reduce((acc, log) => ({
        calories: acc.calories + Number(log.calories), protein: acc.protein + Number(log.protein), carbs: acc.carbs + Number(log.carbs), fat: acc.fat + Number(log.fat),
      }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

      const response = await fetch('/api/analyze-food', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, time: currentTime, consumed, goals: nutritionGoals, profile: userProfile || {} })
      });

      if (!response.ok) throw new Error('API failed');
      const result = await response.json();

      if (result.needs_clarification) {
        setMiniAiClarificationAlert(result.clarification_message);
        setMiniFoodInput("");
        setIsMiniAnalyzing(false);
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from('nutrition_logs').insert([{
          user_id: user.id, date: selectedDate, food_text: text,
          calories: result.calories || 0, protein: result.protein || 0, carbs: result.carbs || 0, fat: result.fat || 0,
          meal_type: result.meal_type || 'Snack', meal_size: result.meal_size || 'Snack',
          ai_opinion: result.ai_opinion, ai_recommendation: result.ai_recommendation
        }]).select().single();
        if (data) setNutritionLogs([data, ...nutritionLogs]);
      }
      setMiniFoodInput("");
    } catch (error) {
      console.error(error); alert("⚠️ Error logging food via Mini Widget.");
    } finally {
      setIsMiniAnalyzing(false);
    }
  };

  const deleteNutritionLog = async (id: string) => {
    await supabase.from('nutrition_logs').delete().eq('id', id);
    setNutritionLogs(nutritionLogs.filter(l => l.id !== id));
  };

  // -- Finance Logic (Dashboard Quick Logger) --
  const logFinanceTransaction = async () => {
    if (!financeForm.amount || !financeForm.account_id || !financeForm.category_id) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const amountNum = parseFloat(financeForm.amount);
    const { data: trans } = await supabase.from('finance_transactions').insert([{
      user_id: user.id, account_id: financeForm.account_id, category_id: financeForm.category_id,
      amount: amountNum, type: financeForm.type, date: selectedDate, note: financeForm.note
    }]).select().single();

    if (trans) {
      setFinanceTransactions([trans, ...financeTransactions].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
      const account = financeAccounts.find(a => a.id === financeForm.account_id);
      if (account) {
        const newBalance = financeForm.type === 'expense' ? Number(account.balance) - amountNum : Number(account.balance) + amountNum;
        await supabase.from('finance_accounts').update({ balance: newBalance }).eq('id', account.id);
        setFinanceAccounts(financeAccounts.map(a => a.id === account.id ? { ...a, balance: newBalance } : a));
      }
      setFinanceForm(prev => ({ ...prev, amount: '', note: '' }));
    }
  };

  // -- Journal Logic --
  const saveJournal = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    if (journalEntry.id) {
      await supabase.from('daily_journal').update({ text: journalEntry.text }).eq('id', journalEntry.id);
    } else {
      const { data } = await supabase.from('daily_journal').insert([{ user_id: user.id, date: selectedDate, text: journalEntry.text }]).select().single();
      if (data) setJournalEntry({ id: data.id, text: data.text });
    }
  };

  const deleteJournal = async () => {
    if (!journalEntry.id) return;
    await supabase.from('daily_journal').delete().eq('id', journalEntry.id);
    setJournalEntry({ id: null, text: '' });
  };

  // -- AI Daily Summary Logic --
  const generateDailySummary = async () => {
    setIsDailySummarizing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("No user");

      // 1. Fetch Profile
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      // 2. Fetch History (last 3 days)
      const { data: historyData } = await supabase
        .from('daily_ai_summaries')
        .select('date, score, summary_text')
        .eq('user_id', user.id)
        .lt('date', selectedDate)
        .order('date', { ascending: false })
        .limit(3);

      const consumedMacros = nutritionLogs.reduce((acc, log) => ({
        calories: acc.calories + Number(log.calories), protein: acc.protein + Number(log.protein), carbs: acc.carbs + Number(log.carbs), fat: acc.fat + Number(log.fat),
      }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

      const payload = {
        date: selectedDate,
        tasks: tasks.map(t => ({ text: t.text, completed: t.is_completed })),
        routines: routines.map(r => ({ text: r.text, completed: (r.completed_dates || []).includes(selectedDate) })),
        nightRoutines: nightRoutines.map(r => ({ text: r.text, completed: (r.completed_dates || []).includes(selectedDate) })),
        badHabits: badHabits.map(h => ({ text: h.text, daysClean: getDaysPassed(h.start_date) })),
        habits: habits.map(h => ({ title: h.title, status: h.logs[selectedDate]?.status || 'none', progress: h.logs[selectedDate]?.progress || 0 })),
        health: healthMetrics,
        workouts: workouts.filter(w => w.date === selectedDate).map(w => w.name),
        finance: financeTransactions.map(t => ({ amount: t.amount, type: t.type, category: financeCategories.find(c => c.id === t.category_id)?.name || '' })),
        nutrition: {
          calories: consumedMacros.calories, goalCalories: nutritionGoals.calories,
          protein: consumedMacros.protein, goalProtein: nutritionGoals.protein
        },
        journal: journalEntry.text,
        profile: profile || {},
        history: historyData || []
      };

      const response = await fetch('/api/summarize-day', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, summaryType: 'full' })
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(errorData || 'API HTTP Error ' + response.status);
      }
      const { summary, score } = await response.json();

      const numericScore = Number(score) || 0;
      
      // Fallback to local storage
      try {
        window.localStorage.setItem(`ai_summary_${selectedDate}`, JSON.stringify({ summary_text: summary, score: numericScore }));
      } catch (e) {}

      if (user) {
        const { data: existingSummary } = await supabase.from('daily_ai_summaries').select('id').eq('user_id', user.id).eq('date', selectedDate).maybeSingle();
        if (existingSummary) {
          const { error: updErr } = await supabase.from('daily_ai_summaries').update({ summary_text: summary, score: numericScore }).eq('id', existingSummary.id);
          if (updErr) { console.error("Save Error (Daily Summary):", updErr); alert("Supabase Save Error: " + updErr.message); }
        } else {
          const { error: insErr } = await supabase.from('daily_ai_summaries').insert([{ user_id: user.id, date: selectedDate, summary_text: summary, score: numericScore }]);
          if (insErr) { console.error("Insert Error (Daily Summary):", insErr); alert("Supabase Insert Error: " + insErr.message); }
        }
      }

      setDailySummary(summary);
      setDailyScore(numericScore);

    } catch (error: any) {
      alert("Summary Error: " + (error.message || error));
      console.error(error);
    } finally {
      setIsDailySummarizing(false);
    }
  };

  // ==========================================
  // GLOBAL LIFECYCLE (Data Fetching)
  // ==========================================
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/login');
        return;
      }
      const user = session.user;

      const tasksPromise = supabase.from('tasks').select('*').eq('date', selectedDate).eq('view_mode', viewMode).order('position', { ascending: true });
      const todosPromise = supabase.from('todos').select('*').order('position', { ascending: true });

      // תמיד נביא את כל השבוע כדי למנוע מסך טעינה בפתיחת היומן
      const startFetchDate = getWeekDays(selectedDate)[0];
      const endFetchDate = getWeekDays(selectedDate)[6];
      const eventsPromise = supabase.from('calendar_events').select('*').gte('start_time', `${startFetchDate}T00:00:00`).lte('start_time', `${endFetchDate}T23:59:59`).not('show_in_calendar', 'is', false).order('start_time', { ascending: true });

      const routinePromise = supabase.from('morning_routines').select('*').order('position', { ascending: true });
      const nightRoutinePromise = supabase.from('night_routines').select('*').order('position', { ascending: true });
      const habitsPromise = supabase.from('bad_habits').select('*').order('created_at', { ascending: true });
      const advHabitsPromise = supabase.from('habits').select('*').order('position', { ascending: true });
      const advLogsPromise = supabase.from('habit_logs').select('*');

      const workoutsPromise = supabase.from('logged_workouts').select('*').order('date', { ascending: false });
      const nutritionLogsPromise = supabase.from('nutrition_logs').select('*').eq('date', selectedDate).order('created_at', { ascending: false });

      const todayStr = new Date().toISOString().split('T')[0];
      const plannedPromise = supabase.from('calendar_events').select('*').eq('is_fitness', true).gte('start_time', `${todayStr}T00:00:00`).order('start_time', { ascending: true });

      // Journal & Summary
      const journalPromise = supabase.from('daily_journal').select('*').eq('date', selectedDate).maybeSingle();
      const aiSummaryPromise = supabase.from('daily_ai_summaries').select('*').eq('date', selectedDate).maybeSingle();

      if (viewMode === 'Day') {
        const todayDate = new Date(selectedDate);
        const startOfWeek = new Date(todayDate); startOfWeek.setDate(todayDate.getDate() - todayDate.getDay());
        const endOfWeek = new Date(startOfWeek); endOfWeek.setDate(startOfWeek.getDate() + 6);

        const gratitudePromise = supabase.from('daily_gratitude').select('*').eq('date', selectedDate).maybeSingle();
        const healthPromise = supabase.from('health_metrics').select('*').eq('date', selectedDate).maybeSingle();
        const previousWeightPromise = supabase.from('health_metrics').select('weight, date').lt('date', selectedDate).not('weight', 'is', null).order('date', { ascending: false }).limit(1).maybeSingle();
        const weeklySleepPromise = supabase.from('health_metrics').select('sleep_hours').gte('date', startOfWeek.toISOString().split('T')[0]).lte('date', endOfWeek.toISOString().split('T')[0]).not('sleep_hours', 'is', null);

        const profilePromise = user ? supabase.from('user_profiles').select('*').eq('id', user.id).single() : Promise.resolve({ data: null });
        const [
          { data: tasksData }, { data: todosData }, { data: eventsData },
          { data: gratitudeData }, { data: healthData }, { data: prevWeightData }, { data: weekData },
          { data: routineData }, { data: nightData }, { data: badHabitsData }, { data: advHabitsData }, { data: advLogsData },
          { data: workoutsData }, { data: nLogsData }, { data: profileData }, { data: plannedData },
          { data: journalData }, { data: aiSumData }
        ] = await Promise.all([
          tasksPromise, todosPromise, eventsPromise,
          gratitudePromise, healthPromise, previousWeightPromise, weeklySleepPromise,
          routinePromise, nightRoutinePromise, habitsPromise, advHabitsPromise, advLogsPromise,
          workoutsPromise, nutritionLogsPromise, profilePromise, plannedPromise,
          journalPromise, aiSummaryPromise
        ]);

        if (tasksData) setTasks(tasksData);
        if (todosData) setTodos(todosData);
        if (eventsData) setEvents(eventsData);
        // Reset ref to false BEFORE setState so the debounce skips this load-triggered fire
        if (gratitudeData) { gratitudeLoadedRef.current = false; setGratitude(gratitudeData); } else { gratitudeLoadedRef.current = true; }
        if (healthData) { healthLoadedRef.current = false; setHealthMetrics(healthData); } else { healthLoadedRef.current = true; }
        setPreviousWeight(prevWeightData as any || null);

        if (weekData && weekData.length > 0) {
          const sum = weekData.reduce((acc, curr) => acc + Number(curr.sleep_hours), 0);
          setWeeklySleepAvg((sum / weekData.length).toFixed(1) + 'h');
        } else { setWeeklySleepAvg('--'); }

        if (routineData) setRoutines(routineData);
        if (nightData) setNightRoutines(nightData);
        if (badHabitsData) setBadHabits(badHabitsData);
        if (advHabitsData && advLogsData) {
          setHabits(advHabitsData.map((h: any) => {
            const hLogs = advLogsData.filter((l: any) => l.habit_id === h.id);
            const logsObj: any = {};
            hLogs.forEach((l: any) => logsObj[l.date] = { status: l.status, progress: l.progress });
            return { ...h, logs: logsObj };
          }));
        }
        if (workoutsData) setWorkouts(workoutsData);
        if (nLogsData) setNutritionLogs(nLogsData);

        let cGoals = { calories: 2000, protein: 150, carbs: 200, fat: 70 };
        if (profileData) {
          cGoals = {
            calories: profileData.target_calories || 2000,
            protein: profileData.target_protein || 150,
            carbs: profileData.target_carbs || 200,
            fat: Math.round(((profileData.target_calories || 2000) - ((profileData.target_protein || 150) * 4) - ((profileData.target_carbs || 200) * 4)) / 9)
          };
        }
        setNutritionGoals(cGoals);
        if (profileData) setUserProfile(profileData);
        if (plannedData) setPlannedWorkouts(plannedData); else setPlannedWorkouts([]);

        if (journalData) setJournalEntry({ id: journalData.id, text: journalData.text });
        else setJournalEntry({ id: null, text: '' });

        let finalAiData = aiSumData;
        if (!finalAiData) {
          try {
            const localData = window.localStorage.getItem(`ai_summary_${selectedDate}`);
            if (localData) {
               finalAiData = JSON.parse(localData);
            }
          } catch(e) {}
        }
        
        if (finalAiData) {
          setDailySummary(finalAiData.summary_text);
          setDailyScore(finalAiData.score || 0);
        } else {
          setDailySummary(""); setDailyScore(0);
        }

      } else {
        const [
          { data: tasksData }, { data: todosData }, { data: eventsData },
          { data: routineData }, { data: nightData }, { data: badHabitsData }, { data: advHabitsData }, { data: advLogsData }, { data: workoutsData }, { data: plannedData }
        ] = await Promise.all([
          tasksPromise, todosPromise, eventsPromise,
          routinePromise, nightRoutinePromise, habitsPromise, advHabitsPromise, advLogsPromise, workoutsPromise, plannedPromise
        ]);

        if (tasksData) setTasks(tasksData);
        if (todosData) setTodos(todosData);
        if (eventsData) setEvents(eventsData);
        if (routineData) setRoutines(routineData);
        if (nightData) setNightRoutines(nightData);
        if (badHabitsData) setBadHabits(badHabitsData);
        if (advHabitsData && advLogsData) {
          setHabits(advHabitsData.map((h: any) => {
            const hLogs = advLogsData.filter((l: any) => l.habit_id === h.id);
            const logsObj: any = {};
            hLogs.forEach((l: any) => logsObj[l.date] = { status: l.status, progress: l.progress });
            return { ...h, logs: logsObj };
          }));
        }
        if (workoutsData) setWorkouts(workoutsData);
        if (plannedData) setPlannedWorkouts(plannedData); else setPlannedWorkouts([]);
      }

      // --- Finance Data Fetch ---
      if (user) {
        const [{ data: fAccData }, { data: fCatData }, { data: fTransData }] = await Promise.all([
          supabase.from('finance_accounts').select('*').eq('user_id', user.id).order('created_at', { ascending: true }),
          supabase.from('finance_categories').select('*').eq('user_id', user.id).order('type', { ascending: true }),
          supabase.from('finance_transactions').select('*').eq('user_id', user.id).eq('date', selectedDate).order('created_at', { ascending: false })
        ]);
        if (fAccData) setFinanceAccounts(fAccData);
        if (fCatData) setFinanceCategories(fCatData);
        if (fTransData) setFinanceTransactions(fTransData);

        if (fAccData && fAccData.length > 0 && fCatData && fCatData.length > 0) {
          const firstExp = fCatData.find(c => c.type === 'expense');
          setFinanceForm(prev => ({ ...prev, account_id: prev.account_id || fAccData[0].id, category_id: prev.category_id || (firstExp ? firstExp.id : fCatData[0].id) }));
        }
      }

      setIsLoading(false);
    };

    fetchData();
  }, [selectedDate, viewMode]);

  const getProcessedEvents = () => {
    const sorted = [...events].sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
    return sorted.map(ev => {
      const aStart = new Date(ev.start_time).getTime(); const aEnd = new Date(ev.end_time).getTime();
      const overlapping = sorted.filter(other => {
        const bStart = new Date(other.start_time).getTime(); const bEnd = new Date(other.end_time).getTime();
        return (aStart < bEnd && aEnd > bStart);
      });
      const colIndex = overlapping.findIndex(o => o.id === ev.id);
      return { ...ev, colIndex, totalCols: Math.max(1, overlapping.length) };
    });
  };
  const processedEvents = getProcessedEvents();

  const consumedMacros = nutritionLogs.reduce((acc, log) => ({
    calories: acc.calories + Number(log.calories), protein: acc.protein + Number(log.protein), carbs: acc.carbs + Number(log.carbs), fat: acc.fat + Number(log.fat),
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

  // Progress Bar Calculations
  const tasksCompleted = tasks.filter(t => t.is_completed).length;
  const tasksTotal = tasks.length;
  const tasksProgress = tasksTotal > 0 ? (tasksCompleted / tasksTotal) * 100 : 0;

  const todosCompleted = todos.filter(t => t.is_completed).length;
  const todosTotal = todos.length;
  const todosProgress = todosTotal > 0 ? (todosCompleted / todosTotal) * 100 : 0;

  const routinesCompleted = routines.filter(r => (r.completed_dates || []).includes(selectedDate)).length;
  const routinesTotal = routines.length;
  const routinesProgress = routinesTotal > 0 ? (routinesCompleted / routinesTotal) * 100 : 0;

  const nightRoutinesCompleted = nightRoutines.filter(r => (r.completed_dates || []).includes(selectedDate)).length;
  const nightRoutinesTotal = nightRoutines.length;
  const nightRoutinesProgress = nightRoutinesTotal > 0 ? (nightRoutinesCompleted / nightRoutinesTotal) * 100 : 0;

  const habitsCompleted = habits.filter(h => h.logs[selectedDate]?.status === 'done').length;
  const habitsTotal = habits.length;
  const habitsProgress = habitsTotal > 0 ? (habitsCompleted / habitsTotal) * 100 : 0;

  // ==========================================
  // RENDER (UI)
  // ==========================================
  return (
    <div onMouseUp={handleMouseUp} style={{ display: 'flex', backgroundColor: 'var(--bg-main)', minHeight: '100vh', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>

      {isLoading && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--bg-main)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <h1 style={{ color: '#22c55e', fontSize: '48px', fontWeight: 'bold', letterSpacing: '-2px', margin: '0 0 30px 0', animation: 'pulseGlow 2s ease-in-out infinite' }}>LIFE OS</h1>
          <div style={{ width: '40px', height: '40px', border: '3px solid rgba(34, 197, 94, 0.1)', borderTopColor: '#22c55e', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        </div>
      )}

      {/* SIDEBAR */}
      <Sidebar />

      {/* Main Content Area */}
      <main className="main-content" style={{ marginLeft: '80px', flex: 1, padding: '40px 60px', backgroundImage: 'radial-gradient(circle at top right, #1e1b4b, #0f0f13)', position: 'relative', minHeight: '100vh', overflowY: 'auto', transition: 'margin-left 0.3s ease' }}>

        {/* Top Navigation Row */}
        <div className="page-header" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', marginBottom: '50px' }}>
          <div className="date-controls" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button onClick={() => changeDate(-1)} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', cursor: 'pointer', padding: '10px 15px', borderRadius: '12px', fontSize: '18px', transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--border-subtle)'} onMouseLeave={e => e.currentTarget.style.backgroundColor = 'var(--bg-card)'}>←</button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', backgroundColor: 'var(--bg-card)', padding: '12px 24px', borderRadius: '16px', border: '1px solid rgba(34, 197, 94, 0.3)', boxShadow: '0 0 15px rgba(34, 197, 94, 0.1)', flex: 1, justifyContent: 'center' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span style={{ fontSize: '20px', fontWeight: '700', letterSpacing: '1px', color: 'var(--text-primary)' }}>{formatDateDisplay(selectedDate)}</span>
                {dailyScore > 0 && <span style={{ fontSize: '13px', fontWeight: '900', color: getScoreColor(dailyScore), marginTop: '2px' }}>AI Score: {dailyScore}/100</span>}
              </div>
              <div
                onClick={(e) => {
                  const input = e.currentTarget.querySelector('input');
                  if (isCalendarOpen) { input?.blur(); setIsCalendarOpen(false); }
                  else { (input as any)?.showPicker(); setIsCalendarOpen(true); }
                }}
                style={{ position: 'relative', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(34, 197, 94, 0.15)', padding: '8px', borderRadius: '10px', transition: 'all 0.2s', zIndex: 10 }}
              >
                <span style={{ fontSize: '16px' }}>📅</span>
                <input type="date" value={selectedDate} onChange={(e) => { setSelectedDate(e.target.value); setIsCalendarOpen(false); }} onBlur={() => setIsCalendarOpen(false)} style={{ position: 'absolute', opacity: 0, width: '1px', height: '1px', pointerEvents: 'none', border: 0, padding: 0 }} />
              </div>
            </div>
            <button onClick={() => changeDate(1)} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', cursor: 'pointer', padding: '10px 15px', borderRadius: '12px', fontSize: '18px', transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--border-subtle)'} onMouseLeave={e => e.currentTarget.style.backgroundColor = 'var(--bg-card)'}>→</button>
          </div>
          <div style={{ display: 'flex', gap: '4px', backgroundColor: 'var(--bg-input)', padding: '4px', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <button style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', cursor: 'default', fontSize: '13px', fontWeight: '600', backgroundColor: 'rgba(34, 197, 94, 0.15)', color: '#22c55e', transition: 'all 0.3s ease' }}>Day</button>
            <button onClick={() => router.push('/week')} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: '600', backgroundColor: 'transparent', color: 'var(--text-muted)', transition: 'all 0.3s ease' }} onMouseEnter={e => e.currentTarget.style.color = 'white'} onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}>Week</button>
            <button onClick={() => router.push('/month')} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: '600', backgroundColor: 'transparent', color: 'var(--text-muted)', transition: 'all 0.3s ease' }} onMouseEnter={e => e.currentTarget.style.color = 'white'} onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}>Month</button>
          </div>
        </div>

        <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '20px' }}>

          {/* WIDGET 1: GOALS */}
          <div
            onMouseEnter={() => setIsHoveringGoals(true)} onMouseLeave={() => setIsHoveringGoals(false)}
            style={{ ...(isGoalsExpanded ? { position: 'fixed', top: '10%', left: '15%', width: '70%', height: '80%', zIndex: 100, boxShadow: '0 30px 60px rgba(0,0,0,0.8)', overflowY: 'auto', backgroundColor: 'var(--bg-main)' } : { gridColumn: viewMode === 'Day' ? 'span 3' : 'span 6', backgroundColor: 'var(--bg-card)', height: '380px', position: 'relative' }), borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '16px', transition: 'all 0.3s' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: '#22c55e', textTransform: 'uppercase', letterSpacing: '1px' }}>{viewMode} Goals</h3>
              <button onClick={() => setIsGoalsExpanded(!isGoalsExpanded)} style={{ background: 'var(--border-subtle)', border: '1px solid var(--border-medium)', color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: '8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>{isGoalsExpanded ? '↙ Collapse' : '↗ Expand'}</button>
            </div>

            {viewMode === 'Day' && (
              <div style={{ width: '100%', height: '4px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden', flexShrink: 0, marginTop: '-4px' }}>
                <div style={{ width: `${tasksProgress}%`, height: '100%', backgroundColor: '#22c55e', transition: 'width 0.5s ease-out', boxShadow: '0 0 10px #22c55e' }} />
              </div>
            )}

            <div style={{ display: 'flex', gap: '8px' }}>
              <input dir="auto" type="text" value={newTaskText} onChange={(e) => setNewTaskText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addTask()} placeholder={taskError ? "Goal cannot be empty!" : `Add ${viewMode} goal...`} style={{ flex: 1, backgroundColor: taskError ? 'rgba(239,68,68,0.1)' : 'rgba(15, 15, 19, 0.6)', border: taskError ? '1px solid #ef4444' : '1px solid #262626', borderRadius: '12px', padding: '10px 12px', color: taskError ? '#ef4444' : 'white', outline: 'none', fontSize: '13px', transition: 'all 0.3s' }} />
              <button onClick={addTask} style={{ backgroundColor: '#22c55e', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '0 16px', cursor: 'pointer', fontWeight: 'bold' }}>+</button>
            </div>
            <div onScroll={(e) => { const t = e.currentTarget; setIsAtBottom(t.scrollHeight - t.scrollTop <= t.clientHeight + 5); }} onDragOver={handleDragScroll} style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '5px', flex: 1, overflowY: 'auto', overflowX: 'hidden', paddingRight: '4px', paddingBottom: '20px', scrollbarWidth: 'thin' }}>
              {tasks.map((task) => (
                <div key={task.id} draggable onDragStart={(e) => { setDraggedTaskId(task.id); e.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => { setDraggedTaskId(null); setDragOverTaskId(null); }} onDragOver={(e) => { e.preventDefault(); if (dragOverTaskId !== task.id && draggedTaskId !== task.id) setDragOverTaskId(task.id); }} onDragLeave={() => { if (dragOverTaskId === task.id) setDragOverTaskId(null); }} onDrop={(e) => { e.preventDefault(); handleDrop(task.id); }} style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '12px', padding: '10px', border: draggedTaskId === task.id ? '1px dashed #22c55e' : '1px solid var(--border-subtle)', cursor: draggedTaskId === task.id ? 'grabbing' : 'grab', opacity: draggedTaskId === task.id ? 0.4 : 1, boxShadow: dragOverTaskId === task.id ? '0 -4px 0 0 #22c55e' : 'none', transition: 'all 0.2s', flexShrink: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div onClick={() => toggleTaskStatus(task.id, task.is_completed)} style={{ width: '16px', height: '16px', borderRadius: '4px', border: '2px solid #22c55e', cursor: 'pointer', backgroundColor: task.is_completed ? '#22c55e' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{task.is_completed && <span style={{ fontSize: '10px' }}>✓</span>}</div>
                    <input value={task.text} onChange={(e) => updateTaskField(task.id, 'text', e.target.value)} onBlur={(e) => saveTaskFieldToCloud(task.id, 'text', e.target.value)} style={{ flex: 1, background: 'none', border: 'none', color: 'var(--text-secondary)', outline: 'none', textDecoration: task.is_completed ? 'line-through' : 'none', opacity: task.is_completed ? 0.5 : 1, fontSize: '13px', minWidth: 0 }} />
                    <button onClick={() => deleteTask(task.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', opacity: 0.4 }}>🗑️</button>
                  </div>
                  <textarea dir="auto" placeholder="Add details..." value={task.description || ''} onChange={(e) => updateTaskField(task.id, 'description', e.target.value)} onBlur={(e) => saveTaskFieldToCloud(task.id, 'description', e.target.value)} style={{ width: '100%', background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '11px', marginTop: '4px', paddingLeft: '24px', outline: 'none', resize: 'none', height: 'auto' }} />
                </div>
              ))}
            </div>
            {!isGoalsExpanded && tasks.length > 2 && !isAtBottom && (<div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '50px', background: 'linear-gradient(to top, rgba(30, 41, 59, 1) 10%, transparent)', pointerEvents: 'none', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '10px', color: '#22c55e', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold', opacity: isHoveringGoals ? 1 : 0, transition: 'opacity 0.3s' }}>↓ Scroll</div>)}
          </div>

          {/* WIDGET 2: TO-DO LIST */}
          <div
            onMouseEnter={() => setIsHoveringTodos(true)} onMouseLeave={() => setIsHoveringTodos(false)}
            style={{ ...(isTodosExpanded ? { position: 'fixed', top: '10%', left: '15%', width: '70%', height: '80%', zIndex: 100, boxShadow: '0 30px 60px rgba(0,0,0,0.8)', overflowY: 'auto', backgroundColor: 'var(--bg-main)' } : { gridColumn: viewMode === 'Day' ? 'span 3' : 'span 6', backgroundColor: 'var(--bg-card)', height: '380px', position: 'relative' }), borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '16px', transition: 'all 0.3s' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: '#a855f7', textTransform: 'uppercase', letterSpacing: '1px' }}>To Do List</h3>
              <button onClick={() => setIsTodosExpanded(!isTodosExpanded)} style={{ background: 'var(--border-subtle)', border: '1px solid var(--border-medium)', color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: '8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>{isTodosExpanded ? '↙ Collapse' : '↗ Expand'}</button>
            </div>

            <div style={{ width: '100%', height: '4px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden', flexShrink: 0, marginTop: '-4px' }}>
              <div style={{ width: `${todosProgress}%`, height: '100%', backgroundColor: '#a855f7', transition: 'width 0.5s ease-out', boxShadow: '0 0 10px #a855f7' }} />
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <input dir="auto" type="text" value={newTodoText} onChange={(e) => setNewTodoText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addTodo()} placeholder={todoError ? "Task cannot be empty!" : "Add task..."} style={{ flex: 1, backgroundColor: todoError ? 'rgba(239,68,68,0.1)' : 'rgba(15, 15, 19, 0.6)', border: todoError ? '1px solid #ef4444' : '1px solid #262626', borderRadius: '12px', padding: '10px 12px', color: todoError ? '#ef4444' : 'white', outline: 'none', fontSize: '13px', transition: 'all 0.3s' }} />
              <button onClick={addTodo} style={{ backgroundColor: '#a855f7', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '0 16px', cursor: 'pointer', fontWeight: 'bold' }}>+</button>
            </div>

            <div onScroll={(e) => { const t = e.currentTarget; setIsAtBottomTodos(t.scrollHeight - t.scrollTop <= t.clientHeight + 5); }} onDragOver={handleDragScroll} style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '5px', flex: 1, overflowY: 'auto', overflowX: 'hidden', paddingRight: '4px', paddingBottom: '20px', scrollbarWidth: 'thin' }}>
              {todos.map((todo) => {
                const isOverdue = todo.deadline && new Date(todo.deadline) < new Date() && !todo.is_completed;
                return (
                  <div key={todo.id} draggable onDragStart={(e) => { setDraggedTodoId(todo.id); e.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => { setDraggedTodoId(null); setDragOverTodoId(null); }} onDragOver={(e) => { e.preventDefault(); if (dragOverTodoId !== todo.id && draggedTodoId !== todo.id) setDragOverTodoId(todo.id); }} onDragLeave={() => { if (dragOverTodoId === todo.id) setDragOverTodoId(null); }} onDrop={(e) => { e.preventDefault(); handleTodoDrop(todo.id); }} style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '12px', padding: '10px', border: draggedTodoId === todo.id ? '1px dashed #a855f7' : (isOverdue ? '1px solid rgba(239,68,68,0.4)' : '1px solid var(--border-subtle)'), cursor: draggedTodoId === todo.id ? 'grabbing' : 'grab', opacity: draggedTodoId === todo.id ? 0.4 : 1, boxShadow: dragOverTodoId === todo.id ? '0 -4px 0 0 #a855f7' : 'none', transition: 'all 0.2s', flexShrink: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div onClick={() => toggleTodoStatus(todo.id, todo.is_completed)} style={{ width: '16px', height: '16px', borderRadius: '4px', border: '2px solid #a855f7', cursor: 'pointer', backgroundColor: todo.is_completed ? '#a855f7' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{todo.is_completed && <span style={{ fontSize: '10px' }}>✓</span>}</div>
                      <input dir="auto" value={todo.text} onChange={(e) => updateTodoField(todo.id, 'text', e.target.value)} onBlur={(e) => saveTodoFieldToCloud(todo.id, 'text', e.target.value)} style={{ flex: 1, background: 'none', border: 'none', color: isOverdue ? '#ef4444' : 'var(--text-secondary)', outline: 'none', textDecoration: todo.is_completed ? 'line-through' : 'none', opacity: todo.is_completed ? 0.5 : 1, fontSize: '13px', minWidth: 0 }} />
                      <button onClick={() => deleteTodo(todo.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', opacity: 0.4 }}>🗑️</button>
                    </div>
                    <textarea dir="auto" placeholder="Add details..." value={todo.description || ''} onChange={(e) => updateTodoField(todo.id, 'description', e.target.value)} onBlur={(e) => saveTodoFieldToCloud(todo.id, 'description', e.target.value)} style={{ width: '100%', background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '11px', marginTop: '4px', paddingLeft: '24px', outline: 'none', resize: 'none', height: 'auto', opacity: todo.is_completed ? 0.5 : 1 }} />
                    {!todo.is_completed && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', paddingLeft: '24px', marginTop: '6px' }}>
                        <span
                          onClick={() => {
                            if (!todo.deadline) {
                              const dl = `${selectedDate}T00:00:00`;
                              updateTodoField(todo.id, 'deadline', dl as any);
                              saveTodoFieldToCloud(todo.id, 'deadline', dl);
                              setClockState({ target: 'todo', id: todo.id, date: selectedDate, h: '00', m: '00', mode: 'h' });
                            }
                          }}
                          style={{ fontSize: '11px', color: isOverdue ? '#ef4444' : 'var(--text-muted)', fontWeight: isOverdue ? 'bold' : 'normal', cursor: todo.deadline ? 'default' : 'pointer' }}
                        >{isOverdue ? 'Overdue:' : 'Due:'}</span>
                        {/* Date part: native date picker */}
                        <input
                          type="date"
                          value={todo.deadline ? todo.deadline.slice(0, 10) : ''}
                          onChange={(e) => {
                            const dateVal = e.target.value;
                            if (!dateVal) { updateTodoField(todo.id, 'deadline', null as any); saveTodoFieldToCloud(todo.id, 'deadline', null); return; }
                            const existingTime = todo.deadline ? todo.deadline.slice(11, 16) : '00:00';
                            const dl = `${dateVal}T${existingTime}:00`;
                            updateTodoField(todo.id, 'deadline', dl as any);
                            saveTodoFieldToCloud(todo.id, 'deadline', dl);
                          }}
                          style={{ background: todo.deadline ? (isOverdue ? 'rgba(239,68,68,0.1)' : 'rgba(168,85,247,0.1)') : 'transparent', border: 'none', color: isOverdue ? '#ef4444' : '#d8b4fe', fontSize: '11px', padding: '3px 8px', borderRadius: '10px', outline: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: '500' }}
                        />
                        {/* Time part: click opens circular clock picker */}
                        {todo.deadline && (
                          <button
                            onClick={() => {
                              const parts = todo.deadline.split('T');
                              const timeParts = (parts[1] || '00:00:00').split(':');
                              setClockState({ target: 'todo', id: todo.id, date: parts[0], h: timeParts[0].padStart(2, '0'), m: timeParts[1].padStart(2, '0'), mode: 'h' });
                            }}
                            style={{ background: isOverdue ? 'rgba(239,68,68,0.1)' : 'rgba(168,85,247,0.1)', border: 'none', color: isOverdue ? '#ef4444' : '#d8b4fe', fontSize: '11px', padding: '3px 8px', borderRadius: '10px', cursor: 'pointer', fontFamily: 'inherit', fontWeight: '500' }}
                          >{todo.deadline.slice(11, 16)}</button>
                        )}
                        {todo.deadline && <button onClick={() => { updateTodoField(todo.id, 'deadline', null as any); saveTodoFieldToCloud(todo.id, 'deadline', null); }} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '11px', padding: 0 }}>✕</button>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {!isTodosExpanded && todos.length > 1 && !isAtBottomTodos && (<div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '50px', background: 'linear-gradient(to top, rgba(30, 41, 59, 1) 10%, transparent)', pointerEvents: 'none', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '10px', color: '#a855f7', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold', opacity: isHoveringTodos ? 1 : 0, transition: 'opacity 0.3s', zIndex: 50 }}>↓ Scroll</div>)}
          </div>

          {/* WIDGET 3: GRATITUDE */}
          {viewMode === "Day" && (
            <div style={{ ...(isGratitudeExpanded ? { position: 'fixed', top: '10%', left: '15%', width: '70%', height: '80%', zIndex: 100, boxShadow: '0 30px 60px rgba(0,0,0,0.8)', overflowY: 'auto', backgroundColor: 'var(--bg-main)' } : { gridColumn: 'span 3', backgroundColor: 'var(--bg-card)', height: '380px' }), borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '16px', transition: 'all 0.3s' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '16px', color: '#eab308', textTransform: 'uppercase', letterSpacing: '1px' }}>Gratitude</h3>
                <button onClick={() => setIsGratitudeExpanded(!isGratitudeExpanded)} style={{ background: 'var(--border-subtle)', border: '1px solid var(--border-medium)', color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: '8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>{isGratitudeExpanded ? '↙ Collapse' : '↗ Expand'}</button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '5px', flex: 1 }}>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '12px' }}>What are 3 things you are grateful for?</p>
                {[1, 2, 3].map((num) => (
                  <div key={num} style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '12px', padding: '10px 12px', border: '1px solid var(--border-subtle)', flex: 1 }}>
                    <span style={{ color: '#eab308', fontWeight: 'bold', fontSize: '14px' }}>{num}.</span>
                    <input dir="auto" type="text" placeholder="I'm grateful for..." value={gratitude[`text${num}` as keyof typeof gratitude] || ''} onChange={(e) => setGratitude({ ...gratitude, [`text${num}`]: e.target.value })} onBlur={saveAllGratitude} style={{ flex: 1, background: 'none', border: 'none', color: 'var(--text-secondary)', outline: 'none', fontSize: '13px', fontFamily: 'inherit', textAlign: 'start', minWidth: 0 }} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* WIDGET 4: HEALTH METRICS */}
          {viewMode === "Day" && (
            <div style={{ ...(isHealthExpanded ? { position: 'fixed', top: '10%', left: '15%', width: '70%', height: '80%', zIndex: 100, boxShadow: '0 30px 60px rgba(0,0,0,0.8)', overflowY: 'auto', backgroundColor: 'var(--bg-main)' } : { gridColumn: 'span 3', backgroundColor: 'var(--bg-card)', height: '380px' }), borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '16px', transition: 'all 0.3s' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '16px', color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '1px' }}>Health Metrics</h3>
                <button onClick={() => setIsHealthExpanded(!isHealthExpanded)} style={{ background: 'var(--border-subtle)', border: '1px solid var(--border-medium)', color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: '8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>{isHealthExpanded ? '↙ Collapse' : '↗ Expand'}</button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '5px', flex: 1 }}>
                <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '16px', padding: '16px', border: '1px solid var(--border-subtle)', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '12px', fontWeight: 'bold' }}>Sleep</p>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {['😫', '🥱', '😐', '🙂', '🤩'].map((emoji, index) => (
                        <span key={index} onClick={() => saveSleepQuality(index + 1)} style={{ cursor: 'pointer', fontSize: '16px', opacity: healthMetrics.sleep_quality === (index + 1) ? 1 : 0.2, filter: healthMetrics.sleep_quality === (index + 1) ? 'grayscale(0%)' : 'grayscale(100%)', transition: 'all 0.2s' }}>{emoji}</span>
                      ))}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <input type="number" placeholder="0.0" value={healthMetrics.sleep_hours || ''} onChange={(e) => setHealthMetrics({ ...healthMetrics, sleep_hours: e.target.value })} onBlur={saveAllHealthMetrics} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', outline: 'none', fontSize: '24px', fontWeight: 'bold', width: '70px' }} />
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '10px' }}>Weekly Avg.</p>
                      <p style={{ margin: 0, color: '#3b82f6', fontSize: '14px', fontWeight: 'bold' }}>{weeklySleepAvg}</p>
                    </div>
                  </div>
                </div>

                <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '16px', padding: '16px', border: '1px solid var(--border-subtle)', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <p style={{ margin: '0 0 8px 0', color: 'var(--text-muted)', fontSize: '12px', fontWeight: 'bold' }}>Morning Weight (Kg)</p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <input type="number" placeholder="0.0" value={healthMetrics.weight || ''} onChange={(e) => setHealthMetrics({ ...healthMetrics, weight: e.target.value })} onBlur={saveAllHealthMetrics} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', outline: 'none', fontSize: '24px', fontWeight: 'bold', width: '70px' }} />
                    <div style={{ textAlign: 'right' }}>
                      {(() => {
                        if (!previousWeight || !healthMetrics.weight) return (<><p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '10px' }}>Previous Weight</p><p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '14px', fontWeight: 'bold' }}>--</p></>);
                        const diff = Number(healthMetrics.weight) - previousWeight.weight;
                        const color = diff > 0 ? '#22c55e' : (diff < 0 ? '#ef4444' : 'var(--text-muted)');
                        const prevDate = new Date(previousWeight.date); const currDate = new Date(selectedDate);
                        const diffDays = Math.ceil(Math.abs(currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
                        const dateLabel = diffDays === 1 ? 'Since Yesterday' : `Since ${diffDays} days ago`;
                        return (<><p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '10px' }}>{dateLabel}</p><p style={{ margin: 0, color: color, fontSize: '14px', fontWeight: 'bold' }}>{diff > 0 ? '+' : ''}{diff.toFixed(1)} kg</p></>);
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '24px', marginTop: '24px' }}>
          {/* COLUMN 1 WRAPPER (Just Calendar) */}
          <div style={{ gridColumn: 'span 3', display: 'flex', flexDirection: 'column', gap: '24px' }}>

            {/* WIDGET 5: MASTER CALENDAR */}
            {isCalendarExpanded && <div onClick={() => setIsCalendarExpanded(false)} style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', zIndex: 99 }} />}

            <div style={{
              ...(isCalendarExpanded ? { position: 'fixed', top: '5%', left: '5%', width: '90%', height: '90%', zIndex: 100, boxShadow: '0 30px 60px rgba(0,0,0,0.8)', backgroundColor: 'var(--bg-main)' }
                : { height: '780px', backgroundColor: 'var(--bg-card)' }),
              boxSizing: 'border-box', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', transition: 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={() => setIsCalendarExpanded(!isCalendarExpanded)} style={{ background: 'var(--border-subtle)', border: '1px solid var(--border-medium)', color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: '8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>
                    {isCalendarExpanded ? '↙ Collapse' : '↗ Expand'}
                  </button>
                  <button onClick={() => { setEditingEventId(null); setNewEvent({ title: '', start: '09:00', end: '10:00', color: '#3b82f6' }); setIsEventModalOpen(true); }} style={{ backgroundColor: '#3b82f6', color: 'var(--text-primary)', border: 'none', borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}>+ New</button>
                </div>
              </div>

              <div ref={calendarRef} style={{ flex: 1, borderRadius: '16px', overflowY: 'auto', overflowX: isCalendarExpanded ? 'auto' : 'hidden', backgroundColor: 'rgba(15, 15, 19, 0.5)', border: '1px solid var(--border-subtle)', display: 'grid', gridTemplateColumns: isCalendarExpanded ? `45px repeat(7, minmax(160px, 1fr))` : '45px 1fr', position: 'relative' }}>
                <div style={{ width: '45px', borderRight: '1px solid var(--border-subtle)', position: 'sticky', left: 0, backgroundColor: 'rgba(15, 15, 19, 0.95)', zIndex: 30, height: isCalendarExpanded ? '1479px' : '1440px' }}>
                  {isCalendarExpanded && <div style={{ height: '39px', borderBottom: '1px solid var(--border-subtle)', boxSizing: 'border-box' }}></div>}
                  <div style={{ position: 'relative', height: '1440px' }}>
                    {Array.from({ length: 24 }).map((_, hour) => (
                      <div key={`time-${hour}`} style={{ position: 'absolute', top: `${hour * 60}px`, left: 0, right: 0, height: '60px', fontSize: '10px', color: 'var(--text-muted)', textAlign: 'center', paddingTop: '4px' }}>
                        {hour.toString().padStart(2, '0')}:00
                      </div>
                    ))}
                  </div>
                </div>

                {(isCalendarExpanded ? getWeekDays(selectedDate) : [selectedDate]).map(dayDate => {
                  const dayEvents = processedEvents.filter(ev => ev.start_time.startsWith(dayDate));
                  const isToday = dayDate === new Date().toISOString().split('T')[0];

                  return (
                    <div key={dayDate} style={{ borderRight: '1px solid var(--border-subtle)', position: 'relative', backgroundColor: 'transparent', height: isCalendarExpanded ? '1479px' : '1440px', overflow: 'hidden' }}>
                      {isCalendarExpanded && (
                        <div style={{ position: 'sticky', top: 0, zIndex: 25, backgroundColor: isToday ? 'rgba(34, 197, 94, 0.15)' : 'rgba(15, 15, 19, 0.95)', color: isToday ? '#22c55e' : 'var(--text-secondary)', textAlign: 'center', fontSize: '12px', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)', fontWeight: isToday ? 'bold' : 'normal', height: '39px', boxSizing: 'border-box' }}>
                          {`${new Date(dayDate).getDate()}.${new Date(dayDate).getMonth() + 1} ${new Date(dayDate).toLocaleDateString('en-US', { weekday: 'short' })}`}
                        </div>
                      )}

                      <div style={{ position: 'relative', height: '1440px', cursor: resizingEventId ? 'ns-resize' : 'default' }} onDragOver={(e) => handleGridDragOver(e, dayDate)} onDrop={handleEventDrop} onMouseMove={handleResizeMove}>
                        {Array.from({ length: 24 }).map((_, hour) => (
                          <div key={`bg-${dayDate}-${hour}`} style={{ position: 'absolute', top: `${hour * 60}px`, left: 0, right: 0, height: '60px', borderBottom: '1px solid rgba(255,255,255,0.03)', pointerEvents: 'none' }} />
                        ))}

                        {isToday && (
                          <>
                            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: `${currentTime}px`, backgroundColor: 'rgba(34, 197, 94, 0.05)', pointerEvents: 'none', zIndex: 1 }} />
                            <div style={{ position: 'absolute', top: `${currentTime}px`, left: 0, right: 0, height: '2px', backgroundColor: '#22c55e', pointerEvents: 'none', zIndex: 15 }}>
                              <div style={{ position: 'absolute', left: '-4px', top: '-4px', width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#22c55e', boxShadow: '0 0 10px rgba(34, 197, 94, 0.8)' }} />
                            </div>
                          </>
                        )}

                        {draggedEventId && dragGhost && dragGhost.startStr.startsWith(dayDate) && (
                          <div style={{ position: 'absolute', top: `${dragGhost.top}px`, left: '4px', right: '4px', height: `${dragGhost.height}px`, backgroundColor: events.find(e => e.id === draggedEventId)?.color || '#3b82f6', borderRadius: '8px', padding: '6px', color: 'var(--text-primary)', zIndex: 5, opacity: 0.4, border: '2px dashed rgba(255,255,255,0.5)', pointerEvents: 'none', transition: 'top 0.1s ease-out' }}>
                            <div style={{ fontSize: '9px', fontWeight: 'bold' }}>{dragGhost.startStr.split('T')[1].slice(0, 5)} - {dragGhost.endStr.split('T')[1].slice(0, 5)}</div>
                          </div>
                        )}

                        {dayEvents.map(event => {
                          const start = new Date(event.start_time); const end = new Date(event.end_time);
                          const top = (start.getHours() * 60 + start.getMinutes()); const height = ((end.getTime() - start.getTime()) / (1000 * 60));
                          const isBeingDragged = draggedEventId === event.id; const isBeingResized = resizingEventId === event.id;
                          const widthPercentage = `calc((100% - 8px) / ${event.totalCols || 1})`;
                          const leftPosition = `calc(4px + (((100% - 8px) / ${event.totalCols || 1}) * ${event.colIndex || 0}))`;

                          return (
                            <div key={event.id} draggable={!resizingEventId} onDragStart={(e) => { e.stopPropagation(); setDraggedEventId(event.id); const rect = e.currentTarget.getBoundingClientRect(); setDragOffset(e.clientY - rect.top); const img = new Image(); img.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; e.dataTransfer.setDragImage(img, 0, 0); e.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => { setDraggedEventId(null); setDragGhost(null); }} style={{ position: 'absolute', top: `${top}px`, left: leftPosition, width: widthPercentage, height: `${height}px`, backgroundColor: event.color || '#3b82f6', borderRadius: '8px', color: 'var(--text-primary)', zIndex: isBeingResized ? 20 : 10, opacity: isBeingDragged ? 0 : 1, cursor: isBeingResized ? 'ns-resize' : 'grab', boxShadow: isBeingDragged || isBeingResized ? '0 8px 20px rgba(0,0,0,0.4)' : '0 2px 5px rgba(0,0,0,0.2)', borderLeft: '3px solid rgba(255,255,255,0.4)', borderRight: '1px solid rgba(0,0,0,0.2)', transition: isBeingDragged ? 'none' : 'all 0.1s', display: 'flex', flexDirection: 'column' }}>
                              <div onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); setResizingEventId(event.id); setIsResizingTop(true); }} style={{ height: '8px', cursor: 'ns-resize', width: '100%', flexShrink: 0, background: 'linear-gradient(to top, transparent, rgba(0,0,0,0.1))' }}></div>
                              <div style={{ padding: '0 6px', flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                                <div style={{ fontWeight: 'bold', fontSize: '11px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span>{event.title}</span>
                                  {!isBeingResized && (
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                      <span onClick={(e) => { e.stopPropagation(); setEditingEventId(event.id); setNewEvent({ title: event.title, start: event.start_time.split('T')[1].slice(0, 5), end: event.end_time.split('T')[1].slice(0, 5), color: event.color || '#3b82f6' }); setIsEventModalOpen(true); }} style={{ cursor: 'pointer', opacity: 0.8, fontSize: '10px' }} title="Edit">✏️</span>
                                      <span onClick={(e) => { e.stopPropagation(); deleteEvent(event.id); }} style={{ cursor: 'pointer', opacity: 0.8, fontSize: '10px' }} title="Delete">✕</span>
                                    </div>
                                  )}
                                </div>
                                <div style={{ opacity: 0.8, fontSize: '9px', marginTop: '1px' }}>{start.getHours().toString().padStart(2, '0')}:{start.getMinutes().toString().padStart(2, '0')} - {end.getHours().toString().padStart(2, '0')}:{end.getMinutes().toString().padStart(2, '0')}</div>
                              </div>
                              <div onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); setResizingEventId(event.id); setIsResizingTop(false); }} style={{ height: '8px', cursor: 'ns-resize', width: '100%', flexShrink: 0, background: 'linear-gradient(to bottom, transparent, rgba(0,0,0,0.1))' }}></div>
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

          {/* COLUMN 2 WRAPPER (Morning + Bad Habits) */}
          <div style={{ gridColumn: 'span 3', display: 'flex', flexDirection: 'column', gap: '20px', height: '780px' }}>

            {/* WIDGET 6: MORNING ROUTINE */}
            {isRoutinesExpanded && <div onClick={() => setIsRoutinesExpanded(false)} style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', zIndex: 99 }} />}

            <div
              onMouseEnter={() => setIsHoveringRoutines(true)} onMouseLeave={() => setIsHoveringRoutines(false)}
              style={{
                ...(isRoutinesExpanded ? { position: 'fixed', top: '10%', left: '15%', width: '70%', height: '80%', zIndex: 100, boxShadow: '0 30px 60px rgba(0,0,0,0.8)', overflowY: 'auto', backgroundColor: 'var(--bg-main)' }
                  : { flex: 1, minHeight: '220px', position: 'relative' }),
                boxSizing: 'border-box', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '16px', transition: 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)'
              }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '16px', color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '1px' }}>Morning Routine</h3>
                <button onClick={() => setIsRoutinesExpanded(!isRoutinesExpanded)} style={{ background: 'var(--border-subtle)', border: '1px solid var(--border-medium)', color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: '8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>
                  {isRoutinesExpanded ? '↙ Collapse' : '↗ Expand'}
                </button>
              </div>

              {viewMode === 'Day' && (
                <div style={{ width: '100%', height: '4px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden', flexShrink: 0, marginTop: '-4px' }}>
                  <div style={{ width: `${routinesProgress}%`, height: '100%', backgroundColor: '#f59e0b', transition: 'width 0.5s ease-out', boxShadow: '0 0 10px #f59e0b' }} />
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px' }}>
                <input dir="auto" type="text" value={newRoutineText} onChange={(e) => setNewRoutineText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addRoutine()} placeholder={routineError ? "Cannot be empty!" : "Add routine..."} style={{ flex: 1, minWidth: 0, boxSizing: 'border-box', backgroundColor: routineError ? 'rgba(239,68,68,0.1)' : 'rgba(15, 15, 19, 0.6)', border: routineError ? '1px solid #ef4444' : '1px solid #262626', borderRadius: '12px', padding: '10px 12px', color: routineError ? '#ef4444' : 'white', outline: 'none', fontSize: '13px', transition: 'all 0.3s' }} />
                <button onClick={addRoutine} style={{ flexShrink: 0, backgroundColor: '#f59e0b', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '0 16px', cursor: 'pointer', fontWeight: 'bold' }}>+</button>
              </div>

              <div
                onScroll={(e) => { const t = e.currentTarget; setIsAtBottomRoutines(t.scrollHeight - t.scrollTop <= t.clientHeight + 5); }}
                onDragOver={handleDragScroll}
                style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '5px', flex: 1, overflowY: 'auto', overflowX: 'hidden', paddingRight: '4px', paddingBottom: '20px', scrollbarWidth: 'thin' }}
              >
                {routines.map((routine) => {
                  const isDoneToday = (routine.completed_dates || []).includes(selectedDate);
                  return (
                    <div
                      key={routine.id} draggable
                      onDragStart={(e) => { setDraggedRoutineId(routine.id); e.dataTransfer.effectAllowed = "move"; }}
                      onDragEnd={() => { setDraggedRoutineId(null); setDragOverRoutineId(null); }}
                      onDragOver={(e) => { e.preventDefault(); if (dragOverRoutineId !== routine.id && draggedRoutineId !== routine.id) setDragOverRoutineId(routine.id); }}
                      onDragLeave={() => { if (dragOverRoutineId === routine.id) setDragOverRoutineId(null); }}
                      onDrop={(e) => { e.preventDefault(); handleRoutineDrop(routine.id); }}
                      style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '12px', padding: '10px', border: draggedRoutineId === routine.id ? '1px dashed #f59e0b' : '1px solid var(--border-subtle)', cursor: draggedRoutineId === routine.id ? 'grabbing' : 'grab', opacity: draggedRoutineId === routine.id ? 0.4 : 1, boxShadow: dragOverRoutineId === routine.id ? '0 -4px 0 0 #f59e0b' : 'none', transition: 'all 0.2s', flexShrink: 0 }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div onClick={() => toggleRoutineStatus(routine.id, routine)} style={{ width: '16px', height: '16px', borderRadius: '4px', border: '2px solid #f59e0b', cursor: 'pointer', backgroundColor: isDoneToday ? '#f59e0b' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          {isDoneToday && <span style={{ fontSize: '10px' }}>✓</span>}
                        </div>
                        <input
                          value={routine.text} onChange={(e) => updateRoutineField(routine.id, 'text', e.target.value)} onBlur={(e) => saveRoutineFieldToCloud(routine.id, 'text', e.target.value)}
                          style={{ flex: 1, background: 'none', border: 'none', color: 'var(--text-secondary)', outline: 'none', textDecoration: isDoneToday ? 'line-through' : 'none', opacity: isDoneToday ? 0.5 : 1, fontSize: '13px', minWidth: 0 }}
                        />
                        <button onClick={() => deleteRoutine(routine.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', opacity: 0.4 }} onMouseEnter={(e) => e.currentTarget.style.opacity = '1'} onMouseLeave={(e) => e.currentTarget.style.opacity = '0.4'}>🗑️</button>
                      </div>
                      <textarea dir="auto" placeholder="Add details..." value={routine.description || ''} onChange={(e) => updateRoutineField(routine.id, 'description', e.target.value)} onBlur={(e) => saveRoutineFieldToCloud(routine.id, 'description', e.target.value)} style={{ width: '100%', boxSizing: 'border-box', background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '11px', marginTop: '4px', paddingLeft: '24px', outline: 'none', resize: 'none', height: 'auto' }} />
                    </div>
                  )
                })}
              </div>
              {!isRoutinesExpanded && routines.length > 2 && !isAtBottomRoutines && (<div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '50px', background: 'linear-gradient(to top, rgba(30, 41, 59, 1) 10%, transparent)', pointerEvents: 'none', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '10px', color: '#f59e0b', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold', opacity: isHoveringRoutines ? 1 : 0, transition: 'opacity 0.3s' }}>↓ Scroll</div>)}
            </div>

            {/* WIDGET 7: BAD HABITS TRACKER */}
            {isHabitsExpanded && <div onClick={() => setIsHabitsExpanded(false)} style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', zIndex: 99 }} />}

            <div
              onMouseEnter={() => setIsHoveringBadHabits(true)} onMouseLeave={() => setIsHoveringBadHabits(false)}
              style={{
                ...(isHabitsExpanded ? { position: 'fixed', top: '10%', left: '15%', width: '70%', height: '80%', zIndex: 100, boxShadow: '0 30px 60px rgba(0,0,0,0.8)', overflowY: 'auto', backgroundColor: 'var(--bg-main)' }
                  : { flex: 1, minHeight: '220px', position: 'relative', backgroundColor: 'var(--bg-card)' }),
                boxSizing: 'border-box', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '16px', transition: 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)'
              }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '16px', color: '#ef4444', textTransform: 'uppercase', letterSpacing: '1px' }}>Bad Habits</h3>
                <button onClick={() => setIsHabitsExpanded(!isHabitsExpanded)} style={{ background: 'var(--border-subtle)', border: '1px solid var(--border-medium)', color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: '8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>
                  {isHabitsExpanded ? '↙ Collapse' : '↗ Expand'}
                </button>
              </div>

              <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                <input dir="auto" type="text" value={newHabitText} onChange={(e) => setNewHabitText(e.target.value)} placeholder={habitError ? "Cannot be empty!" : "Habit to break..."} style={{ flex: 1, minWidth: 0, boxSizing: 'border-box', backgroundColor: habitError ? 'rgba(239,68,68,0.1)' : 'rgba(15, 15, 19, 0.6)', border: habitError ? '1px solid #ef4444' : '1px solid #262626', borderRadius: '12px', padding: '10px 12px', color: habitError ? '#ef4444' : 'white', outline: 'none', fontSize: '13px' }} />

                <input type="date" value={newHabitDate} onClick={(e) => { const t = e.target as HTMLInputElement; if (t.dataset.isOpen === 'true') { t.blur(); t.dataset.isOpen = 'false'; } else { t.showPicker?.(); t.dataset.isOpen = 'true'; } }} onBlur={(e) => { (e.target as HTMLInputElement).dataset.isOpen = 'false'; }} onChange={(e) => setNewHabitDate(e.target.value)} style={{ width: '110px', flexShrink: 0, boxSizing: 'border-box', background: 'rgba(239, 68, 68, 0.1)', border: 'none', borderRadius: '12px', padding: '0 10px', color: '#ef4444', outline: 'none', fontSize: '11px', fontWeight: '500', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.2s' }} />

                <button onClick={addBadHabit} style={{ flexShrink: 0, backgroundColor: '#ef4444', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '0 16px', cursor: 'pointer', fontWeight: 'bold' }}>+</button>
              </div>

              <div
                onScroll={(e) => { const t = e.currentTarget; setIsAtBottomBadHabits(t.scrollHeight - t.scrollTop <= t.clientHeight + 5); }}
                style={{ display: 'flex', flexDirection: 'column', gap: '8px', overflowY: 'auto', scrollbarWidth: 'thin', flex: 1, paddingRight: '4px', paddingBottom: '20px' }}
              >
                {badHabits.map(habit => {
                  const daysPassed = getDaysPassed(habit.start_date);
                  const isEditing = editingHabitId === habit.id;

                  return (
                    <div key={habit.id} style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '12px', padding: '12px', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                      {isEditing ? (
                        <div style={{ display: 'flex', gap: '6px', width: '100%' }}>
                          <input value={habit.text} onChange={(e) => setBadHabits(badHabits.map(h => h.id === habit.id ? { ...h, text: e.target.value } : h))} style={{ flex: 1, minWidth: 0, boxSizing: 'border-box', background: 'rgba(15,15,19,0.8)', border: '1px solid #334155', borderRadius: '8px', color: 'var(--text-primary)', padding: '4px 8px', fontSize: '12px', outline: 'none' }} />
                          <input type="date" value={habit.start_date} onClick={(e) => { const t = e.target as HTMLInputElement; if (t.dataset.isOpen === 'true') { t.blur(); t.dataset.isOpen = 'false'; } else { t.showPicker?.(); t.dataset.isOpen = 'true'; } }} onBlur={(e) => { (e.target as HTMLInputElement).dataset.isOpen = 'false'; }} onChange={(e) => setBadHabits(badHabits.map(h => h.id === habit.id ? { ...h, start_date: e.target.value } : h))} style={{ width: '100px', flexShrink: 0, boxSizing: 'border-box', background: 'rgba(239, 68, 68, 0.1)', border: 'none', borderRadius: '8px', color: '#ef4444', padding: '0 8px', fontSize: '11px', fontWeight: '500', outline: 'none', cursor: 'pointer', fontFamily: 'inherit' }} />
                          <button onClick={() => saveEditedHabit(habit.id, habit.text, habit.start_date)} style={{ flexShrink: 0, background: '#22c55e', border: 'none', borderRadius: '8px', color: 'var(--text-primary)', padding: '0 8px', fontSize: '10px', cursor: 'pointer', fontWeight: 'bold' }}>V</button>
                        </div>
                      ) : (
                        <>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden' }}>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '500', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{habit.text}</span>
                            <div style={{ flexShrink: 0, backgroundColor: daysPassed === 0 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(34, 197, 94, 0.15)', color: daysPassed === 0 ? '#ef4444' : '#22c55e', padding: '4px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold', border: `1px solid ${daysPassed === 0 ? 'rgba(239, 68, 68, 0.3)' : 'rgba(34, 197, 94, 0.3)'}` }}>
                              {daysPassed} {daysPassed === 1 ? 'Day' : 'Days'}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '10px', flexShrink: 0 }}>
                            <button onClick={() => resetHabit(habit.id)} title="Reset to 0 days" style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', opacity: 0.5, transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.opacity = '1'} onMouseLeave={e => e.currentTarget.style.opacity = '0.5'}>🔄</button>
                            <button onClick={() => setEditingHabitId(habit.id)} title="Edit" style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', opacity: 0.5, transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.opacity = '1'} onMouseLeave={e => e.currentTarget.style.opacity = '0.5'}>✏️</button>
                            <button onClick={() => deleteHabit(habit.id)} title="Delete" style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', opacity: 0.5, transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.opacity = '1'} onMouseLeave={e => e.currentTarget.style.opacity = '0.5'}>🗑️</button>
                          </div>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
              {!isHabitsExpanded && badHabits.length > 3 && !isAtBottomBadHabits && (<div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '50px', background: 'linear-gradient(to top, rgba(30, 41, 59, 1) 10%, transparent)', pointerEvents: 'none', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '10px', color: '#ef4444', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold', opacity: isHoveringBadHabits ? 1 : 0, transition: 'opacity 0.3s', zIndex: 50 }}>↓ Scroll</div>)}
            </div>
          </div>

          {/* WIDGET 8: ADVANCED HABIT TRACKER (Span 3) */}
          {isHabitsTrackerExpanded && <div onClick={() => setIsHabitsTrackerExpanded(false)} style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', zIndex: 99 }} />}

          <div
            onMouseEnter={() => setIsHoveringAdvHabits(true)} onMouseLeave={() => setIsHoveringAdvHabits(false)}
            style={{
              ...(isHabitsTrackerExpanded ? { position: 'fixed', top: '10%', left: '15%', width: '70%', height: '80%', zIndex: 100, boxShadow: '0 30px 60px rgba(0,0,0,0.8)', overflowY: 'auto', backgroundColor: 'var(--bg-main)' }
                : { gridColumn: 'span 3', height: '780px', position: 'relative', backgroundColor: 'var(--bg-card)' }),
              boxSizing: 'border-box', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '16px', transition: 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)'
            }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: '#14b8a6', textTransform: 'uppercase', letterSpacing: '1px' }}>Habit Tracker</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => setIsHabitsTrackerExpanded(!isHabitsTrackerExpanded)} style={{ background: 'var(--border-subtle)', border: '1px solid var(--border-medium)', color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: '8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>
                  {isHabitsTrackerExpanded ? '↙ Collapse' : '↗ Expand'}
                </button>
                <button onClick={() => setIsHabitModalOpen(true)} style={{ backgroundColor: '#14b8a6', color: 'var(--text-primary)', border: 'none', borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}>+ New</button>
              </div>
            </div>

            {viewMode === 'Day' && (
              <div style={{ width: '100%', height: '4px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden', flexShrink: 0, marginTop: '-4px' }}>
                <div style={{ width: `${habitsProgress}%`, height: '100%', backgroundColor: '#14b8a6', transition: 'width 0.5s ease-out', boxShadow: '0 0 10px #14b8a6' }} />
              </div>
            )}

            <div
              onScroll={(e) => { const t = e.currentTarget; setIsAtBottomAdvHabits(t.scrollHeight - t.scrollTop <= t.clientHeight + 5); }}
              onDragOver={handleDragScroll}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, overflowY: 'auto', paddingRight: '4px', scrollbarWidth: 'thin' }}
            >
              {habits.map((habit) => {
                const log = habit.logs[selectedDate] || { status: 'none', progress: 0 };
                const hc = habit.color || '#14b8a6';

                const currentWeekDays = getWeekDays(selectedDate);

                return (
                  <div
                    key={habit.id} draggable
                    onDragStart={(e) => { setDraggedAdvHabitId(habit.id); e.dataTransfer.effectAllowed = "move"; }}
                    onDragEnd={() => { setDraggedAdvHabitId(null); setDragOverAdvHabitId(null); }}
                    onDragOver={(e) => { e.preventDefault(); if (dragOverAdvHabitId !== habit.id && draggedAdvHabitId !== habit.id) setDragOverAdvHabitId(habit.id); }}
                    onDragLeave={() => { if (dragOverAdvHabitId === habit.id) setDragOverAdvHabitId(null); }}
                    onDrop={(e) => { e.preventDefault(); handleAdvHabitDrop(habit.id); }}
                    style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '16px', padding: '16px', border: draggedAdvHabitId === habit.id ? `1px dashed ${hc}` : '1px solid var(--border-subtle)', cursor: draggedAdvHabitId === habit.id ? 'grabbing' : 'grab', opacity: draggedAdvHabitId === habit.id ? 0.4 : 1, boxShadow: dragOverAdvHabitId === habit.id ? `0 -4px 0 0 ${hc}` : 'none', transition: 'all 0.2s', display: 'flex', flexDirection: 'column', gap: '12px', flexShrink: 0 }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '20px' }}>{habit.emoji}</span>
                        <div>
                          <div style={{ fontWeight: 'bold', fontSize: '14px', color: 'var(--text-secondary)' }}>{habit.title}</div>
                          <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                            {habit.freq_count}x / {habit.freq_type} • {habit.goal_type === 'number' ? `Target: ${habit.goal_target} ${habit.goal_unit}` : 'Yes/No'}
                          </div>
                        </div>
                      </div>
                      <button onClick={() => deleteAdvancedHabit(habit.id)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '12px', opacity: 0.5 }} onMouseEnter={e => e.currentTarget.style.opacity = '1'} onMouseLeave={e => e.currentTarget.style.opacity = '0.5'}>✕</button>
                    </div>

                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', backgroundColor: 'var(--bg-card-hover)', padding: '8px', borderRadius: '12px' }}>
                      {currentWeekDays.map((d) => {
                        const dayLog = habit.logs[d];
                        let bgColor = 'var(--border-subtle)';
                        let border = '1px solid rgba(255,255,255,0.1)';
                        if (dayLog?.status === 'done') { bgColor = hc; border = `1px solid ${hc}`; }
                        else if (dayLog?.status === 'failed') { bgColor = 'rgba(239, 68, 68, 0.8)'; border = '1px solid #ef4444'; }
                        else if (dayLog?.status === 'partial') { bgColor = '#eab308'; border = '1px solid #eab308'; }

                        const isSelected = d === selectedDate;
                        return <div key={d} title={d} style={{ width: '14px', height: '14px', borderRadius: '50%', backgroundColor: bgColor, border: border, transform: isSelected ? 'scale(1.3)' : 'scale(1)', transition: 'all 0.2s', boxShadow: isSelected ? '0 0 10px rgba(255,255,255,0.3)' : 'none' }} />
                      })}
                    </div>

                    <div onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} draggable onDragStart={(e) => { e.preventDefault(); e.stopPropagation(); }} style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '12px' }}>
                      {log.status === 'done' || log.status === 'failed' ? (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: log.status === 'done' ? hc + '22' : 'rgba(239, 68, 68, 0.1)', padding: '8px 12px', borderRadius: '12px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 'bold', color: log.status === 'done' ? hc : '#ef4444' }}>
                            {log.status === 'done' ? '✅ Completed' : '❌ Missed'}
                          </span>
                          <button onClick={() => updateHabitLog(habit.id, 'none', 0)} style={{ background: 'var(--border-subtle)', border: '1px solid var(--border-medium)', color: 'var(--text-muted)', padding: '4px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '4px' }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'} onMouseLeave={e => e.currentTarget.style.background = 'var(--border-subtle)'}>🔄 Undo</button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          {habit.goal_type === 'boolean' ? (
                            <>
                              <button onClick={() => updateHabitLog(habit.id, 'done', 1)} style={{ flex: 1, backgroundColor: hc + '33', color: hc, border: `1px solid ${hc}`, borderRadius: '8px', padding: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>✓ Done</button>
                              <button onClick={() => updateHabitLog(habit.id, 'failed', 0)} style={{ flex: 1, backgroundColor: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', border: '1px solid #ef4444', borderRadius: '8px', padding: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>✕ Missed</button>
                            </>
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', paddingRight: '4px' }}>
                              <input
                                type="range" min="0" max={habit.goal_target}
                                value={habitInputs[habit.id] !== undefined ? habitInputs[habit.id] : log.progress}
                                onChange={(e) => { const val = Number(e.target.value); setHabitInputs({ ...habitInputs, [habit.id]: val }); }}
                                onMouseUp={(e) => {
                                  const val = Number((e.target as HTMLInputElement).value);
                                  const status = val >= habit.goal_target ? 'done' : (val > 0 ? 'partial' : 'none');
                                  updateHabitLog(habit.id, status, val);
                                }}
                                onTouchEnd={(e) => {
                                  const val = Number((e.target as HTMLInputElement).value);
                                  const status = val >= habit.goal_target ? 'done' : (val > 0 ? 'partial' : 'none');
                                  updateHabitLog(habit.id, status, val);
                                }}
                                style={{ flex: 1, accentColor: hc, cursor: 'pointer', height: '6px', borderRadius: '4px' }}
                              />
                              <input
                                type="number" placeholder={`0`}
                                value={habitInputs[habit.id] !== undefined ? habitInputs[habit.id] : (log.progress || '')}
                                onChange={(e) => { const val = Number(e.target.value); setHabitInputs({ ...habitInputs, [habit.id]: val }); }}
                                onBlur={(e) => {
                                  const val = Number(e.target.value);
                                  const status = val >= habit.goal_target ? 'done' : (val > 0 ? 'partial' : 'none');
                                  updateHabitLog(habit.id, status, val);
                                }}
                                style={{ width: '50px', backgroundColor: 'var(--bg-card)', border: '1px solid #334155', borderRadius: '8px', color: 'var(--text-primary)', padding: '6px', fontSize: '12px', textAlign: 'center', outline: 'none', flexShrink: 0 }}
                              />
                              <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-muted)', transition: 'all 0.2s', flexShrink: 0 }}>
                                {(habitInputs[habit.id] !== undefined ? habitInputs[habit.id] : log.progress) || 0} / {habit.goal_target} {habit.goal_unit}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {!isHabitsTrackerExpanded && habits.length > 2 && !isAtBottomAdvHabits && (<div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '50px', background: 'linear-gradient(to top, rgba(30, 41, 59, 1) 10%, transparent)', pointerEvents: 'none', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '10px', color: '#14b8a6', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold', opacity: isHoveringAdvHabits ? 1 : 0, transition: 'opacity 0.3s', zIndex: 50 }}>↓ Scroll</div>)}
          </div>

          {/* WRAPPER FOR FITNESS & NUTRITION WIDGETS */}
          <div style={{ gridColumn: 'span 3', display: 'flex', flexDirection: 'column', gap: '20px', height: '780px' }}>

            {/* WIDGET 9: FITNESS TRACKER (Top Half) */}
            {isFitnessExpanded && <div onClick={() => setIsFitnessExpanded(false)} style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', zIndex: 99 }} />}

            <div style={{
              ...(isFitnessExpanded ? { position: 'fixed', top: '10%', left: '15%', width: '70%', height: '80%', zIndex: 100, boxShadow: '0 30px 60px rgba(0,0,0,0.8)', overflowY: 'auto', backgroundColor: 'var(--bg-main)' }
                : { flex: 1, position: 'relative' }),
              backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '16px', transition: 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '16px', color: '#0A84FF', textTransform: 'uppercase', letterSpacing: '1px' }}>Fitness Log</h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={() => setIsFitnessExpanded(!isFitnessExpanded)} style={{ background: 'var(--border-subtle)', border: '1px solid var(--border-medium)', color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: '8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold', transition: 'all 0.2s' }}>
                    {isFitnessExpanded ? '↙ Collapse' : '↗ Expand'}
                  </button>
                  <button onClick={() => setIsScheduleModalOpen(true)} style={{ backgroundColor: 'rgba(10, 132, 255, 0.1)', color: '#0A84FF', border: 'none', borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px', transition: 'all 0.2s' }}>
                    📅 Plan
                  </button>
                  <button onClick={() => setIsWorkoutModalOpen(true)} style={{ backgroundColor: '#0A84FF', color: 'var(--text-primary)', border: 'none', borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px', transition: 'all 0.2s' }}>
                    + Log
                  </button>
                </div>
              </div>

              {(() => {
                const currentWeekDays = getWeekDays(selectedDate);
                const thisWeekCount = workouts.filter(w => currentWeekDays.includes(w.date)).length;
                const pastWorkouts = workouts.filter(w => new Date(w.date) <= new Date(selectedDate));
                const lastWorkout = pastWorkouts[0];
                let lastWorkoutText = "No recent workouts";
                if (lastWorkout) {
                  const diffTime = Math.abs(new Date(selectedDate).getTime() - new Date(lastWorkout.date).getTime());
                  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                  if (lastWorkout.date === selectedDate) lastWorkoutText = "Today";
                  else if (diffDays === 1) lastWorkoutText = "Yesterday";
                  else lastWorkoutText = `${diffDays} days ago`;
                }

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, minHeight: 0 }}>
                    <div style={{ display: 'flex', gap: '12px', flexShrink: 0 }}>
                      <div style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: '16px', padding: '12px', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: '12px', overflow: 'hidden' }}>
                        {lastWorkout ? (
                          <>
                            <div style={{ fontSize: '20px', backgroundColor: 'rgba(10, 132, 255, 0.1)', width: '45px', height: '45px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              {lastWorkout.emoji}
                            </div>
                            <div style={{ overflow: 'hidden' }}>
                              <div style={{ color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase', fontWeight: 'bold', marginBottom: '2px' }}>Last Session</div>
                              <div style={{ color: 'var(--text-primary)', fontWeight: 'bold', fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{lastWorkout.name}</div>
                              <div style={{ color: '#0A84FF', fontSize: '11px', fontWeight: 'bold', marginTop: '2px' }}>{lastWorkoutText}</div>
                            </div>
                          </>
                        ) : (
                          <div style={{ color: 'var(--text-muted)', fontSize: '12px', padding: '10px 0', width: '100%', textAlign: 'center' }}>No workouts logged.</div>
                        )}
                      </div>

                      <div style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: '16px', padding: '12px', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: '12px', overflow: 'hidden' }}>
                        {plannedWorkouts.length > 0 ? (
                          <>
                            <div style={{ fontSize: '20px', backgroundColor: 'rgba(168, 85, 247, 0.1)', width: '45px', height: '45px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              {plannedWorkouts[0].title.split(' ')[0]}
                            </div>
                            <div style={{ overflow: 'hidden', width: '100%' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px', gap: '4px' }}>
                                <span style={{ color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Next Session</span>
                                <span onClick={() => setIsPlannedModalOpen(true)} style={{ color: '#a855f7', cursor: 'pointer', transition: 'all 0.2s', fontSize: '10px', fontWeight: 'bold', whiteSpace: 'nowrap', flexShrink: 0 }}>All ({plannedWorkouts.length})</span>
                              </div>
                              <div style={{ color: 'var(--text-primary)', fontWeight: 'bold', fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{plannedWorkouts[0].title.split(' ').slice(1).join(' ')}</div>
                              <div style={{ color: '#a855f7', fontSize: '11px', fontWeight: 'bold', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {new Date(plannedWorkouts[0].start_time).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' })}
                                {plannedWorkouts[0].has_time !== false && ` • ${new Date(plannedWorkouts[0].start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                              </div>
                            </div>
                          </>
                        ) : (
                          <div style={{ color: 'var(--text-muted)', fontSize: '12px', padding: '10px 0', width: '100%', textAlign: 'center' }}>No planned session.</div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '12px', flex: 1, minHeight: 0 }}>
                      <div style={{ backgroundColor: 'rgba(48, 209, 88, 0.05)', borderRadius: '16px', padding: '16px', border: '1px solid rgba(48, 209, 88, 0.1)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, flexShrink: 0 }}>
                        <div style={{ color: '#30D158', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '8px', textAlign: 'center' }}>This Week</div>
                        <div style={{ color: '#30D158', fontWeight: '900', fontSize: '32px' }}>{thisWeekCount}</div>
                      </div>
                      <div style={{ flex: 1.5, backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '16px', padding: '12px 16px', border: '1px solid var(--border-subtle)', overflowY: 'auto', scrollbarWidth: 'none' }}>
                        <div style={{ color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', fontWeight: 'bold', marginBottom: '8px', flexShrink: 0 }}>Recent Log</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {(isFitnessExpanded ? workouts : workouts.slice(0, 3)).map(w => (
                            <div key={w.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: 'var(--bg-card-hover)', padding: '8px', borderRadius: '8px' }}>
                              <div style={{ fontSize: '16px' }}>{w.emoji}</div>
                              <div style={{ overflow: 'hidden' }}>
                                <div style={{ color: 'var(--text-primary)', fontSize: '12px', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{w.name}</div>
                                <div style={{ color: 'var(--text-muted)', fontSize: '10px' }}>{w.date.split('-').reverse().join('/')}</div>
                              </div>
                            </div>
                          ))}
                          {workouts.length === 0 && <div style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '4px' }}>Empty</div>}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })()}
            </div>

            {/* WIDGET 10: NUTRITION MINI (Bottom Half) */}
            <div
              onMouseEnter={() => setIsHoveringNutrition(true)} onMouseLeave={() => setIsHoveringNutrition(false)}
              style={{ flex: 1, backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '16px', minHeight: 0 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '16px', color: '#22c55e', textTransform: 'uppercase', letterSpacing: '1px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ animation: isMiniAnalyzing ? 'pulseGlow 1s infinite' : 'none' }}>🥗</span> Nutrition
                </h3>
                <button onClick={() => router.push('/nutrition')} style={{ background: 'var(--border-subtle)', border: '1px solid var(--border-medium)', color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: '8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold', transition: 'all 0.2s' }}>↗ Expand</button>
              </div>

              {(() => {
                const percent = Math.min((consumedMacros.calories / nutritionGoals.calories) * 100, 100);
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, minHeight: 0 }}>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.02)', padding: '12px 16px', borderRadius: '16px', border: '1px solid var(--border-subtle)', flexShrink: 0 }}>
                      <div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px' }}>Calories</div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                          <span style={{ color: 'var(--text-primary)', fontWeight: '900', fontSize: '20px' }}>{consumedMacros.calories.toFixed(0)}</span>
                          <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>/ {nutritionGoals.calories}</span>
                        </div>
                      </div>
                      <div style={{ width: '50px', height: '50px', borderRadius: '50%', background: `conic-gradient(#3b82f6 ${percent * 3.6}deg, var(--border-subtle) 0deg)`, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--bg-main)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <span style={{ color: '#3b82f6', fontSize: '11px', fontWeight: 'bold' }}>{Math.round(percent)}%</span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                      <div style={{ flex: 1, backgroundColor: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.1)', padding: '6px', borderRadius: '12px', textAlign: 'center' }}>
                        <div style={{ color: '#ef4444', fontSize: '9px', fontWeight: 'bold', marginBottom: '2px' }}>PRO</div>
                        <div style={{ color: 'var(--text-primary)', fontSize: '13px', fontWeight: 'bold' }}>{consumedMacros.protein.toFixed(0)}<span style={{ fontSize: '9px', color: 'white' }}>g</span></div>
                      </div>
                      <div style={{ flex: 1, backgroundColor: 'rgba(34, 197, 94, 0.05)', border: '1px solid rgba(34, 197, 94, 0.1)', padding: '6px', borderRadius: '12px', textAlign: 'center' }}>
                        <div style={{ color: '#22c55e', fontSize: '9px', fontWeight: 'bold', marginBottom: '2px' }}>CARB</div>
                        <div style={{ color: 'var(--text-primary)', fontSize: '13px', fontWeight: 'bold' }}>{consumedMacros.carbs.toFixed(0)}<span style={{ fontSize: '9px', color: 'white' }}>g</span></div>
                      </div>
                      <div style={{ flex: 1, backgroundColor: 'rgba(245, 158, 11, 0.05)', border: '1px solid rgba(245, 158, 11, 0.1)', padding: '6px', borderRadius: '12px', textAlign: 'center' }}>
                        <div style={{ color: '#f59e0b', fontSize: '9px', fontWeight: 'bold', marginBottom: '2px' }}>FAT</div>
                        <div style={{ color: 'var(--text-primary)', fontSize: '13px', fontWeight: 'bold' }}>{consumedMacros.fat.toFixed(0)}<span style={{ fontSize: '9px', color: 'white' }}>g</span></div>
                      </div>
                    </div>

                    <div style={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', flexDirection: 'column' }}>
                      <div
                        onScroll={(e) => { const t = e.currentTarget; setIsAtBottomNutrition(t.scrollHeight - t.scrollTop <= t.clientHeight + 5); }}
                        style={{ flex: 1, overflowY: 'auto', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '16px', padding: '12px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '8px', scrollbarWidth: 'none' }}
                      >
                        <div style={{ color: 'var(--text-muted)', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', flexShrink: 0 }}>Recent Meals</div>
                        {nutritionLogs.map(log => {
                          const timeStr = log.created_at ? new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
                          return (
                            <div key={log.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--bg-card-hover)', padding: '8px', borderRadius: '8px', flexShrink: 0 }}>
                              <div style={{ overflow: 'hidden', flex: 1 }}>
                                <div style={{ color: 'var(--text-primary)', fontSize: '12px', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{log.food_text}</div>
                                <div style={{ color: 'var(--text-muted)', fontSize: '10px', marginTop: '2px' }}>{log.calories} kcal • {log.meal_size} {timeStr && `• ${timeStr}`}</div>
                              </div>
                              <button onClick={() => deleteNutritionLog(log.id)} style={{ background: 'none', border: 'none', color: '#ef4444', opacity: 0.5, cursor: 'pointer', fontSize: '10px', padding: '4px' }}>✕</button>
                            </div>
                          )
                        })}
                        {nutritionLogs.length === 0 && <div style={{ color: 'var(--text-muted)', fontSize: '11px', textAlign: 'center', marginTop: '10px' }}>No meals today.</div>}
                      </div>
                      {nutritionLogs.length > 2 && isHoveringNutrition && !isAtBottomNutrition && (
                        <div style={{ position: 'absolute', bottom: '10px', left: '50%', transform: 'translateX(-50%)', color: '#22c55e', fontSize: '11px', fontWeight: 'bold', pointerEvents: 'none', background: 'rgba(15, 15, 19, 0.95)', padding: '6px 16px', borderRadius: '20px', border: '1px solid rgba(34, 197, 94, 0.3)', boxShadow: '0 4px 15px rgba(0,0,0,0.6)', zIndex: 10 }}>
                          ↓ Scroll for more
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
                      <div style={{ position: 'relative' }}>
                        <input
                          dir="auto" type="text"
                          disabled={isMiniAnalyzing}
                          placeholder={miniAiClarificationAlert ? `🤖 ${miniAiClarificationAlert}` : (isMiniAnalyzing ? "Analyzing..." : "Quick log... (e.g. 2 eggs)")}
                          value={miniFoodInput}
                          onChange={(e) => {
                            setMiniFoodInput(e.target.value);
                            if (miniAiClarificationAlert) setMiniAiClarificationAlert("");
                          }}
                          onKeyDown={(e) => e.key === 'Enter' && miniFoodInput && logMiniFoodWithAI(miniFoodInput)}
                          style={{ width: '100%', boxSizing: 'border-box', backgroundColor: miniAiClarificationAlert ? 'rgba(239, 68, 68, 0.1)' : 'rgba(15, 15, 19, 0.8)', border: miniAiClarificationAlert ? '1px solid #ef4444' : '1px solid rgba(34, 197, 94, 0.3)', borderRadius: '12px', padding: '12px 40px 12px 12px', color: miniAiClarificationAlert ? '#ef4444' : 'white', outline: 'none', fontSize: '12px', opacity: isMiniAnalyzing ? 0.5 : 1, transition: 'all 0.3s' }}
                        />
                        <button
                          disabled={!miniFoodInput || isMiniAnalyzing}
                          onClick={() => logMiniFoodWithAI(miniFoodInput)}
                          style={{ position: 'absolute', right: '6px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#22c55e', cursor: (!miniFoodInput || isMiniAnalyzing) ? 'default' : 'pointer', opacity: (!miniFoodInput || isMiniAnalyzing) ? 0.3 : 1, fontSize: '16px', padding: '4px' }}
                        >
                          {isMiniAnalyzing ? <div style={{ width: '14px', height: '14px', border: '2px solid #22c55e', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} /> : '↑'}
                        </button>
                      </div>
                    </div>

                  </div>
                )
              })()}
            </div>
          </div>

        </div>

        {/* BOTTOM ROW: FINANCE, NIGHT ROUTINE, JOURNAL */}
        <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '24px', marginTop: '24px' }}>

          {/* WIDGET 11: DASHBOARD FINANCE TRACKER */}
          {isFinanceExpanded && <div onClick={() => setIsFinanceExpanded(false)} style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', zIndex: 99 }} />}

          <div
            onMouseEnter={() => setIsHoveringDashboardFinance(true)} onMouseLeave={() => setIsHoveringDashboardFinance(false)}
            style={{
              ...(isFinanceExpanded ? { position: 'fixed', top: '10%', left: '15%', width: '70%', height: '80%', zIndex: 100, boxShadow: '0 30px 60px rgba(0,0,0,0.8)', overflowY: 'auto', backgroundColor: 'var(--bg-main)' }
                : { gridColumn: 'span 4', height: '560px', position: 'relative', backgroundColor: 'var(--bg-card)' }),
              boxSizing: 'border-box', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '16px', transition: 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)'
            }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: '#eab308', textTransform: 'uppercase', letterSpacing: '1px' }}>💰 Finance</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => setIsFinanceExpanded(!isFinanceExpanded)} style={{ background: 'var(--border-subtle)', border: '1px solid var(--border-medium)', color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: '8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>
                  {isFinanceExpanded ? '↙ Collapse' : '↗ Expand'}
                </button>
                <button onClick={() => router.push('/finance')} style={{ background: 'rgba(234, 179, 8, 0.1)', color: '#eab308', border: 'none', borderRadius: '8px', padding: '4px 8px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>
                  Full App
                </button>
              </div>
            </div>

            {(() => {
              const todayExpense = financeTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount), 0);
              const todayIncome = financeTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0);
              return (
                <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                  <div style={{ flex: 1, backgroundColor: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.1)', padding: '8px', borderRadius: '12px', textAlign: 'center' }}>
                    <div style={{ color: '#ef4444', fontSize: '9px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '2px' }}>Spent Today</div>
                    <div style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: 'bold' }}>₪{todayExpense.toLocaleString()}</div>
                  </div>
                  <div style={{ flex: 1, backgroundColor: 'rgba(34, 197, 94, 0.05)', border: '1px solid rgba(34, 197, 94, 0.1)', padding: '8px', borderRadius: '12px', textAlign: 'center' }}>
                    <div style={{ color: '#22c55e', fontSize: '9px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '2px' }}>Earned Today</div>
                    <div style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: 'bold' }}>₪{todayIncome.toLocaleString()}</div>
                  </div>
                </div>
              );
            })()}

            <div style={{ display: 'flex', backgroundColor: 'var(--bg-card-hover)', borderRadius: '12px', padding: '4px', flexShrink: 0 }}>
              <button onClick={() => { setFinanceForm(p => ({ ...p, type: 'expense' })); const firstExp = financeCategories.find(c => c.type === 'expense'); if (firstExp) setFinanceForm(p => ({ ...p, category_id: firstExp.id })) }} style={{ flex: 1, padding: '6px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px', backgroundColor: financeForm.type === 'expense' ? '#ef4444' : 'transparent', color: financeForm.type === 'expense' ? 'white' : 'var(--text-muted)', transition: 'all 0.2s' }}>Expense</button>
              <button onClick={() => { setFinanceForm(p => ({ ...p, type: 'income' })); const firstInc = financeCategories.find(c => c.type === 'income'); if (firstInc) setFinanceForm(p => ({ ...p, category_id: firstInc.id })) }} style={{ flex: 1, padding: '6px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px', backgroundColor: financeForm.type === 'income' ? '#22c55e' : 'transparent', color: financeForm.type === 'income' ? 'white' : 'var(--text-muted)', transition: 'all 0.2s' }}>Income</button>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontWeight: 'bold', fontSize: '12px' }}>₪</span>
                <input type="number" placeholder="0" value={financeForm.amount} onChange={e => setFinanceForm({ ...financeForm, amount: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '10px', padding: '8px 10px 8px 24px', color: 'var(--text-primary)', outline: 'none', fontSize: '13px', fontWeight: 'bold' }} />
              </div>
              <select value={financeForm.account_id} onChange={e => setFinanceForm({ ...financeForm, account_id: e.target.value })} style={{ flex: 1, boxSizing: 'border-box', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '10px', padding: '8px', color: 'var(--text-primary)', outline: 'none', fontSize: '12px', cursor: 'pointer' }}>
                <option value="" disabled>Account</option>
                {financeAccounts.map(a => <option key={a.id} value={a.id}>{a.emoji} {a.name}</option>)}
              </select>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
              <select value={financeForm.category_id} onChange={e => setFinanceForm({ ...financeForm, category_id: e.target.value })} style={{ flex: 1, boxSizing: 'border-box', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '10px', padding: '8px', color: 'var(--text-primary)', outline: 'none', fontSize: '12px', cursor: 'pointer' }}>
                <option value="" disabled>Category</option>
                {financeCategories.filter(c => c.type === financeForm.type).map(c => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
              </select>
              <input dir="auto" type="text" placeholder="Note" value={financeForm.note} onChange={e => setFinanceForm({ ...financeForm, note: e.target.value })} style={{ flex: 1, boxSizing: 'border-box', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '10px', padding: '8px', color: 'var(--text-primary)', outline: 'none', fontSize: '12px' }} />
            </div>

            <button disabled={!financeForm.amount || !financeForm.account_id || !financeForm.category_id} onClick={logFinanceTransaction} style={{ width: '100%', backgroundColor: financeForm.type === 'expense' ? '#ef4444' : '#22c55e', color: 'var(--text-primary)', border: 'none', borderRadius: '10px', padding: '10px', fontWeight: 'bold', cursor: (!financeForm.amount || !financeForm.account_id || !financeForm.category_id) ? 'not-allowed' : 'pointer', opacity: (!financeForm.amount || !financeForm.account_id || !financeForm.category_id) ? 0.5 : 1, transition: 'all 0.2s', fontSize: '12px', flexShrink: 0 }}>Log {financeForm.type === 'expense' ? 'Expense' : 'Income'}</button>

            <div
              onScroll={(e) => { const t = e.currentTarget; setIsAtBottomDashboardFinance(t.scrollHeight - t.scrollTop <= t.clientHeight + 5); }}
              style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', scrollbarWidth: 'none', marginTop: '4px', position: 'relative' }}
            >
              {financeTransactions.map(t => {
                const cat = financeCategories.find(c => c.id === t.category_id);
                const isExp = t.type === 'expense';
                const timeStr = new Date(t.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                return (
                  <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--bg-card-hover)', padding: '8px 10px', borderRadius: '8px', flexShrink: 0, border: '1px solid rgba(255,255,255,0.03)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                      <span style={{ fontSize: '14px' }}>{cat ? cat.emoji : '💸'}</span>
                      <span style={{ color: 'var(--text-primary)', fontSize: '11px', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {cat ? cat.name : 'Unknown'}
                        <span style={{ color: 'var(--text-muted)', fontWeight: 'normal' }}> • {timeStr} {t.note && `• ${t.note}`}</span>
                      </span>
                    </div>
                    <span style={{ color: isExp ? '#ef4444' : '#22c55e', fontSize: '12px', fontWeight: 'bold', flexShrink: 0 }}>{isExp ? '-' : '+'}₪{t.amount}</span>
                  </div>
                )
              })}
              {financeTransactions.length === 0 && <div style={{ color: 'var(--text-muted)', fontSize: '11px', textAlign: 'center', marginTop: '10px' }}>No transactions logged today.</div>}
            </div>

            {!isFinanceExpanded && financeTransactions.length > 2 && isHoveringDashboardFinance && !isAtBottomDashboardFinance && (
              <div style={{ position: 'absolute', bottom: '10px', left: '50%', transform: 'translateX(-50%)', color: '#eab308', fontSize: '11px', fontWeight: 'bold', pointerEvents: 'none', background: 'rgba(15, 15, 19, 0.95)', padding: '6px 16px', borderRadius: '20px', border: '1px solid rgba(234, 179, 8, 0.3)', boxShadow: '0 4px 15px rgba(0,0,0,0.6)', zIndex: 10 }}>
                ↓ Scroll for more
              </div>
            )}
          </div>

          {/* WIDGET 12: NIGHT ROUTINE */}
          {isNightRoutinesExpanded && <div onClick={() => setIsNightRoutinesExpanded(false)} style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', zIndex: 99 }} />}

          <div
            onMouseEnter={() => setIsHoveringNightRoutines(true)} onMouseLeave={() => setIsHoveringNightRoutines(false)}
            style={{
              ...(isNightRoutinesExpanded ? { position: 'fixed', top: '10%', left: '15%', width: '70%', height: '80%', zIndex: 100, boxShadow: '0 30px 60px rgba(0,0,0,0.8)', overflowY: 'auto', backgroundColor: 'var(--bg-main)' }
                : { gridColumn: 'span 4', height: '560px', position: 'relative', backgroundColor: 'var(--bg-card)' }),
              boxSizing: 'border-box', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '16px', transition: 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)'
            }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: '#818cf8', textTransform: 'uppercase', letterSpacing: '1px' }}>Night Routine</h3>
              <button onClick={() => setIsNightRoutinesExpanded(!isNightRoutinesExpanded)} style={{ background: 'var(--border-subtle)', border: '1px solid var(--border-medium)', color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: '8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>
                {isNightRoutinesExpanded ? '↙ Collapse' : '↗ Expand'}
              </button>
            </div>

            {viewMode === 'Day' && (
              <div style={{ width: '100%', height: '4px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden', flexShrink: 0, marginTop: '-4px' }}>
                <div style={{ width: `${nightRoutinesProgress}%`, height: '100%', backgroundColor: '#818cf8', transition: 'width 0.5s ease-out', boxShadow: '0 0 10px #818cf8' }} />
              </div>
            )}

            <div style={{ display: 'flex', gap: '8px' }}>
              <input dir="auto" type="text" value={newNightRoutineText} onChange={(e) => setNewNightRoutineText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addNightRoutine()} placeholder={nightRoutineError ? "Cannot be empty!" : "Add night routine..."} style={{ flex: 1, minWidth: 0, boxSizing: 'border-box', backgroundColor: nightRoutineError ? 'rgba(239,68,68,0.1)' : 'rgba(15, 15, 19, 0.6)', border: nightRoutineError ? '1px solid #ef4444' : '1px solid #262626', borderRadius: '12px', padding: '10px 12px', color: nightRoutineError ? '#ef4444' : 'white', outline: 'none', fontSize: '13px', transition: 'all 0.3s' }} />
              <button onClick={addNightRoutine} style={{ flexShrink: 0, backgroundColor: '#818cf8', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '0 16px', cursor: 'pointer', fontWeight: 'bold' }}>+</button>
            </div>

            <div
              onScroll={(e) => { const t = e.currentTarget; setIsAtBottomNightRoutines(t.scrollHeight - t.scrollTop <= t.clientHeight + 5); }}
              onDragOver={handleDragScroll}
              style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '5px', flex: 1, overflowY: 'auto', overflowX: 'hidden', paddingRight: '4px', paddingBottom: '20px', scrollbarWidth: 'thin' }}
            >
              {nightRoutines.map((routine) => {
                const isDoneToday = (routine.completed_dates || []).includes(selectedDate);
                return (
                  <div
                    key={routine.id} draggable
                    onDragStart={(e) => { setDraggedNightRoutineId(routine.id); e.dataTransfer.effectAllowed = "move"; }}
                    onDragEnd={() => { setDraggedNightRoutineId(null); setDragOverNightRoutineId(null); }}
                    onDragOver={(e) => { e.preventDefault(); if (dragOverNightRoutineId !== routine.id && draggedNightRoutineId !== routine.id) setDragOverNightRoutineId(routine.id); }}
                    onDragLeave={() => { if (dragOverNightRoutineId === routine.id) setDragOverNightRoutineId(null); }}
                    onDrop={(e) => { e.preventDefault(); handleNightRoutineDrop(routine.id); }}
                    style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '12px', padding: '10px', border: draggedNightRoutineId === routine.id ? '1px dashed #818cf8' : '1px solid var(--border-subtle)', cursor: draggedNightRoutineId === routine.id ? 'grabbing' : 'grab', opacity: draggedNightRoutineId === routine.id ? 0.4 : 1, boxShadow: dragOverNightRoutineId === routine.id ? '0 -4px 0 0 #818cf8' : 'none', transition: 'all 0.2s', flexShrink: 0 }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div onClick={() => toggleNightRoutineStatus(routine.id, routine)} style={{ width: '16px', height: '16px', borderRadius: '4px', border: '2px solid #818cf8', cursor: 'pointer', backgroundColor: isDoneToday ? '#818cf8' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {isDoneToday && <span style={{ fontSize: '10px' }}>✓</span>}
                      </div>
                      <input
                        value={routine.text} onChange={(e) => updateNightRoutineField(routine.id, 'text', e.target.value)} onBlur={(e) => saveNightRoutineFieldToCloud(routine.id, 'text', e.target.value)}
                        style={{ flex: 1, background: 'none', border: 'none', color: 'var(--text-secondary)', outline: 'none', textDecoration: isDoneToday ? 'line-through' : 'none', opacity: isDoneToday ? 0.5 : 1, fontSize: '13px', minWidth: 0 }}
                      />
                      <button onClick={() => deleteNightRoutine(routine.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', opacity: 0.4 }}>🗑️</button>
                    </div>
                    <textarea dir="auto" placeholder="Add details..." value={routine.description || ''} onChange={(e) => updateNightRoutineField(routine.id, 'description', e.target.value)} onBlur={(e) => saveNightRoutineFieldToCloud(routine.id, 'description', e.target.value)} style={{ width: '100%', boxSizing: 'border-box', background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '11px', marginTop: '4px', paddingLeft: '24px', outline: 'none', resize: 'none', height: 'auto' }} />
                  </div>
                )
              })}
            </div>
            {!isNightRoutinesExpanded && nightRoutines.length > 4 && !isAtBottomNightRoutines && (<div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '50px', background: 'linear-gradient(to top, rgba(30, 41, 59, 1) 10%, transparent)', pointerEvents: 'none', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '10px', color: '#818cf8', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold', opacity: isHoveringNightRoutines ? 1 : 0, transition: 'opacity 0.3s' }}>↓ Scroll</div>)}
          </div>

          {/* WIDGET 13: DAILY JOURNAL */}
          {isJournalExpanded && <div onClick={() => setIsJournalExpanded(false)} style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', zIndex: 99 }} />}

          <div
            style={{
              ...(isJournalExpanded ? { position: 'fixed', top: '10%', left: '15%', width: '70%', height: '80%', zIndex: 100, boxShadow: '0 30px 60px rgba(0,0,0,0.8)', backgroundColor: 'var(--bg-main)' }
                : { gridColumn: 'span 4', height: '560px', position: 'relative', backgroundColor: 'var(--bg-card)' }),
              boxSizing: 'border-box', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '16px', transition: 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)'
            }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: '#ec4899', textTransform: 'uppercase', letterSpacing: '1px' }}>Journal</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => setIsJournalExpanded(!isJournalExpanded)} style={{ background: 'var(--border-subtle)', border: '1px solid var(--border-medium)', color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: '8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>
                  {isJournalExpanded ? '↙ Collapse' : '↗ Expand'}
                </button>
                {journalEntry.text && (
                  <button onClick={deleteJournal} style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: 'none', borderRadius: '8px', padding: '4px 8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>Clear</button>
                )}
              </div>
            </div>

            <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: '4px' }}>
              How did today feel? What's on your mind? Did you win the day?
            </div>

            <textarea dir="auto"
              value={journalEntry.text}
              onChange={(e) => setJournalEntry({ ...journalEntry, text: e.target.value })}
              onBlur={saveJournal}
              placeholder="Start writing..."
              style={{ flex: 1, backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-subtle)', borderRadius: '16px', padding: '16px', color: 'var(--text-primary)', outline: 'none', fontSize: '14px', resize: 'none', lineHeight: '1.6', fontFamily: 'inherit' }}
            />
            <div style={{ textAlign: 'right', color: 'var(--text-muted)', fontSize: '10px' }}>
              {journalEntry.id ? '✓ Saved' : (journalEntry.text ? 'Unsaved changes...' : '')}
            </div>
          </div>
        </div>

        {/* FULL WIDTH WIDGET: AI DAILY DEBRIEF */}
        <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)', marginBottom: '50px', marginTop: '30px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ margin: 0, fontSize: '20px', color: '#a855f7', textTransform: 'uppercase', letterSpacing: '1px' }}>🧠 AI Daily Debrief</h3>
            <button onClick={generateDailySummary} disabled={isDailySummarizing} style={{ backgroundColor: 'rgba(168, 85, 247, 0.1)', color: '#a855f7', border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '12px', padding: '10px 20px', cursor: isDailySummarizing ? 'wait' : 'pointer', fontWeight: 'bold', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ animation: isDailySummarizing ? 'spin 1s linear infinite' : 'none', display: 'inline-block' }}>🔄</span> {isDailySummarizing ? 'Analyzing Day...' : 'Generate Daily Summary'}
            </button>
          </div>

          {isDailySummarizing ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', padding: '40px 0', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px solid var(--border-subtle)' }}>
              <div style={{ width: '40px', height: '40px', border: '3px solid rgba(168, 85, 247, 0.2)', borderTopColor: '#a855f7', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
              <div style={{ color: '#a855f7', fontSize: '14px', fontWeight: 'bold' }}>Processing your entire day...</div>
            </div>
          ) : (
            dailySummary ? (
              <div style={{ position: 'relative', backgroundColor: 'rgba(255,255,255,0.02)', padding: '30px', borderRadius: '16px', border: '1px solid var(--border-subtle)' }}>
                {dailyScore > 0 && (
                  <div style={{ position: 'absolute', top: '30px', right: '30px', textAlign: 'center', backgroundColor: 'rgba(0,0,0,0.6)', padding: '10px 20px', borderRadius: '16px', border: '1px solid var(--border-subtle)', zIndex: 10 }}>
                    <div style={{ color: 'var(--text-muted)', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px' }}>Daily Score</div>
                    <div style={{ color: getScoreColor(dailyScore), fontSize: '32px', fontWeight: '900' }}>{dailyScore}<span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>/100</span></div>
                  </div>
                )}
                <div dir="auto" style={{ color: 'var(--text-primary)', fontSize: '16px', lineHeight: '1.8', fontFamily: 'system-ui, -apple-system, sans-serif', paddingRight: dailyScore > 0 ? '120px' : '0' }}>
                  {formatMarkdownText(dailySummary)}
                </div>
              </div>
            ) : (
              <div style={{ color: 'var(--text-muted)', fontSize: '14px', textAlign: 'center', padding: '40px 0' }}>Click the button above to get a complete psychological and performance breakdown of your day.</div>
            )
          )}
        </div>

        {/* --- MODALS --- */}

        {/* SIMPLE WORKOUT LOG MODAL */}
        {isWorkoutModalOpen && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div style={{ backgroundColor: 'var(--bg-main)', width: '100%', maxWidth: '400px', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-medium)', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ margin: '0 0 20px 0', color: 'var(--text-primary)', fontSize: '20px' }}>Log Workout</h3>

              <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Workout Type</label>
              <select
                value={newWorkoutConfig.type}
                onChange={(e) => {
                  const type = e.target.value;
                  let emoji = '🏋️';
                  if (type === 'Cardio') emoji = '🏃';
                  if (type === 'Martial Arts') emoji = '🥊';
                  if (type === 'Cycling') emoji = '🚴';
                  if (type === 'Walking') emoji = '🚶';
                  if (type === 'Street Workout') emoji = '🤸';
                  if (type === 'Crossfit') emoji = '🔥';
                  setNewWorkoutConfig({ ...newWorkoutConfig, type, emoji });
                }}
                style={{ width: '100%', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '16px', marginBottom: '16px', outline: 'none', cursor: 'pointer' }}
              >
                <option value="Strength">Strength</option>
                <option value="Cardio">Cardio</option>
                <option value="Martial Arts">Martial Arts</option>
                <option value="Cycling">Cycling</option>
                <option value="Walking">Walking</option>
                <option value="Street Workout">Street Workout</option>
                <option value="Crossfit">Crossfit</option>
              </select>

              <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Name / Description</label>
              <input dir="auto" type="text" placeholder="e.g. Heavy Bag Drills" value={newWorkoutConfig.name} onChange={(e) => setNewWorkoutConfig({ ...newWorkoutConfig, name: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '16px', marginBottom: '16px', outline: 'none' }} />

              <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Emoji</label>
              <input dir="auto" type="text" value={newWorkoutConfig.emoji} onChange={(e) => setNewWorkoutConfig({ ...newWorkoutConfig, emoji: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '16px', marginBottom: '24px', outline: 'none' }} />

              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={() => setIsWorkoutModalOpen(false)} style={{ flex: 1, background: 'none', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                <button onClick={logSimpleWorkout} style={{ flex: 2, backgroundColor: '#0A84FF', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold' }}>Save Workout</button>
              </div>
            </div>
          </div>
        )}

        {/* VIEW ALL PLANNED WORKOUTS MODAL */}
        {isPlannedModalOpen && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div style={{ backgroundColor: 'var(--bg-main)', width: '100%', maxWidth: '500px', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-medium)', display: 'flex', flexDirection: 'column', maxHeight: '80vh' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '20px' }}>Planned Workouts</h3>
                <button onClick={() => setIsPlannedModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '16px' }}>✕</button>
              </div>
              <div style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px', scrollbarWidth: 'none' }}>
                {plannedWorkouts.map(pw => (
                  <div key={pw.id} style={{ backgroundColor: 'var(--border-subtle)', padding: '16px', borderRadius: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ color: 'var(--text-primary)', fontWeight: 'bold', fontSize: '15px' }}>{pw.title}</div>
                      <div style={{ color: '#a855f7', fontSize: '12px', marginTop: '4px' }}>
                        {new Date(pw.start_time).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' })}
                        {pw.has_time !== false && ` • ${new Date(pw.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '16px' }}>
                      <button onClick={() => {
                        setEditingPlannedId(pw.id);
                        setScheduleConfig({
                          name: pw.title.split(' ').slice(1).join(' '),
                          type: 'Strength', emoji: pw.title.split(' ')[0],
                          date: pw.start_time.split('T')[0],
                          start: pw.has_time !== false ? pw.start_time.split('T')[1].slice(0, 5) : '',
                          end: pw.has_time !== false ? pw.end_time.split('T')[1].slice(0, 5) : '',
                          addToCalendar: pw.show_in_calendar
                        });
                        setIsScheduleModalOpen(true); setIsPlannedModalOpen(false);
                      }} style={{ background: 'none', border: 'none', color: '#0A84FF', cursor: 'pointer', fontSize: '16px' }}>✏️</button>
                      <button onClick={() => deletePlannedWorkout(pw.id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '16px' }}>🗑️</button>
                    </div>
                  </div>
                ))}
                {plannedWorkouts.length === 0 && <div style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', marginTop: '20px' }}>No planned workouts.</div>}
              </div>
            </div>
          </div>
        )}

        {/* SCHEDULE WORKOUT MODAL */}
        {isScheduleModalOpen && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div style={{ backgroundColor: 'var(--bg-main)', width: '100%', maxWidth: '400px', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-medium)', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ margin: '0 0 20px 0', color: 'var(--text-primary)', fontSize: '20px' }}>{editingPlannedId ? 'Edit Workout' : 'Schedule Next Workout'}</h3>

              <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Workout Type</label>
              <select
                value={scheduleConfig.type}
                onChange={(e) => {
                  const type = e.target.value;
                  let emoji = '🏋️';
                  if (type === 'Cardio') emoji = '🏃';
                  if (type === 'Martial Arts') emoji = '🥊';
                  if (type === 'Cycling') emoji = '🚴';
                  if (type === 'Walking') emoji = '🚶';
                  if (type === 'Street Workout') emoji = '🤸';
                  if (type === 'Crossfit') emoji = '🔥';
                  setScheduleConfig({ ...scheduleConfig, type, emoji });
                }}
                style={{ width: '100%', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '16px', marginBottom: '16px', outline: 'none', cursor: 'pointer' }}
              >
                <option value="Strength">Strength</option>
                <option value="Cardio">Cardio</option>
                <option value="Martial Arts">Martial Arts</option>
                <option value="Cycling">Cycling</option>
                <option value="Walking">Walking</option>
                <option value="Street Workout">Street Workout</option>
                <option value="Crossfit">Crossfit</option>
              </select>

              <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Name / Description</label>
              <input dir="auto" type="text" placeholder="e.g. Heavy Bag Drills" value={scheduleConfig.name} onChange={(e) => setScheduleConfig({ ...scheduleConfig, name: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '16px', marginBottom: '16px', outline: 'none' }} />

              <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Date</label>
              <input type="date" value={scheduleConfig.date} onChange={(e) => setScheduleConfig({ ...scheduleConfig, date: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '14px', outline: 'none', cursor: 'pointer', marginBottom: '16px' }} />

              <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 'bold' }}>Start Time <span style={{ fontSize: '9px', opacity: 0.5 }}>(Optional)</span></label>
                    {scheduleConfig.start && (
                      <button onClick={() => setScheduleConfig({ ...scheduleConfig, start: '', end: '', addToCalendar: false })} style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '10px', cursor: 'pointer', fontWeight: 'bold', padding: 0 }}>✕ Clear Time</button>
                    )}
                  </div>
                  <input type="time" value={scheduleConfig.start} onChange={(e) => setScheduleConfig({ ...scheduleConfig, start: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '14px', outline: 'none', cursor: 'pointer' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '8px', fontWeight: 'bold', height: '15px' }}>End Time <span style={{ fontSize: '9px', opacity: 0.5 }}>(Optional)</span></label>
                  <input type="time" value={scheduleConfig.end} onChange={(e) => setScheduleConfig({ ...scheduleConfig, end: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '14px', outline: 'none', cursor: 'pointer' }} />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px', opacity: (!scheduleConfig.start || !scheduleConfig.end) ? 0.3 : 1 }}>
                <input type="checkbox" id="addToCal" disabled={!scheduleConfig.start || !scheduleConfig.end} checked={scheduleConfig.addToCalendar && !!scheduleConfig.start && !!scheduleConfig.end} onChange={(e) => setScheduleConfig({ ...scheduleConfig, addToCalendar: e.target.checked })} style={{ width: '18px', height: '18px', accentColor: '#0A84FF', cursor: 'pointer' }} />
                <label htmlFor="addToCal" style={{ color: 'var(--text-primary)', fontSize: '13px', cursor: (!scheduleConfig.start || !scheduleConfig.end) ? 'default' : 'pointer' }}>Add to Calendar (Requires time)</label>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={() => { setIsScheduleModalOpen(false); setEditingPlannedId(null); setScheduleConfig({ name: '', type: 'Strength', emoji: '🏋️', date: selectedDate, start: '', end: '', addToCalendar: true }); }} style={{ flex: 1, background: 'none', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                <button onClick={scheduleNextWorkout} style={{ flex: 2, backgroundColor: '#a855f7', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold' }}>{editingPlannedId ? 'Save Changes' : 'Plan Workout'}</button>
              </div>
            </div>
          </div>
        )}

        {/* CLOCK COMPONENT FOR TODOS/EVENTS */}
        {clockState && (
          <>
            <div onClick={() => setClockState(null)} style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 99998 }} />
            <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 99999, background: 'var(--bg-main)', border: '1px solid rgba(168, 85, 247, 0.4)', borderRadius: '20px', padding: '16px', boxShadow: '0 15px 50px rgba(0,0,0,0.9)', width: '180px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '26px', fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '14px' }}>
                <span onClick={() => setClockState({ ...clockState, mode: 'h' })} style={{ color: clockState.mode === 'h' ? '#a855f7' : 'var(--text-muted)', cursor: 'pointer', transition: 'color 0.2s' }}>{clockState.h}</span><span style={{ color: 'var(--text-muted)', opacity: 0.5 }}>:</span><span onClick={() => setClockState({ ...clockState, mode: 'm' })} style={{ color: clockState.mode === 'm' ? '#a855f7' : 'var(--text-muted)', cursor: 'pointer', transition: 'color 0.2s' }}>{clockState.m}</span>
              </div>
              <div style={{ position: 'relative', width: '135px', height: '135px', borderRadius: '50%', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)' }}>
                {(() => {
                  const isH = clockState.mode === 'h';
                  const currentVal = isH ? clockState.h : clockState.m;
                  const renderRing = (values: string[], radius: number) => {
                    return values.map((val, i) => {
                      const angle = (i * 30 - 90) * (Math.PI / 180);
                      const x = radius * Math.cos(angle); const y = radius * Math.sin(angle);
                      const isSelected = currentVal === val;
                      return (
                        <div key={val} onClick={() => { if (isH) setClockState({ ...clockState, h: val, mode: 'm' }); else setClockState({ ...clockState, m: val }); }} style={{ position: 'absolute', left: `calc(50% + ${x}px)`, top: `calc(50% + ${y}px)`, transform: 'translate(-50%, -50%)', width: '24px', height: '24px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '11px', transition: 'all 0.2s', backgroundColor: isSelected ? '#a855f7' : 'transparent', color: isSelected ? '#fff' : '#94a3b8', fontWeight: isSelected ? 'bold' : 'normal' }} onMouseEnter={(e) => !isSelected && (e.currentTarget.style.backgroundColor = 'rgba(168, 85, 247, 0.1)')} onMouseLeave={(e) => !isSelected && (e.currentTarget.style.backgroundColor = 'transparent')}>{val}</div>
                      );
                    });
                  };
                  if (isH) { return <>{renderRing(['12', '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11'], 52)}{renderRing(['00', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23'], 28)}</>; }
                  else { return renderRing(['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'], 52); }
                })()}
              </div>
              <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', marginTop: '16px', padding: '0 8px' }}>
                <button onClick={() => setClockState(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}>CANCEL</button>
                <button
                  onClick={() => {
                    if (clockState.target === 'todo' && clockState.id) {
                      const newDeadline = `${clockState.date}T${clockState.h}:${clockState.m}:00`;
                      updateTodoField(clockState.id, 'deadline', newDeadline);
                      saveTodoFieldToCloud(clockState.id, 'deadline', newDeadline);
                    } else if (clockState.target === 'eventStart') {
                      const paddedH = clockState.h.padStart(2, '0');
                      const paddedM = clockState.m.padStart(2, '0');
                      setNewEvent(prev => ({ ...prev, start: `${paddedH}:${paddedM}` }));
                    } else if (clockState.target === 'eventEnd') {
                      const paddedH = clockState.h.padStart(2, '0');
                      const paddedM = clockState.m.padStart(2, '0');
                      setNewEvent(prev => ({ ...prev, end: `${paddedH}:${paddedM}` }));
                    }
                    setClockState(null);
                  }}
                  style={{ background: 'none', border: 'none', color: '#a855f7', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}
                >OK</button>
              </div>
            </div>
          </>
        )}

        {/* HABIT CREATION MODAL */}
        {isHabitModalOpen && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ background: '#1e293b', padding: '30px', borderRadius: '24px', width: '380px', display: 'flex', flexDirection: 'column', gap: '16px', border: '1px solid var(--border-medium)' }}>
              <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '18px' }}>Create New Habit</h3>

              <input dir="auto" type="text" placeholder={advHabitError ? "Habit Name is required!" : "Habit Name (e.g., Read Book)"} value={newHabitConfig.title} onChange={e => setNewHabitConfig({ ...newHabitConfig, title: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', background: advHabitError ? 'rgba(239, 68, 68, 0.1)' : '#0f172a', border: advHabitError ? '1px solid #ef4444' : '1px solid #334155', borderRadius: '12px', padding: '12px', color: advHabitError ? '#ef4444' : 'white', outline: 'none', transition: 'all 0.3s' }} />

              <div>
                <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Icon</label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', backgroundColor: 'var(--bg-card)', padding: '10px', borderRadius: '12px', border: '1px solid #334155' }}>
                  {habitEmojis.map(em => (
                    <div key={em} onClick={() => setNewHabitConfig({ ...newHabitConfig, emoji: em })} style={{ fontSize: '20px', cursor: 'pointer', padding: '4px', borderRadius: '8px', backgroundColor: newHabitConfig.emoji === em ? 'rgba(255,255,255,0.1)' : 'transparent', transform: newHabitConfig.emoji === em ? 'scale(1.2)' : 'scale(1)', transition: 'all 0.2s' }}>{em}</div>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Color</label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {colorOptions.map(c => (
                    <div key={c} onClick={() => setNewHabitConfig({ ...newHabitConfig, color: c })} style={{ width: '26px', height: '26px', borderRadius: '50%', background: c, cursor: 'pointer', border: newHabitConfig.color === c ? '2px solid white' : 'none', transition: 'all 0.2s' }} />
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Frequency</label>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <input type="number" min="1" value={newHabitConfig.freq_count} onChange={e => setNewHabitConfig({ ...newHabitConfig, freq_count: Number(e.target.value) })} style={{ width: '60px', background: '#0f172a', border: '1px solid #334155', borderRadius: '12px', padding: '10px', color: 'var(--text-primary)', outline: 'none', textAlign: 'center' }} />
                  <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>times per</span>
                  <select value={newHabitConfig.freq_type} onChange={e => setNewHabitConfig({ ...newHabitConfig, freq_type: e.target.value })} style={{ flex: 1, background: '#0f172a', border: '1px solid #334155', borderRadius: '12px', padding: '10px', color: 'var(--text-primary)', outline: 'none', cursor: 'pointer' }}>
                    <option value="day">Day</option>
                    <option value="week">Week</option>
                    <option value="month">Month</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Goal Tracking Style</label>
                <div style={{ display: 'flex', gap: '10px', backgroundColor: 'var(--bg-card)', padding: '4px', borderRadius: '12px', border: '1px solid #334155' }}>
                  <button onClick={() => setNewHabitConfig({ ...newHabitConfig, goal_type: 'boolean' })} style={{ flex: 1, padding: '8px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', backgroundColor: newHabitConfig.goal_type === 'boolean' ? newHabitConfig.color : 'transparent', color: newHabitConfig.goal_type === 'boolean' ? 'white' : 'var(--text-muted)', transition: 'all 0.2s' }}>Yes / No</button>
                  <button onClick={() => setNewHabitConfig({ ...newHabitConfig, goal_type: 'number' })} style={{ flex: 1, padding: '8px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', backgroundColor: newHabitConfig.goal_type === 'number' ? newHabitConfig.color : 'transparent', color: newHabitConfig.goal_type === 'number' ? 'white' : 'var(--text-muted)', transition: 'all 0.2s' }}>Amount</button>
                </div>
              </div>

              {newHabitConfig.goal_type === 'number' && (
                <div style={{ display: 'flex', gap: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Target Amount</label>
                    <input type="number" value={newHabitConfig.goal_target} onChange={e => setNewHabitConfig({ ...newHabitConfig, goal_target: Number(e.target.value) })} style={{ width: '100%', boxSizing: 'border-box', background: '#0f172a', border: '1px solid #334155', borderRadius: '12px', padding: '10px', color: 'var(--text-primary)', outline: 'none' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Unit (e.g., Pages, Mins)</label>
                    <input dir="auto" type="text" value={newHabitConfig.goal_unit} onChange={e => setNewHabitConfig({ ...newHabitConfig, goal_unit: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', background: '#0f172a', border: '1px solid #334155', borderRadius: '12px', padding: '10px', color: 'var(--text-primary)', outline: 'none' }} />
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button onClick={() => setIsHabitModalOpen(false)} style={{ flex: 1, background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                <button onClick={addAdvancedHabit} style={{ flex: 2, backgroundColor: newHabitConfig.color, color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '12px', fontWeight: 'bold', cursor: 'pointer' }}>Create Habit</button>
              </div>
            </div>
          </div>
        )}

        {isEventModalOpen && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000 }}>
            <div style={{ backgroundColor: 'var(--bg-card)', padding: '24px', borderRadius: '20px', width: '90%', maxWidth: '400px', border: '1px solid var(--border-subtle)', boxShadow: '0 20px 40px rgba(0,0,0,0.4)', color: 'var(--text-primary)' }}>
              <h3 style={{ marginTop: 0, marginBottom: '20px', fontSize: '20px', color: 'var(--text-primary)' }}>{editingEventId ? 'Edit Event' : 'New Event'}</h3>

              <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold', display: 'block' }}>Event Title</label>
              <input dir="auto" type="text" placeholder="Meeting with Sarah" value={newEvent.title} onChange={e => setNewEvent({ ...newEvent, title: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-subtle)', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '14px', outline: 'none', marginBottom: '16px' }} />

              <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold', display: 'block' }}>Start Time</label>
                  <button
                    onClick={() => {
                      const [h, m] = newEvent.start.split(':');
                      setClockState({ target: 'eventStart', date: selectedDate, h: h.padStart(2, '0'), m: m.padStart(2, '0'), mode: 'h' });
                    }}
                    style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-subtle)', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '14px', cursor: 'pointer', textAlign: 'center', fontWeight: 'bold' }}
                  >{newEvent.start}</button>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold', display: 'block' }}>End Time</label>
                  <button
                    onClick={() => {
                      const [h, m] = newEvent.end.split(':');
                      setClockState({ target: 'eventEnd', date: selectedDate, h: h.padStart(2, '0'), m: m.padStart(2, '0'), mode: 'h' });
                    }}
                    style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-subtle)', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '14px', cursor: 'pointer', textAlign: 'center', fontWeight: 'bold' }}
                  >{newEvent.end}</button>
                </div>
              </div>

              <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold', display: 'block' }}>Color Label</label>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
                {colorOptions.map(c => (
                  <div key={c} onClick={() => setNewEvent({ ...newEvent, color: c })} style={{ width: '30px', height: '30px', borderRadius: '50%', backgroundColor: c, cursor: 'pointer', border: newEvent.color === c ? '3px solid var(--text-primary)' : '3px solid transparent', transition: 'all 0.2s', boxShadow: '0 4px 6px rgba(0,0,0,0.2)' }} />
                ))}
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={() => { setIsEventModalOpen(false); setEditingEventId(null); setNewEvent({ title: '', start: '09:00', end: '10:00', color: '#3b82f6' }); }} style={{ flex: 1, background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold', transition: 'all 0.2s' }}>Cancel</button>
                <button onClick={saveEvent} disabled={!newEvent.title} style={{ flex: 2, backgroundColor: '#3b82f6', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold', opacity: !newEvent.title ? 0.5 : 1, transition: 'all 0.2s' }}>Save Event</button>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}