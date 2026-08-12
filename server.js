import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env variables manually for zero-dependency portability
const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  envContent.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#")) {
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx !== -1) {
        const key = trimmed.slice(0, eqIdx).trim();
        const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
        if (key && !process.env[key]) process.env[key] = val;
      }
    }
  });
}

const PORT = Number(process.env.PORT) || 3000;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY?.trim() || "";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim() || "";
const OPENAI_MODEL = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

const roles = {
  frontend: "Frontend Developer",
  backend: "Backend Developer",
  fullstack: "Full Stack Developer",
  data: "Data Analyst",
  ai: "AI / Generative AI Engineer",
  software: "Software Engineer",
  devops: "DevOps / Cloud Engineer",
  mobile: "Mobile App Developer (iOS/Android)",
  cybersecurity: "Cybersecurity Engineer",
  product: "Technical Product Manager"
};

const personalities = {
  standard: "Standard Technical Interviewer (Balanced & Professional)",
  strict: "Strict FAANG Principal Engineer (Demanding, focuses on scalability, edge cases & trade-offs)",
  encouraging: "Supportive AI Interview Coach (Constructive, encouraging, emphasizes growth)"
};

const normalize = (q) => String(q || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

function parseJSON(text) {
  const str = String(text || "").trim();
  const jsonMatch = str.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("No JSON object found in response");
  return JSON.parse(jsonMatch[0]);
}

async function callOpenAI(messages, model = OPENAI_MODEL) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      response_format: { type: "json_object" }
    })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `OpenAI API Error ${res.status}`);
  }
  const data = await res.json();
  return data.choices[0]?.message?.content || "";
}

async function callGemini(promptText) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: { responseMimeType: "application/json" }
    })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `Gemini API Error ${res.status}`);
  }
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

async function generateLLMQuestions({ role, difficulty, count, personality, excluded }) {
  const roleName = roles[role] || role;
  const personaDesc = personalities[personality] || personalities.standard;
  const used = excluded.slice(-100);

  const prompt = `You are InterviewAI, acting as a ${personaDesc}.
Generate exactly ${count} distinct technical interview questions for a ${roleName} position at ${difficulty.toUpperCase()} level.
Questions must match the interviewer personality tone.
Include conceptual, coding, scenario, debugging, and system-design question types.
Do NOT repeat or paraphrase any excluded questions listed below.

Return ONLY valid JSON matching this schema:
{
  "questions": [
    {
      "question": "Clear technical question text...",
      "type": "conceptual|coding|scenario|debugging|system-design",
      "skills": ["Skill 1", "Skill 2"],
      "difficulty": "${difficulty}"
    }
  ]
}

Excluded Questions:
${used.length ? used.map((q, i) => `${i + 1}. ${q}`).join("\n") : "None"}`;

  let rawText = "";
  if (OPENAI_API_KEY) {
    rawText = await callOpenAI([
      { role: "system", content: "You output strict valid JSON only." },
      { role: "user", content: prompt }
    ]);
  } else if (GEMINI_API_KEY) {
    rawText = await callGemini(prompt);
  } else {
    return generateDemoQuestions({ role, difficulty, count, excluded });
  }

  const parsed = parseJSON(rawText);
  if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
    throw new Error("Invalid question structure returned from AI.");
  }
  return parsed.questions.slice(0, count);
}

