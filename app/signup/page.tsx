"use client";

import { useState, useMemo } from "react";
import { supabase } from "../../lib/supabase";

export default function SignupPage() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Step 1: Auth
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Step 2: Identity & Physical Metrics
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [gender, setGender] = useState("male");

  // Step 3: Lifestyle & Goals
  const [activityLevel, setActivityLevel] = useState(1);
  const [weightGoal, setWeightGoal] = useState("maintain");
  const [kgPerMonth, setKgPerMonth] = useState("2");

  // Step 4: Context & AI
  const [bigGoals, setBigGoals] = useState("");
  const [bio, setBio] = useState("");
  const [aiLanguage, setAiLanguage] = useState("English");
  const [aiPersona, setAiPersona] = useState("The Drill Sergeant");

  const activityOptions = [
    { level: 1, label: "1 - Mostly Sitting (Office job, no exercise)" },
    { level: 2, label: "2 - Lightly Active (Walks, 1-3 workouts/week)" },
    { level: 3, label: "3 - Moderately Active (3-5 workouts/week)" },
    { level: 4, label: "4 - Very Active (Hard exercise 6-7 days/week)" },
    { level: 5, label: "5 - Super Active (Physical job + training)" }
  ];

  const personas = [
    { id: "The Drill Sergeant", icon: "🎖️", name: "The Drill Sergeant", desc: "Aggressive, tough-love, direct." },
    { id: "The Empathetic Guide", icon: "🌱", name: "The Empathetic Guide", desc: "Supportive, understanding." },
    { id: "The Stoic", icon: "🏛️", name: "The Stoic", desc: "Calm, philosophical." },
    { id: "The Data Scientist", icon: "📊", name: "The Data Scientist", desc: "Purely logical, analytical." },
    { id: "The Hype Man", icon: "🚀", name: "The Hype Man", desc: "High energy, enthusiastic!" }
  ];

  const languages = ["English", "Hebrew (עברית)", "Spanish", "Russian", "French"];

  // 🧮 Auto-Calculate Macros based on Mifflin-St Jeor Equation
  const calculatedMacros = useMemo(() => {
    const w = parseFloat(weight);
    const h = parseFloat(height);
    const a = parseFloat(age);
    if (!w || !h || !a) return null;

    // Base Metabolic Rate (BMR)
    let bmr = (10 * w) + (6.25 * h) - (5 * a);
    bmr += gender === 'male' ? 5 : -161;

    // Total Daily Energy Expenditure (TDEE)
    const multipliers: Record<number, number> = { 1: 1.2, 2: 1.375, 3: 1.55, 4: 1.725, 5: 1.9 };
    let tdee = bmr * multipliers[activityLevel];
    let dailyCalories = tdee;

    // Adjust for goals (1kg of fat = ~7700 calories)
    const kg = parseFloat(kgPerMonth) || 0;
    const dailyCalorieDiff = (kg * 7700) / 30;

    if (weightGoal === 'lose') dailyCalories -= dailyCalorieDiff;
    if (weightGoal === 'gain') dailyCalories += dailyCalorieDiff;

    // Floor calories to a minimum of 1200 for safety
    if (dailyCalories < 1200) dailyCalories = 1200;

    // Macros Breakdown
    const protein = w * 2.2; // 2.2g per kg of bodyweight
    const fat = (dailyCalories * 0.25) / 9; // 25% of daily calories from fat
    const carbs = (dailyCalories - (protein * 4) - (fat * 9)) / 4; // Rest is carbs

    return {
      calories: Math.round(dailyCalories),
      protein: Math.round(protein),
      carbs: Math.round(carbs),
      fat: Math.round(fat)
    };
  }, [weight, height, age, gender, activityLevel, weightGoal, kgPerMonth]);

  const handleNext = () => {
    setErrorMsg("");
    if (step === 1) {
      if (!email || !password || !confirmPassword) return setErrorMsg("Please fill in all fields.");
      if (password !== confirmPassword) return setErrorMsg("Passwords do not match.");
      if (password.length < 6) return setErrorMsg("Password must be at least 6 characters.");
    }
    if (step === 2) {
      if (!name || !age || !weight || !height) return setErrorMsg("Please fill in all physical metrics.");
    }
    setStep(step + 1);
  };

  const submitRegistration = async () => {
    setErrorMsg("");
    if (!bigGoals || !bio) return setErrorMsg("Please share your goals and a bit about yourself.");
    
    setLoading(true);

    // 1. Create the user in Auth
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

      // 2. IMPORTANT: Manually sign in right away so RLS allows us to insert the profile
      await supabase.auth.signInWithPassword({ email, password });

      // 3. Prepare full profile payload including calculated macros and big goals
      const profileData = {
        id: user.id,
        name,
        age: Number(age) || null,
        weight: Number(weight) || null,
        weight_goal: weightGoal,
        target_calories: calculatedMacros?.calories || 2000,
        target_protein: calculatedMacros?.protein || 150,
        target_carbs: calculatedMacros?.carbs || 200,
        big_goals: bigGoals,
        bio,
        ai_language: aiLanguage,
        ai_persona: aiPersona,
        updated_at: new Date().toISOString()
      };

      // 4. Save to user_profiles database
      const { error: profileError } = await supabase.from('user_profiles').upsert(profileData, { onConflict: 'id' });

      if (profileError) {
        console.error("Profile creation error:", profileError);
        setErrorMsg("Account created, but failed to save profile details.");
        setLoading(false);
        return;
      }

      // 5. שמירת יעדי התזונה לטבלת NUTRITION כדי שהם יופיעו שם מיד לאחר ההרשמה
      const nutritionGoalData = {
        user_id: user.id,
        date_key: 'permanent', // חייב להיות permanent כדי שהתזונה תזהה את זה כיעד קבוע
        calories: calculatedMacros?.calories || 2000,
        protein: calculatedMacros?.protein || 150,
        carbs: calculatedMacros?.carbs || 200,
        fat: calculatedMacros?.fat || 70,
        created_at: new Date().toISOString()
      };

      const { error: nutritionError } = await supabase.from('user_nutrition_goals').upsert(nutritionGoalData);

      if (nutritionError) {
         console.error("Nutrition goal creation error:", nutritionError);
         // לא עוצרים פה את ההרשמה כי הפרופיל כבר נוצר, אבל חשוב לדעת אם הייתה שגיאה
      }

      // 6. Success! Go to dashboard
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
            {[1, 2, 3, 4].map(s => (
              <div key={s} style={{ width: '40px', height: '6px', backgroundColor: s <= step ? '#22c55e' : '#404040', borderRadius: '4px', transition: 'all 0.3s' }} />
            ))}
          </div>
        </div>

        {errorMsg && (
          <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '12px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.3)', marginBottom: '20px', textAlign: 'center', fontSize: '14px' }}>
            {errorMsg}
          </div>
        )}

        {/* STEP 1: AUTH */}
        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', animation: 'fadeIn 0.5s' }}>
            <h2 style={{ color: 'white', fontSize: '20px', margin: '0 0 10px 0' }}>Step 1: Security Core</h2>
            <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
            <input type="password" placeholder="Password (Min 6)" value={password} onChange={(e) => setPassword(e.target.value)} style={inputStyle} />
            <input type="password" placeholder="Repeat Password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} style={inputStyle} />
          </div>
        )}

        {/* STEP 2: PHYSICAL METRICS */}
        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', animation: 'fadeIn 0.5s' }}>
            <h2 style={{ color: 'white', fontSize: '20px', margin: '0 0 10px 0' }}>Step 2: Physical Metrics</h2>
            
            <input type="text" placeholder="Preferred Name" value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} />
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={labelStyle}>Age</label>
                <input type="number" placeholder="Years" value={age} onChange={(e) => setAge(e.target.value)} style={inputStyle} />
              </div>
              <div>
                 <label style={labelStyle}>Biological Gender</label>
                 <select value={gender} onChange={(e) => setGender(e.target.value)} style={inputStyle}>
                   <option value="male">Male</option>
                   <option value="female">Female</option>
                 </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={labelStyle}>Height (cm)</label>
                <input type="number" placeholder="cm" value={height} onChange={(e) => setHeight(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Weight (kg)</label>
                <input type="number" placeholder="kg" value={weight} onChange={(e) => setWeight(e.target.value)} style={inputStyle} />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: LIFESTYLE & GOALS */}
        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeIn 0.5s' }}>
            <h2 style={{ color: 'white', fontSize: '20px', margin: 0 }}>Step 3: Lifestyle & Goals</h2>
            
            <div>
              <label style={labelStyle}>Daily Activity Level</label>
              <select value={activityLevel} onChange={(e) => setActivityLevel(Number(e.target.value))} style={inputStyle}>
                {activityOptions.map(opt => <option key={opt.level} value={opt.level}>{opt.label}</option>)}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Primary Goal</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={() => setWeightGoal('lose')} style={weightGoal === 'lose' ? activeBtn : inactiveBtn}>🔥 Lose Weight</button>
                <button onClick={() => setWeightGoal('maintain')} style={weightGoal === 'maintain' ? activeBtn : inactiveBtn}>⚖️ Maintain</button>
                <button onClick={() => setWeightGoal('gain')} style={weightGoal === 'gain' ? activeBtn : inactiveBtn}>💪 Gain Muscle</button>
              </div>
            </div>

            {weightGoal !== 'maintain' && (
              <div style={{ animation: 'fadeIn 0.3s' }}>
                <label style={labelStyle}>Target weight change per month (kg)</label>
                <input type="number" step="0.5" placeholder="e.g. 2" value={kgPerMonth} onChange={(e) => setKgPerMonth(e.target.value)} style={inputStyle} />
              </div>
            )}

            {/* LIVE MACRO CALCULATOR DISPLAY */}
            {calculatedMacros && (
               <div style={{ backgroundColor: 'rgba(34, 197, 94, 0.05)', border: '1px solid rgba(34, 197, 94, 0.3)', borderRadius: '12px', padding: '16px', marginTop: '10px' }}>
                 <h3 style={{ color: '#22c55e', margin: '0 0 12px 0', fontSize: '15px' }}>⚡ Auto-Calculated Daily Targets</h3>
                 <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', textAlign: 'center' }}>
                   <div><div style={{ color: 'white', fontWeight: 'bold', fontSize: '18px' }}>{calculatedMacros.calories}</div><div style={{ color: '#a3a3a3', fontSize: '11px' }}>KCAL</div></div>
                   <div><div style={{ color: '#ef4444', fontWeight: 'bold', fontSize: '18px' }}>{calculatedMacros.protein}g</div><div style={{ color: '#a3a3a3', fontSize: '11px' }}>PRO</div></div>
                   <div><div style={{ color: '#3b82f6', fontWeight: 'bold', fontSize: '18px' }}>{calculatedMacros.carbs}g</div><div style={{ color: '#a3a3a3', fontSize: '11px' }}>CARBS</div></div>
                   <div><div style={{ color: '#eab308', fontWeight: 'bold', fontSize: '18px' }}>{calculatedMacros.fat}g</div><div style={{ color: '#a3a3a3', fontSize: '11px' }}>FAT</div></div>
                 </div>
               </div>
            )}
          </div>
        )}

        {/* STEP 4: AI CONTEXT */}
        {step === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeIn 0.5s' }}>
            <h2 style={{ color: 'white', fontSize: '20px', margin: 0 }}>Step 4: Neural Context</h2>
            
            <div>
              <label style={labelStyle}>The Big Picture Goals</label>
              <textarea placeholder="e.g. Reach 15% body fat, start a business, learn to code..." value={bigGoals} onChange={(e) => setBigGoals(e.target.value)} style={{...inputStyle, minHeight: '80px', resize: 'vertical'}} />
            </div>

            <div>
              <label style={labelStyle}>Life Context (What do you do? Hobbies? Struggles?)</label>
              <textarea placeholder="e.g. I am a software engineer pulling night shifts, I love boxing..." value={bio} onChange={(e) => setBio(e.target.value)} style={{...inputStyle, minHeight: '100px', resize: 'vertical'}} />
            </div>
            
            <div>
              <label style={labelStyle}>AI System Language</label>
              <select value={aiLanguage} onChange={(e) => setAiLanguage(e.target.value)} style={inputStyle}>
                {languages.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            
            <div>
              <label style={labelStyle}>Select AI Persona</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '180px', overflowY: 'auto', paddingRight: '5px' }}>
                {personas.map(p => (
                  <div key={p.id} onClick={() => setAiPersona(p.id)} style={{ padding: '12px', borderRadius: '12px', cursor: 'pointer', transition: 'all 0.2s', backgroundColor: aiPersona === p.id ? 'rgba(34, 197, 94, 0.1)' : '#262626', border: aiPersona === p.id ? '2px solid #22c55e' : '1px solid #404040', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '24px' }}>{p.icon}</span>
                    <div>
                      <strong style={{ color: 'white', display: 'block', fontSize: '14px' }}>{p.name}</strong>
                      <span style={{ fontSize: '12px', color: '#a3a3a3' }}>{p.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* NAVIGATION BUTTONS */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '30px' }}>
          {step > 1 ? (
            <button onClick={() => setStep(step - 1)} style={{ backgroundColor: 'transparent', color: '#a3a3a3', border: '1px solid #404040', padding: '12px 24px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>BACK</button>
          ) : (
            <button onClick={() => window.location.href='/login'} style={{ backgroundColor: 'transparent', color: '#a3a3a3', border: 'none', padding: '12px 0', cursor: 'pointer', fontSize: '14px' }}>Already registered? Login</button>
          )}

          {step < 4 ? (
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

const inputStyle = { width: '100%', backgroundColor: '#262626', border: '1px solid #404040', borderRadius: '12px', padding: '14px', color: 'white', outline: 'none', boxSizing: 'border-box' as 'border-box', fontSize: '15px' };
const labelStyle = { color: '#a3a3a3', fontSize: '13px', display: 'block', marginBottom: '8px', fontWeight: 'bold' };
const activeBtn = { flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid rgba(34, 197, 94, 0.5)', backgroundColor: 'rgba(34, 197, 94, 0.15)', color: '#4ade80', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s', fontSize: '14px' };
const inactiveBtn = { flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid #404040', backgroundColor: 'transparent', color: '#a3a3a3', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s', fontSize: '14px' };