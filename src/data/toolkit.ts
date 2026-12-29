// The dividers have a default example for browsing without a microphone.
export const files = {
  Code: {
    stamp: "</>", context: "Oncefound", title: "Next.js", accent: "at work.",
    story: "I use Claude Code, Codex and MCP servers I built myself.",
    tools: "Python, SQL, JavaScript, TypeScript, FastAPI",
  },
  AI: {
    stamp: "AI", context: "Vision & retrieval", title: "Search by", accent: "photo.",
    story: "I used CLIP to find clothes from a photo or a description.",
    tools: "YOLO, LangChain, LangGraph, RAG",
  },
  Data: {
    stamp: "SQL", context: "Databases", title: "Booking", accent: "data.",
    story: "I used Supabase for an agent that took bookings over WhatsApp.",
    tools: "SQL, PostgreSQL, MongoDB, vector databases",
  },
  Ship: {
    stamp: "↑", context: "DevOps", title: "Deploy &", accent: "monitor.",
    story: "I deployed Python APIs on Azure with Docker.",
    tools: "Vercel, Sentry, Axiom, MLflow",
  },
};

export type Divider = keyof typeof files;
export const dividers = Object.keys(files) as Divider[];

// The voice API selects a résumé category. Key by name so reordering the
// résumé cannot send a question about databases to the deployment file.
export function fileForSkill(category: string): { divider: Divider; page: typeof files.Code } {
  switch (category) {
    case "Languages and frameworks": return {
      divider: "Code", page: {
        ...files.Code, context: "Full stack", title: "Next.js &", accent: "Python.",
        story: "I use Next.js at Oncefound. I build APIs in Python with FastAPI.",
        tools: "JavaScript, TypeScript, SQL",
      },
    };
    case "AI-assisted coding": return {
      divider: "Code", page: {
        ...files.Code, context: "Prototyping", title: "My MCP", accent: "servers.",
        story: "I build my own MCP servers. I use Claude Code and Codex to prototype.",
      },
    };
    case "NLP and retrieval": return {
      divider: "AI", page: {
        ...files.AI, context: "Retrieval", title: "Document", accent: "search.",
        story: "I used OCR and retrieval to search scanned documents.",
        tools: "RAG, LangChain, LangGraph, vector databases",
      },
    };
    case "Computer vision": return { divider: "AI", page: files.AI };
    case "Databases": return { divider: "Data", page: files.Data };
    case "Deployment": return { divider: "Ship", page: files.Ship };
    case "MLOps and monitoring": return {
      divider: "Ship", page: {
        ...files.Ship, context: "Monitoring", title: "Sentry &", accent: "Axiom.",
        story: "I use Sentry and Axiom to monitor apps.",
        tools: "MLflow, LangSmith, Evidently AI, Great Expectations",
      },
    };
    default: return { divider: "Code", page: files.Code };
  }
}
