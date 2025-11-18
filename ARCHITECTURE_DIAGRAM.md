# System Architecture Diagrams

## 📐 Visual Architecture Documentation

---

## 1. High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                             │
│                                                                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐       │
│  │   Web    │  │  Mobile  │  │   CLI    │  │   API    │       │
│  │   App    │  │   App    │  │  Client  │  │  Client  │       │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘       │
│       └─────────────┴─────────────┴─────────────┘               │
│                          │                                       │
│                   HTTP/HTTPS (JSON)                              │
└──────────────────────────┼──────────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│                      API GATEWAY LAYER                           │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │              Express.js Server (app.js)                    │ │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  │ │
│  │  │   CORS   │  │   JSON   │  │  Input   │  │  Error   │  │ │
│  │  │  Middle  │  │  Parser  │  │  Valid   │  │ Handler  │  │ │
│  │  │   ware   │  │          │  │  ation   │  │          │  │ │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘  │ │
│  │                                                            │ │
│  │  Endpoints:                                                │ │
│  │  • GET  /           → Health Check                        │ │
│  │  • POST /api/chat   → Chat Endpoint                       │ │
│  └────────────────────────────────────────────────────────────┘ │
└──────────────────────────┬──────────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│                      AGENT ORCHESTRATION LAYER                   │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │              Central Router Agent                          │ │
│  │         (agents/centralAgent.js)                           │ │
│  │                                                            │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │ │
│  │  │   Intent     │  │   Greeting   │  │   Session    │   │ │
│  │  │ Classifier   │  │   Detector   │  │   Manager    │   │ │
│  │  └──────────────┘  └──────────────┘  └──────────────┘   │ │
│  │                                                            │ │
│  │  Uses: Claude Sonnet 4.5 (via LangChain)                  │ │
│  └────────────┬───────────────┬───────────────┬──────────────┘ │
│               │               │               │                 │
│      ┌────────▼────────┐ ┌───▼────────┐ ┌───▼────────┐       │
│      │   Tracking      │ │   Pickup   │ │ Dashboard  │       │
│      │     Agent       │ │   Agent    │ │   Agent    │       │
│      │ (trackingAgent) │ │(pickupAgent)│ │(dashboardAgent)│   │
│      └────────┬────────┘ └───┬────────┘ └───┬────────┘       │
└───────────────┼──────────────┼──────────────┼─────────────────┘
                │              │              │
┌───────────────▼──────────────▼──────────────▼─────────────────┐
│                         TOOL LAYER                              │
│                                                                  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐    │
│  │   Tracking   │    │    Pickup    │    │  Dashboard   │    │
│  │     Tool     │    │     Tool     │    │     Tool     │    │
│  │              │    │              │    │              │    │
│  │ • Schema     │    │ • Schema     │    │ • Schema     │    │
│  │ • Config     │    │ • Config     │    │ • Config     │    │
│  │ • Executor   │    │ • Executor   │    │ • Executor   │    │
│  └──────┬───────┘    └──────┬───────┘    └──────┬───────┘    │
│         └──────────────────┬┴──────────────────┬─┘            │
└────────────────────────────┼───────────────────┼──────────────┘
                             │                   │
┌────────────────────────────▼───────────────────▼──────────────┐
│                    EXECUTION LAYER                              │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐│
│  │         Dynamic Tool Executor (dynamicToolExecutor.js)     ││
│  │                                                            ││
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ ││
│  │  │   URL    │  │  Query   │  │  Body    │  │  Header  │ ││
│  │  │ Template │  │  Params  │  │  Builder │  │  Merger  │ ││
│  │  │ Resolver │  │ Injector │  │          │  │          │ ││
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘ ││
│  │                                                            ││
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ ││
│  │  │  Retry   │  │  Cache   │  │ Response │  │  Error   │ ││
│  │  │  Logic   │  │  Manager │  │  Parser  │  │ Handler  │ ││
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘ ││
│  └────────────────────────────────────────────────────────────┘│
└────────────────────────────┬───────────────────────────────────┘
                             │
