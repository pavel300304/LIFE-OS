"use client";
import Sidebar from "../components/Sidebar";
import { useRouter } from "next/navigation";

import { useState, useEffect, Suspense } from "react";
import { supabase } from "../../lib/supabase";

function ProfileContent() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState("✅ Saved");
  const [isReadyForAutoSave, setIsReadyForAutoSave] = useState(false);

  // State for the user's profile - now includes calculation variables
  const [profile, setProfile] = useState({
    name: "", age: "", weight: "", height: "", gender: "male",
    activity_level: 1, weight_goal: "maintain", kg_per_month: 2,
    target_calories: 2000, target_protein: 150, target_carbs: 200,
    big_goals: "", bio: ""
  });

  const [passwordState, setPasswordState] = useState({ newPassword: '', confirmPassword: '' });
  const [passwordMessage, setPasswordMessage] = useState({ text: '', type: '' });

  // Delete Profile States
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [confirmDeletePassword, setConfirmDeletePassword] = useState('');
  const [deleteMessage, setDeleteMessage] = useState({ text: '', type: '' });

  const activityOptions = [
    { level: 1, label: "1 - רוב היום יושב (ללא אימון)" },
    { level: 2, label: "2 - פעיל קל (1-3 אימונים)" },
    { level: 3, label: "3 - פעיל מתון (3-5 אימונים)" },
    { level: 4, label: "4 - פעיל מאוד (6-7 ימים בשבוע)" },
    { level: 5, label: "5 - סופר פעיל (עבודה פיזית + אימונים)" }
  ];

  const fetchProfile = async () => {
    setIsLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from('user_profiles').select('*').eq('id', user.id).single();
      if (data) {
        setProfile({
          name: data.name || "",
          age: data.age || "",
          weight: data.weight || "",
          height: data.height || "",
          gender: data.gender || "male",
          activity_level: data.activity_level || 1,
          weight_goal: data.weight_goal || "maintain",
          kg_per_month: data.kg_per_month || 2,
          target_calories: data.target_calories || 2000,
          target_protein: data.target_protein || 150,
          target_carbs: data.target_carbs || 200,
          big_goals: data.big_goals || "",
          bio: data.bio || ""
        });
      }
    }
    setIsLoading(false);
    setTimeout(() => setIsReadyForAutoSave(true), 500);
  };

  useEffect(() => { fetchProfile(); }, []);

  // 🧮 פונקציית החישוב מחדש לפרופיל
  const handleRecalculateMacros = () => {
    const w = Number(profile.weight);
    const h = Number(profile.height);
    const a = Number(profile.age);

    if (!w || !h || !a) {
      alert("אנא מלא גיל, גובה ומשקל כדי לחשב קלוריות!");
      return;
    }

    let bmr = (10 * w) + (6.25 * h) - (5 * a);
    bmr += profile.gender === 'male' ? 5 : -161;

    const multipliers: Record<number, number> = { 1: 1.2, 2: 1.375, 3: 1.55, 4: 1.725, 5: 1.9 };
    let dailyCalories = bmr * (multipliers[profile.activity_level] || 1.2);

    const kg = Number(profile.kg_per_month) || 0;
    const dailyCalorieDiff = (kg * 7700) / 30;

    if (profile.weight_goal === 'lose') dailyCalories -= dailyCalorieDiff;
    if (profile.weight_goal === 'gain') dailyCalories += dailyCalorieDiff;
    if (dailyCalories < 1200) dailyCalories = 1200;

    const protein = w * 2.2;
    const fat = (dailyCalories * 0.25) / 9;
    const carbs = (dailyCalories - (protein * 4) - (fat * 9)) / 4;

    setProfile({
      ...profile,
      target_calories: Math.round(dailyCalories),
      target_protein: Math.round(protein),
      target_carbs: Math.round(carbs)
    });
    setSaveStatus("🔄 Calculated! Saving...");
  };

  const handleUpdatePassword = async () => {
    if (!passwordState.newPassword || passwordState.newPassword.length < 6) {
      setPasswordMessage({ text: 'Password must be at least 6 characters', type: 'error' }); return;
    }
    if (passwordState.newPassword !== passwordState.confirmPassword) {
      setPasswordMessage({ text: 'Passwords do not match', type: 'error' }); return;
    }
    setPasswordMessage({ text: 'Updating...', type: 'info' });
    const { error } = await supabase.auth.updateUser({ password: passwordState.newPassword });
    if (error) setPasswordMessage({ text: error.message, type: 'error' });
    else {
       setPasswordMessage({ text: 'Password updated successfully!', type: 'success' });
       setPasswordState({ newPassword: '', confirmPassword: '' });
       setTimeout(() => setPasswordMessage({ text: '', type: '' }), 5000);
    }
  };

  const handleDeleteProfile = async () => {
    if (!deletePassword || !confirmDeletePassword) { setDeleteMessage({ text: 'Please fill fields', type: 'error' }); return; }
    if (deletePassword !== confirmDeletePassword) { setDeleteMessage({ text: 'Passwords mismatch', type: 'error' }); return; }
    setDeleteMessage({ text: 'Verifying credentials...', type: 'info' });
    const { data: { user } } = await supabase.auth.getUser(); if (!user || !user.email) return;
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: user.email, password: deletePassword });
    if (signInError) { setDeleteMessage({ text: 'Incorrect password', type: 'error' }); return; }
    setDeleteMessage({ text: 'Wiping all account data...', type: 'info' });
    const { error: rpcError } = await supabase.rpc('delete_user_completely');
    if (rpcError) { setDeleteMessage({ text: 'Error: ' + rpcError.message, type: 'error' }); return; }
    await supabase.auth.signOut(); window.location.href = '/login';
  };

  const saveProfile = async (currentProfile: any) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const profileData = {
        id: user.id,
        name: currentProfile.name,
        age: Number(currentProfile.age) || null,
        weight: Number(currentProfile.weight) || null,
        height: Number(currentProfile.height) || null,
        gender: currentProfile.gender,
        activity_level: Number(currentProfile.activity_level) || 1,
        weight_goal: currentProfile.weight_goal,
        kg_per_month: Number(currentProfile.kg_per_month) || 0,
        target_calories: Number(currentProfile.target_calories) || null,
        target_protein: Number(currentProfile.target_protein) || null,
        target_carbs: Number(currentProfile.target_carbs) || null,
        big_goals: currentProfile.big_goals,
        bio: currentProfile.bio,
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase.from('user_profiles').upsert(profileData, { onConflict: 'id' });
      if (error) setSaveStatus("❌ Error saving"); else setSaveStatus("✅ Saved");
    }
  };

  useEffect(() => {
    if (!isReadyForAutoSave) return;
    setSaveStatus("🔄 Saving...");
    const timer = setTimeout(() => { saveProfile(profile); }, 1000);
    return () => clearTimeout(timer);
  }, [profile, isReadyForAutoSave]);

  if (isLoading) return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--bg-main)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <style>{`@keyframes pulseGlow { 0%, 100% { opacity: 1; text-shadow: 0 0 20px rgba(245, 158, 11, 0.4); transform: scale(1); } 50% { opacity: 0.7; text-shadow: 0 0 10px rgba(245, 158, 11, 0.1); transform: scale(0.98); } } @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      <h1 style={{ color: '#f59e0b', fontSize: '48px', fontWeight: 'bold', letterSpacing: '-2px', margin: '0 0 30px 0', animation: 'pulseGlow 2s ease-in-out infinite' }}>LIFE OS</h1>
      <div style={{ width: '40px', height: '40px', border: '3px solid rgba(245, 158, 11, 0.1)', borderTopColor: '#f59e0b', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
    </div>
  );

  return (
    <div style={{ display: 'flex', backgroundColor: 'var(--bg-main)', minHeight: '100vh', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>
      <Sidebar />
      <main className="main-content" style={{ marginLeft: isSidebarOpen ? '260px' : '80px', transition: 'margin-left 0.3s ease', flex: 1, padding: '40px 60px', backgroundImage: 'radial-gradient(circle at top right, #78350f22, #0f0f13)', minHeight: '100vh', overflowY: 'auto' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '40px' }}>
          <div>
            <h2 style={{ fontSize: '32px', margin: '0 0 8px 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '16px' }}>Master Profile</h2>
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>Tell the AI who you are. This context shapes your personalized feedback.</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ color: saveStatus.includes('✅') ? '#22c55e' : (saveStatus.includes('❌') ? '#ef4444' : '#94a3b8'), fontSize: '14px', fontWeight: 'bold', backgroundColor: 'var(--bg-card-hover)', padding: '8px 16px', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>{saveStatus}</div>
            <button onClick={async () => { await supabase.auth.signOut(); window.location.href = '/login'; }} style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '8px 16px', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer' }}><span>🚪</span> Logout</button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px', maxWidth: '900px' }}>
          
          {/* 1. Identity */}
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)' }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '10px' }}><span>👤</span> Identity & Stats</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '20px' }}>
              <div style={{ gridColumn: 'span 2' }}><label style={labelStyle}>Nickname</label><input type="text" value={profile.name} onChange={e => setProfile({...profile, name: e.target.value})} style={inputStyle} /></div>
              <div><label style={labelStyle}>Gender</label><select value={profile.gender} onChange={e => setProfile({...profile, gender: e.target.value})} style={inputStyle}><option value="male">Male</option><option value="female">Female</option></select></div>
              <div><label style={labelStyle}>Age</label><input type="number" value={profile.age} onChange={e => setProfile({...profile, age: e.target.value})} style={inputStyle} /></div>
              <div><label style={labelStyle}>Height (cm)</label><input type="number" value={profile.height} onChange={e => setProfile({...profile, height: e.target.value})} style={inputStyle} /></div>
            </div>
          </div>

          {/* 2. Physical Goals & Macros */}
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
               <h3 style={{ margin: 0, fontSize: '18px', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '10px' }}><span>🍎</span> Physical Goals & Macros</h3>
               <button onClick={handleRecalculateMacros} style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: '#22c55e', border: '1px solid rgba(34, 197, 94, 0.3)', padding: '8px 16px', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s' }}>⚡ Auto-Calculate Macros</button>
            </div>
            
            <div style={{ display: 'flex', gap: '20px', marginBottom: '24px' }}>
               <div style={{ flex: 1 }}>
                  <label style={labelStyle}>Daily Activity Level</label>
                  <select value={profile.activity_level} onChange={(e) => setProfile({...profile, activity_level: Number(e.target.value)})} style={inputStyle}>
                    {activityOptions.map(opt => <option key={opt.level} value={opt.level}>{opt.label}</option>)}
                  </select>
               </div>
               <div style={{ flex: 1 }}>
                  <label style={labelStyle}>Current Weight (kg)</label>
                  <input type="number" value={profile.weight} onChange={e => setProfile({...profile, weight: e.target.value})} style={inputStyle} />
               </div>
            </div>

            <div style={{ marginBottom: '24px' }}>
               <label style={labelStyle}>Primary Goal</label>
               <div style={{ display: 'flex', gap: '12px' }}>
                 <button onClick={() => setProfile({...profile, weight_goal: 'lose'})} style={profile.weight_goal === 'lose' ? activeBtnStyle : inactiveBtnStyle}>🔥 Lose</button>
                 <button onClick={() => setProfile({...profile, weight_goal: 'maintain'})} style={profile.weight_goal === 'maintain' ? activeBtnStyle : inactiveBtnStyle}>⚖️ Maintain</button>
                 <button onClick={() => setProfile({...profile, weight_goal: 'gain'})} style={profile.weight_goal === 'gain' ? activeBtnStyle : inactiveBtnStyle}>💪 Gain</button>
               </div>
            </div>

            {profile.weight_goal !== 'maintain' && (
              <div style={{ marginBottom: '24px' }}>
                <label style={labelStyle}>Target weight change per month (kg)</label>
                <input type="number" step="0.5" value={profile.kg_per_month} onChange={(e) => setProfile({...profile, kg_per_month: Number(e.target.value)})} style={inputStyle} />
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', backgroundColor: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '16px', border: '1px dashed var(--border-subtle)' }}>
              <div><label style={{...labelStyle, color: '#3b82f6'}}>Target Calories</label><input type="number" value={profile.target_calories} onChange={e => setProfile({...profile, target_calories: Number(e.target.value)})} style={{...inputStyle, border: '1px solid rgba(59, 130, 246, 0.3)'}} /></div>
              <div><label style={{...labelStyle, color: '#ef4444'}}>Target Protein (g)</label><input type="number" value={profile.target_protein} onChange={e => setProfile({...profile, target_protein: Number(e.target.value)})} style={{...inputStyle, border: '1px solid rgba(239, 68, 68, 0.3)'}} /></div>
              <div><label style={{...labelStyle, color: '#22c55e'}}>Target Carbs (g)</label><input type="number" value={profile.target_carbs} onChange={e => setProfile({...profile, target_carbs: Number(e.target.value)})} style={{...inputStyle, border: '1px solid rgba(34, 197, 94, 0.3)'}} /></div>
            </div>
          </div>

          {/* 3. Mindset */}
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)' }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '10px' }}><span>🧠</span> Mindset & Context</h3>
            <div style={{ marginBottom: '24px' }}><label style={labelStyle}>The Big Picture Goals</label><textarea value={profile.big_goals} onChange={e => setProfile({...profile, big_goals: e.target.value})} style={{...inputStyle, minHeight: '100px'}} /></div>
            <div><label style={labelStyle}>Free Text Bio (Context for AI)</label><textarea value={profile.bio} onChange={e => setProfile({...profile, bio: e.target.value})} style={{...inputStyle, minHeight: '150px'}} /></div>
          </div>

          {/* 4. Security */}
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)' }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '10px' }}><span>🔒</span> Security</h3>
            {passwordMessage.text && <div style={{ padding: '12px', borderRadius: '8px', marginBottom: '16px', color: passwordMessage.type === 'error' ? '#fca5a5' : '#86efac' }}>{passwordMessage.text}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '20px', alignItems: 'end' }}>
              <div><label style={labelStyle}>New Password</label><input type="password" value={passwordState.newPassword} onChange={e => setPasswordState({...passwordState, newPassword: e.target.value})} style={inputStyle} /></div>
              <div><label style={labelStyle}>Confirm</label><input type="password" value={passwordState.confirmPassword} onChange={e => setPasswordState({...passwordState, confirmPassword: e.target.value})} style={inputStyle} /></div>
              <button onClick={handleUpdatePassword} style={{ padding: '14px 24px', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', height: '50px' }}>Update</button>
            </div>
          </div>

          {/* 5. Danger Zone */}
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid rgba(239, 68, 68, 0.5)' }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '10px' }}><span>⚠️</span> Danger Zone</h3>
            {!showDeleteConfirm ? (
               <button onClick={() => setShowDeleteConfirm(true)} style={{ backgroundColor: 'transparent', color: '#ef4444', border: '1px solid #ef4444', padding: '10px 20px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>Delete Profile</button>
            ) : (
               <div>
                 <p style={{ color: '#ef4444', fontSize: '14px', marginBottom: '20px', fontWeight: 'bold' }}>Confirm deletion with password.</p>
                 {deleteMessage.text && <div style={{ color: '#fca5a5', marginBottom: '10px' }}>{deleteMessage.text}</div>}
                 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                   <input type="password" placeholder="Password" value={deletePassword} onChange={e => setDeletePassword(e.target.value)} style={inputStyle} />
                   <input type="password" placeholder="Confirm Password" value={confirmDeletePassword} onChange={e => setConfirmDeletePassword(e.target.value)} style={inputStyle} />
                 </div>
                 <div style={{ display: 'flex', gap: '12px' }}>
                   <button onClick={handleDeleteProfile} style={{ backgroundColor: '#ef4444', color: 'white', border: 'none', padding: '12px 24px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>Confirm Deletion</button>
                   <button onClick={() => { setShowDeleteConfirm(false); setDeleteMessage({text: '', type: ''}); }} style={{ backgroundColor: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border-medium)', padding: '12px 24px', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
                 </div>
               </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
}

const inputStyle = { width: '100%', boxSizing: 'border-box' as 'border-box', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', color: 'var(--text-primary)', padding: '14px', fontSize: '15px', outline: 'none' };
const labelStyle = { fontSize: '13px', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '8px', display: 'block' };
const activeBtnStyle = { flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid rgba(245, 158, 11, 0.5)', backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#fde047', fontWeight: 'bold', cursor: 'pointer' };
const inactiveBtnStyle = { flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid var(--border-medium)', backgroundColor: 'var(--bg-card-hover)', color: 'var(--text-muted)', fontWeight: 'bold', cursor: 'pointer' };

export default function ProfilePageWrapper() {
  return (
    <Suspense fallback={
      <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--bg-main)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <style>{`@keyframes pulseGlow { 0%, 100% { opacity: 1; text-shadow: 0 0 20px rgba(245, 158, 11, 0.4); transform: scale(1); } 50% { opacity: 0.7; text-shadow: 0 0 10px rgba(245, 158, 11, 0.1); transform: scale(0.98); } } @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        <h1 style={{ color: '#f59e0b', fontSize: '48px', fontWeight: 'bold', letterSpacing: '-2px', margin: '0 0 30px 0', animation: 'pulseGlow 2s ease-in-out infinite' }}>LIFE OS</h1>
        <div style={{ width: '40px', height: '40px', border: '3px solid rgba(245, 158, 11, 0.1)', borderTopColor: '#f59e0b', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    }>
      <ProfileContent />
    </Suspense>
  );
}