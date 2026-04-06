"use client";
import Sidebar from "../components/Sidebar";
import { useRouter } from "next/navigation";

import { useState, useEffect, Suspense } from "react";
import { supabase } from "../../lib/supabase";
import { useSearchParams } from "next/navigation";

function FinanceContent() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const searchParams = useSearchParams();
  const dateFromUrl = searchParams.get("date");

  useEffect(() => {
    if (dateFromUrl && /^\d{4}-\d{2}-\d{2}$/.test(dateFromUrl)) {
      setSelectedDate(dateFromUrl);
      window.history.replaceState({}, '', '/finance');
    }
  }, [dateFromUrl]);

  const financeEmojis = ['🏦', '💵', '💳', '🪙', '💎', '📈', '📉', '🐷', '💰', '💸', '🧾', '🛍️', '🛒', '🍔', '🚗', '🏠', '✈️', '🎓', '🏥', '🎉', '🎁', '📱', '🎮', '💼', '🚀', '💡', '🍿', '👶'];

  const [accounts, setAccounts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);

  const [transactionFilter, setTransactionFilter] = useState('all');
  const [categoryTab, setCategoryTab] = useState('expense');

  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [newAccount, setNewAccount] = useState({ name: '', emoji: '🏦', balance: 0 });

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategory, setNewCategory] = useState({ name: '', emoji: '🛒', type: 'expense', budget: 1000 });

  const [isEditCategoryModalOpen, setIsEditCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);

  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustData, setAdjustData] = useState({ accountId: '', newBalance: '', categoryId: '', note: 'Balance Adjustment' });

  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferData, setTransferData] = useState({ fromAccountId: '', toAccountId: '', amount: '', note: 'Transfer' });

  const [accountToDelete, setAccountToDelete] = useState<{ id: string; name: string } | null>(null);
  const [deleteHasConflict, setDeleteHasConflict] = useState(false);

  const [transactionForm, setTransactionForm] = useState({ type: 'expense', amount: '', account_id: '', category_id: '', note: '' });

  const [isHoveringTransactions, setIsHoveringTransactions] = useState(false);
  const [isAtBottomTransactions, setIsAtBottomTransactions] = useState(false);

  // AI Summary State
  const [aiTab, setAiTab] = useState<'week' | 'month'>('week');
  const [weeklySummary, setWeeklySummary] = useState("");
  const [monthlySummary, setMonthlySummary] = useState("");
  const [weeklyScore, setWeeklyScore] = useState(0);
  const [monthlyScore, setMonthlyScore] = useState(0);
  const [isSummarizing, setIsSummarizing] = useState(false);

  const formatDateDisplay = (dateStr: string) => {
    const date = new Date(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const formatMonthDisplay = (dateStr: string) => {
     const date = new Date(dateStr);
     return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const getStartOfWeek = (d: string) => { const date = new Date(d + 'T12:00:00Z'); date.setUTCDate(date.getUTCDate() - date.getUTCDay()); return date.toISOString().split('T')[0]; };
  const getEndOfWeek = (d: string) => { const date = new Date(d + 'T12:00:00Z'); date.setUTCDate(date.getUTCDate() + (6 - date.getUTCDay())); return date.toISOString().split('T')[0]; };

  const startOfWeek = getStartOfWeek(selectedDate);
  const endOfWeek = getEndOfWeek(selectedDate);
  const startOfWeekStr = formatDateDisplay(startOfWeek);
  const endOfWeekStr = formatDateDisplay(endOfWeek);

  const changeDate = (direction: number) => {
    const date = new Date(selectedDate + 'T12:00:00Z');
    if (aiTab === 'month') {
      date.setUTCMonth(date.getUTCMonth() + direction);
    } else {
      date.setUTCDate(date.getUTCDate() + (direction * 7));
    }
    setSelectedDate(date.toISOString().split('T')[0]);
  };

  const todayObj = new Date();
  todayObj.setHours(0,0,0,0);
  const todayStr = todayObj.toISOString().split('T')[0];

  const isWeeklyAllowed = () => {
    const endOfSelectedWeek = new Date(endOfWeek);
    endOfSelectedWeek.setHours(0,0,0,0);
    if (endOfSelectedWeek < todayObj) return true;
    
    const startOfSelectedWeek = new Date(startOfWeek);
    startOfSelectedWeek.setHours(0,0,0,0);
    if (todayObj >= startOfSelectedWeek && todayObj <= endOfSelectedWeek) {
       return todayObj.getDay() === 5 || todayObj.getDay() === 6;
    }
    return false;
  };

  const isMonthlyAllowed = () => {
     const selectedMonthPrefix = selectedDate.slice(0, 7);
     const todayMonthPrefix = todayStr.slice(0, 7);
     if (selectedMonthPrefix < todayMonthPrefix) return true;
     
     if (selectedMonthPrefix === todayMonthPrefix) {
        const daysInMonth = new Date(todayObj.getFullYear(), todayObj.getMonth() + 1, 0).getDate();
        return todayObj.getDate() >= daysInMonth - 2; 
     }
     return false;
  };

  const allowedToGenerate = aiTab === 'week' ? isWeeklyAllowed() : isMonthlyAllowed();

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#22c55e';
    if (score >= 50) return '#eab308';
    return '#ef4444';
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
          borderRight: isHeading ? 'none' : '2px solid rgba(234, 179, 8, 0.4)',
          color: isHeading ? '#fde047' : 'var(--text-secondary)',
          fontSize: isHeading ? '18px' : '15px',
          lineHeight: '1.8'
        }}>
          {parts.map((part, index) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={index} style={{ fontWeight: '900', letterSpacing: '0.5px', color: '#fde047' }}>{part.slice(2, -2)}</strong>;
            }
            return <span key={index}>{part}</span>;
          })}
        </div>
      );
    });
  };

  useEffect(() => {
    fetchData();
  }, [selectedDate]);

  const fetchData = async () => {
    setIsLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      if (!user) { window.location.href = '/login'; return; }
      return;
    }

    const { data: accData } = await supabase.from('finance_accounts').select('*').eq('user_id', user.id).order('created_at', { ascending: true });
    let { data: catData } = await supabase.from('finance_categories').select('*').eq('user_id', user.id).order('type', { ascending: true }).order('created_at', { ascending: true });
    
    if (!catData || catData.length === 0) {
       const defaultCategories = [
         { user_id: user.id, name: 'Food & Dining', emoji: '🍔', type: 'expense', budget: 1500 },
         { user_id: user.id, name: 'Groceries', emoji: '🛒', type: 'expense', budget: 2000 },
         { user_id: user.id, name: 'Transport', emoji: '🚗', type: 'expense', budget: 800 },
         { user_id: user.id, name: 'Rent', emoji: '🏠', type: 'expense', budget: 5000 },
         { user_id: user.id, name: 'Shopping', emoji: '🛍️', type: 'expense', budget: 1000 },
         { user_id: user.id, name: 'Health', emoji: '🏥', type: 'expense', budget: 400 },
         { user_id: user.id, name: 'Salary', emoji: '💼', type: 'income', budget: 0 },
       ];
       await supabase.from('finance_categories').insert(defaultCategories);
       const { data: newCatData } = await supabase.from('finance_categories').select('*').eq('user_id', user.id);
       catData = newCatData;
    }

    const [year, month] = selectedDate.split('-');
    const firstDayOfMonth = `${year}-${month}-01`;
    let nextMonthNum = Number(month) + 1;
    let nextYearNum = Number(year);
    if (nextMonthNum > 12) { nextMonthNum = 1; nextYearNum += 1; }
    const nextMonthFirstDay = `${nextYearNum}-${nextMonthNum.toString().padStart(2, '0')}-01`;

    const fetchStart = startOfWeek < firstDayOfMonth ? startOfWeek : firstDayOfMonth;
    const fetchEnd = endOfWeek >= nextMonthFirstDay ? endOfWeek : nextMonthFirstDay;

    const { data: transData } = await supabase.from('finance_transactions').select('*')
      .eq('user_id', user.id)
      .gte('date', fetchStart)
      .lte('date', fetchEnd)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    const { data: summariesData } = await supabase.from('finance_summaries').select('*').eq('user_id', user.id);

    if (accData) setAccounts(accData);
    if (catData) setCategories(catData);
    if (transData) setTransactions(transData);

    if (summariesData) {
        const currentMonthStr = `${selectedDate.slice(0, 7)}-01`;
        const wSum = summariesData.find(s => s.type === 'week' && s.date === startOfWeek);
        const mSum = summariesData.find(s => s.type === 'month' && s.date === currentMonthStr);
        
        if (wSum) { setWeeklySummary(wSum.summary_text); setWeeklyScore(wSum.score || 0); } else { setWeeklySummary(""); setWeeklyScore(0); }
        if (mSum) { setMonthlySummary(mSum.summary_text); setMonthlyScore(mSum.score || 0); } else { setMonthlySummary(""); setMonthlyScore(0); }
    }

    if (accData && accData.length > 0 && catData && catData.length > 0) {
        const firstExpenseCat = catData.find(c => c.type === 'expense');
        setTransactionForm(prev => ({ ...prev, account_id: accData[0].id, category_id: firstExpenseCat ? firstExpenseCat.id : catData[0].id }));
    }
    
    setIsLoading(false);
  };

  const addAccount = async () => { /* Code remains unchanged */ const { data: { user } } = await supabase.auth.getUser(); if (!user || !newAccount.name) return; const { data } = await supabase.from('finance_accounts').insert([{ ...newAccount, user_id: user.id }]).select().single(); if (data) setAccounts([...accounts, data]); setIsAccountModalOpen(false); setNewAccount({ name: '', emoji: '🏦', balance: 0 }); };
  const deleteAccount = async (id: string, cascade: boolean) => {
    if (cascade) {
      await supabase.from('finance_transactions').delete().eq('account_id', id);
    }
    const { error } = await supabase.from('finance_accounts').delete().eq('id', id);
    if (error) {
      setDeleteHasConflict(true);
      return;
    }
    setAccounts(prev => prev.filter(a => a.id !== id));
    setTransactions(prev => prev.filter(t => t.account_id !== id));
    setAccountToDelete(null);
    setDeleteHasConflict(false);
  };
  const updateAccountBalance = async (id: string, newBalance: number) => { setAccounts(prev => prev.map(acc => acc.id === id ? { ...acc, balance: newBalance } : acc)); await supabase.from('finance_accounts').update({ balance: newBalance }).eq('id', id); };
  const addCategory = async () => { /* Code remains unchanged */ const { data: { user } } = await supabase.auth.getUser(); if (!user || !newCategory.name) return; const { data } = await supabase.from('finance_categories').insert([{ ...newCategory, user_id: user.id }]).select().single(); if (data) setCategories([...categories, data]); setIsCategoryModalOpen(false); setNewCategory({ name: '', emoji: '🛒', type: 'expense', budget: 1000 }); };
  const saveEditedBudget = async () => { /* Code remains unchanged */ if (!editingCategory) return; const numBudget = Number(editingCategory.budget); await supabase.from('finance_categories').update({ budget: numBudget }).eq('id', editingCategory.id); setCategories(categories.map(c => c.id === editingCategory.id ? { ...c, budget: numBudget } : c)); setIsEditCategoryModalOpen(false); setEditingCategory(null); };
  const deleteCategory = async (id: string) => { /* Code remains unchanged */ if (!confirm('Are you sure?')) return; await supabase.from('finance_categories').delete().eq('id', id); setCategories(categories.filter(c => c.id !== id)); setTransactions(transactions.filter(t => t.category_id !== id)); };
  
  const logTransaction = async () => {
    if (!transactionForm.amount || !transactionForm.account_id || !transactionForm.category_id) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const amountNum = parseFloat(transactionForm.amount);
    const { data: trans } = await supabase.from('finance_transactions').insert([{
       user_id: user.id, account_id: transactionForm.account_id, category_id: transactionForm.category_id,
       amount: amountNum, type: transactionForm.type, date: selectedDate, note: transactionForm.note
    }]).select().single();

    if (trans) {
       setTransactions([trans, ...transactions].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
       const account = accounts.find(a => a.id === transactionForm.account_id);
       if (account) {
          const newBalance = transactionForm.type === 'expense' ? Number(account.balance) - amountNum : Number(account.balance) + amountNum;
          updateAccountBalance(account.id, newBalance);
       }
       setTransactionForm(prev => ({ ...prev, amount: '', note: '' }));
    }
  };

  const saveBalanceAdjustment = async () => { /* Code remains unchanged */ const acc = accounts.find(a => a.id === adjustData.accountId); if (!acc || !adjustData.newBalance || !adjustData.categoryId) return; const oldBalance = Number(acc.balance); const newBal = Number(adjustData.newBalance); const diff = newBal - oldBalance; if (diff === 0) { setIsAdjustModalOpen(false); return; } const { data: { user } } = await supabase.auth.getUser(); if (!user) return; const type = diff > 0 ? 'income' : 'expense'; const amount = Math.abs(diff); const { data: trans } = await supabase.from('finance_transactions').insert([{ user_id: user.id, account_id: acc.id, category_id: adjustData.categoryId, amount: amount, type: type, date: selectedDate, note: adjustData.note }]).select().single(); if (trans) { setTransactions([trans, ...transactions].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())); updateAccountBalance(acc.id, newBal); setIsAdjustModalOpen(false); } };
  const executeTransfer = async () => { /* Code remains unchanged */ if (!transferData.fromAccountId || !transferData.toAccountId || !transferData.amount) return; if (transferData.fromAccountId === transferData.toAccountId) return; const amount = Number(transferData.amount); if (amount <= 0) return; const { data: { user } } = await supabase.auth.getUser(); if (!user) return; const fromAcc = accounts.find(a => a.id === transferData.fromAccountId); const toAcc = accounts.find(a => a.id === transferData.toAccountId); const transOut = { user_id: user.id, account_id: transferData.fromAccountId, amount: amount, type: 'expense', date: selectedDate, note: `Transfer to ${toAcc?.name}` }; const transIn = { user_id: user.id, account_id: transferData.toAccountId, amount: amount, type: 'income', date: selectedDate, note: `Transfer from ${fromAcc?.name}` }; const { data: inserted } = await supabase.from('finance_transactions').insert([transOut, transIn]).select(); if (inserted) { setTransactions([...inserted, ...transactions].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())); updateAccountBalance(fromAcc.id, Number(fromAcc.balance) - amount); updateAccountBalance(toAcc.id, Number(toAcc.balance) + amount); setIsTransferModalOpen(false); setTransferData({ fromAccountId: '', toAccountId: '', amount: '', note: 'Transfer' }); } };
  const deleteTransaction = async (id: string, account_id: string, amount: number, type: string) => { await supabase.from('finance_transactions').delete().eq('id', id); setTransactions(transactions.filter(t => t.id !== id)); const account = accounts.find(a => a.id === account_id); if (account) { const newBalance = type === 'expense' ? Number(account.balance) + Number(amount) : Number(account.balance) - Number(amount); updateAccountBalance(account.id, newBalance); } };

  const currentMonthPrefix = selectedDate.slice(0, 7);
  const totalNetWorth = accounts.reduce((sum, acc) => sum + Number(acc.balance), 0);
  const totalIncomeThisMonth = transactions.filter(t => t.type === 'income' && t.category_id && t.date.startsWith(currentMonthPrefix)).reduce((sum, t) => sum + Number(t.amount), 0);
  const totalExpenseThisMonth = transactions.filter(t => t.type === 'expense' && t.category_id && t.date.startsWith(currentMonthPrefix)).reduce((sum, t) => sum + Number(t.amount), 0);
  const totalExpenseThisWeek = transactions.filter(t => t.type === 'expense' && t.category_id && t.date >= startOfWeek && t.date <= endOfWeek).reduce((sum, t) => sum + Number(t.amount), 0);

  const weekTransactions = transactions.filter(t => t.date >= startOfWeek && t.date <= endOfWeek);
  const filteredTransactions = transactionFilter === 'all' ? weekTransactions : weekTransactions.filter(t => t.category_id === transactionFilter);

  const generateFinanceSummary = async () => {
    setIsSummarizing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("No user");

      const { data: profile } = await supabase.from('user_profiles').select('*').eq('id', user.id).single();

      let prevStartDate = '';
      let prevEndDate = '';
      let currentTransactions = [];
      let historyData = [];

      if (aiTab === 'week') {
         currentTransactions = transactions.filter(t => t.date >= startOfWeek && t.date <= endOfWeek);
         const prevS = new Date(startOfWeek); prevS.setDate(prevS.getDate() - 7);
         prevStartDate = prevS.toISOString().split('T')[0];
         const prevE = new Date(endOfWeek); prevE.setDate(prevE.getDate() - 7);
         prevEndDate = prevE.toISOString().split('T')[0];

         const { data: wHistory } = await supabase.from('finance_summaries').select('date, score, summary_text').eq('user_id', user.id).eq('type', 'week').lt('date', startOfWeek).order('date', { ascending: false }).limit(4);
         historyData = wHistory || [];
      } else {
         currentTransactions = transactions.filter(t => t.date.startsWith(currentMonthPrefix)); 
         const [year, month] = selectedDate.split('-');
         let prevMonthNum = Number(month) - 1;
         let prevYearNum = Number(year);
         if (prevMonthNum < 1) { prevMonthNum = 12; prevYearNum -= 1; }
         prevStartDate = `${prevYearNum}-${prevMonthNum.toString().padStart(2, '0')}-01`;
         const prevMonthLastDayObj = new Date(prevYearNum, prevMonthNum, 0); 
         prevEndDate = `${prevYearNum}-${prevMonthNum.toString().padStart(2, '0')}-${prevMonthLastDayObj.getDate().toString().padStart(2, '0')}`;

         const currentMonthStr = `${selectedDate.slice(0, 7)}-01`;
         const { data: mHistory } = await supabase.from('finance_summaries').select('date, score, summary_text').eq('user_id', user.id).eq('type', 'month').lt('date', currentMonthStr).order('date', { ascending: false }).limit(6);
         historyData = mHistory || [];
      }

      const { data: prevTransData } = await supabase.from('finance_transactions').select('amount, type, category_id').eq('user_id', user.id).gte('date', prevStartDate).lte('date', prevEndDate).not('category_id', 'is', null);

      const prevTrans = prevTransData || [];
      const prevTotalSpent = prevTrans.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
      const prevTotalEarned = prevTrans.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);

      const response = await fetch('/api/summarize-finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timeframe: aiTab, transactions: currentTransactions, categories, netWorth: totalNetWorth, prevTotalSpent, prevTotalEarned, profile: profile || {}, history: historyData })
      });
      
      if (!response.ok) throw new Error('API failed');
      const { summary, score } = await response.json();
      
      let numericScore = 0;
      if (score) {
          const match = String(score).match(/\d+/);
          if (match) numericScore = parseInt(match[0], 10);
      }

      const summaryDate = aiTab === 'week' ? startOfWeek : `${selectedDate.slice(0, 7)}-01`;
      await supabase.from('finance_summaries').delete().eq('user_id', user.id).eq('type', aiTab).eq('date', summaryDate);
      await supabase.from('finance_summaries').insert([{ user_id: user.id, type: aiTab, date: summaryDate, summary_text: summary, score: numericScore }]);

    } catch (error) {
      console.error(error);
      alert("Error generating summary.");
    } finally {
      fetchData(); 
      setIsSummarizing(false);
    }
  };

  return (
    <div style={{ display: 'flex', backgroundColor: 'var(--bg-main)', minHeight: '100vh', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>
      
      {/* SIDEBAR */}
      <Sidebar />

      {/* Main Content Area */}
      <main className="main-content" style={{ marginLeft: '80px', flex: 1, padding: '40px 60px', backgroundImage: 'radial-gradient(circle at top right, #1e1b4b22, #0f0f13)', minHeight: '100vh', overflowY: 'auto', transition: 'margin-left 0.3s ease' }}>
        
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '40px' }}>
          <div>
            <h2 style={{ fontSize: '32px', margin: '0 0 8px 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '16px' }}>Wealth Control</h2>
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>Track assets, log transactions, crush budgets.</p>
          </div>
          
          <div className="date-controls" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button onClick={() => changeDate(-1)} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', cursor: 'pointer', padding: '10px 15px', borderRadius: '12px', fontSize: '18px', transition: 'all 0.2s' }}>←</button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', backgroundColor: 'var(--bg-card)', padding: '12px 24px', borderRadius: '16px', border: '1px solid rgba(34, 197, 94, 0.3)', boxShadow: '0 0 15px rgba(34, 197, 94, 0.1)', flex: 1, justifyContent: 'center' }}>
              <span style={{ fontSize: '16px', fontWeight: '700', letterSpacing: '1px', color: 'var(--text-primary)', textAlign: 'center' }}>{startOfWeekStr} - {endOfWeekStr}</span>
              <div 
                onClick={(e) => {
                  const input = e.currentTarget.querySelector('input');
                  if (isCalendarOpen) { input?.blur(); setIsCalendarOpen(false); } 
                  else { (input as any)?.showPicker(); setIsCalendarOpen(true); }
                }}
                style={{ position: 'relative', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(34, 197, 94, 0.15)', padding: '8px', borderRadius: '10px', transition: 'all 0.2s' }}
              >
                <span style={{ fontSize: '16px' }}>📅</span>
                <input type="date" value={selectedDate} onChange={(e) => { setSelectedDate(e.target.value); setIsCalendarOpen(false); }} onBlur={() => setIsCalendarOpen(false)} style={{ position: 'absolute', opacity: 0, inset: 0, cursor: 'pointer' }} />
              </div>
            </div>
            <button onClick={() => changeDate(1)} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', cursor: 'pointer', padding: '10px 15px', borderRadius: '12px', fontSize: '18px', transition: 'all 0.2s' }}>→</button>
          </div>
        </div>

        {/* TOP METRICS */}
        <div className="metrics-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '30px' }}>
           <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '20px', padding: '24px', border: '1px solid var(--border-subtle)' }}>
             <div style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '8px' }}>Net Worth</div>
             <div style={{ fontSize: '32px', fontWeight: '900', color: totalNetWorth >= 0 ? '#22c55e' : '#ef4444', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>₪{totalNetWorth.toLocaleString()}</div>
           </div>
           <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '20px', padding: '24px', border: '1px solid var(--border-subtle)' }}>
             <div style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '8px' }}>This Month's Income</div>
             <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#3b82f6', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>₪{totalIncomeThisMonth.toLocaleString()}</div>
           </div>
           
           <div style={{ position: 'relative', backgroundColor: 'var(--bg-card)', borderRadius: '20px', padding: '24px', border: '1px solid var(--border-subtle)' }}>
             <div style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '8px' }}>This Month's Expenses</div>
             <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#ef4444', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', paddingRight: '60px' }}>₪{totalExpenseThisMonth.toLocaleString()}</div>
             <div style={{ position: 'absolute', right: '20px', top: '50%', transform: 'translateY(-50%)', textAlign: 'right' }}>
               <div style={{ color: 'var(--text-muted)', fontSize: '9px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '2px' }}>AI Score</div>
               <div style={{ color: monthlyScore > 0 ? getScoreColor(monthlyScore) : 'var(--text-muted)', fontSize: '24px', fontWeight: '900' }}>
                 {monthlyScore > 0 ? monthlyScore : '--'}<span style={{fontSize: '12px'}}>/100</span>
               </div>
             </div>
           </div>
           
           <div style={{ position: 'relative', backgroundColor: 'var(--bg-card)', borderRadius: '20px', padding: '24px', border: '1px solid var(--border-subtle)' }}>
             <div style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '8px' }}>This Week's Expenses</div>
             <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#f59e0b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', paddingRight: '60px' }}>₪{totalExpenseThisWeek.toLocaleString()}</div>
             <div style={{ position: 'absolute', right: '20px', top: '50%', transform: 'translateY(-50%)', textAlign: 'right' }}>
               <div style={{ color: 'var(--text-muted)', fontSize: '9px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '2px' }}>AI Score</div>
               <div style={{ color: weeklyScore > 0 ? getScoreColor(weeklyScore) : 'var(--text-muted)', fontSize: '24px', fontWeight: '900' }}>
                 {weeklyScore > 0 ? weeklyScore : '--'}<span style={{fontSize: '12px'}}>/100</span>
               </div>
             </div>
           </div>
        </div>

        <div className="content-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '24px' }}>
          
          {/* COLUMN 1: Accounts & Quick Log */}
          <div style={{ gridColumn: 'span 4', display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h3 style={{ margin: 0, fontSize: '16px', color: '#eab308', textTransform: 'uppercase', letterSpacing: '1px' }}>My Accounts</h3>
                  <div style={{ display: 'flex', gap: '8px' }}>
                     <button onClick={() => setIsTransferModalOpen(true)} style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', border: 'none', borderRadius: '8px', padding: '4px 10px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>⇄ Transfer</button>
                     <button onClick={() => setIsAccountModalOpen(true)} style={{ background: 'rgba(234, 179, 8, 0.1)', color: '#eab308', border: 'none', borderRadius: '8px', padding: '4px 10px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>+ Add</button>
                  </div>
               </div>
               <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '300px', overflowY: 'auto', paddingRight: '5px', scrollbarWidth: 'none' }}>
                  {accounts.map(acc => (
                     <div key={acc.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '16px', border: '1px solid var(--border-subtle)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                           <div style={{ fontSize: '20px', backgroundColor: 'var(--bg-card-hover)', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '10px' }}>{acc.emoji}</div>
                           <span style={{ fontWeight: 'bold', fontSize: '14px', color: 'var(--text-secondary)' }}>{acc.name}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                           <span style={{ color: acc.balance >= 0 ? '#22c55e' : '#ef4444', fontSize: '15px', fontWeight: 'bold' }}>₪{Number(acc.balance).toLocaleString()}</span>
                           <button onClick={() => { setAdjustData({ accountId: acc.id, newBalance: acc.balance, categoryId: '', note: 'Balance Adjustment' }); setIsAdjustModalOpen(true); }} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '12px' }}>✏️</button>
                           <button onClick={() => { setDeleteHasConflict(false); setAccountToDelete({ id: acc.id, name: acc.name }); }} title="Delete account" style={{ background: 'rgba(239,68,68,0.1)', border: 'none', borderRadius: '6px', color: '#ef4444', cursor: 'pointer', fontSize: '11px', padding: '3px 6px', fontWeight: 'bold', lineHeight: 1 }}>✕</button>
                        </div>
                     </div>
                  ))}
                  {accounts.length === 0 && <div style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center' }}>No accounts. Create one to start.</div>}
               </div>
            </div>

            <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)' }}>
               <h3 style={{ margin: '0 0 20px 0', fontSize: '16px', color: '#a855f7', textTransform: 'uppercase', letterSpacing: '1px' }}>Quick Log</h3>
               
               <div style={{ display: 'flex', backgroundColor: 'var(--bg-card-hover)', borderRadius: '12px', padding: '4px', marginBottom: '16px' }}>
                  <button onClick={() => { setTransactionForm(p => ({...p, type: 'expense'})); const firstExp = categories.find(c=>c.type==='expense'); if(firstExp) setTransactionForm(p=>({...p, category_id: firstExp.id})) }} style={{ flex: 1, padding: '8px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', backgroundColor: transactionForm.type === 'expense' ? '#ef4444' : 'transparent', color: transactionForm.type === 'expense' ? 'white' : 'var(--text-muted)', transition: 'all 0.2s' }}>Expense</button>
                  <button onClick={() => { setTransactionForm(p => ({...p, type: 'income'})); const firstInc = categories.find(c=>c.type==='income'); if(firstInc) setTransactionForm(p=>({...p, category_id: firstInc.id})) }} style={{ flex: 1, padding: '8px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', backgroundColor: transactionForm.type === 'income' ? '#22c55e' : 'transparent', color: transactionForm.type === 'income' ? 'white' : 'var(--text-muted)', transition: 'all 0.2s' }}>Income</button>
               </div>

               <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                 <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontWeight: 'bold' }}>₪</span>
                    <input type="number" placeholder="Amount" value={transactionForm.amount} onChange={e => setTransactionForm({...transactionForm, amount: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '12px 16px 12px 35px', color: 'var(--text-primary)', outline: 'none', fontSize: '16px', fontWeight: 'bold' }} />
                 </div>
                 
                 <select value={transactionForm.account_id} onChange={e => setTransactionForm({...transactionForm, account_id: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '12px', color: 'var(--text-primary)', outline: 'none', fontSize: '13px', cursor: 'pointer' }}>
                    <option value="" disabled>Select Account</option>
                    {accounts.map(a => <option key={a.id} value={a.id}>{a.emoji} {a.name}</option>)}
                 </select>

                 <select value={transactionForm.category_id} onChange={e => setTransactionForm({...transactionForm, category_id: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '12px', color: 'var(--text-primary)', outline: 'none', fontSize: '13px', cursor: 'pointer' }}>
                    <option value="" disabled>Select Category</option>
                    {categories.filter(c => c.type === transactionForm.type).map(c => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
                 </select>

                 <input dir="auto" type="text" placeholder="Note (optional)" value={transactionForm.note} onChange={e => setTransactionForm({...transactionForm, note: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '12px', color: 'var(--text-primary)', outline: 'none', fontSize: '13px' }} />

                 <button disabled={!transactionForm.amount || !transactionForm.account_id || !transactionForm.category_id} onClick={logTransaction} style={{ width: '100%', backgroundColor: transactionForm.type === 'expense' ? '#ef4444' : '#22c55e', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '14px', fontWeight: 'bold', cursor: (!transactionForm.amount || !transactionForm.account_id || !transactionForm.category_id) ? 'not-allowed' : 'pointer', opacity: (!transactionForm.amount || !transactionForm.account_id || !transactionForm.category_id) ? 0.5 : 1, transition: 'all 0.2s', marginTop: '10px' }}>Log {transactionForm.type === 'expense' ? 'Expense' : 'Income'}</button>
               </div>
            </div>
          </div>

          {/* COLUMN 2: Transactions List */}
          <div 
             onMouseEnter={() => setIsHoveringTransactions(true)}
             onMouseLeave={() => setIsHoveringTransactions(false)}
             style={{ gridColumn: 'span 4', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', height: '650px', position: 'relative', overflow: 'hidden' }}
          >
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ margin: 0, fontSize: '16px', color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '1px' }}>Weekly Transactions</h3>
                <select value={transactionFilter} onChange={e => setTransactionFilter(e.target.value)} style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '8px', padding: '6px', color: 'var(--text-primary)', outline: 'none', fontSize: '11px', cursor: 'pointer' }}>
                   <option value="all">All Categories</option>
                   {categories.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
                </select>
             </div>

             <div 
                onScroll={(e) => {
                  const target = e.target as HTMLDivElement;
                  setIsAtBottomTransactions(Math.abs(target.scrollHeight - target.clientHeight - target.scrollTop) < 2);
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto', flex: 1, paddingRight: '5px', scrollbarWidth: 'none', paddingBottom: '20px' }}
             >
                {filteredTransactions.map(t => {
                   const cat = categories.find(c => c.id === t.category_id);
                   const acc = accounts.find(a => a.id === t.account_id);
                   const isExp = t.type === 'expense';
                   const dateObj = new Date(t.date);
                   const formattedDate = `${dateObj.getDate().toString().padStart(2, '0')}/${(dateObj.getMonth() + 1).toString().padStart(2, '0')}`;
                   return (
                      <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.02)', padding: '14px', borderRadius: '16px', border: '1px solid var(--border-subtle)', flexShrink: 0 }}>
                         <div style={{ display: 'flex', alignItems: 'center', gap: '12px', overflow: 'hidden' }}>
                            <div style={{ fontSize: '20px', backgroundColor: isExp ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '12px', flexShrink: 0 }}>
                               {cat ? cat.emoji : '💸'}
                            </div>
                            <div style={{ overflow: 'hidden' }}>
                               <div style={{ color: 'var(--text-primary)', fontWeight: 'bold', fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cat ? cat.name : (t.category_id ? 'Unknown' : 'Internal Transfer')}</div>
                               <div style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{formattedDate} • {acc ? acc.name : ''} {t.note && `• ${t.note}`}</div>
                            </div>
                         </div>
                         <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                            <div style={{ color: isExp ? '#ef4444' : '#22c55e', fontWeight: 'bold', fontSize: '15px' }}>
                               {isExp ? '-' : '+'}₪{t.amount}
                            </div>
                            <button onClick={() => deleteTransaction(t.id, t.account_id, t.amount, t.type)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '12px', cursor: 'pointer' }}>✕</button>
                         </div>
                      </div>
                   )
                })}
                {filteredTransactions.length === 0 && <div style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', marginTop: '20px' }}>No transactions found for this week.</div>}
             </div>

             {filteredTransactions.length > 5 && !isAtBottomTransactions && (
               <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '50px', background: 'linear-gradient(to top, rgba(30, 41, 59, 1) 10%, transparent)', pointerEvents: 'none', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '10px', color: '#3b82f6', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold', opacity: isHoveringTransactions ? 1 : 0, transition: 'opacity 0.3s' }}>
                  ↓ Scroll for more
               </div>
             )}
          </div>

          {/* COLUMN 3: Budgets */}
          <div style={{ gridColumn: 'span 4', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', height: '650px' }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div style={{ display: 'flex', backgroundColor: 'var(--bg-card-hover)', borderRadius: '12px', padding: '4px' }}>
                   <button onClick={() => setCategoryTab('expense')} style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px', backgroundColor: categoryTab === 'expense' ? '#ec4899' : 'transparent', color: categoryTab === 'expense' ? 'white' : 'var(--text-muted)', transition: 'all 0.2s' }}>Expenses</button>
                   <button onClick={() => setCategoryTab('income')} style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px', backgroundColor: categoryTab === 'income' ? '#22c55e' : 'transparent', color: categoryTab === 'income' ? 'white' : 'var(--text-muted)', transition: 'all 0.2s' }}>Income</button>
                </div>
                <button onClick={() => { setNewCategory(p => ({...p, type: categoryTab})); setIsCategoryModalOpen(true); }} style={{ background: 'rgba(255,255,255,0.1)', color: 'var(--text-primary)', border: 'none', borderRadius: '8px', padding: '6px 12px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>+ Add</button>
             </div>
             
             <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', overflowY: 'auto', flex: 1, paddingRight: '5px', scrollbarWidth: 'none' }}>
                {categories.filter(c => c.type === categoryTab).map(cat => {
                   const totalAmount = transactions.filter(t => t.category_id === cat.id && t.date >= startOfWeek && t.date <= endOfWeek).reduce((sum, t) => sum + Number(t.amount), 0);
                   const percent = cat.budget > 0 ? Math.min((totalAmount / cat.budget) * 100, 100) : 0;
                   const isOver = cat.budget > 0 && totalAmount > cat.budget;

                   return (
                      <div key={cat.id} style={{ flexShrink: 0 }}>
                         <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                               <span>{cat.emoji}</span>
                               <span style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 'bold' }}>{cat.name}</span>
                               {categoryTab === 'expense' && (
                                 <button onClick={() => { setEditingCategory(cat); setIsEditCategoryModalOpen(true); }} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '11px', opacity: 0.3, padding: 0 }}>✏️</button>
                               )}
                               <button onClick={() => deleteCategory(cat.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '11px', opacity: 0.3, padding: 0, marginLeft: '4px' }}>🗑️</button>
                            </div>
                            <div style={{ fontSize: '12px', fontWeight: 'bold' }}>
                               <span style={{ color: categoryTab === 'expense' ? (isOver ? '#ef4444' : 'white') : '#22c55e' }}>₪{totalAmount}</span>
                               {categoryTab === 'expense' && <span style={{ color: 'var(--text-muted)' }}> / ₪{cat.budget}</span>}
                            </div>
                         </div>
                         {categoryTab === 'expense' && cat.budget > 0 && (
                           <div style={{ width: '100%', height: '8px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
                              <div style={{ width: `${percent}%`, height: '100%', backgroundColor: isOver ? '#ef4444' : (percent > 80 ? '#eab308' : '#22c55e'), borderRadius: '4px', transition: 'width 0.5s ease-out' }} />
                           </div>
                         )}
                      </div>
                   );
                })}
                {categories.filter(c => c.type === categoryTab).length === 0 && <div style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center' }}>No categories set for {categoryTab}s.</div>}
             </div>
          </div>
        </div>

        {/* FULL WIDTH WIDGET: AI FINANCE SUMMARY */}
        <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', border: '1px solid var(--border-subtle)', marginBottom: '50px', marginTop: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '15px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <span style={{ fontSize: '30px' }}>🤖</span>
                  <div style={{ display: 'flex', border: '1px solid var(--border-subtle)', borderRadius: '12px', overflow: 'hidden' }}>
                      <button onClick={() => setAiTab('week')} style={{ padding: '8px 16px', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', transition: 'all 0.2s', width: '100px', backgroundColor: aiTab === 'week' ? 'rgba(234, 179, 8, 0.1)' : 'transparent', color: aiTab === 'week' ? '#eab308' : '#94a3b8' }}>WEEKLY</button>
                      <button onClick={() => setAiTab('month')} style={{ padding: '8px 16px', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', transition: 'all 0.2s', width: '100px', backgroundColor: aiTab === 'month' ? 'rgba(234, 179, 8, 0.1)' : 'transparent', color: aiTab === 'month' ? '#eab308' : '#94a3b8' }}>MONTHLY</button>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                   {allowedToGenerate ? (
                      <button onClick={generateFinanceSummary} disabled={isSummarizing} style={{ borderRadius: '12px', padding: '10px 20px', fontWeight: 'bold', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '8px', color: '#eab308', backgroundColor: 'rgba(234, 179, 8, 0.1)', border: '1px solid rgba(234, 179, 8, 0.3)', cursor: isSummarizing ? 'wait' : 'pointer', opacity: isSummarizing ? 0.7 : 1 }}>
                         {isSummarizing ? (
                           <>
                             <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>🔄</span> 
                             Analyzing...
                           </>
                         ) : 'Generate Fresh Summary'}
                      </button>
                   ) : (
                      <div style={{ position: 'relative', display: 'inline-block' }}>
                        <button disabled style={{ borderRadius: '12px', padding: '10px 20px', fontWeight: 'bold', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'rgba(71, 85, 105, 0.5)', border: '1px solid var(--border-medium)', color: 'var(--text-muted)', cursor: 'not-allowed' }}>
                          <span>🔒</span>
                          {aiTab === 'week' ? 'Summary Locked' : 'Summary Locked'}
                        </button>
                        <div style={{ position: 'absolute', bottom: '100%', right: '50%', transform: 'translateX(50%)', marginBottom: '8px', padding: '12px 18px', backgroundColor: 'var(--bg-card)', border: '1px solid rgba(234, 179, 8, 0.3)', borderRadius: '12px', boxShadow: '0 10px 15px rgba(0,0,0,0.5)', whiteSpace: 'normal', width: '220px', textAlign: 'center', zIndex: 10 }}>
                          <span style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: '500' }}>
                            {aiTab === 'week' ? '⏰ Available only on Friday/Saturday' : '⏰ Available 3 days before month end'}
                          </span>
                        </div>
                      </div>
                   )}
                </div>
            </div>

            <div style={{ position: 'relative' }}>
                {isSummarizing && (
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'var(--bg-card)', borderRadius: '16px', backdropFilter: 'blur(3px)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '15px', zIndex: 5, transition: 'all 0.3s' }}>
                      <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
                      <div style={{ width: '30px', height: '30px', border: '3px solid rgba(234, 179, 8, 0.1)', borderTopColor: '#eab308', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                      <span style={{ color: '#eab308', fontWeight: 'bold', fontSize: '14px' }}>AI is extracting data...</span>
                    </div>
                )}
                <div style={{ minHeight: '150px', backgroundColor: 'var(--bg-card-hover)', padding: '25px', borderRadius: '16px', color: 'var(--text-secondary)', fontSize: '15px', lineHeight: '1.7' }}>
                   {aiTab === 'week' ? (
                      weeklySummary ? (
                         <div dir="auto" style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>
                             {formatMarkdownText(weeklySummary)}
                         </div>
                      ) : (
                         `Let the AI analyze your weekly finance data for ${startOfWeekStr} - ${endOfWeekStr}. Click generate to get started.`
                      )
                   ) : (
                      monthlySummary ? (
                         <div dir="auto" style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>
                             {formatMarkdownText(monthlySummary)}
                         </div>
                      ) : (
                         `Generate a grand financial overview for ${formatMonthDisplay(selectedDate)}.`
                      )
                   )}
                </div>
            </div>
        </div>

        {/* --- MODALS --- */}
        {isAccountModalOpen && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div className="modal-content" style={{ backgroundColor: 'var(--bg-main)', width: '100%', maxWidth: '350px', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-medium)', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ margin: '0 0 16px 0', color: 'var(--text-primary)', fontSize: '18px' }}>Add Account</h3>
              <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold' }}>Select Icon</label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', backgroundColor: 'var(--bg-card-hover)', padding: '12px', borderRadius: '12px', marginBottom: '16px', maxHeight: '120px', overflowY: 'auto' }}>
                 {financeEmojis.map(em => (
                   <span key={em} onClick={() => setNewAccount({...newAccount, emoji: em})} style={{ cursor: 'pointer', fontSize: '24px', padding: '6px', borderRadius: '8px', backgroundColor: newAccount.emoji === em ? 'rgba(255,255,255,0.1)' : 'transparent', transition: 'all 0.2s' }}>{em}</span>
                 ))}
              </div>
              <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold' }}>Account Name</label>
              <input dir="auto" type="text" placeholder="e.g. Bank Leumi" value={newAccount.name} onChange={e => setNewAccount({...newAccount, name: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '14px', outline: 'none', marginBottom: '16px' }} />
              <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold' }}>Initial Balance (₪)</label>
              <input type="number" value={newAccount.balance} onChange={e => setNewAccount({...newAccount, balance: Number(e.target.value)})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '16px', marginBottom: '24px', outline: 'none' }} />
              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={() => setIsAccountModalOpen(false)} style={{ flex: 1, background: 'none', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                <button onClick={addAccount} disabled={!newAccount.name} style={{ flex: 2, backgroundColor: '#eab308', color: '#1c1c1e', border: 'none', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold', opacity: !newAccount.name ? 0.5 : 1 }}>Create</button>
              </div>
            </div>
          </div>
        )}

        {isCategoryModalOpen && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div className="modal-content" style={{ backgroundColor: 'var(--bg-main)', width: '100%', maxWidth: '350px', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-medium)', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ margin: '0 0 16px 0', color: 'var(--text-primary)', fontSize: '18px' }}>Add Category</h3>
              <div style={{ display: 'flex', backgroundColor: 'var(--bg-card-hover)', borderRadius: '12px', padding: '4px', marginBottom: '16px' }}>
                  <button onClick={() => setNewCategory(p => ({...p, type: 'expense'}))} style={{ flex: 1, padding: '8px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', backgroundColor: newCategory.type === 'expense' ? '#ef4444' : 'transparent', color: newCategory.type === 'expense' ? 'white' : 'var(--text-muted)', transition: 'all 0.2s' }}>Expense</button>
                  <button onClick={() => setNewCategory(p => ({...p, type: 'income'}))} style={{ flex: 1, padding: '8px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', backgroundColor: newCategory.type === 'income' ? '#22c55e' : 'transparent', color: newCategory.type === 'income' ? 'white' : 'var(--text-muted)', transition: 'all 0.2s' }}>Income</button>
               </div>
              <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold' }}>Select Icon</label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', backgroundColor: 'var(--bg-card-hover)', padding: '12px', borderRadius: '12px', marginBottom: '16px', maxHeight: '120px', overflowY: 'auto' }}>
                 {financeEmojis.map(em => (
                   <span key={em} onClick={() => setNewCategory({...newCategory, emoji: em})} style={{ cursor: 'pointer', fontSize: '24px', padding: '6px', borderRadius: '8px', backgroundColor: newCategory.emoji === em ? 'rgba(255,255,255,0.1)' : 'transparent', transition: 'all 0.2s' }}>{em}</span>
                 ))}
              </div>
              <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold' }}>Category Name</label>
              <input dir="auto" type="text" placeholder="e.g. Travel" value={newCategory.name} onChange={e => setNewCategory({...newCategory, name: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '14px', outline: 'none', marginBottom: '16px' }} />
              {newCategory.type === 'expense' && (
                 <>
                  <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold' }}>Monthly Budget Target (₪)</label>
                  <input type="number" value={newCategory.budget} onChange={e => setNewCategory({...newCategory, budget: Number(e.target.value)})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '16px', marginBottom: '24px', outline: 'none' }} />
                 </>
              )}
              <div style={{ display: 'flex', gap: '12px', marginTop: newCategory.type === 'income' ? '8px' : 0 }}>
                <button onClick={() => setIsCategoryModalOpen(false)} style={{ flex: 1, background: 'none', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                <button onClick={addCategory} disabled={!newCategory.name} style={{ flex: 2, backgroundColor: newCategory.type === 'expense' ? '#ec4899' : '#22c55e', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold', opacity: !newCategory.name ? 0.5 : 1 }}>Create</button>
              </div>
            </div>
          </div>
        )}

        {isEditCategoryModalOpen && editingCategory && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div className="modal-content" style={{ backgroundColor: 'var(--bg-main)', width: '100%', maxWidth: '350px', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-medium)', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ margin: '0 0 20px 0', color: 'var(--text-primary)', fontSize: '18px' }}>Edit Budget: {editingCategory.emoji} {editingCategory.name}</h3>
              <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold' }}>Monthly Budget Target (₪)</label>
              <input type="number" value={editingCategory.budget} onChange={e => setEditingCategory({...editingCategory, budget: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '16px', marginBottom: '24px', outline: 'none' }} />
              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={() => { setIsEditCategoryModalOpen(false); setEditingCategory(null); }} style={{ flex: 1, background: 'none', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                <button onClick={saveEditedBudget} style={{ flex: 2, backgroundColor: '#ec4899', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold' }}>Save Changes</button>
              </div>
            </div>
          </div>
        )}

        {isAdjustModalOpen && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div className="modal-content" style={{ backgroundColor: 'var(--bg-main)', width: '100%', maxWidth: '350px', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-medium)', display: 'flex', flexDirection: 'column' }}>
              {(() => {
                 const acc = accounts.find(a => a.id === adjustData.accountId);
                 const oldBal = acc ? Number(acc.balance) : 0;
                 const newBal = Number(adjustData.newBalance) || 0;
                 const diff = newBal - oldBal;
                 const isIncome = diff > 0;
                 
                 return (
                   <>
                     <h3 style={{ margin: '0 0 20px 0', color: 'var(--text-primary)', fontSize: '18px' }}>Adjust Balance: {acc?.emoji} {acc?.name}</h3>
                     <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold' }}>New Actual Balance (₪)</label>
                     <input type="number" value={adjustData.newBalance} onChange={e => setAdjustData({...adjustData, newBalance: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '18px', marginBottom: '12px', outline: 'none', fontWeight: 'bold' }} />
                     
                     {diff !== 0 && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'var(--bg-card-hover)', padding: '12px', borderRadius: '12px', marginBottom: '16px' }}>
                           <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Difference detected:</span>
                           <span style={{ color: isIncome ? '#22c55e' : '#ef4444', fontWeight: 'bold' }}>{isIncome ? '+' : ''}{diff} ₪</span>
                        </div>
                     )}

                     {diff !== 0 && (
                       <>
                         <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold' }}>Select Category for this {isIncome ? 'Income' : 'Expense'}</label>
                         <select value={adjustData.categoryId} onChange={e => setAdjustData({...adjustData, categoryId: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', padding: '12px', color: 'var(--text-primary)', outline: 'none', fontSize: '13px', cursor: 'pointer', marginBottom: '16px' }}>
                            <option value="" disabled>Select Category</option>
                            {categories.filter(c => c.type === (isIncome ? 'income' : 'expense')).map(c => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
                         </select>
                       </>
                     )}

                     <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                       <button onClick={() => setIsAdjustModalOpen(false)} style={{ flex: 1, background: 'none', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                       <button disabled={diff === 0 || !adjustData.categoryId} onClick={saveBalanceAdjustment} style={{ flex: 2, backgroundColor: '#3b82f6', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '12px', cursor: (diff === 0 || !adjustData.categoryId) ? 'not-allowed' : 'pointer', fontWeight: 'bold', opacity: (diff === 0 || !adjustData.categoryId) ? 0.5 : 1 }}>Save Adjustment</button>
                     </div>
                   </>
                 )
              })()}
            </div>
          </div>
        )}

        {isTransferModalOpen && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div className="modal-content" style={{ backgroundColor: 'var(--bg-main)', width: '100%', maxWidth: '350px', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-medium)', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ margin: '0 0 20px 0', color: 'var(--text-primary)', fontSize: '18px' }}>Transfer Funds</h3>
              
              <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold' }}>From Account</label>
              <select value={transferData.fromAccountId} onChange={e => setTransferData({...transferData, fromAccountId: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', padding: '12px', color: 'var(--text-primary)', outline: 'none', fontSize: '14px', cursor: 'pointer', marginBottom: '16px' }}>
                 <option value="" disabled>Select Source</option>
                 {accounts.map(a => <option key={a.id} value={a.id}>{a.emoji} {a.name} (₪{a.balance})</option>)}
              </select>

              <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold' }}>To Account</label>
              <select value={transferData.toAccountId} onChange={e => setTransferData({...transferData, toAccountId: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', padding: '12px', color: 'var(--text-primary)', outline: 'none', fontSize: '14px', cursor: 'pointer', marginBottom: '16px' }}>
                 <option value="" disabled>Select Destination</option>
                 {accounts.map(a => <option key={a.id} value={a.id} disabled={a.id === transferData.fromAccountId}>{a.emoji} {a.name} (₪{a.balance})</option>)}
              </select>

              <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 'bold' }}>Amount (₪)</label>
              <input type="number" placeholder="0" value={transferData.amount} onChange={e => setTransferData({...transferData, amount: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--bg-input)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)', padding: '12px', fontSize: '18px', marginBottom: '24px', outline: 'none', fontWeight: 'bold' }} />

              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={() => setIsTransferModalOpen(false)} style={{ flex: 1, background: 'none', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                <button disabled={!transferData.fromAccountId || !transferData.toAccountId || !transferData.amount} onClick={executeTransfer} style={{ flex: 2, backgroundColor: '#3b82f6', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '12px', cursor: (!transferData.fromAccountId || !transferData.toAccountId || !transferData.amount) ? 'not-allowed' : 'pointer', fontWeight: 'bold', opacity: (!transferData.fromAccountId || !transferData.toAccountId || !transferData.amount) ? 0.5 : 1 }}>Execute Transfer</button>
              </div>
            </div>
          </div>
        )}

        {accountToDelete && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div className="modal-content" style={{ backgroundColor: 'var(--bg-main)', width: '100%', maxWidth: '350px', borderRadius: '24px', padding: '28px', border: '1px solid var(--border-medium)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '12px', backgroundColor: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0 }}>🗑️</div>
                <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '18px', fontWeight: 'bold' }}>Delete Account</h3>
              </div>
              {!deleteHasConflict ? (
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6 }}>
                  Are you sure you want to delete <strong style={{ color: 'var(--text-primary)' }}>{accountToDelete.name}</strong>? This will remove it from your list. This action cannot be undone.
                </p>
              ) : (
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6 }}>
                  <strong style={{ color: '#ef4444' }}>{accountToDelete.name}</strong> has existing transactions. Delete the account and <strong style={{ color: 'var(--text-primary)' }}>all its transaction history</strong>?
                </p>
              )}
              <div style={{ display: 'flex', gap: '12px', marginTop: '4px' }}>
                <button onClick={() => { setAccountToDelete(null); setDeleteHasConflict(false); }} style={{ flex: 1, background: 'none', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>Cancel</button>
                <button onClick={() => deleteAccount(accountToDelete.id, deleteHasConflict)} style={{ flex: 2, backgroundColor: '#ef4444', color: 'white', border: 'none', borderRadius: '12px', padding: '12px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>
                  {deleteHasConflict ? 'Delete Everything' : 'Delete Account'}
                </button>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

export default function FinancePageWrapper() {
  return (
    <Suspense fallback={
      <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--bg-main)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <h1 style={{ color: '#22c55e', fontSize: '48px', fontWeight: 'bold', letterSpacing: '-2px', margin: '0 0 30px 0', animation: 'pulseGlow 2s ease-in-out infinite' }}>LIFE OS</h1>
        <div style={{ width: '40px', height: '40px', border: '3px solid rgba(34, 197, 94, 0.1)', borderTopColor: '#22c55e', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    }>
      <FinanceContent />
    </Suspense>
  );
}