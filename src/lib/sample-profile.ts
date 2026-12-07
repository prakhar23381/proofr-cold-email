import type { ProfileFacts } from "./types";

/** Demo profile parsed from the author's own CV (contact details removed) so evaluators can try the flow in one click. */
export const SAMPLE_PROFILE: ProfileFacts = {
  "name": "Prakhar Saxena",
  "email": "",
  "headline": "Software Engineer – Full Stack / Backend",
  "education": [
    {
      "school": "IIIT Delhi",
      "canonical": "IIIT Delhi",
      "year": "2027",
      "degree": "Bachelor of Technology in Computer Science & Design"
    }
  ],
  "companies": [
    {
      "name": "Ciena",
      "canonical": "Ciena",
      "role": "Summer Student – Product Validation Automation"
    },
    {
      "name": "Almost Gods.ai (Talnt)",
      "canonical": "Almost Gods.ai (Talnt)",
      "role": "Product Design Intern"
    }
  ],
  "skills": [
    "Python",
    "TypeScript",
    "JavaScript",
    "Java",
    "SQL",
    "React",
    "Next.js",
    "Node.js",
    "Express",
    "FastAPI",
    "Flask",
    "PostgreSQL",
    "MongoDB",
    "Redis",
    "Supabase",
    "Docker",
    "Tailwind CSS",
    "WebSockets",
    "Celery",
    "Machine Learning",
    "LLMs"
  ],
  "interests": [
    "developer-tools",
    "internal-tools",
    "analytics",
    "ai-agents",
    "hiring",
    "realtime",
    "fintech",
    "edtech",
    "indic-languages"
  ],
  "projects": [
    {
      "name": "British Auction RFQ Platform",
      "summary": "Built a real-time reverse-auction platform where auctions open, extend and force-close on exact schedules via Celery + Redis, streaming live rankings to every browser over WebSockets."
    },
    {
      "name": "Trailmark – User Analytics Platform",
      "summary": "Built a full-stack analytics platform: a dependency-free JavaScript tracker (about 3 KB), a Node.js/Express + MongoDB ingestion API, and a Next.js/React dashboard with session journeys, click heatmaps and scroll maps."
    },
    {
      "name": "Akshara – Adaptive Learning Platform",
      "summary": "Led engineering on a joint B.Tech thesis: an offline-first React/TypeScript app that adapts Devanagari practice from accuracy, latency and letter-confusion telemetry, syncing to Supabase/PostgreSQL under Row Level Security."
    }
  ],
  "links": {
    "github": "github.com/prakhar23381",
    "linkedin": "linkedin.com/in/prakharsaxena8"
  },
  "prefs": {
    "roles": [
      "Software engineering internship"
    ],
    "sectors": [],
    "cities": [],
    "stages": []
  },
  "pitch": "British Auction RFQ Platform: Built a real-time reverse-auction platform where auctions open, extend and force-close on exact schedules via Celery + Redis, streaming live rankings to every browser over WebSockets.",
  "evidence": [
    {
      "topic": "developer-tools",
      "text": "built asynchronous FastAPI services integrating Jira and Bitbucket REST APIs at Ciena",
      "source": "Ciena"
    },
    {
      "topic": "internal-tools",
      "text": "built internal validation tooling with React at Ciena",
      "source": "Ciena"
    },
    {
      "topic": "analytics",
      "text": "built a full-stack analytics platform (Trailmark)",
      "source": "Trailmark – User Analytics Platform"
    },
    {
      "topic": "hiring",
      "text": "designed workflow architecture and UX for an AI-powered Applicant Tracking System (ATS) at Almost Gods.ai (Talnt)",
      "source": "Almost Gods.ai (Talnt)"
    },
    {
      "topic": "realtime",
      "text": "built asynchronous FastAPI services integrating Jira and Bitbucket REST APIs at Ciena",
      "source": "Ciena"
    },
    {
      "topic": "fintech",
      "text": "built a real-time reverse-auction platform (British Auction RFQ Platform)",
      "source": "British Auction RFQ Platform"
    },
    {
      "topic": "edtech",
      "text": "led engineering on a joint B.Tech thesis (Akshara)",
      "source": "Akshara – Adaptive Learning Platform"
    },
    {
      "topic": "indic-languages",
      "text": "led engineering on a joint B.Tech thesis (Akshara)",
      "source": "Akshara – Adaptive Learning Platform"
    }
  ]
};
