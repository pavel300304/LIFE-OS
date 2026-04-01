"use client";
import Sidebar from "../components/Sidebar";
import { useRouter } from "next/navigation";

import { useState, useEffect, Suspense, useRef } from "react";
import { supabase } from "../../lib/supabase";

function NotesContent() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const [notes, setNotes] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<any>(null);
  
  // States for the Editor
  const [noteTitle, setNoteTitle] = useState("");
  const editorRef = useRef<HTMLDivElement>(null);
  const [noteColor, setNoteColor] = useState('var(--bg-card)');

  const colorOptions = [
    'var(--bg-card)', // Default Dark
    'rgba(59, 130, 246, 0.15)', // Blue
    'rgba(34, 197, 94, 0.15)', // Green
    'rgba(234, 179, 8, 0.15)', // Yellow
    'rgba(239, 68, 68, 0.15)', // Red
    'rgba(168, 85, 247, 0.15)', // Purple
  ];

  useEffect(() => {
    fetchNotes();
  }, []);

  const fetchNotes = async () => {
    setIsLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { window.location.href = '/login'; return; }
    if (user) {
      const { data } = await supabase
        .from('notes')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });
      
      if (data) setNotes(data);
    }
    setIsLoading(false);
  };

  const openNewNoteModal = () => {
    setEditingNote(null);
    setNoteTitle("");
    setNoteColor('var(--bg-card)');
    setIsModalOpen(true);
    setTimeout(() => {
      if (editorRef.current) {
        editorRef.current.innerHTML = "";
        editorRef.current.focus();
      }
    }, 100);
  };

  const openEditNoteModal = (note: any) => {
    setEditingNote(note);
    setNoteTitle(note.title);
    setNoteColor(note.color || 'var(--bg-card)');
    setIsModalOpen(true);
    setTimeout(() => {
      if (editorRef.current) {
        editorRef.current.innerHTML = note.content;
      }
    }, 100);
  };

  const saveNote = async () => {
    if (!noteTitle.trim() && (!editorRef.current || !editorRef.current.innerHTML.trim())) {
      setIsModalOpen(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const content = editorRef.current ? editorRef.current.innerHTML : "";
    const title = noteTitle.trim() || "Untitled Note";

    if (editingNote) {
      const { data } = await supabase
        .from('notes')
        .update({ title, content, color: noteColor, updated_at: new Date().toISOString() })
        .eq('id', editingNote.id)
        .select()
        .single();
      
      if (data) {
        setNotes(notes.map(n => n.id === editingNote.id ? data : n).sort((a,b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()));
      }
    } else {
      const { data } = await supabase
        .from('notes')
        .insert([{ user_id: user.id, title, content, color: noteColor }])
        .select()
        .single();
      
      if (data) {
        setNotes([data, ...notes]);
      }
    }
    setIsModalOpen(false);
  };

  const deleteNote = async (id: string) => {
    if (!confirm("Are you sure you want to delete this note?")) return;
    await supabase.from('notes').delete().eq('id', id);
    setNotes(notes.filter(n => n.id !== id));
  };

  // פונקציית עיצוב מרכזית
  const execCmd = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    if (editorRef.current) editorRef.current.focus();
  };

  // פונקציה מיוחדת להוספת צ'קליסט עובד
  const insertChecklist = () => {
    const id = Math.random().toString(36).substr(2, 9);
    const html = `<div style="display:flex; align-items:center; gap:8px; margin:4px 0;"><input type="checkbox" id="${id}" style="width:16px; height:16px; cursor:pointer;" /><label for="${id}">Task</label></div>`;
    execCmd('insertHTML', html);
  };

  if (isLoading) return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--bg-main)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <style>{`@keyframes pulseGlow { 0%, 100% { opacity: 1; text-shadow: 0 0 20px rgba(59, 130, 246, 0.4); transform: scale(1); } 50% { opacity: 0.7; text-shadow: 0 0 10px rgba(59, 130, 246, 0.1); transform: scale(0.98); } } @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      <h1 style={{ color: '#3b82f6', fontSize: '48px', fontWeight: 'bold', letterSpacing: '-2px', margin: '0 0 30px 0', animation: 'pulseGlow 2s ease-in-out infinite' }}>LIFE OS</h1>
      <div style={{ width: '40px', height: '40px', border: '3px solid rgba(59, 130, 246, 0.1)', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
    </div>
  );

  return (
    <div style={{ display: 'flex', backgroundColor: 'var(--bg-main)', minHeight: '100vh', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>
      
      {/* SIDEBAR - Hover to Expand */}
      <Sidebar />

      <main className="main-content" style={{ marginLeft: isSidebarOpen ? '260px' : '80px', transition: 'margin-left 0.3s ease', flex: 1, padding: '40px 60px', backgroundImage: 'radial-gradient(circle at top right, #1e3a8a22, #0f0f13)', minHeight: '100vh', overflowY: 'auto' }}>
        
        {/* HEADER */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '40px' }}>
          <div>
            <h2 style={{ fontSize: '32px', margin: '0 0 8px 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '16px' }}>Brain Dump & Ideas</h2>
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>Capture your thoughts, ideas, and checklists.</p>
          </div>
          
          <button 
            onClick={openNewNoteModal}
            style={{ backgroundColor: '#3b82f6', color: 'var(--text-primary)', border: 'none', borderRadius: '12px', padding: '12px 24px', cursor: 'pointer', fontWeight: 'bold', fontSize: '16px', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 15px rgba(59, 130, 246, 0.3)' }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <span>➕</span> New Note
          </button>
        </div>

        {/* NOTES GRID */}
        <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
          {notes.map(note => {
            const tempDiv = document.createElement("div");
            tempDiv.innerHTML = note.content;
            const textContent = tempDiv.textContent || tempDiv.innerText || "";
            const preview = textContent.length > 150 ? textContent.slice(0, 150) + '...' : textContent;
            
            return (
              <div 
                key={note.id} 
                onClick={() => openEditNoteModal(note)}
                style={{ 
                  backgroundColor: note.color, 
                  borderRadius: '24px', 
                  padding: '24px', 
                  border: '1px solid var(--border-subtle)', 
                  cursor: 'pointer', 
                  transition: 'all 0.2s',
                  height: '250px',
                  display: 'flex',
                  flexDirection: 'column',
                  position: 'relative',
                  overflow: 'hidden'
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = '0 10px 25px rgba(0,0,0,0.5)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--text-primary)', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', paddingRight: '10px' }}>{note.title}</h3>
                  <button 
                    onClick={(e) => { e.stopPropagation(); deleteNote(note.id); }} 
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', opacity: 0.5, transition: 'all 0.2s', padding: 0 }}
                    onMouseEnter={e => e.currentTarget.style.opacity = '1'}
                    onMouseLeave={e => e.currentTarget.style.opacity = '0.5'}
                  >
                    ✕
                  </button>
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: '11px', marginBottom: '16px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {new Date(note.updated_at).toLocaleDateString('en-GB')}
                </div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.6', flex: 1, overflow: 'hidden' }}>
                  {preview}
                </div>
              </div>
            );
          })}

          {notes.length === 0 && (
             <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '80px 20px', backgroundColor: 'var(--bg-card)', borderRadius: '24px', border: '1px dashed rgba(255,255,255,0.1)', color: 'var(--text-muted)' }}>
               <span style={{ fontSize: '48px', display: 'block', marginBottom: '16px', opacity: 0.5 }}>📝</span>
               <div style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '8px' }}>No Notes Yet</div>
               <div>Click "New Note" to start organizing your thoughts.</div>
             </div>
          )}
        </div>

        {/* EDITOR MODAL (DOCS STYLE) */}
        {isModalOpen && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div style={{ backgroundColor: 'var(--bg-main)', width: '100%', maxWidth: '900px', height: '85vh', borderRadius: '24px', border: '1px solid var(--border-medium)', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 25px 50px rgba(0,0,0,0.5)' }}>
              
              {/* Header */}
              <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: noteColor, transition: 'background-color 0.3s' }}>
                 <input 
                   type="text" 
                   placeholder="Note Title..." 
                   value={noteTitle} 
                   onChange={(e) => setNoteTitle(e.target.value)} 
                   style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', fontSize: '24px', fontWeight: 'bold', outline: 'none', flex: 1 }}
                 />
                 <div style={{ display: 'flex', gap: '12px' }}>
                   <button onClick={() => setIsModalOpen(false)} style={{ background: 'rgba(0,0,0,0.3)', border: 'none', color: 'var(--text-secondary)', borderRadius: '10px', padding: '8px 16px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                   <button onClick={saveNote} style={{ backgroundColor: '#3b82f6', color: 'var(--text-primary)', border: 'none', borderRadius: '10px', padding: '8px 24px', cursor: 'pointer', fontWeight: 'bold', boxShadow: '0 4px 10px rgba(59, 130, 246, 0.4)' }}>Save Note</button>
                 </div>
              </div>

              {/* ADVANCED FORMATTING TOOLBAR */}
              <div style={{ padding: '12px 24px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap', backgroundColor: 'var(--bg-main)', userSelect: 'none' }}>
                 
                 {/* Undo/Redo */}
                 <div style={toolbarGroupStyle}>
                    <button onClick={() => execCmd('undo')} style={toolbarBtnStyle} title="Undo">↩️</button>
                    <button onClick={() => execCmd('redo')} style={toolbarBtnStyle} title="Redo">↪️</button>
                 </div>

                 {/* Headings */}
                 <div style={toolbarGroupStyle}>
                    <select onChange={(e) => execCmd('formatBlock', e.target.value)} style={selectStyle} defaultValue="P">
                       <option value="P">Normal Text</option>
                       <option value="H1">Heading 1</option>
                       <option value="H2">Heading 2</option>
                       <option value="H3">Heading 3</option>
                    </select>
                 </div>

                 {/* Text Styles */}
                 <div style={toolbarGroupStyle}>
                    <button onClick={() => execCmd('bold')} style={{...toolbarBtnStyle, fontWeight: 'bold'}} title="Bold">B</button>
                    <button onClick={() => execCmd('italic')} style={{...toolbarBtnStyle, fontStyle: 'italic'}} title="Italic">I</button>
                    <button onClick={() => execCmd('underline')} style={{...toolbarBtnStyle, textDecoration: 'underline'}} title="Underline">U</button>
                    <button onClick={() => execCmd('strikeThrough')} style={{...toolbarBtnStyle, textDecoration: 'line-through'}} title="Strikethrough">S</button>
                 </div>

                 {/* Colors */}
                 <div style={toolbarGroupStyle}>
                    <label title="Text Color" style={colorLabelStyle}>
                       <span style={{ fontWeight: 'bold', borderBottom: '3px solid #e2e8f0', paddingBottom: '2px' }}>A</span>
                       <input type="color" onChange={(e) => execCmd('foreColor', e.target.value)} style={colorInputStyle} />
                    </label>
                    <label title="Highlight Color" style={colorLabelStyle}>
                       <span>🖍️</span>
                       <input type="color" onChange={(e) => execCmd('hiliteColor', e.target.value)} style={colorInputStyle} />
                    </label>
                 </div>

                 {/* Alignment */}
                 <div style={toolbarGroupStyle}>
                    <button onClick={() => execCmd('justifyLeft')} style={toolbarBtnStyle} title="Align Left">⬅️</button>
                    <button onClick={() => execCmd('justifyCenter')} style={toolbarBtnStyle} title="Center">↔️</button>
                    <button onClick={() => execCmd('justifyRight')} style={toolbarBtnStyle} title="Align Right">➡️</button>
                    <button onClick={() => execCmd('justifyFull')} style={toolbarBtnStyle} title="Justify">🔤</button>
                 </div>

                 {/* Lists & Indent */}
                 <div style={toolbarGroupStyle}>
                    <button onClick={() => execCmd('insertUnorderedList')} style={toolbarBtnStyle} title="Bullet List">• List</button>
                    <button onClick={() => execCmd('insertOrderedList')} style={toolbarBtnStyle} title="Numbered List">1. List</button>
                    <button onClick={insertChecklist} style={toolbarBtnStyle} title="Checklist">☑️ Check</button>
                    <button onClick={() => execCmd('outdent')} style={toolbarBtnStyle} title="Decrease Indent">⇤</button>
                    <button onClick={() => execCmd('indent')} style={toolbarBtnStyle} title="Increase Indent">⇥</button>
                 </div>

                 {/* Inserts */}
                 <div style={toolbarGroupStyle}>
                    <button onClick={() => { const url = prompt('Enter link URL:'); if(url) execCmd('createLink', url); }} style={toolbarBtnStyle} title="Link">🔗</button>
                    <button onClick={() => { const url = prompt('Enter image URL:'); if(url) execCmd('insertImage', url); }} style={toolbarBtnStyle} title="Image">🖼️</button>
                    <button onClick={() => execCmd('formatBlock', 'BLOCKQUOTE')} style={toolbarBtnStyle} title="Quote">❞</button>
                    <button onClick={() => execCmd('removeFormat')} style={toolbarBtnStyle} title="Clear Formatting">🧹</button>
                 </div>

                 {/* Note Background Color */}
                 <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginLeft: 'auto' }}>
                    {colorOptions.map(color => (
                       <div 
                         key={color} 
                         onClick={() => setNoteColor(color)}
                         style={{ width: '20px', height: '20px', borderRadius: '50%', backgroundColor: color, cursor: 'pointer', border: noteColor === color ? '2px solid white' : '2px solid transparent', transition: 'all 0.2s' }}
                         title="Change Note Color"
                       />
                    ))}
                 </div>
              </div>

              {/* Editor Canvas */}
              <div 
                 ref={editorRef}
                 contentEditable={true}
                 style={{ 
                    flex: 1, 
                    padding: '30px 40px', 
                    color: 'var(--text-secondary)', 
                    fontSize: '16px', 
                    lineHeight: '1.8', 
                    outline: 'none', 
                    overflowY: 'auto',
                    backgroundColor: 'var(--bg-main)'
                 }}
                 suppressContentEditableWarning={true}
              />
            </div>
          </div>
        )}

      </main>

      {/* Global styles for the editor outputs */}
      <style>{`
        blockquote { border-left: 4px solid #3b82f6; margin-left: 0; padding-left: 16px; color: #94a3b8; font-style: italic; }
        ul, ol { margin-left: 20px; }
      `}</style>
    </div>
  );
}

// סטיילים של סרגל הכלים העליון המורחב
const toolbarGroupStyle = {
  display: 'flex',
  gap: '4px',
  borderRight: '1px solid var(--border-subtle)',
  paddingRight: '16px',
  alignItems: 'center'
};

const toolbarBtnStyle = {
  background: 'var(--border-subtle)',
  border: 'none',
  color: 'var(--text-secondary)',
  borderRadius: '6px',
  padding: '6px 10px',
  cursor: 'pointer',
  fontSize: '14px',
  transition: 'all 0.2s',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: '32px'
};

const selectStyle = {
  background: 'var(--border-subtle)',
  border: 'none',
  color: 'var(--text-secondary)',
  borderRadius: '6px',
  padding: '6px 10px',
  cursor: 'pointer',
  fontSize: '14px',
  height: '32px',
  outline: 'none'
};

const colorLabelStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  fontSize: '14px',
  color: 'var(--text-secondary)',
  cursor: 'pointer',
  background: 'var(--border-subtle)',
  padding: '0 8px',
  borderRadius: '6px',
  height: '32px'
};

const colorInputStyle = {
  width: '18px',
  height: '18px',
  padding: '0',
  border: 'none',
  cursor: 'pointer',
  background: 'transparent'
};

export default function NotesPageWrapper() {
  const router = useRouter();
  return (
    <Suspense fallback={
      <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--bg-main)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <style>{`@keyframes pulseGlow { 0%, 100% { opacity: 1; text-shadow: 0 0 20px rgba(59, 130, 246, 0.4); transform: scale(1); } 50% { opacity: 0.7; text-shadow: 0 0 10px rgba(59, 130, 246, 0.1); transform: scale(0.98); } } @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        <h1 style={{ color: '#3b82f6', fontSize: '48px', fontWeight: 'bold', letterSpacing: '-2px', margin: '0 0 30px 0', animation: 'pulseGlow 2s ease-in-out infinite' }}>LIFE OS</h1>
        <div style={{ width: '40px', height: '40px', border: '3px solid rgba(59, 130, 246, 0.1)', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    }>
      <NotesContent />
    </Suspense>
  );
}