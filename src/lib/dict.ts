/**
 * Dictionaries used for deterministic CV extraction and matching.
 * Every alias maps to one canonical name, so "IIT-B", "IIT Bombay" and
 * "Indian Institute of Technology Bombay" all compare equal.
 */

export const SCHOOLS: Record<string, string[]> = {
  "IIT Bombay": ["iit bombay", "iitb", "iit-b", "indian institute of technology bombay", "iit mumbai"],
  "IIT Delhi": ["iit delhi", "iitd", "iit-d", "indian institute of technology delhi"],
  "IIT Madras": ["iit madras", "iitm", "iit-m", "indian institute of technology madras"],
  "IIT Kanpur": ["iit kanpur", "iitk", "iit-k", "indian institute of technology kanpur"],
  "IIT Kharagpur": ["iit kharagpur", "iit kgp", "iitkgp", "indian institute of technology kharagpur"],
  "IIT Roorkee": ["iit roorkee", "iitr", "indian institute of technology roorkee"],
  "IIT Guwahati": ["iit guwahati", "iitg", "indian institute of technology guwahati"],
  "IIT Hyderabad": ["iit hyderabad", "iith", "indian institute of technology hyderabad"],
  "IIT BHU": ["iit bhu", "iit (bhu)", "iit varanasi", "indian institute of technology (bhu)"],
  "IIIT Delhi": ["iiit delhi", "iiit-delhi", "iiitd", "iiit-d", "indraprastha institute of information technology"],
  "IIIT Hyderabad": ["iiit hyderabad", "iiit-h", "iiith", "international institute of information technology hyderabad"],
  "IIIT Bangalore": ["iiit bangalore", "iiit-b", "iiitb", "international institute of information technology bangalore"],
  "BITS Pilani": ["bits pilani", "birla institute of technology and science", "bits-pilani", "bits goa", "bits hyderabad"],
  "DTU": ["delhi technological university", "dtu", "delhi college of engineering", "dce"],
  "NSUT": ["netaji subhas university of technology", "nsut", "nsit", "netaji subhas institute of technology"],
  "NIT Trichy": ["nit trichy", "nit tiruchirappalli", "national institute of technology tiruchirappalli"],
  "NIT Warangal": ["nit warangal", "national institute of technology warangal"],
  "NIT Surathkal": ["nit surathkal", "nitk", "national institute of technology karnataka"],
  "VIT": ["vit vellore", "vellore institute of technology", "vit university"],
  "Manipal Institute of Technology": ["manipal institute of technology", "mit manipal", "manipal university"],
  "Amity University Noida": ["amity university", "amity noida"],
  "IIM Ahmedabad": ["iim ahmedabad", "iima", "indian institute of management ahmedabad"],
  "IIM Bangalore": ["iim bangalore", "iimb", "indian institute of management bangalore"],
  "IIM Calcutta": ["iim calcutta", "iimc", "indian institute of management calcutta"],
  "ISB": ["indian school of business", "isb hyderabad"],
  "IMT Ghaziabad": ["imt ghaziabad", "institute of management technology ghaziabad"],
  "Nanyang Technological University": ["nanyang technological university", "ntu singapore", "nanyang technical university"],
  "National University of Singapore": ["national university of singapore", "nus"],
  "Carnegie Mellon University": ["carnegie mellon", "cmu"],
  "Stanford University": ["stanford university", "stanford"],
  "Harvard University": ["harvard university", "harvard business school", "harvard"],
  "Harvard Law School": ["harvard law school"],
  "Penn State University": ["penn state", "pennsylvania state university"],
  "ETH Zurich": ["eth zurich", "eth zürich"],
  "MIT": ["massachusetts institute of technology"],
};

export const COMPANIES: Record<string, string[]> = {
  Google: ["google"],
  Microsoft: ["microsoft"],
  "Microsoft Research": ["microsoft research", "msr india"],
  Amazon: ["amazon", "aws"],
  Meta: ["meta", "facebook"],
  Apple: ["apple"],
  Oracle: ["oracle", "oracle cloud"],
  Atlassian: ["atlassian"],
  Adobe: ["adobe"],
  Salesforce: ["salesforce"],
  Uber: ["uber"],
  Flipkart: ["flipkart"],
  Razorpay: ["razorpay"],
  Zomato: ["zomato"],
  Swiggy: ["swiggy"],
  Ola: ["ola cabs", "olacabs", "ola electric", "ola"],
  Paytm: ["paytm"],
  PhonePe: ["phonepe"],
  CRED: ["cred"],
  Meesho: ["meesho"],
  Zepto: ["zepto"],
  Dunzo: ["dunzo"],
  Freshworks: ["freshworks", "freshdesk"],
  Zoho: ["zoho"],
  BrowserStack: ["browserstack"],
  Postman: ["postman"],
  ShareChat: ["sharechat"],
  Hotstar: ["hotstar", "disney+ hotstar"],
  Rivigo: ["rivigo"],
  "Tata 1mg": ["tata 1mg", "1mg"],
  Citi: ["citi", "citibank", "citigroup"],
  "Goldman Sachs": ["goldman sachs"],
  "JP Morgan": ["jp morgan", "jpmorgan"],
  Deloitte: ["deloitte"],
  "Bain & Company": ["bain & company", "bain and company", "bain"],
  McKinsey: ["mckinsey"],
  BCG: ["boston consulting group", "bcg"],
  Sapient: ["sapient", "publicis sapient"],
  Rubrik: ["rubrik"],
  Nutanix: ["nutanix"],
  Cisco: ["cisco"],
  Ciena: ["ciena"],
  Samsung: ["samsung"],
  Intel: ["intel"],
  Nvidia: ["nvidia"],
  Qualcomm: ["qualcomm"],
  Xilinx: ["xilinx"],
  "IBM Research": ["ibm research"],
  IBM: ["ibm"],
  ISRO: ["isro", "indian space research organisation"],
  Probo: ["probo"],
  "Almost Gods.ai (Talnt)": ["almost gods", "talnt"],
  Recruiterbox: ["recruiterbox"],
  Accel: ["accel"],
  "Teach For India": ["teach for india"],
};

