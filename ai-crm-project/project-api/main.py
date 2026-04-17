from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

from langchain_groq import ChatGroq
from sqlalchemy import create_engine, Column, Integer, String
from sqlalchemy.orm import declarative_base, sessionmaker

import os
import json
import re

# ---------------- GROQ ----------------
os.environ["GROQ_API_KEY"] = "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"
llm = ChatGroq(model="llama-3.1-8b-instant")

# ---------------- FASTAPI ----------------
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------- INPUT ----------------
class InputText(BaseModel):
    doctor: str
    topic: str
    interaction_type: str

# ---------------- DB ----------------
engine = create_engine("sqlite:///crm.db", connect_args={"check_same_thread": False})
Base = declarative_base()
SessionLocal = sessionmaker(bind=engine)

class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True)
    doctor = Column(String)
    topic = Column(String)
    interaction_type = Column(String)
    sentiment = Column(String)
    follow_up = Column(String)

Base.metadata.create_all(bind=engine)

# ---------------- MEMORY ----------------
last_structured_data = {}

# ---------------- CLEANERS ----------------
def clean_json(text):
    try:
        text = text.strip()
        text = re.sub(r"```json|```", "", text)
        return json.loads(text)
    except:
        return {}

def clean_text_output(text):
    if not text:
        return ""
    return text.strip().replace("\n", " ")

# ---------------- EXTRACTION ----------------
def extract_crm(text: str):

    prompt = f"""
Extract CRM data from the input.

Return ONLY valid JSON.

FORMAT:
{{
 "doctor": "",
 "date": "",
 "time": "",
 "interaction_type": "",
 "attendees": "",
 "topic": "",
 "outcomes": "",
 "follow_up": "",
 "sentiment": ""
}}

RULES:
- No explanation
- No markdown
- Always return realistic values
- Never return empty JSON

INPUT:
{text}
"""

    response = llm.invoke(prompt).content
    data = clean_json(response)

    return {
        "doctor": data.get("doctor") or "Unknown Doctor",
        "date": data.get("date") or "Today",
        "time": data.get("time") or "Not specified",
        "interaction_type": data.get("interaction_type") or "conversation",
        "attendees": data.get("attendees") or "Not specified",
        "topic": data.get("topic") or text,
        "outcomes": data.get("outcomes") or "Discussion recorded",
        "follow_up": data.get("follow_up") or "No follow-up planned",
        "sentiment": (
            data.get("sentiment").capitalize()
            if data.get("sentiment", "").capitalize() in ["Positive", "Neutral", "Negative"]
            else "Neutral"
        )
    }

# ---------------- 🔥 FIXED EDIT (ONLY CHANGE) ----------------
def edit_crm(existing_data: dict, instruction: str):

    prompt = f"""
You are a strict JSON editor.

Return ONLY valid JSON.

EXISTING DATA:
{json.dumps(existing_data)}

INSTRUCTION:
{instruction}

RULES:
- Only update requested fields
- Keep everything else unchanged
- Return FULL updated JSON only
"""

    response = llm.invoke(prompt).content

    # 🔥 SAFE JSON PARSE (FIXED)
    try:
        match = re.search(r"\{.*\}", response, re.S)
        edited = json.loads(match.group()) if match else {}
    except:
        edited = {}

    final = existing_data.copy()

    if isinstance(edited, dict):
        for k, v in edited.items():
            if v is not None and v != "":
                final[k] = v

    return final

# ---------------- PROCESS API ----------------
@app.post("/process")
def process(data: InputText):

    global last_structured_data

    text = f"{data.doctor} {data.topic} {data.interaction_type}"

    # -------- EDIT FLOW --------
    if "edit" in text.lower() and last_structured_data:
        structured = edit_crm(last_structured_data, text)
    else:
        structured = extract_crm(text)

    last_structured_data = structured

    # -------- SUMMARY --------
    try:
        summary_response = llm.invoke(f"""
You are a medical CRM assistant.

Return ONLY 2 short lines summary.
No explanation. No formatting.

TEXT:
{text}
""")
        summary = clean_text_output(summary_response.content)

    except:
        summary = "Summary not available."

    # -------- SUGGESTION --------
    try:
        suggestion_response = llm.invoke(f"""
You are a medical CRM AI assistant.

Give ONLY ONE next best action.
Max 1 line.
No explanation.

TEXT:
{text}
""")
        suggestion = clean_text_output(suggestion_response.content)

    except:
        suggestion = "No suggestion available."

    # -------- SAVE TO DB --------
    db = SessionLocal()
    db.add(Interaction(
        doctor=structured["doctor"],
        topic=structured["topic"],
        interaction_type=structured["interaction_type"],
        sentiment=structured["sentiment"],
        follow_up=structured["follow_up"]
    ))
    db.commit()
    db.close()

    return {
        "structured_data": structured,
        "summary": summary,
        "next_action": suggestion
    }

# ---------------- INSIGHT TOOL ----------------
@app.post("/insights")
def insights(data: InputText):

    db = SessionLocal()
    records = db.query(Interaction).filter(
        Interaction.doctor == data.doctor
    ).all()
    db.close()

    history_text = "\n".join([
        f"{r.topic} | {r.interaction_type} | {r.sentiment}"
        for r in records
    ])

    if not history_text:
        return {"doctor": data.doctor, "insight": "No interaction history found."}

    response = llm.invoke(f"""
You are a senior pharma CRM strategist.

Analyze doctor's interaction history and return:

1. Pattern insight (1 line)
2. Engagement strategy (1 line)

DATA:
{history_text}
""")

    return {
        "doctor": data.doctor,
        "insight": clean_text_output(response.content)
    }

# ---------------- HEALTH CHECK ----------------
@app.get("/")
def home():
    return {"message": "CRM API is working successfully 🚀"}
