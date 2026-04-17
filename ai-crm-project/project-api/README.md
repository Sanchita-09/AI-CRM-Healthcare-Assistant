#  AI-First CRM HCP Interaction Module

## Project Overview
This project is an AI-powered CRM module designed for logging healthcare professional (HCP) interactions. It uses AI to automatically generate insights such as sentiment analysis, interaction outcomes, follow-up suggestions, and structured summaries.

---

##  Features

- Log doctor/HCP interactions
- AI-generated interaction summary
- Sentiment analysis (Positive / Neutral / Negative)
- Automated outcomes extraction
- Follow-up suggestions
- Interaction history view
- Clean and responsive UI


## Tech Stack

- Frontend: React (or HTML/CSS/JS)
- Backend: FastAPI (Python)
- AI Integration: LLM-based processing
- Database: PostgreSQL (planned / optional)


##  Database Note
PostgreSQL was planned for persistent storage of interaction history. Due to local setup issues, temporary storage or in-memory handling is used for demonstration purposes.

## 🔗 GitHub Repository
https://github.com/Sanchita-09/AI-CRM-Healthcare-Assistant


## Screenshots

### Dashboard
![Dashboard](../screenshots/dashboard_interface.png)

### Log Interaction Form
![Log Interaction](../screenshots/form.png)

### AI Response Output
![AI Response](../screenshots/ai-chat.png)

### Working
![AI Response](../screenshots/working.png)

##  How to Run

### Backend
# Step 1: Go to your project folder
cd project-api

# step 2: Install dependencies:
pip install fastapi uvicorn

# step 3:Run the server:
uvicorn main:app --reload

# step 4:Open in browser:
http://127.0.0.1:8000/docs


### Frontend
# Step 1: Go to your project folder
cd ai-crm-frontend

# step 2: Install dependencies:
npm install

# step 3:Run the server:
npm start

### Future Improvements
Full PostgreSQL integration
User authentication system
Advanced analytics dashboard
Real-time AI suggestions