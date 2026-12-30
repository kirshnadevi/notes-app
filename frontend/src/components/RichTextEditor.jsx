import { useEffect, useRef } from "react";
import Quill from "quill";
import "quill/dist/quill.snow.css";

export default function RichTextEditor({ value, onChange }) {
  const containerRef = useRef(null);
  const quillRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current || quillRef.current) return;
    const quill = new Quill(containerRef.current, {
      theme: "snow",
      placeholder: "Write your note here..."
    });
    quill.on("text-change", () => {
      onChangeRef.current(quill.root.innerHTML);
    });
    quillRef.current = quill;
  }, []);

  useEffect(() => {
    const quill = quillRef.current;
    if (!quill) return;
    const currentHtml = quill.root.innerHTML;
    if ((value || "") !== currentHtml && value !== undefined) {
      quill.root.innerHTML = value || "";
    }
  }, [value]);

  return <div ref={containerRef} />;
}
