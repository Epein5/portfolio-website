import { experience, projects } from "./resume";

// Only connect a skill to work that demonstrates it. Keep the avatar's
// compact portfolio data separate from these longer engineering notes.
const toolsByCompany: Record<string, string[]> = {
  Oncefound: ["Next.js"],
  "Perceive Now": ["LangGraph", "Azure", "LangSmith"],
  Tecnvirons: ["Python", "FastAPI", "Supabase", "RAG", "Azure"],
  "Self-employed": ["Python", "FastAPI", "Azure", "Vercel", "RAG"],
};

const companyLinks: Record<string, { website: string; linkedin: string } | undefined> = {
  Oncefound: {
    website: "https://www.oncefound.co/",
    linkedin: "https://www.linkedin.com/company/oncefound/",
  },
};

export const roles = experience.map((role) => ({
  ...role,
  id: role.company.toLowerCase().replaceAll(" ", "-"),
  skills: toolsByCompany[role.company] ?? [],
  links: companyLinks[role.company],
}));

type CaseStudy = {
  id: string;
  name: string;
  summary: string;
  problem: string;
  tradeoff: string;
  next: string;
  flow: [string, string, string];
  skills: string[];
};

const notes: Record<string, CaseStudy> = {
  "Nawap1/FlashNotes": {
    id: "flash-notes",
    name: "Flash Notes",
    summary: "Study notes, quizzes and answers with citations.",
    problem: "When I study from a stack of slides and PDFs, I want to check an answer against the exact page it came from.",
    tradeoff: "Keeping page numbers on each chunk makes citations easy to verify. A paragraph split across pages can lose context, especially after OCR.",
    next: "Compare retrieval with and without adjacent pages on questions that span two slides.",
    flow: ["PDF or slides", "OCR + ChromaDB", "Cited answer"],
    skills: ["Python", "Next.js", "TypeScript", "FastAPI", "LangChain", "RAG", "Vector databases"],
  },
  "Epein5/FlightBuddy_AgenticRAG": {
    id: "flightbuddy",
    name: "FlightBuddy",
    summary: "Flight schedules and airport information in one chat.",
    problem: "A traveller asking about a departure time needs a schedule lookup. A question about services at Tribhuvan International Airport needs a document.",
    tradeoff: "A router sends each question to SQL, document retrieval or a general model. Each path stays simple, but a routing error can send a good question to the wrong source.",
    next: "Test mixed questions that need both a flight record and an airport policy.",
    flow: ["Question", "Query router", "SQL, RAG or LLM"],
    skills: ["Python", "SQL", "RAG", "Vector databases"],
  },
  "Epein5/Liver-Tumor-Segmentation-with-LLM-Response": {
    id: "liver",
    name: "Liver Tumor Segmentation",
    summary: "CT image segmentation with visual explanations.",
    problem: "For this research prototype, I wanted to see both the predicted boundary on a CT image and the regions that influenced the model.",
    tradeoff: "An EfficientNet-UNet produces a mask. A separate attribution map helps inspect the model, but it can look convincing even when the boundary is wrong.",
    next: "Compare masks against annotated scans and break down the errors by lesion size.",
    flow: ["CT image", "EfficientNet-UNet", "Mask + heatmap"],
    skills: ["Python", "JavaScript", "FastAPI", "Azure"],
  },
  "Epein5/MultiModal-Fashion-Search": {
    id: "fashion",
    name: "Multimodal Fashion Search",
    summary: "Search a catalogue with a photo or a few words.",
    problem: "A shopper might have a reference photo but no idea what the product is called.",
    tradeoff: "CLIP maps images and text into a shared space. Similarity works across both inputs, but a close visual match can miss a detail like sleeve length.",
    next: "Compare text and image queries for the same item, then measure how often colour and cut agree.",
    flow: ["Text or photo", "CLIP embeddings", "Ranked items"],
    skills: ["Python", "CLIP"],
  },
  "Epein5/Deep-Research-Agentic-AI": {
    id: "research",
    name: "Deep Research",
    summary: "A pair of agents for web research and drafting.",
    problem: "I wanted to inspect what the system found on the web before relying on its written answer.",
    tradeoff: "LangGraph separates the Tavily search from drafting and refinement. I can inspect the handoff, but each extra pass adds latency.",
    next: "Check which claims the sources support before and after the refinement pass.",
    flow: ["Tavily search", "LangGraph", "Gemini draft"],
    skills: ["Python", "LangChain", "LangGraph", "RAG"],
  },
  "Nawap1/Video_Summarizer": {
    id: "youtube",
    name: "YouTube Summarizer",
    summary: "Video summaries that link back to the right moment.",
    problem: "A useful video summary should let me jump back to the moment someone made a claim.",
    tradeoff: "Preserving timestamps on transcript chunks makes the original passage easy to find. When captions are missing, local Whisper transcription adds processing time.",
    next: "Measure how closely each citation lands to the start of the relevant passage.",
    flow: ["Video", "Captions or Whisper", "Linked summary"],
    skills: ["Python", "FastAPI", "Next.js", "TypeScript", "LangChain", "RAG"],
  },
};

export const studies = projects.map(({ repo, video }) => ({ repo, video, ...notes[repo] }));

export const experiments = [
  {
    id: "univoice",
    name: "UniVoice",
    question: "Can a voice assistant answer campus admissions questions?",
    detail: "I fine-tuned Whisper for speech recognition and used retrieval over university documents to ground the answers. I measured transcription errors and speech quality separately.",
    skills: ["Python", "FastAPI", "LangChain", "RAG", "Vector databases"],
  },
  {
    id: "voice-interface",
    name: "Voice portfolio",
    question: "What should happen while a voice reply is loading?",
    detail: "I’m testing a version of this portfolio that shows a caption and pulls up relevant work while the audio is still being generated.",
    skills: ["TypeScript", "Next.js"],
  },
];