┌────────────────────────────▼───────────────────────────────────┐
│                      MEMORY LAYER                               │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐│
│  │         Session Memory Manager (sessionMemory.js)          ││
│  │                                                            ││
│  │  ┌──────────────────────┐  ┌──────────────────────┐      ││
│  │  │  Conversation        │  │  Tool Response       │      ││
│  │  │  History             │  │  Cache               │      ││
│  │  │                      │  │                      │      ││
│  │  │ • HumanMessage       │  │ • By Signature       │      ││
│  │  │ • AIMessage          │  │ • By Tool Name       │      ││
│  │  │ • SystemMessage      │  │ • Timestamp          │      ││
│  │  └──────────────────────┘  └──────────────────────┘      ││
│  │                                                            ││
│  │  Storage: In-Memory Maps (userId → SessionData)           ││
│  └────────────────────────────────────────────────────────────┘│
└────────────────────────────────────────────────────────────────┘
                             │
┌────────────────────────────▼───────────────────────────────────┐
│                   EXTERNAL SERVICES LAYER                       │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │  Anthropic   │  │   Pegasus    │  │  Logistics   │         │
│  │    Claude    │  │  Logistics   │  │     APIs     │         │
│  │     API      │  │     API      │  │   (Mock)     │         │
│  │              │  │              │  │              │         │
│  │ • Intent     │  │ • Tracking   │  │ • Pickup     │         │
│  │   Class.     │  │   Data       │  │ • Dashboard  │         │
│  │ • Response   │  │              │  │              │         │
│  │   Gen.       │  │              │  │              │         │
│  └──────────────┘  └──────────────┘  └──────────────┘         │
└────────────────────────────────────────────────────────────────┘
```

---

## 2. Request Flow Diagram

```
┌─────────┐
│  User   │
└────┬────┘
     │ 1. POST /api/chat
     │    { userId, message, bearerToken }
     ▼
┌─────────────────┐
│ Express Server  │
│   (app.js)      │
└────┬────────────┘
     │ 2. Validate Input
     │    (userId, message, bearerToken)
     ▼
┌─────────────────┐
│ Session Memory  │
│  getOrCreate    │
└────┬────────────┘
     │ 3. Load/Create Session
     │    • Conversation History
     │    • Tool Response Cache
     ▼
┌─────────────────────┐
│  Central Agent      │
│  (Router)           │
└────┬────────────────┘
     │ 4. Check if Greeting
     │    ├─ Yes → Return Welcome Message
     │    └─ No  → Continue
     ▼
┌─────────────────────┐
│  LLM Call (Claude)  │
│  Intent Classifier  │
└────┬────────────────┘
     │ 5. Classify Intent
     │    → "tracking" | "pickup" | "dashboard"
     ▼
┌─────────────────────┐
│  Route to Agent     │
│  Based on Intent    │
└────┬────────────────┘
     │
     ├─────────────────┬─────────────────┐
     ▼                 ▼                 ▼
┌──────────┐    ┌──────────┐    ┌──────────┐
│ Tracking │    │  Pickup  │    │Dashboard │
│  Agent   │    │  Agent   │    │  Agent   │
└────┬─────┘    └────┬─────┘    └────┬─────┘
     │               │               │
     │ 6. Check Memory Cache         │
     │    ├─ Hit  → Use Cached Data  │
     │    └─ Miss → Call Tool        │
     ▼               ▼               ▼
┌──────────┐    ┌──────────┐    ┌──────────┐
│ Tool     │    │ Tool     │    │ Tool     │
│ Executor │    │ Executor │    │ Executor │
└────┬─────┘    └────┬─────┘    └────┬─────┘
     │               │               │
     │ 7. Execute HTTP Request       │
     │    (with retry logic)         │
     ▼               ▼               ▼
┌──────────────────────────────────────┐
│       External Logistics APIs        │
└────┬─────────────────────────────────┘
     │ 8. API Response
     ▼
┌──────────────────────────────────────┐
│       Cache Response in Memory       │
└────┬─────────────────────────────────┘
     │ 9. Format Response
     │    • Text (conversational)
     │    • Events (UI actions)
     │    • Raw Data (optional)
     ▼
┌──────────────────────────────────────┐
│       Save to Conversation History   │
└────┬─────────────────────────────────┘
     │ 10. Return JSON Response
     ▼