async function evaluateLLMAnswer({ role, difficulty, question, answer, personality }) {
  const roleName = roles[role] || role;
  const personaDesc = personalities[personality] || personalities.standard;

  const prompt = `You are an expert technical interviewer acting as a ${personaDesc} for a ${roleName} candidate.
Evaluate the candidate's answer for the following ${difficulty.toUpperCase()} difficulty question.

Question: "${question}"
Candidate Answer: "${answer}"

Rate strictly from 0 to 10 for:
- Correctness (technical accuracy)
- Depth (thoroughness, trade-offs, edge cases)
- Clarity (communication, structure)
- Practical Thinking (real-world application, system design/architecture mindset)

Return ONLY valid JSON:
{
  "score": 8.5,
  "correctness": 9.0,
  "depth": 8.0,
  "clarity": 8.5,
  "practicalThinking": 8.5,
  "verdict": "Excellent|Strong|Good|Needs Improvement|Weak",
  "feedback": "Detailed overall assessment...",
  "strengths": ["Key strength 1", "Key strength 2"],
  "improvements": ["Specific improvement 1", "Specific improvement 2"],
  "idealAnswer": "Comprehensive model technical answer illustrating best practices..."
}`;

  let rawText = "";
  if (OPENAI_API_KEY) {
    rawText = await callOpenAI([
      { role: "system", content: "You output strict valid JSON only." },
      { role: "user", content: prompt }
    ]);
  } else if (GEMINI_API_KEY) {
    rawText = await callGemini(prompt);
  } else {
    return evaluateDemoAnswer({ role, difficulty, question, answer });
  }

  const parsed = parseJSON(rawText);
  for (const k of ["score", "correctness", "depth", "clarity", "practicalThinking"]) {
    parsed[k] = Math.max(0, Math.min(10, Number(parsed[k]) || 0));
  }
  return parsed;
}

// Fallback Demo Questions Generator
const demoBank = {
  frontend: [
    { question: "Explain how React's Fiber reconciler architecture handles async rendering priority and interruptible work compared to the old Stack reconciler.", type: "conceptual", skills: ["React", "Virtual DOM", "Performance"], difficulty: "hard" },
    { question: "Implement a custom JavaScript debounce function that supports leading and trailing options, and provide a cancellation method.", type: "coding", skills: ["JavaScript", "Async", "Closure"], difficulty: "medium" },
    { question: "How would you diagnose and optimize a Web Vitals Largest Contentful Paint (LCP) regression caused by client-side render-blocking resources?", type: "scenario", skills: ["Web Vitals", "Performance", "Optimization"], difficulty: "medium" },
    { question: "Debug a memory leak in a Single Page App where SPA page navigation increases JS Heap memory without garbage collection.", type: "debugging", skills: ["Chrome DevTools", "Memory Leaks", "JavaScript"], difficulty: "hard" },
    { question: "Design a scalable Micro-Frontend micro-app routing architecture with shared state management and CSS isolation.", type: "system-design", skills: ["Architecture", "Micro-Frontends", "CSS Isolation"], difficulty: "hard" },
    { question: "What is the difference between microtasks and macrotasks in the JavaScript Event Loop?", type: "conceptual", skills: ["Event Loop", "Asynchronous JS"], difficulty: "easy" }
  ],
  backend: [
    { question: "How do you prevent SQL injection and connection pool exhaustion under high concurrent load in a Node.js microservice?", type: "scenario", skills: ["Node.js", "SQL", "Security"], difficulty: "medium" },
    { question: "Write a thread-safe distributed rate-limiter algorithm using Redis sliding logs or token buckets.", type: "coding", skills: ["Redis", "Algorithms", "Concurrency"], difficulty: "hard" },
    { question: "Compare Database Indexing strategies: B-Trees vs Hash Indexes vs LSM Trees for high-throughput write workloads.", type: "conceptual", skills: ["Databases", "Indexing", "Storage Engine"], difficulty: "hard" },
    { question: "Debug a cascading backend timeout failure triggered when a downstream third-party REST API responds slowly.", type: "debugging", skills: ["Circuit Breaker", "Resilience", "Observability"], difficulty: "medium" },
    { question: "Design an Event-Driven Notification System handling 50,000 real-time push notifications per second with idempotency.", type: "system-design", skills: ["Kafka", "System Design", "Scalability"], difficulty: "hard" }
  ],
  fullstack: [
    { question: "Design an end-to-end OAuth2.0 authentication flow with JWT access/refresh tokens, HttpOnly cookies, and CSRF protection.", type: "system-design", skills: ["Security", "OAuth2", "JWT"], difficulty: "hard" },
    { question: "Implement a WebSocket server connection pool with heartbeats and automatic fallback to HTTP Long Polling.", type: "coding", skills: ["WebSockets", "Node.js", "Resilience"], difficulty: "medium" },
    { question: "How does Server-Side Rendering (SSR) in Next.js hydrate state, and how do server vs client components interact?", type: "conceptual", skills: ["Next.js", "SSR", "Hydration"], difficulty: "medium" },
    { question: "Debug a CORS preflight policy failure occurring only on state-mutating HTTP PUT requests with custom headers.", type: "debugging", skills: ["HTTP", "CORS", "API Security"], difficulty: "easy" }
  ],
  ai: [
    { question: "Explain Retrieval-Augmented Generation (RAG) architecture and techniques to mitigate hallucination using vector embeddings and reranking.", type: "conceptual", skills: ["LLM", "RAG", "Embeddings"], difficulty: "hard" },
    { question: "How do you optimize LLM inference latency using quantization (INT8/FP16), KV caching, and speculative decoding?", type: "scenario", skills: ["Inference", "Quantization", "Optimization"], difficulty: "hard" },
    { question: "Implement a cosine similarity function in JavaScript or Python to compute top-K document relevance vectors.", type: "coding", skills: ["Vector Search", "Math", "AI"], difficulty: "medium" },
    { question: "Debug an issue where an LLM agent gets stuck in an infinite tool calling loop during agentic workflow execution.", type: "debugging", skills: ["AI Agents", "Function Calling", "Debugging"], difficulty: "medium" }
  ],
  default: [
    { question: "Explain how Garbage Collection algorithms work in modern JavaScript V8 engines.", type: "conceptual", skills: ["V8", "Memory", "JS"], difficulty: "medium" },
    { question: "Design a URL Shortener service capable of scaling to 1 billion links with low latency read caching.", type: "system-design", skills: ["System Design", "Caching", "Databases"], difficulty: "hard" },
    { question: "Implement an LRU (Least Recently Used) cache with O(1) time complexity for get and put operations.", type: "coding", skills: ["Data Structures", "Hashmap", "LinkedList"], difficulty: "hard" }
  ]
};

