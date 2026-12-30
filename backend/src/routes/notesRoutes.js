const express = require("express");
const { getNotes, createNote, updateNote, deleteNote } = require("../controllers/notesController");
const authenticate = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const router = express.Router();
const mediaFields = upload.fields([
  { name: "attachment", maxCount: 1 },
  { name: "voiceNote", maxCount: 1 }
]);

router.use(authenticate);
router.get("/", getNotes);
router.post("/", mediaFields, createNote);
router.put("/:id", mediaFields, updateNote);
router.delete("/:id", deleteNote);

module.exports = router;