┌─────────┐
│  User   │
└─────────┘
```

---

## 3. Agent Decision Flow

```
                    ┌─────────────────┐
                    │  User Message   │
                    └────────┬────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │ Central Agent   │
                    │  (Router)       │
                    └────────┬────────┘
                             │
                ┌────────────┴────────────┐
                │                         │
                ▼                         ▼
        ┌───────────────┐         ┌───────────────┐
        │ First Message?│         │ Has Shipment  │
        │               │         │    Number?    │
        └───┬───────────┘         └───┬───────────┘
            │                         │
    ┌───────┴────────┐        ┌───────┴────────┐
    │                │        │                │
    ▼                ▼        ▼                ▼
┌────────┐    ┌──────────┐ ┌──────┐    ┌──────────┐
│Greeting│    │ Classify │ │ Yes  │    │ Classify │
│Message │    │  Intent  │ │      │    │  Intent  │
└────────┘    └────┬─────┘ └──┬───┘    └────┬─────┘
                   │           │             │
         ┌─────────┼───────────┼─────────────┤
         │         │           │             │
         ▼         ▼           ▼             ▼
    ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐
    │Tracking │ │ Pickup  │ │Dashboard│ │ Default │
    │  Agent  │ │  Agent  │ │  Agent  │ │(Tracking)│
    └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘
         │           │           │           │
         └───────────┴───────────┴───────────┘
                         │
                         ▼
                ┌─────────────────┐
                │  Agent Process  │
                │   & Respond     │
                └─────────────────┘
```

---

## 4. Memory & Caching Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    SESSION MEMORY SYSTEM                     │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                      User Sessions Map                       │
│                 Map<userId, SessionMemory>                   │
│                                                              │
│  userId: "user123" ──────────────────────────────────────┐  │
│                                                           │  │
│  ┌────────────────────────────────────────────────────┐  │  │
│  │              SessionMemory Object                  │  │  │
│  │                                                     │  │  │
│  │  ┌──────────────────────────────────────────────┐ │  │  │
│  │  │      Conversation History                    │ │  │  │
│  │  │  (InMemoryChatMessageHistory)                │ │  │  │
│  │  │                                               │ │  │  │
│  │  │  • HumanMessage: "Track 123456"              │ │  │  │
│  │  │  • AIMessage: "Your shipment is..."          │ │  │  │
│  │  │  • HumanMessage: "What's the shipper?"       │ │  │  │
│  │  │  • AIMessage: "The shipper is..."            │ │  │  │
│  │  └──────────────────────────────────────────────┘ │  │  │
│  │                                                     │  │  │
│  │  ┌──────────────────────────────────────────────┐ │  │  │
│  │  │      Tool Response Cache                     │ │  │  │
│  │  │  (By Tool Name)                              │ │  │  │
│  │  │                                               │ │  │  │
│  │  │  "tracking_tool": {                          │ │  │  │
│  │  │    input: {                                  │ │  │  │
│  │  │      shipmentNumber: "123456",               │ │  │  │
│  │  │      shipmentType: "D"                       │ │  │  │
│  │  │    },                                        │ │  │  │
│  │  │    output: {                                 │ │  │  │
│  │  │      status: "In Transit",                   │ │  │  │
│  │  │      origin: "Delhi",                        │ │  │  │
│  │  │      ...                                     │ │  │  │
│  │  │    },                                        │ │  │  │
│  │  │    timestamp: 1700000000000                  │ │  │  │
│  │  │  }                                           │ │  │  │
│  │  └──────────────────────────────────────────────┘ │  │  │
│  │                                                     │  │  │
│  │  lastTool: "tracking_tool"                         │  │  │
│  └─────────────────────────────────────────────────────┘  │  │
└──────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    Session Data Map                          │
│              Map<sessionId, SessionData>                     │
│                                                              │
│  sessionId: "user123" ───────────────────────────────────┐  │
│                                                           │  │
│  ┌────────────────────────────────────────────────────┐  │  │
│  │              SessionData Object                    │  │  │
│  │                                                     │  │  │
│  │  toolResponses: {                                  │  │  │
│  │    "tracking_tool": { input, output, timestamp }   │  │  │
│  │  }                                                  │  │  │
│  │                                                     │  │  │
│  │  lastTool: "tracking_tool"                         │  │  │
│  └─────────────────────────────────────────────────────┘  │  │
└──────────────────────────────────────────────────────────────┘

Cache Lookup Flow:
1. Check toolResponses[toolName] → Fast lookup
2. Check requestSignature cache → Deduplication
3. If miss → Call API → Cache result
```