function generateDemoQuestions({ role, difficulty, count, excluded }) {
  const bank = demoBank[role] || demoBank.default;
  const usedSet = new Set(excluded.map(normalize));
  let available = bank.filter(q => !usedSet.has(normalize(q.question)));
  if (available.length < count) available = bank; // fallback to full bank if depleted

  return available.slice(0, count).map(q => ({
    ...q,
    difficulty: difficulty || q.difficulty
  }));
}

function evaluateDemoAnswer({ role, difficulty, question, answer }) {
  const len = answer.trim().length;
  const score = Math.min(10, Math.max(4, Math.round((len / 120) * 10) / 10 + 3.5));
  const correctness = Math.min(10, +(score * 0.95).toFixed(1));
  const depth = Math.min(10, +(score * 0.90).toFixed(1));
  const clarity = Math.min(10, +(score * 0.98).toFixed(1));
  const practicalThinking = Math.min(10, +(score * 0.92).toFixed(1));

  let verdict = "Good";
  if (score >= 8.5) verdict = "Excellent";
  else if (score >= 7.5) verdict = "Strong";
  else if (score < 6) verdict = "Needs Improvement";

  return {
    score,
    correctness,
    depth,
    clarity,
    practicalThinking,
    verdict,
    feedback: `Solid answer provided for ${roles[role] || role} level question. You demonstrated clear understanding of core technical principles with room to expand on concrete trade-offs and edge case handling.`,
    strengths: [
      "Addressed the core mechanism clearly",
      "Good structure and technical terminology",
      "Practical approach to problem solving"
    ],
    improvements: [
      "Include explicit performance or complexity metrics (O(N), latency impact)",
      "Discuss potential failure modes or fallback strategies under edge case conditions"
    ],
    idealAnswer: `An ideal response should clearly articulate: 1) Core architecture & theory, 2) Step-by-step implementation mechanics, 3) Specific trade-offs, scalability considerations, and real-world failure mitigation strategies.`
  };
}

