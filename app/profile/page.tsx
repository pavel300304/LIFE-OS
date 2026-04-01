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

  // State for the user's profile
  const [profile, setProfile] = useState({
    name: "",
    age: "",
    weight: "",
    weight_goal: "maintain",
    target_calories: 3500,
    target_protein: 175,
    target_carbs: 525,
    big_goals: "",
    bio: "I practice boxing."
  });

  const [passwordState, setPasswordState] = useState({ newPassword: '', confirmPassword: '' });
  const [passwordMessage, setPasswordMessage] = useState({ text: '', type: '' });

  // Delete Profile States
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [confirmDeletePassword, setConfirmDeletePassword] = useState('');
  const [deleteMessage, setDeleteMessage] = useState({ text: '', type: '' });

  const fetchProfile = async () => {
    setIsLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      
      if (data) {
        setProfile({
          name: data.name || "",
          age: data.age || "",
          weight: data.weight || "",
          weight_goal: data.weight_goal || "maintain",
          target_calories: data.target_calories || 3500,
          target_protein: data.target_protein || 175,
          target_carbs: data.target_carbs || 525,
          big_goals: data.big_goals || "",
          bio: data.bio || "I practice boxing."
        });
      }
    }
    setIsLoading(false);
    setTimeout(() => setIsReadyForAutoSave(true), 500);
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleUpdatePassword = async () => {
    if (!passwordState.newPassword || passwordState.newPassword.length < 6) {
      setPasswordMessage({ text: 'Password must be at least 6 characters', type: 'error' });
      return;
    }
    if (passwordState.newPassword !== passwordState.confirmPassword) {
      setPasswordMessage({ text: 'Passwords do not match', type: 'error' });
      return;
    }

    setPasswordMessage({ text: 'Updating...', type: 'info' });
    const { error } = await supabase.auth.updateUser({ password: passwordState.newPassword });
    
    if (error) {
       setPasswordMessage({ text: error.message, type: 'error' });
    } else {
       setPasswordMessage({ text: 'Password updated successfully!', type: 'success' });
       setPasswordState({ newPassword: '', confirmPassword: '' });
       setTimeout(() => setPasswordMessage({ text: '', type: '' }), 5000);
    }
  };

  const handleDeleteProfile = async () => {
    if (!deletePassword || !confirmDeletePassword) {
      setDeleteMessage({ text: 'Please fill in both password fields', type: 'error' });
      return;
    }
    if (deletePassword !== confirmDeletePassword) {
      setDeleteMessage({ text: 'Passwords do not match', type: 'error' });
      return;
    }

    setDeleteMessage({ text: 'Verifying credentials...', type: 'info' });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !user.email) return;

    // 1. Verify the password by attempting a quick re-login
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: deletePassword
    });

    if (signInError) {
      setDeleteMessage({ text: 'Incorrect password. Deletion cancelled.', type: 'error' });
      return;
    }

    setDeleteMessage({ text: 'Deleting profile data...', type: 'info' });

    // 2. Delete the profile data from the database
    const { error: deleteError } = await supabase
      .from('user_profiles')
      .delete()
      .eq('id', user.id);

    if (deleteError) {
      setDeleteMessage({ text: deleteError.message, type: 'error' });
      return;
    }

    // 3. Sign out and redirect to login
    await supabase.auth.signOut();
    window.location.href = '/login';
  };

  const saveProfile = async (currentProfile: any) => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      const profileData = {
        id: user.id,
        name: currentProfile.name,
        age: Number(currentProfile.age) || null,
        weight: Number(currentProfile.weight) || null,
        weight_goal: currentProfile.weight_goal,
        target_calories: Number(currentProfile.target_calories) || null,
        target_protein: Number(currentProfile.target_protein) || null,
        target_carbs: Number(currentProfile.target_carbs) || null,
        big_goals: currentProfile.big_goals,
        bio: currentProfile.bio,
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('user_profiles')
        .upsert(profileData, { onConflict: 'id' });

      if (error) {
        console.error("Error saving profile:", error);
        setSaveStatus("❌ Error saving");
      } else {
        setSaveStatus("✅ Saved");
      }
    }
  };

  useEffect(() => {
    if (!isReadyForAutoSave) return;
    
    setSaveStatus("🔄 Saving...");
    const timer = setTimeout(() => {
      saveProfile(profile);
    }, 1000);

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
      
      {/* SIDEBAR */}
      <Sidebar />

      <main className="main-content" style={{ marginLeft: isSidebarOpen ? '260px' : '80px', transition: 'margin-left 0.3s ease', flex: 1, padding: '40px 60px', backgroundImage: 'radial-gradient(circle at top right, #78350f22, #0f0f13)', minHeight: '100vh', overflowY: 'auto' }}>
        
        {/* HEADER */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '40px' }}>
          <div>
            <h2 style={{ fontSize: '32px', margin: '0 0 8px 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '16px' }}>Master Profile</h2>
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>Tell the AI who you are. This context shapes your personalized feedback.</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ color: saveStatus.includes('✅') ? '#22c55e' : (saveStatus.includes('❌') ? '#ef4444' : '#94a3b8'), fontSize: '14px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--bg-card-hover)', padding: '8px 16px', borderRadius: '12px', border: '1px solid var(--border-subtle)', transition: 'all 0.3s' }}>
              {saveStatus}
            </div>
            <button 
              onClick={async () => { await supabase.auth.signOut(); window.location.href = '/login'; }}
              style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '8px 16px', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '8px' }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.2)'; e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.5)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)'; e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)'; }}
            >
              <span>🚪</span> Logout
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px', maxWidth: '900px' }}>
          
          {/* 1. Basic Identity */}
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)' }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '10px' }}><span>👤</span> Identity & Stats</h3>
            <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px' }}>
              <div>
                <label style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>Preferred Name / Nickname</label>
                <input type="text" placeholder="How should AI call you?" value={profile.name} onChange={e => setProfile({...profile, name: e.target.value})} style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>Age</label>
                <input type="number" placeholder="Years" value={profile.age} onChange={e => setProfile({...profile, age: e.target.value})} style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>Current Weight (kg)</label>
                <input type="number" placeholder="kg" value={profile.weight} onChange={e => setProfile({...profile, weight: e.target.value})} style={inputStyle} />
              </div>
            </div>
          </div>

          {/* 2. Physical Goals & Macros */}
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)' }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '10px' }}><span>🍎</span> Physical Goals & Macros</h3>
            
            <div style={{ marginBottom: '24px' }}>
               <label style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '12px', display: 'block' }}>Primary Weight Goal</label>
               <div style={{ display: 'flex', gap: '12px' }}>
                 <button onClick={() => setProfile({...profile, weight_goal: 'lose'})} style={profile.weight_goal === 'lose' ? activeBtnStyle : inactiveBtnStyle}>🔥 Lose Weight</button>
                 <button onClick={() => setProfile({...profile, weight_goal: 'maintain'})} style={profile.weight_goal === 'maintain' ? activeBtnStyle : inactiveBtnStyle}>⚖️ Maintain</button>
                 <button onClick={() => setProfile({...profile, weight_goal: 'gain'})} style={profile.weight_goal === 'gain' ? activeBtnStyle : inactiveBtnStyle}>💪 Gain Muscle</button>
               </div>
            </div>

            <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
              <div>
                <label style={{ fontSize: '13px', color: '#3b82f6', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>Target Calories</label>
                <input type="number" value={profile.target_calories} onChange={e => setProfile({...profile, target_calories: Number(e.target.value)})} style={{...inputStyle, border: '1px solid rgba(59, 130, 246, 0.3)'}} />
              </div>
              <div>
                <label style={{ fontSize: '13px', color: '#ef4444', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>Target Protein (g)</label>
                <input type="number" value={profile.target_protein} onChange={e => setProfile({...profile, target_protein: Number(e.target.value)})} style={{...inputStyle, border: '1px solid rgba(239, 68, 68, 0.3)'}} />
              </div>
              <div>
                <label style={{ fontSize: '13px', color: '#22c55e', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>Target Carbs (g)</label>
                <input type="number" value={profile.target_carbs} onChange={e => setProfile({...profile, target_carbs: Number(e.target.value)})} style={{...inputStyle, border: '1px solid rgba(34, 197, 94, 0.3)'}} />
              </div>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '12px', fontStyle: 'italic' }}>* These macros will be referenced by the AI during your daily nutrition review.</p>
          </div>

          {/* 3. Mindset & Life Context */}
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)' }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '10px' }}><span>🧠</span> Mindset, Life & Hobbies</h3>
            
            <div style={{ marginBottom: '24px' }}>
              <label style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>The Big Picture Goals</label>
              <textarea 
                placeholder="What are you ultimately trying to achieve this year? (e.g., Reach 15% body fat, save $10,000, learn to code...)" 
                value={profile.big_goals} 
                onChange={e => setProfile({...profile, big_goals: e.target.value})} 
                style={{...inputStyle, minHeight: '100px', resize: 'vertical'}} 
              />
            </div>

            <div>
              <label style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>Free Text Bio (Context for the AI)</label>
              <textarea 
                placeholder="Tell the AI about yourself. What do you do for work? What are your hobbies? What are your struggles? (e.g., I work night shifts, I practice boxing twice a week...)" 
                value={profile.bio} 
                onChange={e => setProfile({...profile, bio: e.target.value})} 
                style={{...inputStyle, minHeight: '150px', resize: 'vertical'}} 
              />
            </div>
          </div>

          {/* 4. Security */}
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid var(--border-subtle)' }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '10px' }}><span>🔒</span> Security</h3>
            
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '20px' }}>Update your account password here.</p>
            
            {passwordMessage.text && (
              <div style={{ 
                padding: '12px', 
                borderRadius: '8px', 
                marginBottom: '16px',
                backgroundColor: passwordMessage.type === 'error' ? 'rgba(239, 68, 68, 0.1)' : (passwordMessage.type === 'success' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(148, 163, 184, 0.1)'),
                border: `1px solid ${passwordMessage.type === 'error' ? 'rgba(239, 68, 68, 0.3)' : (passwordMessage.type === 'success' ? 'rgba(34, 197, 94, 0.3)' : 'rgba(148, 163, 184, 0.3)')}`,
                color: passwordMessage.type === 'error' ? '#fca5a5' : (passwordMessage.type === 'success' ? '#86efac' : 'var(--text-secondary)'),
                fontSize: '14px',
              }}>
                {passwordMessage.text}
              </div>
            )}

            <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) auto', gap: '20px', alignItems: 'end' }}>
              <div>
                <label style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>New Password</label>
                <input 
                  type="password" 
                  placeholder="At least 6 characters" 
                  value={passwordState.newPassword} 
                  onChange={e => setPasswordState({...passwordState, newPassword: e.target.value})} 
                  style={inputStyle} 
                />
              </div>
              <div>
                <label style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>Confirm New Password</label>
                <input 
                  type="password" 
                  placeholder="Repeat new password" 
                  value={passwordState.confirmPassword} 
                  onChange={e => setPasswordState({...passwordState, confirmPassword: e.target.value})} 
                  style={inputStyle} 
                />
              </div>
              <button 
                onClick={handleUpdatePassword}
                style={{ padding: '14px 24px', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s', height: '50px', whiteSpace: 'nowrap' }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(245, 158, 11, 0.2)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'rgba(245, 158, 11, 0.1)'; }}
              >
                Update 
              </button>
            </div>
          </div>

          {/* 5. Danger Zone (Delete Profile) */}
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '30px', border: '1px solid rgba(239, 68, 68, 0.5)' }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '10px' }}><span>⚠️</span> Danger Zone</h3>
            
            {!showDeleteConfirm ? (
               <div>
                 <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '20px' }}>Once you delete your profile data, there is no going back. Please be certain.</p>
                 <button 
                   onClick={() => setShowDeleteConfirm(true)}
                   style={{ backgroundColor: 'transparent', color: '#ef4444', border: '1px solid #ef4444', padding: '10px 20px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s' }}
                   onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)'; }}
                   onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                 >
                   Delete Profile
                 </button>
               </div>
            ) : (
               <div style={{ animation: 'fadeIn 0.3s' }}>
                 <p style={{ color: '#ef4444', fontSize: '14px', marginBottom: '20px', fontWeight: 'bold' }}>To confirm deletion, please type your password twice.</p>
                 
                 {deleteMessage.text && (
                   <div style={{ padding: '12px', borderRadius: '8px', marginBottom: '16px', backgroundColor: deleteMessage.type === 'error' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(56, 189, 248, 0.1)', border: `1px solid ${deleteMessage.type === 'error' ? 'rgba(239, 68, 68, 0.3)' : 'rgba(56, 189, 248, 0.3)'}`, color: deleteMessage.type === 'error' ? '#fca5a5' : '#7dd3fc', fontSize: '14px' }}>
                     {deleteMessage.text}
                   </div>
                 )}

                 <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '20px', marginBottom: '20px' }}>
                   <div>
                     <label style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>Password</label>
                     <input type="password" placeholder="Enter password" value={deletePassword} onChange={e => setDeletePassword(e.target.value)} style={inputStyle} />
                   </div>
                   <div>
                     <label style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>Confirm Password</label>
                     <input type="password" placeholder="Repeat password" value={confirmDeletePassword} onChange={e => setConfirmDeletePassword(e.target.value)} style={inputStyle} />
                   </div>
                 </div>
                 
                 <div style={{ display: 'flex', gap: '12px' }}>
                   <button 
                     onClick={handleDeleteProfile}
                     style={{ backgroundColor: '#ef4444', color: 'white', border: 'none', padding: '12px 24px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s' }}
                     onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#dc2626'; }}
                     onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#ef4444'; }}
                   >
                     Confirm Deletion
                   </button>
                   <button 
                     onClick={() => { setShowDeleteConfirm(false); setDeleteMessage({text: '', type: ''}); setDeletePassword(''); setConfirmDeletePassword(''); }}
                     style={{ backgroundColor: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border-medium)', padding: '12px 24px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s' }}
                     onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-card-hover)'; }}
                     onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                   >
                     Cancel
                   </button>
                 </div>
               </div>
            )}
          </div>

        </div>
      </main>
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-5px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
}

// Styles
const inputStyle = {
  width: '100%',
  boxSizing: 'border-box' as 'border-box',
  backgroundColor: 'var(--bg-card)',
  border: '1px solid var(--border-medium)',
  borderRadius: '12px',
  color: 'var(--text-primary)',
  padding: '14px',
  fontSize: '15px',
  outline: 'none',
  transition: 'border 0.2s',
};

const activeBtnStyle = {
  flex: 1,
  padding: '12px',
  borderRadius: '10px',
  border: '1px solid rgba(245, 158, 11, 0.5)',
  backgroundColor: 'rgba(245, 158, 11, 0.15)',
  color: '#fde047',
  fontWeight: 'bold',
  cursor: 'pointer',
  transition: 'all 0.2s'
};

const inactiveBtnStyle = {
  flex: 1,
  padding: '12px',
  borderRadius: '10px',
  border: '1px solid var(--border-medium)',
  backgroundColor: 'var(--bg-card-hover)',
  color: 'var(--text-muted)',
  fontWeight: 'bold',
  cursor: 'pointer',
  transition: 'all 0.2s'
};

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