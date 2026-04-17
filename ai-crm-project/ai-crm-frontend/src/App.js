import React, { useState } from "react";

function App() {
  const [formData, setFormData] = useState({
    doctor: "",
    date: "",
    time: "",
    interaction_type: "",
    attendees: "",
    topic: "",
    outcomes: "",
    follow_up: "",
    sentiment: ""
  });

  const [inputText, setInputText] = useState("");
  const [chat, setChat] = useState([]);
  const [insight, setInsight] = useState("");

  const handleGenerate = async () => {
    if (!inputText.trim()) return;

    const userMessage = inputText;

    setChat((prev) => [...prev, { role: "user", text: userMessage }]);

    setInputText("");

    try {
      const res = await fetch("http://127.0.0.1:8000/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctor: "Not Provided",
          topic: userMessage,
          interaction_type: "conversation"
        }),
      });

      const data = await res.json();

      console.log("API RAW:", data);

      let parsed = {};

      try {
        let raw = data?.structured_data;

        if (!raw) raw = {};

        while (typeof raw === "string") {
          raw = JSON.parse(raw);
        }

        parsed = raw || {};
      } catch (e) {
        console.error("Parsing error:", e);
        parsed = {};
      }

      console.log("PARSED:", parsed);

      setChat((prev) => [
        ...prev,
        {
          role: "ai",
          text: `📌 ${parsed.topic || "-"}

🧾 Summary: ${data.summary || "-"}

💡 Next Action: ${data.next_action || "-"}`
        }
      ]);

      setFormData((prev) => ({
        ...prev,
        doctor: parsed.doctor || "",
        date: parsed.date || "",
        time: parsed.time || "",
        interaction_type: parsed.interaction_type || "",
        attendees: parsed.attendees || "",
        topic: parsed.topic || "",
        outcomes: parsed.outcomes || "",
        follow_up: parsed.follow_up || "",
        sentiment: parsed.sentiment || ""
      }));

    } catch (error) {
      console.error("API ERROR:", error);
    }
  };

  // ---------------- INSIGHT FUNCTION ----------------
  const handleInsights = async () => {
    try {
      const res = await fetch("http://127.0.0.1:8000/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctor: formData.doctor || "Unknown",
          topic: "",
          interaction_type: ""
        }),
      });

      const data = await res.json();

      setInsight(data.insight || "No insight available");

      setChat((prev) => [
        ...prev,
        {
          role: "ai",
          text: `🧠 INSIGHT:\n\n${data.insight || "No insight available"}`
        }
      ]);

    } catch (err) {
      console.error("INSIGHT ERROR:", err);
    }
  };

  return (
    <div style={styles.container}>

      {/* LEFT PANEL */}
      <div style={styles.left}>
        <div style={styles.card}>

          <h2 style={styles.heading}>🧠 AI Log Interaction (CRM)</h2>

          <h4 style={styles.sectionTitle}>AI Generated Fields</h4>

          {renderInput("Doctor Name", formData.doctor)}
          {renderInput("Date", formData.date)}
          {renderInput("Time", formData.time)}
          {renderInput("Interaction Type", formData.interaction_type)}
          {renderInput("Attendees", formData.attendees)}
          {renderInput("Topic Discussed", formData.topic)}

          <h4 style={styles.sectionTitle}>Doctor Response</h4>

          {renderInput("Outcomes", formData.outcomes)}
          {renderInput("Follow Up", formData.follow_up)}

          <div style={styles.field}>
            <label style={styles.label}>Observed Sentiment</label>

            <div style={{ display: "flex", gap: "10px" }}>
              {["Positive", "Neutral", "Negative"].map((s) => (
                <label key={s} style={styles.radioLabel}>
                  <input
                    type="radio"
                    name="sentiment"
                    value={s}
                    checked={formData.sentiment === s}
                    readOnly
                  />
                  {s}
                </label>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* RIGHT PANEL */}
      <div style={styles.right}>
        <div style={styles.cardRight}>

          <h2 style={styles.heading}>💬 AI Assistant</h2>

          <div style={styles.chatBox}>
            {chat.length === 0 && (
              <div style={styles.placeholder}>
                Log interaction details here or ask for help.
              </div>
            )}

            {chat.map((msg, index) => (
              <div
                key={index}
                style={{
                  ...styles.message,
                  alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                  background: msg.role === "user" ? "#2563eb" : "#f1f5f9",
                  color: msg.role === "user" ? "#fff" : "#000"
                }}
              >
                {msg.text}
              </div>
            ))}
          </div>

          <div style={styles.inputRow}>
            <input
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Describe Interaction..."
              style={styles.chatInput}
            />

            <button onClick={handleGenerate} style={styles.chatButton}>
              ▲ Log
            </button>

            {/* ✅ INSIGHT BUTTON ADDED */}
            <button onClick={handleInsights} style={styles.chatButton}>
              🧠 Insight
            </button>
          </div>

        </div>
      </div>

    </div>
  );
}

/* ================= HELPER ================= */

function renderInput(label, value) {
  return (
    <div style={styles.field}>
      <label style={styles.label}>{label}</label>
      <input
        value={value}
        placeholder="AI will fill this"
        style={styles.input}
        readOnly
      />
    </div>
  );
}

/* ================= STYLES ================= */

const styles = {
  container: {
    display: "flex",
    height: "100vh",
    fontFamily: "Inter, sans-serif",
    background: "#f5f7fb"
  },
  left: {
    width: "60%",
    padding: "25px"
  },
  right: {
    width: "40%",
    padding: "25px"
  },
  card: {
    background: "#fff",
    padding: "30px",
    borderRadius: "12px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
    height: "100%",
    overflowY: "auto"
  },
  cardRight: {
    background: "#fff",
    padding: "20px",
    borderRadius: "12px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
    height: "100%",
    display: "flex",
    flexDirection: "column"
  },
  heading: { fontSize: "20px", marginBottom: "10px" },
  sectionTitle: {
    marginTop: "15px",
    marginBottom: "10px",
    fontSize: "14px",
    fontWeight: "700",
    color: "#2563eb"
  },
  field: { marginBottom: "10px" },
  label: {
    fontSize: "12px",
    fontWeight: "600",
    marginBottom: "4px",
    display: "block",
    color: "#333"
  },
  input: {
    width: "100%",
    padding: "9px",
    borderRadius: "8px",
    border: "1px solid #ddd",
    background: "#f9fafb",
    fontSize: "13px"
  },
  chatBox: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    overflowY: "auto",
    marginBottom: "10px",
    padding: "10px",
    background: "#f9fafb",
    borderRadius: "10px"
  },
  message: {
    padding: "10px 12px",
    borderRadius: "10px",
    maxWidth: "80%",
    fontSize: "13px"
  },
  inputRow: {
    display: "flex",
    gap: "10px"
  },
  chatInput: {
    flex: 1,
    padding: "10px",
    borderRadius: "8px",
    border: "1px solid #ccc"
  },
  chatButton: {
    padding: "10px 14px",
    background: "#2563eb",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer"
  },
  placeholder: {
    fontSize: "13px",
    color: "#777",
    background: "#fff",
    padding: "10px",
    borderRadius: "8px",
    border: "dashed 1px #ccc"
  },
  radioLabel: {
    fontSize: "13px",
    display: "flex",
    alignItems: "center",
    gap: "5px"
  }
};

export default App;
