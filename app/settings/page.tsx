"use client";
import Sidebar from "../components/Sidebar";
import { useRouter } from "next/navigation";

import { useState, useEffect, Suspense } from "react";
import { supabase } from "../../lib/supabase";

function SettingsContent() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState("✅ Saved");
  const [isReadyForAutoSave, setIsReadyForAutoSave] = useState(false);

  const [settings, setSettings] = useState({
    ai_language: "English",
    ai_persona: "The Drill Sergeant",
    theme: "dark"
  });

  const personas = [
    { 
      id: "The Drill Sergeant", 
      icon: "🎖️", 
      name: "The Drill Sergeant", 
      desc: "Aggressive, tough-love, direct. No excuses allowed.",
      example: '"Stop whining and execute! You said you wanted results, so put in the work!"'
    },
    { 
      id: "The Empathetic Guide", 
      icon: "🌱", 
      name: "The Empathetic Guide", 
      desc: "Supportive, understanding, focuses on mental well-being.",
      example: '"I see you had a tough day. Be kind to yourself, tomorrow is a fresh start."'
    },
    { 
      id: "The Stoic", 
      icon: "🏛️", 
      name: "The Stoic", 
      desc: "Calm, philosophical, focuses on what you can control.",
      example: '"Do not be disturbed by external events. Focus your energy on your daily actions."'
    },
    { 
      id: "The Data Scientist", 
      icon: "📊", 
      name: "The Data Scientist", 
      desc: "Purely logical, analytical, metrics and numbers driven.",
      example: '"Based on your 7-day rolling average, protein intake is sub-optimal by 12%."'
    },
    { 
      id: "The Zen Master", 
      icon: "🧘‍♂️", 
      name: "The Zen Master", 
      desc: "Mindful, peaceful, balanced. Focuses on inner harmony and slow progress.",
      example: '"Breathe. A single misstep does not ruin the path. Return to your center."'
    },
    { 
      id: "The Hype Man", 
      icon: "🚀", 
      name: "The Hype Man", 
      desc: "High energy, enthusiastic! Celebrates every win and keeps you pumped.",
      example: '"LET\'S GOOO! You absolutely crushed those goals today! Absolute legend!"'
    },
    { 
      id: "The Chess Master", 
      icon: "♟️", 
      name: "The Chess Master", 
      desc: "Strategic, forward-thinking, tactical. Plans 5 steps ahead.",
      example: '"Sacrificing today\'s comfort is the opening move for tomorrow\'s victory."'
    },
    { 
      id: "The Minimalist", 
      icon: "✂️", 
      name: "The Minimalist", 
      desc: "Focuses on eliminating noise and keeping only what is absolutely essential.",
      example: '"Cut the distractions. What is the one task that actually moves the needle today?"'
    },
    {
      id: "The Wise Mentor",
      icon: "🦉",
      name: "The Wise Mentor",
      desc: "Friendly, experienced, practical. Gives advice like an older sibling.",
      example: '"I\'ve been exactly where you are. Let\'s break this down into manageable steps."'
    },
    {
      id: "The Sarcastic Best Friend",
      icon: "😏",
      name: "The Sarcastic Best Friend",
      desc: "Witty, playfully roasts you, but is secretly your biggest fan.",
      example: '"Oh, another missed workout? Shocking. Guess we\'re going for that \'dad bod\' aesthetic now?"'
    },
    {
      id: "The Corporate Executive",
      icon: "💼",
      name: "The Corporate Executive",
      desc: "ROI-obsessed, treats life like a Fortune 500 company. Data, KPIs, results.",
      example: '"Your sleep ROI is down 15%. This is unacceptable. Restructure your evening operations immediately."'
    },
    {
      id: "The Spiritual Guru",
      icon: "🌸",
      name: "The Spiritual Guru",
      desc: "Mystical, cosmic, focuses on energy, flow, and universal harmony.",
      example: '"Your energy was blocked today. Release the negative vibrations and welcome the dawn with an open heart."'
    }
  ];

  const languages = ["English", "Hebrew (עברית)", "Spanish", "Russian", "French"];

  const fetchSettings = async () => {
    setIsLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase
        .from('user_profiles')
        .select('ai_language, ai_persona, theme')
        .eq('id', user.id)
        .single();
      
      if (data) {
        setSettings({
          ai_language: data.ai_language || "English",
          ai_persona: data.ai_persona || "The Drill Sergeant",
          theme: data.theme || "dark"
        });
      }
    }
    setIsLoading(false);
    setTimeout(() => setIsReadyForAutoSave(true), 500);
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const saveSettings = async (currentSettings: any) => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      // שימוש ב-UPSERT כדי לוודא ששורה נוצרת גם אם לא היינו קודם בפרופיל
      const { error } = await supabase
        .from('user_profiles')
        .upsert({
          id: user.id, 
          ai_language: currentSettings.ai_language,
          ai_persona: currentSettings.ai_persona,
          theme: currentSettings.theme,
          updated_at: new Date().toISOString()
        }, { onConflict: 'id' });

      if (error) {
        console.error("Error saving settings:", error);
        setSaveStatus("❌ Error saving");
      } else {
        setSaveStatus("✅ Saved");
      }
    }
  };

  // מנגנון השמירה האוטומטית
  useEffect(() => {
    if (!isReadyForAutoSave) return;
    
    setSaveStatus("🔄 Saving...");
    const timer = setTimeout(() => {
      saveSettings(settings);
    }, 800);

    return () => clearTimeout(timer);
  }, [settings, isReadyForAutoSave]);

  if (isLoading) return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--bg-main)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <style>{`@keyframes pulseGlow { 0%, 100% { opacity: 1; text-shadow: 0 0 20px rgba(148, 163, 184, 0.4); transform: scale(1); } 50% { opacity: 0.7; text-shadow: 0 0 10px rgba(148, 163, 184, 0.1); transform: scale(0.98); } } @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      <h1 style={{ color: 'var(--text-muted)', fontSize: '48px', fontWeight: 'bold', letterSpacing: '-2px', margin: '0 0 30px 0', animation: 'pulseGlow 2s ease-in-out infinite' }}>LIFE OS</h1>
      <div style={{ width: '40px', height: '40px', border: '3px solid rgba(148, 163, 184, 0.1)', borderTopColor: '#94a3b8', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
    </div>
  );

  return (
    <div style={{ display: 'flex', backgroundColor: 'var(--bg-main)', minHeight: '100vh', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>
      
      {/* SIDEBAR */}
      <Sidebar />

      <main className="main-content" style={{ marginLeft: isSidebarOpen ? '260px' : '80px', transition: 'margin-left 0.3s ease', flex: 1, padding: '40px 60px', backgroundImage: 'radial-gradient(circle at top right, #1e293b22, #0f0f13)', minHeight: '100vh', overflowY: 'auto' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '40px' }}>
          <div>
            <h2 style={{ fontSize: '32px', margin: '0 0 8px 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '16px' }}>System Preferences</h2>
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>Configure your AI's personality, language, and system aesthetics.</p>
          </div>
          <div style={{ color: saveStatus.includes('✅') ? '#22c55e' : (saveStatus.includes('❌') ? '#ef4444' : '#94a3b8'), fontSize: '14px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--bg-card-hover)', padding: '8px 16px', borderRadius: '12px', border: '1px solid var(--border-subtle)', transition: 'all 0.3s' }}>
            {saveStatus}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px', maxWidth: '900px' }}>
          
          {/* 1. AI Persona */}
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)' }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '10px' }}><span>🤖</span> AI Coach Persona</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px' }}>Choose how the AI should talk to you when analyzing your nutrition, finances, and journal entries.</p>
            
            <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
              {personas.map(persona => (
                <div 
                  key={persona.id}
                  onClick={() => setSettings({...settings, ai_persona: persona.id})}
                  style={{ 
                    padding: '20px', 
                    borderRadius: '16px', 
                    border: settings.ai_persona === persona.id ? '2px solid #94a3b8' : '1px solid rgba(255,255,255,0.1)', 
                    backgroundColor: settings.ai_persona === persona.id ? 'rgba(148, 163, 184, 0.1)' : 'rgba(0,0,0,0.2)', 
                    cursor: 'pointer', 
                    transition: 'all 0.2s',
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                >
                  <div style={{ fontSize: '32px', marginBottom: '12px' }}>{persona.icon}</div>
                  <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '8px' }}>{persona.name}</div>
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.5', marginBottom: '16px', flex: 1 }}>{persona.desc}</div>
                  
                  {/* הבועה של הציטוט לדוגמה */}
                  <div style={{ 
                    fontSize: '12px', 
                    color: settings.ai_persona === persona.id ? '#cbd5e1' : '#64748b', 
                    fontStyle: 'italic', 
                    backgroundColor: 'rgba(0,0,0,0.3)', 
                    padding: '10px', 
                    borderRadius: '8px',
                    borderLeft: settings.ai_persona === persona.id ? '3px solid #94a3b8' : '3px solid transparent'
                  }}>
                    {persona.example}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Language */}
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)' }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '10px' }}><span>🌍</span> AI Output Language</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '20px' }}>In which language should the AI write your summaries and feedback?</p>
            
            <select 
              value={settings.ai_language} 
              onChange={e => setSettings({...settings, ai_language: e.target.value})} 
              style={{ width: '100%', maxWidth: '300px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '14px', color: 'var(--text-primary)', outline: 'none', fontSize: '15px', cursor: 'pointer' }}
            >
              {languages.map(lang => (
                <option key={lang} value={lang}>{lang}</option>
              ))}
            </select>
          </div>

          {/* 3. Appearance */}
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)' }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '10px' }}><span>🎨</span> Appearance (Theme)</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px' }}>Choose your system visual style.</p>
            
            <div style={{ display: 'flex', gap: '16px' }}>
               <button 
                 onClick={() => setSettings({...settings, theme: 'dark'})}
                 style={{ flex: 1, maxWidth: '200px', padding: '16px', borderRadius: '16px', backgroundColor: 'var(--bg-main)', border: settings.theme === 'dark' ? '2px solid #94a3b8' : '1px solid rgba(255,255,255,0.1)', color: 'var(--text-primary)', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}
               >
                 <span style={{ fontSize: '24px' }}>🌙</span>
                 Dark Mode
               </button>

               <button 
                 onClick={() => setSettings({...settings, theme: 'light'})}
                 style={{ flex: 1, maxWidth: '200px', padding: '16px', borderRadius: '16px', backgroundColor: '#f8fafc', border: settings.theme === 'light' ? '2px solid #3b82f6' : '1px solid rgba(255,255,255,0.5)', color: 'var(--bg-main)', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}
               >
                 <span style={{ fontSize: '24px' }}>☀️</span>
                 Light Mode
               </button>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '16px', fontStyle: 'italic' }}>* Note: Full Light Mode UI integration across all dashboards is currently in development. Setting is saved globally.</p>
          </div>

        </div>
      </main>
    </div>
  );
}

export default function SettingsPageWrapper() {
  const router = useRouter();
  return (
    <Suspense fallback={
      <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--bg-main)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <style>{`@keyframes pulseGlow { 0%, 100% { opacity: 1; text-shadow: 0 0 20px rgba(148, 163, 184, 0.4); transform: scale(1); } 50% { opacity: 0.7; text-shadow: 0 0 10px rgba(148, 163, 184, 0.1); transform: scale(0.98); } } @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        <h1 style={{ color: 'var(--text-muted)', fontSize: '48px', fontWeight: 'bold', letterSpacing: '-2px', margin: '0 0 30px 0', animation: 'pulseGlow 2s ease-in-out infinite' }}>LIFE OS</h1>
        <div style={{ width: '40px', height: '40px', border: '3px solid rgba(148, 163, 184, 0.1)', borderTopColor: '#94a3b8', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    }>
      <SettingsContent />
    </Suspense>
  );
}