// Mappings for MIME content types
const mimeTypes = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;

  // JSON helper
  const sendJSON = (statusCode, obj) => {
    res.writeHead(statusCode, { "Content-Type": "application/json" });
    res.end(JSON.stringify(obj));
  };

  // Parse Body helper
  const getBody = () => new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => body += chunk);
    req.on("end", () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch (e) { resolve({}); }
    });
    req.on("error", reject);
  });

  // API Routes
  if (pathname === "/api/health" && req.method === "GET") {
    const isConfigured = Boolean(OPENAI_API_KEY || GEMINI_API_KEY);
    const provider = OPENAI_API_KEY ? "OpenAI API" : (GEMINI_API_KEY ? "Gemini API" : "Interactive Demo Engine");
    return sendJSON(200, {
      ok: true,
      llmConfigured: isConfigured,
      provider,
      model: OPENAI_API_KEY ? OPENAI_MODEL : (GEMINI_API_KEY ? "gemini-2.5-flash" : "Demo Engine")
    });
  }

  if (pathname === "/api/questions" && req.method === "POST") {
    try {
      const body = await getBody();
      const { role, difficulty, count = 5, personality = "standard", excludedQuestions = [] } = body;
      if (!role || !difficulty) {
        return sendJSON(400, { error: "Role and difficulty are required." });
      }
      const n = Math.min(Math.max(Number(count) || 5, 3), 10);
      const questions = await generateLLMQuestions({
        role,
        difficulty,
        count: n,
        personality,
        excluded: Array.isArray(excludedQuestions) ? excludedQuestions : []
      });
      return sendJSON(200, { questions });
    } catch (e) {
      console.error("Question Generation Error:", e);
      return sendJSON(500, { error: e.message || "Failed to generate interview questions." });
    }
  }

  if (pathname === "/api/evaluate" && req.method === "POST") {
    try {
      const body = await getBody();
      const { role, difficulty, question, answer, personality = "standard" } = body;
      if (!role || !difficulty || !question || !answer?.trim()) {
        return sendJSON(400, { error: "Role, difficulty, question, and answer are required." });
      }
      if (answer.trim().length < 8) {
        return sendJSON(400, { error: "Please provide a more complete answer (at least 8 characters)." });
      }
      const result = await evaluateLLMAnswer({
        role,
        difficulty,
        question,
        answer: answer.trim(),
        personality
      });
      return sendJSON(200, result);
    } catch (e) {
      console.error("Answer Evaluation Error:", e);
      return sendJSON(500, { error: e.message || "Failed to evaluate answer." });
    }
  }

  // Static File Serving
  let filePath = path.join(__dirname, "public", pathname === "/" ? "index.html" : pathname);
  
  // Security check: ensure path stays inside public directory
  const publicDir = path.join(__dirname, "public");
  if (!filePath.startsWith(publicDir)) {
    filePath = path.join(publicDir, "index.html");
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      filePath = path.join(publicDir, "index.html");
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[ext] || "text/html";
    fs.readFile(filePath, (readErr, content) => {
      if (readErr) {
        res.writeHead(500);
        res.end("Internal Server Error");
        return;
      }
      res.writeHead(200, { "Content-Type": contentType });
      res.end(content);
    });
  });
});

server.listen(PORT, () => {
  const provider = OPENAI_API_KEY ? `OpenAI (${OPENAI_MODEL})` : (GEMINI_API_KEY ? "Gemini (gemini-2.5-flash)" : "Demo Mode");
  console.log(`====================================================`);
  console.log(` InterviewAI Advanced Platform Running!`);
  console.log(` URL: http://localhost:${PORT}`);
  console.log(` Mode: ${provider}`);
  console.log(`====================================================`);
});
