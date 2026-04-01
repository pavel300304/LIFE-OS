"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";

export default function SignupPage() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Step 1: Auth
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Step 2: Identity & Goals
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [weightGoal, setWeightGoal] = useState("maintain");

  // Step 3: Context & AI
  const [bio, setBio] = useState("");
  const [aiLanguage, setAiLanguage] = useState("English");
  const [aiPersona, setAiPersona] = useState("The Drill Sergeant");

  const personas = [
    { id: "The Drill Sergeant", icon: "🎖️", name: "The Drill Sergeant", desc: "Aggressive, tough-love, direct.", quote: "\"Drop the excuses and execute the plan. Now!\"" },
    { id: "The Empathetic Guide", icon: "🌱", name: "The Empathetic Guide", desc: "Supportive, understanding.", quote: "\"I understand it's been a tough day. Let's focus on one small step.\"" },
    { id: "The Stoic", icon: "🏛️", name: "The Stoic", desc: "Calm, philosophical.", quote: "\"Focus only on your own actions; the outcome is not up to you.\"" },
    { id: "The Data Scientist", icon: "📊", name: "The Data Scientist", desc: "Purely logical, analytical.", quote: "\"According to the trend line, we need to adjust by 5%.\"" },
    { id: "The Zen Master", icon: "🧘‍♂️", name: "The Zen Master", desc: "Mindful, peaceful, balanced.", quote: "\"Breathe in, breathe out. Progress comes from balance.\"" },
    { id: "The Hype Man", icon: "🚀", name: "The Hype Man", desc: "High energy, enthusiastic!", quote: "\"Let's gooo! You crushed that, keep that energy up!\"" },
    { id: "The Chess Master", icon: "♟️", name: "The Chess Master", desc: "Strategic, forward-thinking.", quote: "\"If we skip this habit today, we sacrifice our position for tomorrow.\"" },
    { id: "The Minimalist", icon: "✂️", name: "The Minimalist", desc: "Focuses on essential only.", quote: "\"Cut out the noise. Just do what is absolutely essential.\"" },
    { id: "The Wise Mentor", icon: "🦉", name: "The Wise Mentor", desc: "Friendly, experienced.", quote: "\"I've seen this before. Stay patient and trust the process.\"" }
  ];

  const languages = ["English", "Hebrew (עברית)", "Spanish", "Russian", "French"];

  const handleNext = () => {
    setErrorMsg("");
    if (step === 1) {
      if (!email || !password || !confirmPassword) return setErrorMsg("Please fill in all fields.");
      if (password !== confirmPassword) return setErrorMsg("Passwords do not match.");
      if (password.length < 6) return setErrorMsg("Password must be at least 6 characters.");
    }
    if (step === 2) {
      if (!name || !age || !weight) return setErrorMsg("Please fill in all identity fields.");
    }
    setStep(step + 1);
  };

  const submitRegistration = async () => {
    setErrorMsg("");
    if (!bio) return setErrorMsg("Please tell us a bit about yourself.");
    
    setLoading(true);

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) {
      setErrorMsg(authError.message);
      setLoading(false);
      return;
    }

    const user = authData.user;
    if (user) {
      if (user.identities && user.identities.length === 0) {
        setErrorMsg("This email is already registered! Please go to the login page.");
        setLoading(false);
        return;
      }

      const profileData = {
        id: user.id,
        name,
        age: Number(age) || null,
        weight: Number(weight) || null,
        weight_goal: weightGoal,
        bio,
        ai_language: aiLanguage,
        ai_persona: aiPersona,
        theme: "dark",
        updated_at: new Date().toISOString()
      };

      const { error: profileError } = await supabase.from('user_profiles').upsert(profileData, { onConflict: 'id' });

      if (profileError) {
        console.error("Profile creation error:", profileError);
      }

      await supabase.auth.signInWithPassword({ email, password });
      window.location.href = "/";
    } else {
      setErrorMsg("Failed to create user object.");
      setLoading(false);
    }
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: 'body { background-color: #0a0a0a; margin: 0; }' }} />
      <div style={{ backgroundColor: '#0a0a0a', minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', fontFamily: 'sans-serif' }}>
        <div style={{ backgroundColor: '#171717', width: '100%', maxWidth: '600px', padding: '40px', borderRadius: '24px', border: '1px solid #262626', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}>
        
        <div style={{ marginBottom: '32px', textAlign: 'center' }}>
          <h1 style={{ color: '#22c55e', fontSize: '28px', fontWeight: 'bold', margin: '0 0 10px 0', letterSpacing: '-1px' }}>LIFE OS INIT</h1>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
            {[1, 2, 3].map(s => (
              <div key={s} style={{ width: '40px', height: '6px', backgroundColor: s <= step ? '#22c55e' : '#404040', borderRadius: '4px', transition: 'all 0.3s' }} />
            ))}
          </div>
        </div>

        {errorMsg && (
          <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '12px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.3)', marginBottom: '20px', textAlign: 'center', fontSize: '14px' }}>
            {errorMsg}
          </div>
        )}

        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', animation: 'fadeIn 0.5s' }}>
            <h2 style={{ color: 'white', fontSize: '20px', margin: '0 0 10px 0' }}>Step 1: Security Core</h2>
            <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
            <input type="password" placeholder="Password (Min 6)" value={password} onChange={(e) => setPassword(e.target.value)} style={inputStyle} />
            <input type="password" placeholder="Repeat Password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} style={inputStyle} />
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', animation: 'fadeIn 0.5s' }}>
            <h2 style={{ color: 'white', fontSize: '20px', margin: '0 0 10px 0' }}>Step 2: Physical Metrics</h2>
            <div style={{ display: 'flex', gap: '16px' }}>
              <input type="text" placeholder="Preferred Name" value={name} onChange={(e) => setName(e.target.value)} style={{...inputStyle, flex: 1}} />
              <input type="number" placeholder="Age" value={age} onChange={(e) => setAge(e.target.value)} style={{...inputStyle, width: '100px'}} />
            </div>
            <input type="number" placeholder="Current Weight (kg)" value={weight} onChange={(e) => setWeight(e.target.value)} style={inputStyle} />
            <div>
              <label style={{ color: '#a3a3a3', fontSize: '13px', display: 'block', marginBottom: '8px' }}>Weight Goal Indicator</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={() => setWeightGoal('lose')} style={weightGoal === 'lose' ? activeBtn : inactiveBtn}>🔥 Lose Weight</button>
                <button onClick={() => setWeightGoal('maintain')} style={weightGoal === 'maintain' ? activeBtn : inactiveBtn}>⚖️ Maintain</button>
                <button onClick={() => setWeightGoal('gain')} style={weightGoal === 'gain' ? activeBtn : inactiveBtn}>💪 Gain Muscle</button>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeIn 0.5s' }}>
            <h2 style={{ color: 'white', fontSize: '20px', margin: 0 }}>Step 3: Neural Context</h2>
            <div>
              <label style={{ color: '#a3a3a3', fontSize: '13px', display: 'block', marginBottom: '8px' }}>Life Context (What do you do? Hobbies? Struggles?)</label>
              <textarea placeholder="e.g. I am a software engineer pulling night shifts, I love boxing..." value={bio} onChange={(e) => setBio(e.target.value)} style={{...inputStyle, minHeight: '100px', resize: 'vertical'}} />
            </div>
            <div>
              <label style={{ color: '#a3a3a3', fontSize: '13px', display: 'block', marginBottom: '8px' }}>AI System Language</label>
              <select value={aiLanguage} onChange={(e) => setAiLanguage(e.target.value)} style={inputStyle}>
                {languages.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label style={{ color: '#a3a3a3', fontSize: '13px', display: 'block', marginBottom: '8px' }}>Select AI Persona</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '250px', overflowY: 'auto', paddingRight: '5px' }}>
                {personas.map(p => (
                  <div key={p.id} onClick={() => setAiPersona(p.id)} style={{ padding: '16px', borderRadius: '12px', cursor: 'pointer', transition: 'all 0.2s', backgroundColor: aiPersona === p.id ? 'rgba(34, 197, 94, 0.1)' : '#262626', border: aiPersona === p.id ? '2px solid #22c55e' : '1px solid #404040' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                      <span style={{ fontSize: '20px' }}>{p.icon}</span>
                      <strong style={{ color: 'white' }}>{p.name}</strong>
                    </div>
                    <div style={{ fontSize: '13px', color: '#a3a3a3', marginBottom: '6px' }}>{p.desc}</div>
                    <div style={{ fontSize: '13px', color: '#22c55e', fontStyle: 'italic', backgroundColor: 'rgba(0,0,0,0.3)', padding: '6px 10px', borderRadius: '6px' }}>{p.quote}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '30px' }}>
          {step > 1 ? (
            <button onClick={() => setStep(step - 1)} style={{ backgroundColor: 'transparent', color: '#a3a3a3', border: '1px solid #404040', padding: '12px 24px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>BACK</button>
          ) : (
            <button onClick={() => window.location.href='/login'} style={{ backgroundColor: 'transparent', color: '#a3a3a3', border: 'none', padding: '12px 0', cursor: 'pointer', fontSize: '14px' }}>Already registered? Login</button>
          )}

          {step < 3 ? (
            <button onClick={handleNext} style={{ backgroundColor: '#22c55e', color: '#0a0a0a', border: 'none', padding: '12px 32px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>NEXT →</button>
          ) : (
            <button onClick={submitRegistration} disabled={loading} style={{ backgroundColor: '#22c55e', color: '#0a0a0a', border: 'none', padding: '12px 32px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', opacity: loading ? 0.7 : 1 }}>
              {loading ? "INITIALIZING..." : "FINISH & ENTER"}
            </button>
          )}
        </div>
      </div>
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #404040; border-radius: 10px; }
        ::-webkit-scrollbar-thumb:hover { background: #525252; }
      `}</style>
      </div>
    </>
  );
}

const inputStyle = {
  width: '100%',
  backgroundColor: '#262626',
  border: '1px solid #404040',
  borderRadius: '12px',
  padding: '16px',
  color: 'white',
  outline: 'none',
  boxSizing: 'border-box' as 'border-box'
};

const activeBtn = {
  flex: 1,
  padding: '12px',
  borderRadius: '8px',
  border: '1px solid rgba(34, 197, 94, 0.5)',
  backgroundColor: 'rgba(34, 197, 94, 0.15)',
  color: '#4ade80',
  fontWeight: 'bold',
  cursor: 'pointer',
  transition: 'all 0.2s'
};

const inactiveBtn = {
  flex: 1,
  padding: '12px',
  borderRadius: '8px',
  border: '1px solid #404040',
  backgroundColor: 'transparent',
  color: '#a3a3a3',
  fontWeight: 'bold',
  cursor: 'pointer',
  transition: 'all 0.2s'
};