export const SKILLS: Record<string, string[]> = {
  Python: ["python"],
  TypeScript: ["typescript"],
  JavaScript: ["javascript"],
  Java: ["java"],
  Go: ["golang", "go"],
  Rust: ["rust"],
  "C++": ["c\\+\\+"],
  Haskell: ["haskell"],
  SQL: ["sql"],
  React: ["react", "react.js", "reactjs"],
  "Next.js": ["next.js", "nextjs"],
  Vue: ["vue", "vue.js"],
  "Node.js": ["node.js", "nodejs", "node"],
  Express: ["express"],
  NestJS: ["nestjs"],
  FastAPI: ["fastapi"],
  Flask: ["flask"],
  Django: ["django"],
  Spring: ["spring boot", "spring"],
  PostgreSQL: ["postgresql", "postgres"],
  MongoDB: ["mongodb"],
  Redis: ["redis"],
  ClickHouse: ["clickhouse"],
  Supabase: ["supabase"],
  GraphQL: ["graphql"],
  Docker: ["docker"],
  Kubernetes: ["kubernetes", "k8s"],
  AWS: ["aws"],
  "Tailwind CSS": ["tailwind"],
  WebSockets: ["websockets", "websocket"],
  Celery: ["celery"],
  OpenTelemetry: ["opentelemetry"],
  "Machine Learning": ["machine learning", "scikit-learn", "lightgbm", "ml"],
  LLMs: ["llm", "llms", "gemini", "gpt", "large language model"],
};

/**
 * Topics: shared interest areas. The same keywords are scanned in the user's CV
 * (projects, experience) and in each startup's tags + one-liner, so an interest
 * match always has evidence on both sides.
 */
export const TOPICS: Record<string, { label: string; keywords: string[] }> = {
  "developer-tools": { label: "developer tools", keywords: ["developer tool", "devtools", "api", "apis", "rest apis", "sdk", "open-source", "open source", "graphql", "api-testing"] },
  "internal-tools": { label: "internal tools", keywords: ["internal tool", "internal tooling", "internal-tools", "low-code", "admin panel", "validation tooling"] },
  analytics: { label: "analytics and observability", keywords: ["analytics", "observability", "telemetry", "heatmap", "dashboard", "metrics", "event tracking", "tracker"] },
  data: { label: "data infrastructure", keywords: ["data pipeline", "data-catalog", "metadata", "data platform", "data-governance", "databases", "etl"] },
  "ai-agents": { label: "AI agents and LLMs", keywords: ["llm", "ai agent", "ai-agents", "agents", "gemini", "generative ai", "ai-coding", "inference", "mlops"] },
  voice: { label: "voice AI", keywords: ["voice", "speech", "voice-ai"] },
  hiring: { label: "hiring and careers", keywords: ["applicant tracking", "ats", "recruit", "hiring", "careers", "candidate", "talent", "students"] },
  realtime: { label: "real-time systems", keywords: ["real-time", "realtime", "websocket", "server-sent events", "sse", "streaming"] },
  fintech: { label: "fintech", keywords: ["payments", "fintech", "savings", "insurance", "merchant", "billing", "auction", "rfq"] },
  edtech: { label: "learning products", keywords: ["learning platform", "adaptive learning", "edtech"] },
  productivity: { label: "productivity and collaboration", keywords: ["project management", "collaboration", "productivity", "itsm", "customer-onboarding", "project-management"] },
  "indic-languages": { label: "Indian-language tech", keywords: ["devanagari", "indic", "indian languages", "hindi", "indic-languages"] },
  security: { label: "security and compliance", keywords: ["cybersecurity", "security compliance", "compliance", "soc2", "identity-governance"] },
};

export const SECTOR_LABELS: Record<string, string> = {
  ai: "AI",
  devtools: "developer tools",
  "b2b-saas": "B2B SaaS",
  data: "data",
  observability: "observability",
  infrastructure: "infrastructure",
  fintech: "fintech",
  consumer: "consumer",
  hrtech: "HR tech",
  edtech: "edtech",
  legaltech: "legal tech",
  security: "security",
  spacetech: "space tech",
  deeptech: "deep tech",
  healthtech: "health tech",
  hardware: "hardware",
  insurtech: "insurtech",
};

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Word-boundary regex for an alias (aliases already containing regex escapes are kept). */
export function aliasRegex(alias: string): RegExp {
  const body = alias.includes("\\") ? alias : escape(alias);
  return new RegExp(`(^|[^a-z0-9])${body}($|[^a-z0-9+#])`, "i");
}

export function canonicalize(name: string, dict: Record<string, string[]>): string {
  const n = name.toLowerCase().trim();
  for (const [canon, aliases] of Object.entries(dict)) {
    if (canon.toLowerCase() === n) return canon;
    if (aliases.some((a) => aliasRegex(a).test(n))) return canon;
  }
  return name.trim();
}

export function findAll(text: string, dict: Record<string, string[]>): string[] {
  const out: string[] = [];
  for (const [canon, aliases] of Object.entries(dict)) {
    if (aliases.some((a) => aliasRegex(a).test(text))) out.push(canon);
  }
  return out;
}

export function topicsIn(text: string): string[] {
  const t = text.toLowerCase();
  return Object.entries(TOPICS)
    .filter(([, v]) => v.keywords.some((k) => aliasRegex(k).test(t)))
    .map(([k]) => k);
}
