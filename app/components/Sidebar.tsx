"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";

export default function Sidebar() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const handleNav = (path: string) => {
    setIsMobileMenuOpen(false);
    router.push(path);
  };

  const navItems = [
    { name: "Dashboard", path: "/", icon: "🏠" },
    { name: "Nutrition", path: "/nutrition", icon: "🍎" },
    { name: "Finances", path: "/finance", icon: "💰" },
    { name: "Journaling", path: "/journal", icon: "🖊️" },
    { name: "Notes", path: "/notes", icon: "📄" },
    { name: "Profile", path: "/profile", icon: "👤" },
    { name: "Settings", path: "/settings", icon: "⚙️" },
  ];

  return (
    <>
      <button className="mobile-hamburger" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} style={{ zIndex: 1001 }}>☰</button>
      
      {isMobileMenuOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999 }} onClick={() => setIsMobileMenuOpen(false)} />
      )}

      <aside 
        className={`sidebar ${isMobileMenuOpen ? 'sidebar-visible' : 'sidebar-hidden'}`} 
        onMouseEnter={() => setIsSidebarOpen(true)}
        onMouseLeave={() => setIsSidebarOpen(false)}
        style={{ 
          width: isSidebarOpen ? '260px' : '80px', 
          backgroundColor: 'var(--bg-card)', 
          borderRight: '1px solid var(--border-subtle)', 
          display: 'flex', 
          flexDirection: 'column', 
          padding: '30px 10px', 
          position: 'fixed', 
          top: 0,
          left: 0,
          height: '100vh', 
          zIndex: 1000, 
          transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)', 
          overflow: 'hidden',
          boxShadow: isSidebarOpen ? '10px 0 30px rgba(0,0,0,0.5)' : 'none'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '40px', height: '32px' }}>
          <h1 onClick={() => handleNav('/')} style={{ color: '#22c55e', fontSize: (isSidebarOpen || isMobileMenuOpen) ? '24px' : '14px', fontWeight: '900', letterSpacing: '-1px', cursor: 'pointer', margin: 0, whiteSpace: 'nowrap', transition: 'font-size 0.3s ease' }}>LIFE OS</h1>
        </div>
        
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, width: '100%' }}>
          {navItems.map((item, index) => {
            const isActive = pathname === item.path;
            return (
              <div 
                key={item.path}
                onClick={() => handleNav(item.path)} 
                style={{ 
                  padding: '12px', 
                  borderRadius: '12px', 
                  backgroundColor: isActive ? 'var(--nav-active-bg)' : 'transparent', 
                  color: isActive ? 'var(--nav-active-color)' : 'var(--text-muted)', 
                  cursor: 'pointer', 
                  transition: 'all 0.2s', 
                  display: 'flex', 
                  alignItems: 'center', 
                  whiteSpace: 'nowrap',
                  marginBottom: index === navItems.length - 1 ? '20px' : '0' 
                }} 
                onMouseEnter={e => { if (!isActive) e.currentTarget.style.backgroundColor = 'var(--nav-hover-bg)' }} 
                onMouseLeave={e => { if (!isActive) e.currentTarget.style.backgroundColor = 'transparent' }}
              >
                <span style={{ fontSize: '18px', filter: isActive ? 'grayscale(100%) brightness(1.5)' : 'grayscale(100%) opacity(0.7)', width: '40px', textAlign: 'center', flexShrink: 0 }}>{item.icon}</span>
                <span style={{ fontWeight: '600', opacity: (isSidebarOpen || isMobileMenuOpen) ? 1 : 0, transition: 'opacity 0.3s' }}>{item.name}</span>
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
