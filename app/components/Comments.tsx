"use client";
import { useEffect, useState } from "react";
type Note = { text: string; name: string };
export default function Comments({ slug }: { slug: string }) {
  const key = "dz-notes-" + slug;
  const [notes, setNotes] = useState<Note[]>([]);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("Saved in this browser only");
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(saved))
        setNotes(
          saved.filter(
            (n) => typeof n?.text === "string" && typeof n?.name === "string",
          ),
        );
    } catch {
      setNotice("Saved for this session only");
    }
  }, [key]);
  function save(list: Note[]) {
    setNotes(list);
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch {
      setNotice("Saved for this session only");
    }
  }
  return (
    <section className="comments">
      <h2>Comments</h2>
      <div className="saved">
        {notes.map(({ name, text }, i) => (
          <div key={i}>
            <button onClick={() => save(notes.filter((_, j) => i !== j))}>
              Remove
            </button>
            <b>{name}</b>
            <p>{text}</p>
          </div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!message.trim()) return;
          const author = String(
            new FormData(e.currentTarget).get("author") || "",
          ).trim();
          save([...notes, { name: author || "You", text: message.trim() }]);
          setMessage("");
          e.currentTarget.reset();
        }}
      >
        <input
          name="author"
          placeholder="Name"
          aria-label="Name"
          maxLength={60}
        />
        <textarea
          required
          maxLength={1600}
          aria-label="Your comment"
          placeholder="Leave a comment…"
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <div>
          <small>{notice}</small>
          <button disabled={!message.trim()}>Add comment</button>
        </div>
      </form>
    </section>
  );
}
