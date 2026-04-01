"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";

export default function LoginPage() {
  const [view, setView] = useState<"login" | "forgot_password_email" | "forgot_password_code">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" }); // type: "error" or "success"

  const showMessage = (text: string, type: "error" | "success") => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: "", type: "" }), 5000);
  };

  const handleLogin = async () => {
    setIsLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setIsLoading(false);

    if (error) {
      showMessage(error.message, "error");
    } else {
      window.location.href = "/";
    }
  };

  const handleSendResetEmail = async () => {
    if (!email) {
      showMessage("Please enter your email", "error");
      return;
    }
    
    setIsLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    setIsLoading(false);

    if (error) {
      showMessage(error.message, "error");
    } else {
      showMessage("Recovery code sent to your email", "success");
      setView("forgot_password_code");
    }
  };

  const handleVerifyOtpAndResetPassword = async () => {
    if (!otpCode) {
      showMessage("Please enter the recovery code", "error");
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      showMessage("Password must be at least 6 characters", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showMessage("Passwords do not match", "error");
      return;
    }

    setIsLoading(true);
    
    // First verify OTP which signs the user in
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: otpCode,
      type: "recovery"
    });

    if (verifyError) {
      setIsLoading(false);
      showMessage(verifyError.message, "error");
      return;
    }

    // Now update the password
    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword
    });

    setIsLoading(false);

    if (updateError) {
      showMessage(updateError.message, "error");
    } else {
      alert("Password updated successfully");
      window.location.href = "/";
    }
  };

  const handleNavigateToSignUp = () => {
    window.location.href = "/signup";
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: 'body { background-color: #0a0a0a; margin: 0; }' }} />
      <div style={{ backgroundColor: '#0a0a0a', minHeight: '100dvh', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingLeft: '20px', paddingRight: '20px', paddingBottom: '20px', paddingTop: '10vh', fontFamily: 'sans-serif' }}>
        <div style={{ backgroundColor: '#171717', width: '100%', maxWidth: '400px', padding: '40px', borderRadius: '16px', border: '1px solid #262626', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}>
          <h1 style={{ color: '#22c55e', fontSize: '32px', fontWeight: 'bold', textAlign: 'center', marginBottom: '8px', letterSpacing: '-1px' }}>LIFE OS</h1>
          
          <p style={{ color: '#a3a3a3', textAlign: 'center', marginBottom: '32px', fontSize: '14px' }}>
            {view === 'login' ? 'Authorized Access Only' : 
             view === 'forgot_password_email' ? 'Reset Password' : 
             'Enter Recovery Code'}
          </p>
          
          {message.text && (
            <div style={{ 
              padding: '12px', 
              borderRadius: '8px', 
              marginBottom: '16px',
              backgroundColor: message.type === 'error' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(34, 197, 94, 0.1)',
              border: `1px solid ${message.type === 'error' ? 'rgba(239, 68, 68, 0.3)' : 'rgba(34, 197, 94, 0.3)'}`,
              color: message.type === 'error' ? '#fca5a5' : '#86efac',
              fontSize: '14px',
              textAlign: 'center'
            }}>
              {message.text}
            </div>
          )}
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {view === 'login' && (
              <>
                <input 
                  type="email" 
                  placeholder="Email" 
                  style={{ width: '100%', backgroundColor: '#262626', border: '1px solid #404040', borderRadius: '12px', padding: '16px', color: 'white', outline: 'none', boxSizing: 'border-box' }}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                
                <div>
                  <input 
                    type="password" 
                    placeholder="Password" 
                    style={{ width: '100%', backgroundColor: '#262626', border: '1px solid #404040', borderRadius: '12px', padding: '16px', color: 'white', outline: 'none', boxSizing: 'border-box' }}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
                    <button 
                      onClick={() => setView('forgot_password_email')}
                      style={{ background: 'none', border: 'none', color: '#a3a3a3', fontSize: '12px', cursor: 'pointer', padding: 0 }}
                      onMouseEnter={(e) => e.currentTarget.style.color = 'white'}
                      onMouseLeave={(e) => e.currentTarget.style.color = '#a3a3a3'}
                    >
                      Forgot Password?
                    </button>
                  </div>
                </div>
                
                <button 
                  onClick={handleLogin}
                  disabled={isLoading}
                  type="button"
                  style={{ width: '100%', backgroundColor: '#16a34a', color: 'white', fontWeight: 'bold', padding: '16px', borderRadius: '12px', border: 'none', cursor: isLoading ? 'not-allowed' : 'pointer', marginTop: '16px', fontSize: '16px', opacity: isLoading ? 0.7 : 1 }}
                >
                  {isLoading ? 'PROCESSING...' : 'ENTER SYSTEM'}
                </button>
                <button 
                  onClick={handleNavigateToSignUp}
                  type="button"
                  style={{ width: '100%', backgroundColor: 'transparent', color: '#a3a3a3', fontWeight: 'bold', padding: '16px', borderRadius: '12px', border: '1px solid #404040', cursor: 'pointer', marginTop: '8px', fontSize: '16px', transition: 'all 0.2s' }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = 'white'; e.currentTarget.style.borderColor = '#525252'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = '#a3a3a3'; e.currentTarget.style.borderColor = '#404040'; }}
                >
                  CREATE ACCOUNT
                </button>
              </>
            )}

            {view === 'forgot_password_email' && (
              <>
                <p style={{ color: '#a3a3a3', fontSize: '14px', margin: 0 }}>Enter your email address to receive a 6-digit recovery code.</p>
                <input 
                  type="email" 
                  placeholder="Email" 
                  style={{ width: '100%', backgroundColor: '#262626', border: '1px solid #404040', borderRadius: '12px', padding: '16px', color: 'white', outline: 'none', boxSizing: 'border-box' }}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                
                <button 
                  onClick={handleSendResetEmail}
                  disabled={isLoading}
                  type="button"
                  style={{ width: '100%', backgroundColor: '#16a34a', color: 'white', fontWeight: 'bold', padding: '16px', borderRadius: '12px', border: 'none', cursor: isLoading ? 'not-allowed' : 'pointer', marginTop: '16px', fontSize: '16px', opacity: isLoading ? 0.7 : 1 }}
                >
                  {isLoading ? 'SENDING...' : 'SEND RECOVERY CODE'}
                </button>
                <button 
                  onClick={() => setView('login')}
                  type="button"
                  style={{ width: '100%', backgroundColor: 'transparent', color: '#a3a3a3', fontWeight: 'bold', padding: '16px', borderRadius: '12px', border: '1px solid #404040', cursor: 'pointer', marginTop: '8px', fontSize: '16px', transition: 'all 0.2s' }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = 'white'; e.currentTarget.style.borderColor = '#525252'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = '#a3a3a3'; e.currentTarget.style.borderColor = '#404040'; }}
                >
                  BACK TO LOGIN
                </button>
              </>
            )}

            {view === 'forgot_password_code' && (
              <>
                <p style={{ color: '#a3a3a3', fontSize: '14px', margin: 0 }}>Check your inbox and enter the 6-digit recovery code we sent to <strong>{email}</strong>.</p>
                
                <input 
                  type="text" 
                  placeholder="6-digit Recovery Code" 
                  style={{ width: '100%', backgroundColor: '#262626', border: '1px solid #404040', borderRadius: '12px', padding: '16px', color: 'white', outline: 'none', boxSizing: 'border-box', letterSpacing: '2px', textAlign: 'center', fontSize: '18px' }}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                />

                <input 
                  type="password" 
                  placeholder="New Password" 
                  style={{ width: '100%', backgroundColor: '#262626', border: '1px solid #404040', borderRadius: '12px', padding: '16px', color: 'white', outline: 'none', boxSizing: 'border-box' }}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />

                <input 
                  type="password" 
                  placeholder="Confirm New Password" 
                  style={{ width: '100%', backgroundColor: '#262626', border: '1px solid #404040', borderRadius: '12px', padding: '16px', color: 'white', outline: 'none', boxSizing: 'border-box' }}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                
                <button 
                  onClick={handleVerifyOtpAndResetPassword}
                  disabled={isLoading}
                  type="button"
                  style={{ width: '100%', backgroundColor: '#16a34a', color: 'white', fontWeight: 'bold', padding: '16px', borderRadius: '12px', border: 'none', cursor: isLoading ? 'not-allowed' : 'pointer', marginTop: '16px', fontSize: '16px', opacity: isLoading ? 0.7 : 1 }}
                >
                  {isLoading ? 'PROCESSING...' : 'RESET PASSWORD'}
                </button>
                <button 
                  onClick={() => setView('login')}
                  type="button"
                  style={{ width: '100%', backgroundColor: 'transparent', color: '#a3a3a3', fontWeight: 'bold', padding: '16px', borderRadius: '12px', border: '1px solid #404040', cursor: 'pointer', marginTop: '8px', fontSize: '16px', transition: 'all 0.2s' }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = 'white'; e.currentTarget.style.borderColor = '#525252'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = '#a3a3a3'; e.currentTarget.style.borderColor = '#404040'; }}
                >
                  CANCEL
                </button>
              </>
            )}
            
          </div>
        </div>
      </div>
    </>
  );
}