"use client";

import { useEffect } from "react";
import { supabase } from "../../lib/supabase";

// Apply theme synchronously from localStorage BEFORE React renders to prevent flash
// This runs as a script tag, not React — fastest possible approach
const applyThemeScript = `
(function() {
  try {
    var t = localStorage.getItem('lifeos_theme') || 'dark';
    document.body.setAttribute('data-theme', t);
  } catch(e) {}
})();
`;

export default function ThemeProvider({ children }: { children: React.ReactNode }) {

  useEffect(() => {
    // Sync theme from DB on mount (in background, non-blocking)
    const syncFromDb = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { data } = await supabase
          .from('user_profiles')
          .select('theme')
          .eq('id', user.id)
          .single();
        if (data?.theme) {
          const current = localStorage.getItem('lifeos_theme');
          if (data.theme !== current) {
            localStorage.setItem('lifeos_theme', data.theme);
            document.body.setAttribute('data-theme', data.theme);
          }
        }
      } catch (e) {
        // Silently fail — theme from localStorage is good enough
      }
    };
    syncFromDb();

    // Listen for explicit theme changes dispatched by Settings page
    const handleThemeUpdate = () => {
      const current = localStorage.getItem('lifeos_theme') || 'dark';
      document.body.setAttribute('data-theme', current);
    };
    window.addEventListener('theme-updated', handleThemeUpdate);
    return () => window.removeEventListener('theme-updated', handleThemeUpdate);
  }, []);

  // Render children immediately — no hiding, no flash
  // Theme is applied synchronously by the inline script in layout.tsx
  return <>{children}</>;
}
