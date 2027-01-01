// Adapted from Epein5/Portfolio_Website, assets/js/data (b1177de).
export const experience = [
  {
    company: "Oncefound",
    role: "Full Stack Engineer",
    dates: "Jun 2026 – Present",
    description: "Full-time · On-site · Next.js and orchestration",
  },
  {
    company: "Perceive Now",
    role: "AI Engineer",
    dates: "Started Oct 2025",
    description:
      "I built LangGraph agents for patent analysis and market research, APIs for LLM Garden, and Azure ML pipelines that draw from over 100 patent and market data sources.",
  },
  {
    company: "Tecnvirons",
    role: "AI Engineer",
    dates: "Aug 2024 – Sep 2025",
    description:
      "I built a voice and WhatsApp agent for bookings and outbound calls. It improved first-call resolution by 40% and conversions by 35%. A FastAPI and Supabase backend cut manual processing by 30%.",
  },
  {
    company: "Self-employed",
    role: "Freelance AI Engineer",
    dates: "Apr 2023 – Jul 2024",
    description:
      "I built document assistants with OCR and retrieval, trained a model to detect liver tumors in CT scans, and deployed Python APIs with Docker and Azure.",
  },
];

export const projects = [
  {
    title: "Flash Notes",
    description: "Ask questions, make quizzes, and summarize PDFs, slides, and text files with Qwen 2.5 and Tesseract OCR.",
    stack: "Next.js, FastAPI, LangChain, ChromaDB",
    repo: "Nawap1/FlashNotes",
    video: "VfJepfmqqJw",
  },
  {
    title: "FlightBuddy AgenticRAG",
    description: "A flight search assistant that retrieves flight information in response to natural language questions.",
    stack: "LLMs, RAG, agents, SQL",
    repo: "Epein5/FlightBuddy_AgenticRAG",
    video: "Ip6P90EysO8",
  },
  {
    title: "Liver Tumor Segmentation",
    description: "A convolutional neural network identifies liver tumors in CT scans. Grad-CAM highlights the regions that influenced each prediction.",
    stack: "CNN, Grad-CAM, medical imaging",
    repo: "Epein5/Liver-Tumor-Segmentation-with-LLM-Response",
    video: "72UUyscodIo",
  },
  {
    title: "MultiModal Fashion Search",
    description: "Find clothing from a text description or a reference image using CLIP embeddings.",
    stack: "CLIP, image search",
    repo: "Epein5/MultiModal-Fashion-Search",
    video: "cIMYi6iZdOE",
  },
  {
    title: "Deep Research Agentic AI",
    description: "One agent gathers material from the web with Tavily. A second agent drafts an answer from the findings.",
    stack: "LangGraph, LangChain, RAG",
    repo: "Epein5/Deep-Research-Agentic-AI",
    video: "UuitURq9QmI",
  },
  {
    title: "YouTube Summarizer",
    description: "Transcribe a video with Whisper and turn the transcript into a short summary.",
    stack: "Speech recognition, text summarization",
    repo: "Nawap1/Video_Summarizer",
    video: "v3O2iQWEB9w",
  },
];

export const skills = [
  ["Languages and frameworks", "Python, SQL, JavaScript, TypeScript, FastAPI, Next.js"],
  ["AI-assisted coding", "Claude Code, Codex, custom MCP servers I built"],
  ["NLP and retrieval", "LangChain, LangGraph, RAG, vector databases"],
  ["Computer vision", "YOLO, CLIP"],
  ["Deployment", "Azure, Vercel"],
  ["Databases", "Supabase, PostgreSQL, MongoDB"],
  ["MLOps and monitoring", "MLflow, Great Expectations, Evidently AI, LangSmith, Sentry, Axiom"],
];

export const education = [
  {
    title: "B.Tech in Artificial Intelligence",
    institution: "Kathmandu University",
    dates: "2021 – Dec 2025",
    gpa: 3.7,
  },
  {
    title: "Fusemachines AI Fellowship",
    institution: "Fusemachines Inc.",
    dates: "Jan 2023 – Dec 2023",
  },
];

// Dates and project summaries from the awards section of public/Resume.pdf.
export const awards = [
  {
    event: "KEC Hackathon", place: "Winner", date: "Feb 2024",
    story: "I built a web and mobile app for reporting fires and potholes.",
  },
  {
    event: "KUAIC Datathon ’24", place: "Winner", date: "Jan 2024",
    story: "I looked at women’s work and land ownership in Nepal’s census.",
  },
  {
    event: "Khalisisi “Bin There, Hacked That”", place: "First runner-up", date: "Jun 2025",
    story: "I designed a waste management system to cut emissions.",
  },
];

export const profiles = [
  ["GitHub", "https://github.com/Epein5"],
  ["LinkedIn", "https://www.linkedin.com/in/aayush-gautam-25b9a5247/"],
  ["Kaggle", "https://www.kaggle.com/emperorpein"],
  ["Discord", "https://discord.com/users/epein"],
];

export const lessons = [
  {
    name: "Python", when: "After HTML & CSS", title: "I learned", accent: "Python.",
    story: "I started before college. I still use it to build APIs.",
  },
  {
    name: "Flutter", when: "At university", title: "Apps in", accent: "Flutter.",
    story: "I built the screens for mobile apps with Flutter.",
  },
  {
    name: "AI & ML", when: "Computer vision", title: "Models and", accent: "inference.",
    story: "I trained a model to spot liver tumors in CT scans.",
  },
  {
    name: "Backend", when: "At Tecnvirons", title: "Backend", accent: "APIs.",
    story: "I built a booking agent for phone calls and WhatsApp.",
  },
];

// The avatar can point at these public items. Links and details stay in the portfolio.
export const boardItems = {
  hobbies: ["Performances", "Black HEX"],
  work: experience.map(job => job.company),
  projects: projects.map(project => project.title),
  skills: skills.map(([area]) => area),
  lore: ["HTML & CSS", ...lessons.map(lesson => lesson.name), "DevOps", "Old sketches"],
  education: education.map(study => study.institution),
  awards: awards.map(({ event }) => event),
  contact: profiles.map(([profile]) => profile),
};

export type BoardTopic = keyof typeof boardItems;
export type BoardSelection = { topic: BoardTopic; focus: number };
