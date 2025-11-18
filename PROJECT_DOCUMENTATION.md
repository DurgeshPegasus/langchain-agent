# LangChain Logistics Agent - Project Documentation

## 📋 Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Folder Structure](#folder-structure)
4. [Completed Features](#completed-features)
5. [Technical Stack](#technical-stack)
6. [Core Components](#core-components)
7. [API Documentation](#api-documentation)
8. [Agent System](#agent-system)
9. [Memory & Caching](#memory--caching)
10. [Tool System](#tool-system)
11. [Setup & Configuration](#setup--configuration)
12. [Usage Examples](#usage-examples)
13. [Future Enhancements](#future-enhancements)

---

## 🎯 Project Overview

A sophisticated multi-agent conversational AI system built with LangChain for logistics operations. The system provides intelligent routing, shipment tracking, pickup management, and analytics through a natural language interface.

**Key Capabilities:**
- 🤖 Multi-agent architecture with intelligent routing
- 📦 Shipment tracking with real-time status updates
- 🚚 Pickup scheduling and cancellation
- 📊 Dashboard analytics and KPI visualization
- 💾 Session-based memory with tool response caching
- 🔄 Automatic retry logic with exponential backoff
- 🎯 Context-aware conversations with memory persistence

---

## 🏗️ Architecture

### High-Level Architecture

```
User Request → Express API → Central Agent (Router)
                                    ↓
                    ┌───────────────┼───────────────┐
                    ↓               ↓               ↓
            Tracking Agent    Pickup Agent    Dashboard Agent
                    ↓               ↓               ↓
            Tracking Tool     Pickup Tool     Dashboard Tool
                    ↓               ↓               ↓
            Dynamic Tool Executor (HTTP Client)
                    ↓               ↓               ↓
            External Logistics APIs
```

### Agent Flow
1. **User Input** → Received via REST API
2. **Central Router** → Classifies intent using Claude AI
3. **Specialized Agent** → Handles domain-specific logic
4. **Tool Execution** → Makes API calls with caching
5. **Response Generation** → Returns formatted response with events

---

## 📁 Folder Structure

```
langchain-agent/
├── agents/                          # Agent implementations
│   ├── centralAgent.js             # Main router agent
│   ├── trackingAgent.js            # Shipment tracking agent
│   ├── pickupAgent.js              # Pickup management agent
│   ├── dashboardAgent.js           # Analytics agent
│   └── tools/                      # Agent-specific tool wrappers
│       ├── trackingTool.js         # Tracking tool with schema
│       ├── pickupTool.js           # Pickup tool with schema
│       └── dashboardTool.js        # Dashboard tool with schema
├── memory/                          # Session management
│   └── sessionMemory.js            # In-memory session storage
├── prompts/                         # System prompts
│   ├── centralRouter.js            # Router classification prompt
│   ├── trackingAssistant.js        # Tracking agent prompt
│   ├── pickupAssistant.js          # Pickup agent prompt
│   └── dashboardAssistant.js       # Dashboard agent prompt
├── tools/                           # Shared utilities
│   ├── dynamicToolExecutor.js      # HTTP client with retry logic
│   ├── trackingTool.js             # Legacy tracking tool (mock)
│   ├── pickupTool.js               # Legacy pickup tool (mock)
│   └── dashboardTool.js            # Legacy dashboard tool (mock)
├── app.js                          # Express server & API endpoints
├── package.json                    # Dependencies & scripts
└── package-lock.json               # Locked dependencies
```

---

## ✅ Completed Features

### 1. **Multi-Agent System** ✓
- ✅ Central router agent with intent classification
- ✅ Three specialized agents (Tracking, Pickup, Dashboard)
- ✅ Intelligent routing based on user intent
- ✅ Greeting detection and welcome messages
- ✅ Context-aware conversation handling

### 2. **Tracking Agent** ✓
- ✅ Shipment number extraction (6+ digits)
- ✅ Domestic/International shipment type detection
- ✅ Real-time tracking API integration
- ✅ Status, origin, destination, ETA display
- ✅ Follow-up question handling from memory
- ✅ Map visualization events
- ✅ Conversational response formatting

### 3. **Pickup Agent** ✓
- ✅ Pickup scheduling with date/time/location extraction
- ✅ Pickup cancellation with ID extraction
- ✅ Missing parameter detection and prompting
- ✅ Pickup summary events
- ✅ Confirmation messages

### 4. **Dashboard Agent** ✓
- ✅ Metrics retrieval (on-time, delayed, total shipments, transit time)
- ✅ Top 3 metrics display
- ✅ Chart visualization events
- ✅ Analytics summary generation

### 5. **Memory & Caching System** ✓
- ✅ Session-based memory per user
- ✅ Conversation history storage
- ✅ Tool response caching by request signature
- ✅ Tool response storage by tool name
- ✅ Last tool tracking
- ✅ Memory injection into prompts
- ✅ Persistent session data across requests

### 6. **Dynamic Tool Executor** ✓
- ✅ URL template resolution with parameters
- ✅ Query parameter handling
- ✅ Request body construction
- ✅ Header management with bearer token
- ✅ Retry logic with exponential backoff
- ✅ Response caching
- ✅ JSON/text response parsing
- ✅ Error handling and timeout management

### 7. **API Layer** ✓
- ✅ RESTful chat endpoint (`/api/chat`)
- ✅ Health check endpoint (`/`)
- ✅ Input validation (userId, message, bearerToken)
- ✅ CORS support
- ✅ JSON request/response handling
- ✅ Error handling with status codes

### 8. **Prompt Engineering** ✓
- ✅ Specialized system prompts for each agent
- ✅ Memory injection rules
- ✅ Routing guidelines
- ✅ Response formatting instructions
- ✅ Tool calling guidelines

---

## 🛠️ Technical Stack

### Core Technologies
- **Runtime**: Node.js 18+ (ES Modules)
- **Framework**: Express.js 5.1.0
- **AI/LLM**: LangChain 1.0.4
- **LLM Provider**: Anthropic Claude Sonnet 4.5 (via @langchain/anthropic 1.0.1)
- **Validation**: Zod (via langchain)
- **HTTP Client**: Native Fetch API

### Dependencies
```json
{
  "@langchain/anthropic": "^1.0.1",
  "@langchain/openai": "^1.1.1",
  "cors": "^2.8.5",
  "dotenv": "^17.2.3",
  "express": "^5.1.0",
  "langchain": "^1.0.4",
  "openai": "^6.9.0"
}
```

---

## 🧩 Core Components

### 1. Central Agent (`agents/centralAgent.js`)

**Purpose**: Routes user messages to appropriate specialized agents

**Key Features**:
- Intent classification using Claude AI
- Greeting detection for first-time users
- Session memory integration
- Conversation history management
- Default routing to tracking agent

**Routing Logic**:
```javascript
// Keywords trigger specific agents:
- "tracking" → Tracking Agent
- "pickup" → Pickup Agent  
- "dashboard" → Dashboard Agent
- Ambiguous → Tracking Agent (default)
```

**Response Format**:
```javascript
{
  text: "Response message",
  events: [/* UI events */],
  rawData: {/* Optional raw data */}
}
```

---

### 2. Tracking Agent (`agents/trackingAgent.js`)

**Purpose**: Handle shipment tracking queries

**Capabilities**:
- Extract shipment numbers (6+ digits)
- Detect shipment type (D/I)
- Call tracking API
- Cache tracking data
- Answer follow-up questions from memory
- Generate map visualization events

**Memory Usage**:
```javascript
// Checks memory before calling API
const cachedData = sessionMemory.toolResponses?.tracking_tool;
if (cachedData && !needsRefresh) {
  // Use cached data
}
```

**Event Generation**:
```javascript
{
  type: "show_map",
  data: {
    status: "In Transit",
    origin: "Delhi, DL",
    destination: "Mumbai, MH",
    estimated_delivery: "11/20/2025"
  }
}
```

---

### 3. Pickup Agent (`agents/pickupAgent.js`)

**Purpose**: Manage pickup scheduling and cancellation

**Capabilities**:
- Schedule pickups with date/time/location
- Cancel pickups by ID
- Extract parameters using regex
- Validate required parameters
- Generate pickup summary events

**Parameter Extraction**:
```javascript
// Date: YYYY-MM-DD or MM/DD/YYYY
const dateMatch = message.match(/\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4}/);

// Time: HH:MM or HH:MM AM/PM
const timeMatch = message.match(/\d{1,2}:\d{2}\s*(am|pm)?/i);

// Pickup ID: 6+ alphanumeric
const pickupIdMatch = message.match(/\b[A-Z0-9]{6,}\b/i);
```

---

### 4. Dashboard Agent (`agents/dashboardAgent.js`)

**Purpose**: Provide analytics and KPI insights

**Capabilities**:
- Retrieve logistics metrics
- Display top 3 metrics
- Generate chart visualization events
- Provide metric summaries

**Metrics Provided**:
- On-time Deliveries (%)
- Delayed Shipments (%)
- Total Shipments (count)
- Average Transit Time (days)

---

### 5. Session Memory (`memory/sessionMemory.js`)

**Purpose**: Manage user sessions and cache tool responses

**Features**:
- User-specific memory instances
- Conversation history storage
- Tool response caching by signature
- Tool response storage by name
- Last tool tracking
- Session data retrieval

**Memory Structure**:
```javascript
{
  chatHistory: InMemoryChatMessageHistory,
  toolResponses: {
    "tracking_tool": {
      input: { shipmentNumber: "123456", shipmentType: "D" },
      output: { /* API response */ },
      timestamp: 1700000000000
    }
  },
  lastTool: "tracking_tool"
}
```

**API Methods**:
- `getOrCreateSessionMemory(userId)` - Get/create session
- `saveToolResponse(sessionId, toolName, signature, response)` - Cache tool result
- `getToolResponse(sessionId, signature)` - Retrieve cached result
- `getSessionData(sessionId)` - Get session metadata
- `saveSessionMemory(sessionId, memory)` - Persist memory

---

### 6. Dynamic Tool Executor (`tools/dynamicToolExecutor.js`)

**Purpose**: Universal HTTP client for API calls

**Features**:
- URL template resolution: `{param}` → value
- Query parameter injection
- Request body construction
- Header templating: `{{param}}` → value
- Bearer token authentication
- Retry logic with exponential backoff
- Response caching
- Timeout handling

**Configuration Schema**:
```javascript
{
  method: "GET|POST|PUT|DELETE",
  url: "https://api.example.com/{param}",
  urlParams: ["param"],           // URL path parameters
  queryParams: ["q", "filter"],   // Query string parameters
  bodyParams: ["data"],           // Request body parameters
  headers: { "X-Custom": "{{customHeader}}" },
  timeoutMs: 8000,
  retries: 2,
  retryDelayMs: 300,
  responseType: "json|text|auto"
}
```

**Return Format**:
```javascript
{
  ok: true,
  toolName: "tracking_tool",
  input: { /* input params */ },
  output: { /* parsed response */ },
  success: true,
  status: 200,
  data: { /* JSON data */ },
  rawText: "...",
  headers: { /* response headers */ },
  retryCount: 0,
  elapsedMs: 234,
  error: null,
  cached: false
}
```

---

## 📡 API Documentation

### Base URL
```
http://localhost:3000
```

### Endpoints

#### 1. Health Check
```http
GET /
```

**Response**:
```json
{
  "status": "ok",
  "message": "Langchain Agent API is running"
}
```

---

#### 2. Chat Endpoint
```http
POST /api/chat
```

**Request Headers**:
```
Content-Type: application/json
```

**Request Body**:
```json
{
  "userId": "user123",
  "message": "Track shipment 123456",
  "bearerToken": "your-api-token-here"
}
```

**Response**:
```json
{
  "text": "Your shipment 123456 is currently In Transit...",
  "events": [
    {
      "type": "show_map",
      "data": {
        "status": "In Transit",
        "origin": "Delhi, DL",
        "destination": "Mumbai, MH",
        "estimated_delivery": "11/20/2025"
      }
    }
  ],
  "rawData": {
    // Full API response
  }
}
```

**Error Response**:
```json
{
  "error": "Invalid userId. userId must be a non-empty string."
}
```

**Status Codes**:
- `200` - Success
- `400` - Bad Request (validation error)
- `500` - Internal Server Error

---

## 🤖 Agent System

### Agent Hierarchy

```
Central Agent (Router)
├── Tracking Agent
│   └── Tracking Tool
├── Pickup Agent
│   └── Pickup Tool
└── Dashboard Agent
    └── Dashboard Tool
```

### Agent Communication Flow

1. **User Message** → Central Agent
2. **Central Agent** → Classifies intent
3. **Central Agent** → Routes to specialized agent
4. **Specialized Agent** → Processes request
5. **Specialized Agent** → Calls tool if needed
6. **Tool** → Executes API call via Dynamic Tool Executor
7. **Tool** → Returns result to agent
8. **Agent** → Formats response
9. **Agent** → Returns to Central Agent
10. **Central Agent** → Returns to API

### Prompt System

Each agent has a specialized system prompt that defines:
- Role and responsibilities
- Routing/classification rules
- Memory usage guidelines
- Response formatting rules
- Tool calling guidelines

**Memory Rules** (common to all agents):
```
1. Check SESSION_MEMORY first
2. Use cached data for follow-up questions
3. Only call tool if:
   - New input provided
   - Explicit refresh requested
   - Cached data missing required info
4. Never ask user to repeat information
```

---

## 💾 Memory & Caching

### Session Storage

**Storage Type**: In-memory (Map-based)

**Session Structure**:
```javascript
Map<userId, {
  chatHistory: InMemoryChatMessageHistory,
  toolResponses: {
    [toolName]: {
      input: Object,
      output: Object,
      timestamp: Number
    }
  },
  lastTool: String
}>
```

### Caching Strategy

**Two-Level Cache**:
1. **Request Signature Cache**: Hash of (toolName + url + method + params)
2. **Tool Name Cache**: Direct lookup by tool name

**Cache Lookup Order**:
```javascript
1. Check toolResponses[toolName]
2. Check requestSignature cache
3. Make API call if not cached
```

**Cache Invalidation**:
- Manual: User requests "refresh" or "update"
- Automatic: New shipment number provided
- No TTL (persists for session lifetime)

### Production Considerations

**Current Limitations**:
- ❌ Data lost on server restart
- ❌ Not shared across server instances
- ❌ Memory grows unbounded

**Recommended Solutions**:
- ✅ Redis for distributed caching
- ✅ MongoDB for persistent storage
- ✅ TTL-based expiration
- ✅ Periodic cleanup jobs

**Example Redis Implementation** (provided in code comments):
```javascript
import redis from 'redis';
const client = redis.createClient();

async function saveToolResponse(sessionId, toolName, signature, response) {
  await client.hSet(`session:${sessionId}:tools`, signature, JSON.stringify(response));
  await client.expire(`session:${sessionId}:tools`, 3600); // 1 hour TTL
}
```

---

## 🔧 Tool System

### Tool Structure

Each tool consists of:
1. **Tool Definition** (`agents/tools/*.js`)
2. **Tool Configuration** (HTTP request config)
3. **Input Schema** (Zod validation)
4. **Execution Function** (calls Dynamic Tool Executor)

### Tool Definition Example

```javascript
export const trackingTool = {
  name: "tracking_tool",
  description: "Tracks shipment using shipmentNumber and shipmentType",
  
  inputSchema: z.object({
    shipmentNumber: z.string().describe("Shipment number (mandatory)"),
    shipmentType: z.enum(["D", "I"]).optional().default("D")
  }),
  
  toolConfig: {
    method: "GET",
    url: "https://api.example.com/{shipmentType}/{shipmentNumber}",
    urlParams: ["shipmentType", "shipmentNumber"],
    timeoutMs: 8000,
    retries: 2,
    retryDelayMs: 300,
    responseType: "json"
  },
  
  func: async ({ sessionId, bearerToken, shipmentNumber, shipmentType = "D" }) => {
    return await executeTool({
      sessionId,
      toolName: "tracking_tool",
      toolConfig: trackingTool.toolConfig,
      inputParams: { shipmentNumber, shipmentType },
      sessionMemory: getOrCreateSessionMemory(sessionId),
      bearerToken
    });
  }
};
```

### Available Tools

#### 1. Tracking Tool
- **API**: `GET /api/GetShipmentTrackDetails/{shipmentType}/{shipmentNumber}`
- **Endpoint**: `https://plgtst.pegasuslogistics.com`
- **Parameters**: shipmentNumber (string), shipmentType (D/I)
- **Response**: Shipment details with milestones

#### 2. Pickup Tool
- **API**: `POST /pickup/schedule` or `POST /pickup/{id}/cancel`
- **Endpoint**: `https://api.logistics.example.com` (mock)
- **Parameters**: action, date, time, location, pickup_id
- **Response**: Pickup confirmation with ID and status

#### 3. Dashboard Tool
- **API**: `GET /api/dashboard/summary`
- **Endpoint**: `https://api.logistics.example.com` (mock)
- **Parameters**: kpi (optional), range (optional)
- **Response**: Metrics object

---

## ⚙️ Setup & Configuration

### Prerequisites
- Node.js 18+ (for native fetch support)
- npm or yarn
- Anthropic API key (Claude)

### Installation

```bash
# Clone repository
git clone https://github.com/richapegasus66/langchain-agent.git
cd langchain-agent

# Install dependencies
npm install
```

### Environment Variables

Create a `.env` file in the root directory:

```env
# Anthropic API Key (required)
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxxxxxxx

# OpenAI API Key (optional, fallback)
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxx

# Server Port (optional, defaults to 3000)
PORT=3000
```

### Running the Server

```bash
# Development mode
npm start

# The server will start on http://localhost:3000
```

### Testing

```bash
# Health check
curl http://localhost:3000

# Chat request
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user123",
    "message": "Track shipment 23545859",
    "bearerToken": "your-token-here"
  }'
```

---

## 📖 Usage Examples

### Example 1: Greeting
**Request**:
```json
{
  "userId": "user123",
  "message": "Hello",
  "bearerToken": "token"
}
```

**Response**:
```json
{
  "text": "Hello! I'm your logistics assistant. I can help you with:\n\n📦 **Tracking** - Track shipments, check status, get delivery updates\n🚚 **Pickup** - Schedule or cancel pickups\n📊 **Dashboard** - View analytics, KPIs, and performance metrics\n\nWhat would you like to do today?",
  "events": []
}
```

---

### Example 2: Track Shipment
**Request**:
```json
{
  "userId": "user123",
  "message": "Track shipment 23545859",
  "bearerToken": "token"
}
```

**Response**:
```json
{
  "text": "Your shipment 23545859 is currently In Transit from Delhi to Mumbai. Expected delivery: Nov 20, 2025.",
  "events": [
    {
      "type": "show_map",
      "data": {
        "status": "In Transit",
        "origin": "Delhi, DL",
        "destination": "Mumbai, MH",
        "estimated_delivery": "11/20/2025"
      }
    }
  ],
  "rawData": {
    // Full tracking response
  }
}
```

---

### Example 3: Follow-up Question
**Request**:
```json
{
  "userId": "user123",
  "message": "What is the shipper address?",
  "bearerToken": "token"
}
```

**Response** (uses cached data):
```json
{
  "text": "The shipper address is: 123 Main Street, Delhi, DL 110001",
  "events": [],
  "rawData": {
    // Same cached data
  }
}
```

---

### Example 4: Schedule Pickup
**Request**:
```json
{
  "userId": "user123",
  "message": "Schedule pickup on 2025-11-20 at 10:00 AM from 456 Park Avenue",
  "bearerToken": "token"
}
```

**Response**:
```json
{
  "text": "Pickup scheduled successfully for 2025-11-20 at 10:00 AM from 456 Park Avenue.",
  "events": [
    {
      "type": "show_pickup_summary",
      "data": {
        "pickup_id": "PKP123456",
        "status": "scheduled"
      }
    }
  ]
}
```

---

### Example 5: Cancel Pickup
**Request**:
```json
{
  "userId": "user123",
  "message": "Cancel pickup PKP123456",
  "bearerToken": "token"
}
```

**Response**:
```json
{
  "text": "Pickup PKP123456 has been cancelled successfully.",
  "events": [
    {
      "type": "show_pickup_summary",
      "data": {
        "pickup_id": "PKP123456",
        "status": "cancelled"
      }
    }
  ]
}
```

---

### Example 6: Dashboard Metrics
**Request**:
```json
{
  "userId": "user123",
  "message": "Show me performance metrics",
  "bearerToken": "token"
}
```

**Response**:
```json
{
  "text": "Here are the top metrics:\n1. On-time Deliveries: 94%\n2. Delayed Shipments: 6%\n3. Total Shipments: 1200",
  "events": [
    {
      "type": "show_dashboard_chart",
      "data": { "metric": "On-time Deliveries", "value": "94%" }
    },
    {
      "type": "show_dashboard_chart",
      "data": { "metric": "Delayed Shipments", "value": "6%" }
    },
    {
      "type": "show_dashboard_chart",
      "data": { "metric": "Total Shipments", "value": 1200 }
    }
  ]
}
```

---

## 🚀 Future Enhancements

### Planned Features

#### 1. **Production-Ready Storage**
- [ ] Redis integration for caching
- [ ] PostgreSQL/MongoDB for persistent storage
- [ ] Session TTL and cleanup
- [ ] Distributed session management

#### 2. **Enhanced Tracking**
- [ ] Real-time shipment updates via webhooks
- [ ] Multiple shipment tracking
- [ ] Shipment history visualization
- [ ] Delivery notifications

#### 3. **Advanced Pickup Management**
- [ ] Recurring pickup scheduling
- [ ] Pickup modification (reschedule)
- [ ] Driver assignment tracking
- [ ] Pickup history

#### 4. **Dashboard Enhancements**
- [ ] Custom date range filtering
- [ ] Export reports (PDF/CSV)
- [ ] Comparative analytics
- [ ] Predictive insights

#### 5. **Authentication & Security**
- [ ] User authentication system
- [ ] Role-based access control
- [ ] API key management
- [ ] Rate limiting

#### 6. **Multi-Modal Support**
- [ ] Voice input/output
- [ ] Image recognition (shipping labels)
- [ ] Document upload (BOL, invoices)
- [ ] QR code scanning

#### 7. **Integration Enhancements**
- [ ] Multiple carrier support
- [ ] ERP system integration
- [ ] Notification channels (SMS, email, push)
- [ ] Webhook support for external systems

#### 8. **AI Improvements**
- [ ] Fine-tuned models for logistics domain
- [ ] Multi-language support
- [ ] Sentiment analysis
- [ ] Proactive suggestions

#### 9. **Monitoring & Analytics**
- [ ] Application performance monitoring
- [ ] User behavior analytics
- [ ] Error tracking and alerting
- [ ] Usage metrics dashboard

#### 10. **Testing & Quality**
- [ ] Unit tests for all components
- [ ] Integration tests for API endpoints
- [ ] Load testing
- [ ] CI/CD pipeline

---

## 📊 System Metrics

### Current Capabilities
- **Agents**: 4 (Central Router + 3 Specialized)
- **Tools**: 3 (Tracking, Pickup, Dashboard)
- **API Endpoints**: 2 (Health, Chat)
- **Memory Types**: 2 (Conversation History, Tool Cache)
- **Supported Operations**: 6 (Track, Schedule, Cancel, Metrics, Greet, Follow-up)

### Performance Characteristics
- **Response Time**: ~500-2000ms (depends on LLM + API)
- **Retry Logic**: 2 retries with exponential backoff
- **Timeout**: 8-10 seconds per API call
- **Caching**: Request-level with session persistence

---

## 🤝 Contributing

### Development Workflow
1. Create feature branch
2. Implement changes
3. Test locally
4. Submit pull request
5. Code review
6. Merge to main

### Code Style
- ES6+ modules
- Async/await for promises
- JSDoc comments for functions
- Descriptive variable names
- Error handling for all async operations

---

## 📄 License

ISC License

---

## 👥 Authors

- **Repository**: https://github.com/richapegasus66/langchain-agent
- **Maintainer**: RichaJoshi

---

## 📞 Support

For issues, questions, or contributions:
- **GitHub Issues**: https://github.com/richapegasus66/langchain-agent/issues
- **Repository**: https://github.com/richapegasus66/langchain-agent

---

**Last Updated**: November 17, 2025
**Version**: 1.0.0
**Status**: ✅ Production Ready (with recommended enhancements for scale)

