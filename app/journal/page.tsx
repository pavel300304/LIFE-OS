"use client";
import Sidebar from "../components/Sidebar";
import { useRouter } from "next/navigation";

import { useState, useEffect, Suspense } from "react";
import { supabase } from "../../lib/supabase";

function JournalContent() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const [journals, setJournals] = useState<any[]>([]);
  const [visibleCount, setVisibleCount] = useState(5);
  const [generatingId, setGeneratingId] = useState<string | null>(null);

  useEffect(() => {
    fetchJournals();
  }, []);

  const fetchJournals = async () => {
    setIsLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      if (!user) { window.location.href = '/login'; return; }
      return;
    }

    // שליפת היומנים מ-3 הטבלאות
    const [
      { data: dailyData },
      { data: weeklyData },
      { data: monthlyData }
    ] = await Promise.all([
      supabase.from('daily_journal').select('*').eq('user_id', user.id).neq('text', ''),
      supabase.from('weekly_journal').select('*').eq('user_id', user.id).neq('text', ''),
      supabase.from('monthly_journal').select('*').eq('user_id', user.id).neq('text', '')
    ]);

    // נרמול הנתונים למבנה אחיד
    const unifiedJournals: any[] = [];

    (dailyData || []).forEach(j => unifiedJournals.push({
      ...j, type: 'Daily', displayDate: j.date, realDate: new Date(j.date), dbTable: 'daily_journal', dbDateKey: 'date'
    }));

    (weeklyData || []).forEach(j => unifiedJournals.push({
      ...j, type: 'Weekly', displayDate: j.week_start_date, realDate: new Date(j.week_start_date), dbTable: 'weekly_journal', dbDateKey: 'week_start_date'
    }));

    (monthlyData || []).forEach(j => unifiedJournals.push({
      ...j, type: 'Monthly', displayDate: j.month_start_date, realDate: new Date(j.month_start_date), dbTable: 'monthly_journal', dbDateKey: 'month_start_date'
    }));

    // מיון מהחדש לישן
    unifiedJournals.sort((a, b) => b.realDate.getTime() - a.realDate.getTime());
    setJournals(unifiedJournals);
    setIsLoading(false);
  };

  const getInsight = async (journal: any) => {
    setGeneratingId(journal.id);
    try {
      // 1. קודם כל, שולפים את הפרופיל וההגדרות מהמסד
      const { data: { user } } = await supabase.auth.getUser();
      let profileData = {};
      if (user) {
        const { data } = await supabase.from('user_profiles').select('*').eq('id', user.id).single();
        if (data) profileData = data;
      }

      // 2. חילוץ עד 5 יומנים קודמים (ישנים יותר מהיומן הנוכחי) לצורך השוואה
      const history = journals
        .filter(j => j.realDate.getTime() < journal.realDate.getTime())
        .slice(0, 5)
        .map(j => j.text);

      // 3. שולחים את הטקסט, ההיסטוריה, והפרופיל ל-API החכם שלנו
      const response = await fetch('/api/journal-insight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          text: journal.text, 
          type: journal.type, 
          history,
          profile: profileData // הזרקת הדמות, השפה והיעדים!
        }) 
      });
      
      if (!response.ok) throw new Error('API failed');
      const data = await response.json();
      
      if (data.error) throw new Error(data.error);
      const insight = data.insight;

      const { error: dbError } = await supabase
        .from(journal.dbTable)
        .update({ ai_feedback: insight })
        .eq('id', journal.id);

      if (dbError) throw dbError;

      setJournals(prev => prev.map(j => j.id === journal.id ? { ...j, ai_feedback: insight } : j));

    } catch (error) {
      console.error(error);
      setJournals(prev => prev.map(j => j.id === journal.id ? { ...j, ai_feedback: "**שגיאת מערכת!** 🚨\n\nהייתה בעיה בתקשורת עם ה-AI. אנא נסה שוב." } : j));
    } finally {
      setGeneratingId(null);
    }
  };
  const loadMore = () => setVisibleCount(prev => prev + 5);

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
          borderRight: isHeading ? 'none' : '2px solid rgba(168, 85, 247, 0.4)',
          color: isHeading ? '#d8b4fe' : 'var(--text-secondary)',
          fontSize: isHeading ? '16px' : '14px',
          lineHeight: '1.8'
        }}>
          {parts.map((part, index) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={index} style={{ fontWeight: '900', letterSpacing: '0.5px', color: '#d8b4fe' }}>{part.slice(2, -2)}</strong>;
            }
            return <span key={index}>{part}</span>;
          })}
        </div>
      );
    });
  };

  const getTypeColor = (type: string) => {
    if (type === 'Daily') return { bg: 'rgba(34, 197, 94, 0.1)', text: '#22c55e', border: 'rgba(34, 197, 94, 0.3)' };
    if (type === 'Weekly') return { bg: 'rgba(59, 130, 246, 0.1)', text: '#3b82f6', border: 'rgba(59, 130, 246, 0.3)' };
    return { bg: 'rgba(236, 72, 153, 0.1)', text: '#ec4899', border: 'rgba(236, 72, 153, 0.3)' };
  };

  if (isLoading) return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--bg-main)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <style>{`@keyframes pulseGlow { 0%, 100% { opacity: 1; text-shadow: 0 0 20px rgba(168, 85, 247, 0.4); transform: scale(1); } 50% { opacity: 0.7; text-shadow: 0 0 10px rgba(168, 85, 247, 0.1); transform: scale(0.98); } } @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      <h1 style={{ color: '#a855f7', fontSize: '48px', fontWeight: 'bold', letterSpacing: '-2px', margin: '0 0 30px 0', animation: 'pulseGlow 2s ease-in-out infinite' }}>LIFE OS</h1>
      <div style={{ width: '40px', height: '40px', border: '3px solid rgba(168, 85, 247, 0.1)', borderTopColor: '#a855f7', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
    </div>
  );

  return (
    <div style={{ display: 'flex', backgroundColor: 'var(--bg-main)', minHeight: '100vh', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>
      
      {/* SIDEBAR - Hover to Expand */}
      <Sidebar />

      <main className="main-content" style={{ marginLeft: isSidebarOpen ? '260px' : '80px', transition: 'margin-left 0.3s ease', flex: 1, padding: '40px 60px', backgroundImage: 'radial-gradient(circle at top right, #3b076422, #0f0f13)', minHeight: '100vh', overflowY: 'auto' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '40px' }}>
          <div>
            <h2 style={{ fontSize: '32px', margin: '0 0 8px 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '16px' }}>Mind & Reflection</h2>
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>Review your past entries and get deep AI psychological insights.</p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '900px', margin: '0 auto' }}>
          
          {journals.length === 0 ? (
             <div style={{ textAlign: 'center', padding: '60px', backgroundColor: 'var(--bg-card)', borderRadius: '24px', border: '1px dashed rgba(255,255,255,0.1)', color: 'var(--text-muted)' }}>
               <span style={{ fontSize: '40px', display: 'block', marginBottom: '16px' }}>🖊️</span>
               No journal entries found. Go to the Dashboard and write your first reflection!
             </div>
          ) : (
            journals.slice(0, visibleCount).map((journal) => {
              const theme = getTypeColor(journal.type);
              
              return (
                <div key={journal.id} style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)', position: 'relative' }}>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                     <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                       <span style={{ backgroundColor: theme.bg, color: theme.text, border: `1px solid ${theme.border}`, padding: '4px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>
                         {journal.type}
                       </span>
                       <span style={{ color: 'var(--text-muted)', fontSize: '14px', fontWeight: 'bold' }}>
                         {new Date(journal.realDate).toLocaleDateString('en-GB')}
                       </span>
                     </div>
                  </div>

                  <div style={{ color: 'var(--text-primary)', fontSize: '16px', lineHeight: '1.8', whiteSpace: 'pre-wrap', marginBottom: '24px' }}>
                    {journal.text}
                  </div>

                  {/* אזור ה-AI */}
                  {journal.ai_feedback ? (
                    <div dir="rtl" style={{ backgroundColor: 'rgba(168, 85, 247, 0.05)', padding: '24px', borderRadius: '16px', border: '1px solid rgba(168, 85, 247, 0.2)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                        <span style={{ fontSize: '16px' }}>🧠</span>
                        <span style={{ color: '#a855f7', fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>AI Mentor Insight</span>
                      </div>
                      <div>
                        {formatMarkdownText(journal.ai_feedback)}
                      </div>
                    </div>
                  ) : (
                    <button 
                       onClick={() => getInsight(journal)}
                       disabled={generatingId === journal.id}
                       style={{ backgroundColor: 'rgba(168, 85, 247, 0.1)', color: '#a855f7', border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '12px', padding: '12px 24px', cursor: generatingId === journal.id ? 'wait' : 'pointer', fontWeight: 'bold', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '8px', opacity: generatingId === journal.id ? 0.5 : 1 }}
                       onMouseEnter={e => { if(generatingId !== journal.id) e.currentTarget.style.backgroundColor = 'rgba(168, 85, 247, 0.2)' }}
                       onMouseLeave={e => { if(generatingId !== journal.id) e.currentTarget.style.backgroundColor = 'rgba(168, 85, 247, 0.1)' }}
                    >
                      <span style={{ animation: generatingId === journal.id ? 'spin 1s linear infinite' : 'none', display: 'inline-block' }}>✨</span> 
                      {generatingId === journal.id ? 'Analyzing Mindset...' : 'Ask AI for Insight'}
                    </button>
                  )}

                </div>
              );
            })
          )}

          {/* כפתור Load More */}
          {journals.length > visibleCount && (
            <button 
              onClick={loadMore}
              style={{ backgroundColor: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border-medium)', borderRadius: '16px', padding: '16px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px', transition: 'all 0.2s', marginTop: '10px' }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.02)'; e.currentTarget.style.color = 'white'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)'; }}
            >
              Load Older Entries
            </button>
          )}

        </div>
      </main>
    </div>
  );
}

export default function JournalPageWrapper() {
  const router = useRouter();
  return (
    <Suspense fallback={
      <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--bg-main)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <style>{`@keyframes pulseGlow { 0%, 100% { opacity: 1; text-shadow: 0 0 20px rgba(168, 85, 247, 0.4); transform: scale(1); } 50% { opacity: 0.7; text-shadow: 0 0 10px rgba(168, 85, 247, 0.1); transform: scale(0.98); } } @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        <h1 style={{ color: '#a855f7', fontSize: '48px', fontWeight: 'bold', letterSpacing: '-2px', margin: '0 0 30px 0', animation: 'pulseGlow 2s ease-in-out infinite' }}>LIFE OS</h1>
        <div style={{ width: '40px', height: '40px', border: '3px solid rgba(168, 85, 247, 0.1)', borderTopColor: '#a855f7', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    }>
      <JournalContent />
    </Suspense>
  );
}