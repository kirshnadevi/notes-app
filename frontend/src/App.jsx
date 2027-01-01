import { useEffect, useRef, useState } from "react";
import { authApi, notesApi, getToken, setToken, clearToken } from "./api";
import RichTextEditor from "./components/RichTextEditor";
import "./App.css";

const FILE_BASE = "http://localhost:5000";

function isImagePath(p) {
  return /\.(png|jpe?g|gif|webp|svg)$/i.test(p || "");
}

export default function App() {
  const [mode, setMode] = useState("login");
  const [showPassword, setShowPassword] = useState(false);
  const [user, setUser] = useState(null);
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [editingNote, setEditingNote] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [attachment, setAttachment] = useState(null);
  const [voiceFile, setVoiceFile] = useState(null);
  const [recording, setRecording] = useState(false);

  const recorderRef = useRef(null);
  const chunksRef = useRef([]);

  async function loadSession() {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    try {
      const meRes = await authApi.me();
      setUser(meRes.user);
      const notesRes = await notesApi.list();
      setNotes(notesRes.notes || []);
    } catch {
      clearToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSession();
  }, []);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res =
        mode === "signup"
          ? await authApi.signup(authForm)
          : await authApi.login({ email: authForm.email, password: authForm.password });
      setToken(res.token);
      setUser(res.user);
      const notesRes = await notesApi.list();
      setNotes(notesRes.notes || []);
    } catch (err) {
      const msg =
        err.message === "Failed to fetch"
          ? "Unable to reach backend server (http://localhost:5000). Check that the server is running."
          : err.message;
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    try {
      await authApi.logout();
    } catch {
      // Ignore network error on client logout
    }
    clearToken();
    setUser(null);
    setNotes([]);
    setEditorOpen(false);
  }

  function openCreate() {
    setEditingNote(null);
    setTitle("");
    setContent("");
    setAttachment(null);
    setVoiceFile(null);
    setEditorOpen(true);
  }

  function openEdit(note) {
    setEditingNote(note);
    setTitle(note.title);
    setContent(note.content);
    setAttachment(null);
    setVoiceFile(null);
    setEditorOpen(true);
  }

  async function startRecording() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const file = new File([blob], "voice-note-" + Date.now() + ".webm", { type: "audio/webm" });
        setVoiceFile(file);
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
    } catch {
      setError("Microphone permission denied or unavailable.");
    }
  }

  function stopRecording() {
    if (recorderRef.current && recording) {
      recorderRef.current.stop();
      setRecording(false);
    }
  }

  async function handleSaveNote(e) {
    e.preventDefault();
    setError("");
    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("content", content);
      if (attachment) formData.append("attachment", attachment);
      if (voiceFile) formData.append("voiceNote", voiceFile);

      if (editingNote) {
        const res = await notesApi.update(editingNote.id, formData);
        setNotes((prev) => prev.map((n) => (n.id === editingNote.id ? res.note : n)));
      } else {
        const res = await notesApi.create(formData);
        setNotes((prev) => [res.note, ...prev]);
      }
      setEditorOpen(false);
      setAttachment(null);
      setVoiceFile(null);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    setError("");
    try {
      await notesApi.remove(id);
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <div className="auth-shell">Loading workspace...</div>;

  if (!user) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <div className="badge">MERN Notes Workspace</div>
          <h1>Notes App</h1>
          <p className="subtitle">Create and manage your private notes.</p>

          <div className="tabs">
            <button
              type="button"
              className={mode === "login" ? "active" : ""}
              onClick={() => {
                setMode("login");
                setError("");
              }}
            >
              Log In
            </button>
            <button
              type="button"
              className={mode === "signup" ? "active" : ""}
              onClick={() => {
                setMode("signup");
                setError("");
              }}
            >
              Sign Up
            </button>
          </div>

          {error && <div className="error-banner">{error}</div>}

          <form className="form-stack" onSubmit={handleAuthSubmit} autoComplete="off">
            {mode === "signup" && (
              <div className="field">
                <label className="field-label">Full Name</label>
                <input
                  type="text"
                  name="notes_name"
                  autoComplete="off"
                  placeholder="Enter your full name"
                  value={authForm.name}
                  onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                  required
                />
              </div>
            )}

            <div className="field">
              <label className="field-label">Email</label>
              <input
                type="email"
                name="notes_email"
                autoComplete="off"
                placeholder="name@example.com"
                value={authForm.email}
                onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label className="field-label">Password</label>
              <div className="password-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  name="notes_password"
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                  required
                />
                <button
                  type="button"
                  className="eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? "Please wait..."
                : mode === "signup"
                  ? "Create Account"
                  : "Log In"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="topbar">
        <div>
          <h2>My Notes</h2>
          <small>{user.name} · {user.email}</small>
        </div>
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            + New Note
          </button>
          <button type="button" className="btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      {error && <div className="error-banner">{error}</div>}

      {editorOpen && (
        <form className="editor-card" onSubmit={handleSaveNote}>
          <h3>{editingNote ? "Edit Note" : "Create Note"}</h3>
          <input
            type="text"
            placeholder="Note title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <RichTextEditor value={content} onChange={setContent} />

          <div className="field">
            <label className="field-label">Attach Image, PDF, or File</label>
            <input
              type="file"
              accept="image/*,.pdf,.doc,.docx,.txt"
              onChange={(e) => setAttachment(e.target.files?.[0] || null)}
            />
            {attachment && <small>Selected: {attachment.name}</small>}
          </div>

          <div className="field">
            <label className="field-label">Voice Note</label>
            <div className="actions">
              {!recording ? (
                <button type="button" className="btn" onClick={startRecording}>
                  Record Voice
                </button>
              ) : (
                <button type="button" className="btn btn-danger" onClick={stopRecording}>
                  Stop Recording
                </button>
              )}
              {voiceFile && <small>Recorded: {voiceFile.name}</small>}
            </div>
          </div>

          <div className="actions">
            <button type="submit" className="btn btn-primary">Save</button>
            <button type="button" className="btn" onClick={() => setEditorOpen(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="notes-grid">
        {notes.length === 0 ? (
          <div className="empty-state">
            <p style={{ marginTop: 0, marginBottom: 14 }}>
              No notes yet. Start by creating your first note.
            </p>
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              + New Note
            </button>
          </div>
        ) : (
          notes.map((note) => (
            <article key={note.id} className="note-card">
              <div>
                <h3>{note.title}</h3>
                <div className="note-body" dangerouslySetInnerHTML={{ __html: note.content }} />

                {note.attachment_path && (
                  <div style={{ marginTop: 10 }}>
                    {isImagePath(note.attachment_path) ? (
                      <img
                        src={FILE_BASE + note.attachment_path}
                        alt={note.attachment_name || "attachment"}
                        style={{ maxWidth: "100%", borderRadius: 10 }}
                      />
                    ) : (
                      <a
                        href={FILE_BASE + note.attachment_path}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {note.attachment_name || "Download attachment"}
                      </a>
                    )}
                  </div>
                )}

                {note.voice_note_path && (
                  <audio
                    controls
                    src={FILE_BASE + note.voice_note_path}
                    style={{ width: "100%", marginTop: 10 }}
                  />
                )}
              </div>
              <div className="actions">
                <button type="button" className="btn" onClick={() => openEdit(note)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => handleDelete(note.id)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