---

## 5. Tool Execution Pipeline

```
┌─────────────────────────────────────────────────────────────┐
│                   TOOL EXECUTION FLOW                        │
└─────────────────────────────────────────────────────────────┘

Agent calls tool.func()
         │
         ▼
┌─────────────────────┐
│  Input Validation   │
│  (Zod Schema)       │
└────────┬────────────┘
         │
         ▼
┌─────────────────────┐
│  Cache Lookup       │
│  (Request Sig)      │
└────┬────────────────┘
     │
     ├─── Cache Hit ────────────────────────┐
     │                                      │
     └─── Cache Miss                        │
         │                                  │
         ▼                                  │
┌─────────────────────┐                    │
│  Build URL          │                    │
│  {param} → value    │                    │
└────────┬────────────┘                    │
         │                                  │
         ▼                                  │
┌─────────────────────┐                    │
│  Add Query Params   │                    │
│  ?key=value         │                    │
└────────┬────────────┘                    │
         │                                  │
         ▼                                  │
┌─────────────────────┐                    │
│  Build Body         │                    │
│  JSON.stringify     │                    │
└────────┬────────────┘                    │
         │                                  │
         ▼                                  │
┌─────────────────────┐                    │
│  Merge Headers      │                    │
│  + Bearer Token     │                    │
└────────┬────────────┘                    │
         │                                  │
         ▼                                  │
┌─────────────────────┐                    │
│  HTTP Request       │                    │
│  (fetch)            │                    │
└────────┬────────────┘                    │
         │                                  │
         ├─── Success ──┐                  │
         │              │                  │
         └─── Failure   │                  │
              │         │                  │
              ▼         │                  │
      ┌──────────────┐  │                  │
      │ Retry Logic  │  │                  │
      │ (Exponential │  │                  │
      │  Backoff)    │  │                  │
      └──────┬───────┘  │                  │
             │          │                  │
             └──────────┘                  │
                  │                        │
                  ▼                        │
         ┌─────────────────────┐           │
         │  Parse Response     │           │
         │  (JSON/Text)        │           │
         └────────┬────────────┘           │
                  │                        │
                  ▼                        │
         ┌─────────────────────┐           │
         │  Cache Result       │           │
         │  (Dual Storage)     │           │
         └────────┬────────────┘           │
                  │                        │
                  └────────────────────────┘
                           │
                           ▼
                  ┌─────────────────────┐
                  │  Return Result      │
                  │  to Agent           │
                  └─────────────────────┘
```

---

## 6. Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      DATA FLOW                               │
└─────────────────────────────────────────────────────────────┘

User Input
    │
    │ { userId: "user123", 
    │   message: "Track 123456",
    │   bearerToken: "token" }
    │
    ▼
┌─────────────────────┐
│  Express Endpoint   │
│  POST /api/chat     │
└────────┬────────────┘
         │
         │ Validated Input
         │
         ▼
┌─────────────────────┐
│  Session Memory     │
│  Load/Create        │
└────────┬────────────┘
         │
         │ SessionMemory Object
         │ • chatHistory
         │ • toolResponses
         │
         ▼
┌─────────────────────┐
│  Central Agent      │
│  + System Prompt    │
│  + Memory Context   │
└────────┬────────────┘
         │
         │ LLM Request
         │ { messages: [...] }
         │
         ▼
┌─────────────────────┐
│  Claude API         │
│  (Anthropic)        │
└────────┬────────────┘
         │
         │ Intent: "tracking"
         │
         ▼
┌─────────────────────┐
│  Tracking Agent     │
│  Extract: "123456"  │
└────────┬────────────┘
         │
         │ Tool Call
         │ { shipmentNumber: "123456",
         │   shipmentType: "D" }
         │
         ▼
┌─────────────────────┐
│  Tracking Tool      │
│  Check Cache        │
└────────┬────────────┘
         │
         │ Cache Miss
         │
         ▼
┌─────────────────────┐
│  Dynamic Executor   │
│  Build Request      │
└────────┬────────────┘
         │
         │ HTTP GET
         │ https://api.../D/123456
         │ Headers: { Authorization: "Bearer ..." }
         │
         ▼
