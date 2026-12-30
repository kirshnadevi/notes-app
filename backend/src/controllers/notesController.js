const pool = require("../config/db");
const { AppError } = require("../middleware/errorHandler");

function extractMedia(req) {
  const attachmentFile = req.files && req.files.attachment && req.files.attachment[0];
  const voiceFile = req.files && req.files.voiceNote && req.files.voiceNote[0];
  return {
    attachmentPath: attachmentFile ? "/uploads/" + attachmentFile.filename : null,
    attachmentName: attachmentFile ? attachmentFile.originalname : null,
    voiceNotePath: voiceFile ? "/uploads/" + voiceFile.filename : null
  };
}

async function getNotes(req, res, next) {
  try {
    const [rows] = await pool.query(
      "SELECT id, user_id, title, content, attachment_path, attachment_name, voice_note_path, created_at, updated_at FROM notes WHERE user_id = ? ORDER BY updated_at DESC",
      [req.user.id]
    );
    return res.status(200).json({ success: true, notes: rows });
  } catch (err) {
    return next(err);
  }
}

async function createNote(req, res, next) {
  try {
    const { title, content } = req.body;
    if (!content || String(content).trim() === "") {
      return next(new AppError("Note content is required", 400));
    }
    const cleanTitle = title && String(title).trim() !== "" ? String(title).trim() : "Untitled Note";
    const media = extractMedia(req);

    const [result] = await pool.query(
      "INSERT INTO notes (user_id, title, content, attachment_path, attachment_name, voice_note_path) VALUES (?, ?, ?, ?, ?, ?)",
      [req.user.id, cleanTitle, String(content), media.attachmentPath, media.attachmentName, media.voiceNotePath]
    );
    const [rows] = await pool.query(
      "SELECT id, user_id, title, content, attachment_path, attachment_name, voice_note_path, created_at, updated_at FROM notes WHERE id = ? AND user_id = ?",
      [result.insertId, req.user.id]
    );
    return res.status(201).json({ success: true, note: rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function updateNote(req, res, next) {
  try {
    const noteId = Number(req.params.id);
    if (!Number.isInteger(noteId) || noteId <= 0) {
      return next(new AppError("Valid note ID is required", 400));
    }
    const [existing] = await pool.query(
      "SELECT id, title, content, attachment_path, attachment_name, voice_note_path FROM notes WHERE id = ? AND user_id = ?",
      [noteId, req.user.id]
    );
    if (existing.length === 0) return next(new AppError("Note not found", 404));

    const current = existing[0];
    const nextTitle =
      req.body.title !== undefined && String(req.body.title).trim() !== ""
        ? String(req.body.title).trim()
        : current.title;
    const nextContent = req.body.content !== undefined ? String(req.body.content) : current.content;
    if (String(nextContent).trim() === "") {
      return next(new AppError("Note content cannot be empty", 400));
    }

    const media = extractMedia(req);
    const nextAttachmentPath = media.attachmentPath || current.attachment_path;
    const nextAttachmentName = media.attachmentName || current.attachment_name;
    const nextVoicePath = media.voiceNotePath || current.voice_note_path;

    await pool.query(
      "UPDATE notes SET title = ?, content = ?, attachment_path = ?, attachment_name = ?, voice_note_path = ? WHERE id = ? AND user_id = ?",
      [nextTitle, nextContent, nextAttachmentPath, nextAttachmentName, nextVoicePath, noteId, req.user.id]
    );
    const [rows] = await pool.query(
      "SELECT id, user_id, title, content, attachment_path, attachment_name, voice_note_path, created_at, updated_at FROM notes WHERE id = ? AND user_id = ?",
      [noteId, req.user.id]
    );
    return res.status(200).json({ success: true, note: rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function deleteNote(req, res, next) {
  try {
    const noteId = Number(req.params.id);
    if (!Number.isInteger(noteId) || noteId <= 0) {
      return next(new AppError("Valid note ID is required", 400));
    }
    const [result] = await pool.query(
      "DELETE FROM notes WHERE id = ? AND user_id = ?",
      [noteId, req.user.id]
    );
    if (result.affectedRows === 0) return next(new AppError("Note not found", 404));
    return res.status(200).json({ success: true, message: "Note deleted successfully" });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getNotes, createNote, updateNote, deleteNote };