┌─────────────────────┐
│  Logistics API      │
│  (Pegasus)          │
└────────┬────────────┘
         │
         │ JSON Response
         │ { shipmentMilestone: [...],
         │   shipperAddress: {...},
         │   ... }
         │
         ▼
┌─────────────────────┐
│  Cache Response     │
│  • By Signature     │
│  • By Tool Name     │
└────────┬────────────┘
         │
         │ Cached Data
         │
         ▼
┌─────────────────────┐
│  Format Response    │
│  • Text             │
│  • Events           │
│  • Raw Data         │
└────────┬────────────┘
         │
         │ { text: "Your shipment...",
         │   events: [{ type: "show_map", ... }],
         │   rawData: {...} }
         │
         ▼
┌─────────────────────┐
│  Save to History    │
│  • HumanMessage     │
│  • AIMessage        │
└────────┬────────────┘
         │
         │ JSON Response
         │
         ▼
    User Output
```

---

## 7. Component Interaction Matrix

```
┌────────────┬──────────┬──────────┬──────────┬──────────┬──────────┐
│ Component  │ Express  │ Central  │ Agents   │  Tools   │  Memory  │
│            │  Server  │  Agent   │          │          │          │
├────────────┼──────────┼──────────┼──────────┼──────────┼──────────┤
│ Express    │    -     │  Calls   │    -     │    -     │  Calls   │
│ Server     │          │          │          │          │          │
├────────────┼──────────┼──────────┼──────────┼──────────┼──────────┤
│ Central    │ Returns  │    -     │  Routes  │    -     │  Reads   │
│ Agent      │   to     │          │   to     │          │          │
├────────────┼──────────┼──────────┼──────────┼──────────┼──────────┤
│ Agents     │    -     │ Returns  │    -     │  Calls   │  R/W     │
│            │          │   to     │          │          │          │
├────────────┼──────────┼──────────┼──────────┼──────────┼──────────┤
│ Tools      │    -     │    -     │ Returns  │    -     │  Writes  │
│            │          │          │   to     │          │          │
├────────────┼──────────┼──────────┼──────────┼──────────┼──────────┤
│ Memory     │    -     │ Provides │ Provides │ Stores   │    -     │
│            │          │  Context │  Cache   │  Results │          │
└────────────┴──────────┴──────────┴──────────┴──────────┴──────────┘

Legend:
- Calls: Invokes function/method
- Returns: Sends data back
- Routes: Directs to appropriate handler
- Reads: Retrieves data
- Writes: Stores data
- R/W: Both reads and writes
- Provides: Supplies data/context
- Stores: Persists data
```

---

## 8. Deployment Architecture (Recommended)

```
┌─────────────────────────────────────────────────────────────┐
│                     PRODUCTION SETUP                         │
└─────────────────────────────────────────────────────────────┘

                    ┌──────────────┐
                    │   Internet   │
                    └──────┬───────┘
                           │
                           ▼
                    ┌──────────────┐
                    │  Load        │
                    │  Balancer    │
                    │  (ALB/nginx) │
                    └──────┬───────┘
                           │
         ┌─────────────────┼─────────────────┐
         │                 │                 │
         ▼                 ▼                 ▼
┌─────────────┐   ┌─────────────┐   ┌─────────────┐
│  App        │   │  App        │   │  App        │
│  Instance 1 │   │  Instance 2 │   │  Instance 3 │
│  (Node.js)  │   │  (Node.js)  │   │  (Node.js)  │
└──────┬──────┘   └──────┬──────┘   └──────┬──────┘
       │                 │                 │
       └─────────────────┴─────────────────┘
                         │
         ┌───────────────┼───────────────┐
         │               │               │
         ▼               ▼               ▼
┌─────────────┐   ┌─────────────┐   ┌─────────────┐
│   Redis     │   │  PostgreSQL │   │  Monitoring │
│   Cache     │   │  Database   │   │  (APM/Logs) │
│             │   │             │   │             │
│ • Sessions  │   │ • Users     │   │ • Metrics   │
│ • Tool      │   │ • Audit     │   │ • Logs      │
│   Cache     │   │   Logs      │   │ • Alerts    │
└─────────────┘   └─────────────┘   └─────────────┘
```

---

**Document Version**: 1.0.0  
**Last Updated**: November 17, 2025  
**Status**: Complete

