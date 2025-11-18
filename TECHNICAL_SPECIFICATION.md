# Technical Specification Document

## Project: LangChain Logistics Agent System

**Version**: 1.0.0  
**Date**: November 17, 2025  
**Status**: Production Ready

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Technical Architecture](#technical-architecture)
3. [Component Specifications](#component-specifications)
4. [Data Flow](#data-flow)
5. [API Specifications](#api-specifications)
6. [Memory Management](#memory-management)
7. [Tool Execution Framework](#tool-execution-framework)
8. [Error Handling](#error-handling)
9. [Performance Characteristics](#performance-characteristics)
10. [Security Considerations](#security-considerations)

---

## 1. System Overview

### 1.1 Purpose
Multi-agent conversational AI system for logistics operations, providing natural language interface for tracking, pickup management, and analytics.

### 1.2 Technology Stack
- **Runtime**: Node.js 18+ (ES Modules)
- **Framework**: Express.js 5.1.0
- **AI Framework**: LangChain 1.0.4
- **LLM**: Anthropic Claude Sonnet 4.5
- **Validation**: Zod (embedded in LangChain)
- **HTTP**: Native Fetch API

### 1.3 System Boundaries
- **Input**: REST API (JSON)
- **Output**: JSON responses with text and UI events
- **External Dependencies**: Anthropic API, Logistics APIs
- **Storage**: In-memory (session-based)

---

## 2. Technical Architecture

### 2.1 Architectural Pattern
**Pattern**: Multi-Agent System with Central Router

```
┌─────────────────────────────────────────────────────────────┐
│                        API Layer                             │
│                    (Express Server)                          │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                    Agent Layer                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Central    │  │   Tracking   │  │    Pickup    │      │
│  │   Router     │→ │    Agent     │  │    Agent     │      │
│  │   Agent      │  └──────────────┘  └──────────────┘      │
│  └──────────────┘  ┌──────────────┐                        │
│                    │  Dashboard   │                        │
│                    │    Agent     │                        │
│                    └──────────────┘                        │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                     Tool Layer                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Tracking   │  │    Pickup    │  │  Dashboard   │      │
│  │     Tool     │  │     Tool     │  │     Tool     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                  Execution Layer                             │
│              Dynamic Tool Executor                           │
│  - URL Template Resolution                                   │
│  - HTTP Request Construction                                 │
│  - Retry Logic with Backoff                                  │
│  - Response Caching                                          │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                   Memory Layer                               │
│              Session Memory Manager                          │
│  - Conversation History                                      │
│  - Tool Response Cache                                       │
│  - Session State                                             │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 Design Principles
1. **Separation of Concerns**: Each agent handles specific domain
2. **Modularity**: Tools are independent and reusable
3. **Caching**: Minimize redundant API calls
4. **Resilience**: Retry logic and error handling
5. **Extensibility**: Easy to add new agents/tools

---

## 3. Component Specifications

### 3.1 Central Agent

**File**: `agents/centralAgent.js`

**Responsibilities**:
- Intent classification
- Request routing
- Greeting detection
- Session initialization

**Input**:
```typescript
interface CentralAgentInput {
  userId: string;
  message: string;
  memory: SessionMemory;
  bearerToken: string;
}
```

**Output**:
```typescript
interface AgentResponse {
  text: string;
  events: UIEvent[];
  rawData?: any;
}
```

**Classification Logic**:
```javascript
// Keywords → Agent mapping
"tracking" → Tracking Agent
"pickup" → Pickup Agent
"dashboard" → Dashboard Agent
default → Tracking Agent
```

**LLM Configuration**:
```javascript
{
  model: "claude-sonnet-4-5-20250929",
  temperature: 0.7,
  timeout: 30,
  max_tokens: 1000
}
```

---

### 3.2 Tracking Agent

**File**: `agents/trackingAgent.js`

**Responsibilities**:
- Shipment number extraction
- Shipment type detection
- API call orchestration
- Follow-up question handling

**State Machine**:
```
[Start] → [Check Memory] → [Has Cache?]
                              ├─ Yes → [Answer from Cache]
                              └─ No → [Extract Params] → [Call API] → [Cache Result] → [Format Response]
```

**Parameter Extraction**:
```javascript
// Shipment Number: 6+ digits
const shipmentNumberRegex = /\b\d{6,}\b/;

// Shipment Type: D (Domestic) or I (International)
const typeDetection = message.includes('international') ? 'I' : 'D';
```

**Memory Integration**:
```javascript
// Check cache before API call
const cachedData = sessionMemory.toolResponses?.tracking_tool;
if (cachedData && !needsRefresh) {
  return formatResponse(cachedData.output);
}
```

---

### 3.3 Pickup Agent

**File**: `agents/pickupAgent.js`

**Responsibilities**:
- Action detection (schedule/cancel)
- Parameter extraction (date, time, location, ID)
- Validation and prompting
- Confirmation generation

**Parameter Extraction Patterns**:
```javascript
// Date: YYYY-MM-DD or MM/DD/YYYY or DD-MM-YYYY
const dateRegex = /\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4}|\d{1,2}-\d{1,2}-\d{4}/;

// Time: HH:MM or HH:MM AM/PM
const timeRegex = /\d{1,2}:\d{2}\s*(am|pm)?/i;

// Pickup ID: 6+ alphanumeric characters
const pickupIdRegex = /\b[A-Z0-9]{6,}\b/i;

// Location: Text after keywords (at, from, address, location)
const locationKeywords = ['at', 'from', 'address', 'location', 'pickup'];
```

**Validation Logic**:
```javascript
// Schedule requires: date, time, location
if (action === 'schedule' && (!date || !time || !location)) {
  return promptForMissingParams(missing);
}

// Cancel requires: pickup_id
if (action === 'cancel' && !pickup_id) {
  return promptForPickupId();
}
```

---

### 3.4 Dashboard Agent

**File**: `agents/dashboardAgent.js`

**Responsibilities**:
- Metric keyword detection
- API call for analytics
- Top-N metric selection
- Chart event generation

**Metric Keywords**:
```javascript
const metricKeywords = [
  'performance', 'stats', 'summary', 
  'kpi', 'metrics', 'analytics'
];
```

**Metric Transformation**:
```javascript
// API Response → Display Format
{
  onTime: "94%",           → { metric: "On-time Deliveries", value: "94%" }
  delayed: "6%",           → { metric: "Delayed Shipments", value: "6%" }
  totalShipments: 1200,    → { metric: "Total Shipments", value: 1200 }
  avgTransitTime: "2.4 days" → { metric: "Average Transit Time", value: "2.4 days" }
}
```

---

### 3.5 Session Memory

**File**: `memory/sessionMemory.js`

**Data Structures**:
```javascript
// User Memories Map
Map<userId: string, SessionMemory>

// Session Data Map
Map<sessionId: string, SessionData>

interface SessionMemory {
  chatHistory: InMemoryChatMessageHistory;
  toolResponses: Record<toolName, ToolResponse>;
  lastTool: string;
  returnMessages: boolean;
  memoryKey: string;
}

interface ToolResponse {
  input: Record<string, any>;
  output: any;
  timestamp: number;
}

interface SessionData {
  toolResponses: Record<string, ToolResponse>;
  lastTool: string | ToolMetadata;
}
```

**API Methods**:
```typescript
// Create or retrieve session
function getOrCreateSessionMemory(userId: string): SessionMemory;

// Save tool response (dual storage)
async function saveToolResponse(
  sessionId: string, 
  toolName: string, 
  requestSignature: string, 
  responseObj: any
): Promise<boolean>;

// Retrieve cached response
async function getToolResponse(
  sessionId: string, 
  requestSignature: string
): Promise<any | null>;

// Get session metadata
function getSessionData(sessionId: string): SessionData;

// Persist session state
async function saveSessionMemory(
  sessionId: string, 
  memoryObj: SessionMemory
): Promise<boolean>;
```

**Cache Key Generation**:
```javascript
// Request Signature (for deduplication)
const requestSignature = JSON.stringify({
  toolName,
  url: toolConfig.url,
  method: toolConfig.method,
  inputParams: sortedParams
});

// Tool Name (for easy lookup)
const toolKey = toolName; // e.g., "tracking_tool"
```

---

### 3.6 Dynamic Tool Executor

**File**: `tools/dynamicToolExecutor.js`

**Capabilities**:
1. URL template resolution
2. Query parameter injection
3. Request body construction
4. Header management
5. Retry logic
6. Response parsing
7. Cache integration

**URL Template Resolution**:
```javascript
// Input: "https://api.example.com/{type}/{id}"
// Params: { type: "D", id: "123456" }
// Output: "https://api.example.com/D/123456"

function buildUrlFromTemplate(url: string, params: Record<string, any>): string {
  const tokenRegex = /\{([^}]+)\}/g;
  return url.replace(tokenRegex, (match, token) => {
    if (!(token in params)) {
      throw new Error(`Missing parameter: ${token}`);
    }
    return encodeURIComponent(String(params[token]));
  });
}
```

**Header Templating**:
```javascript
// Input: { "X-Custom": "{{customValue}}" }
// Params: { customValue: "hello" }
// Output: { "X-Custom": "hello" }

function mergeHeaders(
  baseHeaders: Record<string, string>,
  params: Record<string, any>,
  bearerToken: string | null
): Record<string, string> {
  const headers = { ...baseHeaders };
  
  // Resolve templates
  for (const [key, value] of Object.entries(headers)) {
    if (typeof value === 'string' && value.includes('{{')) {
      headers[key] = value.replace(/\{\{([^}]+)\}\}/g, (_, param) => {
        return params[param] || '';
      });
    }
  }
  
  // Add bearer token
  if (bearerToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${bearerToken}`;
  }
  
  return headers;
}
```

**Retry Logic**:
```javascript
// Exponential backoff: delay = baseDelay * 2^(retryCount - 1)
const maxRetries = 2;
const baseDelay = 300; // ms

// Retry on:
// - Network errors (fetch throws)
// - 5xx status codes (server errors)

// Don't retry on:
// - 4xx status codes (client errors)
```

**Response Parsing**:
```javascript
// Auto-detect based on Content-Type
if (contentType.includes('application/json')) {
  data = JSON.parse(rawText);
} else {
  data = rawText;
}

// Or force with responseType config
responseType: "json" | "text" | "auto"
```

---

## 4. Data Flow

### 4.1 Request Flow

```
1. HTTP POST /api/chat
   ↓
2. Express middleware (CORS, JSON parsing)
   ↓
3. Input validation (userId, message, bearerToken)
   ↓
4. Session memory retrieval/creation
   ↓
5. Central Agent invocation
   ↓
6. Intent classification (LLM call)
   ↓
7. Route to specialized agent
   ↓
8. Agent processing:
   a. Check memory cache
   b. Extract parameters
   c. Call tool if needed
   d. Format response
   ↓
9. Save to memory
   ↓
10. Return JSON response
```

### 4.2 Tool Execution Flow

```
1. Agent calls tool.func()
   ↓
2. Tool validates input (Zod schema)
   ↓
3. Tool calls executeTool()
   ↓
4. Check cache (requestSignature)
   ↓
5. If cached → return immediately
   ↓
6. If not cached:
   a. Build URL from template
   b. Add query parameters
   c. Build request body
   d. Merge headers
   e. Execute fetch()
   f. Retry on failure
   g. Parse response
   h. Cache result
   ↓
7. Return result to agent
```

### 4.3 Memory Flow

```
1. Request arrives with userId
   ↓
2. getOrCreateSessionMemory(userId)
   ↓
3. Load conversation history
   ↓
4. Load tool responses
   ↓
5. Inject into system prompt
   ↓
6. Agent processes with context
   ↓
7. Tool response saved:
   a. By requestSignature (dedup)
   b. By toolName (easy lookup)
   ↓
8. Conversation saved to history
   ↓
9. Session persisted
```

---

## 5. API Specifications

### 5.1 REST API

**Base URL**: `http://localhost:3000`

#### Endpoint: Health Check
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

#### Endpoint: Chat
```http
POST /api/chat
Content-Type: application/json
```

**Request Schema**:
```typescript
interface ChatRequest {
  userId: string;      // Required, non-empty
  message: string;     // Required, non-empty
  bearerToken: string; // Required, non-empty
}
```

**Response Schema**:
```typescript
interface ChatResponse {
  text: string;
  events: UIEvent[];
  rawData?: any;
}

interface UIEvent {
  type: "show_map" | "show_pickup_summary" | "show_dashboard_chart";
  data: Record<string, any>;
}
```

**Status Codes**:
- `200 OK`: Success
- `400 Bad Request`: Validation error
- `500 Internal Server Error`: Server error

**Error Response**:
```json
{
  "error": "Error message",
  "message": "Detailed error description"
}
```

---

### 5.2 Tool API Contracts

#### Tracking Tool
```typescript
interface TrackingToolInput {
  sessionId: string;
  bearerToken: string;
  shipmentNumber: string;  // 6+ digits
  shipmentType?: "D" | "I"; // Default: "D"
}

interface TrackingToolOutput {
  ok: boolean;
  toolName: "tracking_tool";
  input: TrackingToolInput;
  output: {
    shipmentMilestone: Array<{ status: string }>;
    shipperAddress: Address;
    consigneeAddress: Address;
    originAirport: string;
    destinationAirport: string;
    requestedDeliveryDate: string;
    podDateTime: string;
    // ... more fields
  };
  success: boolean;
  status: number;
  retryCount: number;
  elapsedMs: number;
  cached?: boolean;
}
```

#### Pickup Tool
```typescript
interface PickupToolInput {
  sessionId: string;
  bearerToken: string;
  action: "schedule" | "cancel";
  date?: string;      // Required for schedule
  time?: string;      // Required for schedule
  location?: string;  // Required for schedule
  pickup_id?: string; // Required for cancel
}

interface PickupToolOutput {
  ok: boolean;
  toolName: "pickup_tool";
  input: PickupToolInput;
  output: {
    pickup_id: string;
    status: "scheduled" | "cancelled";
    message: string;
  };
  success: boolean;
  status: number;
}
```

#### Dashboard Tool
```typescript
interface DashboardToolInput {
  sessionId: string;
  bearerToken: string;
  kpi?: string;
  range?: string;
}

interface DashboardToolOutput {
  ok: boolean;
  toolName: "dashboard_tool";
  input: DashboardToolInput;
  output: {
    onTime: string;
    delayed: string;
    totalShipments: number;
    avgTransitTime: string;
  };
  success: boolean;
  status: number;
}
```

---

## 6. Memory Management

### 6.1 Storage Strategy

**Current Implementation**: In-Memory Maps
- **Pros**: Fast, simple, no external dependencies
- **Cons**: Lost on restart, not distributed, unbounded growth

**Recommended Production Strategy**: Redis
```javascript
// Redis Schema
Key: session:{userId}:chat_history
Value: JSON array of messages
TTL: 3600 seconds (1 hour)

Key: session:{userId}:tools:{requestSignature}
Value: JSON tool response
TTL: 3600 seconds

Key: session:{userId}:last_tool
Value: Tool name string
TTL: 3600 seconds
```

### 6.2 Cache Invalidation

**Triggers**:
1. User provides new shipment number
2. User explicitly requests "refresh" or "update"
3. Session timeout (production only)

**Strategy**: Write-through cache
```javascript
// Always write to cache after successful API call
if (result.success) {
  await saveToolResponse(sessionId, toolName, signature, result);
}
```

### 6.3 Memory Injection

**System Prompt Injection**:
```javascript
const systemContent = `${AGENT_PROMPT}

SESSION_MEMORY:
${JSON.stringify({
  toolResponses: sessionData.toolResponses,
  lastTool: sessionData.lastTool
}, null, 2)}`;
```

**Benefits**:
- Agent has full context
- Can answer follow-up questions
- Reduces redundant API calls
- Maintains conversation continuity

---

## 7. Tool Execution Framework

### 7.1 Tool Configuration Schema

```typescript
interface ToolConfig {
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  url: string;                    // Template with {tokens}
  urlParams?: string[];           // Parameters for URL path
  queryParams?: string[];         // Parameters for query string
  bodyParams?: string[];          // Parameters for request body
  headers?: Record<string, string>; // Static + template headers
  timeoutMs?: number;             // Default: 8000
  retries?: number;               // Default: 2
  retryDelayMs?: number;          // Default: 300
  responseType?: "json" | "text" | "auto"; // Default: "auto"
  paramPlacement?: "auto" | "path" | "query" | "body"; // Default: "auto"
}
```

### 7.2 Execution Pipeline

```
Input Validation
    ↓
Cache Lookup
    ↓
URL Template Resolution
    ↓
Query Parameter Injection
    ↓
Request Body Construction
    ↓
Header Merging
    ↓
HTTP Request (with retries)
    ↓
Response Parsing
    ↓
Cache Storage
    ↓
Result Return
```

### 7.3 Error Handling

**Error Types**:
1. **Validation Error**: Missing required parameters
2. **Network Error**: Fetch throws exception
3. **HTTP Error**: Non-2xx status code
4. **Parse Error**: JSON parsing fails
5. **Timeout Error**: Request exceeds timeout

**Error Response Format**:
```typescript
interface ErrorResult {
  ok: false;
  toolName: string;
  input: any;
  output: null;
  success: false;
  status: null;
  data: null;
  rawText: null;
  headers: null;
  retryCount: number;
  elapsedMs: number;
  error: string; // Error message
}
```

---

## 8. Error Handling

### 8.1 Error Hierarchy

```
Application Errors
├── Validation Errors (400)
│   ├── Missing userId
│   ├── Missing message
│   └── Missing bearerToken
├── Agent Errors (500)
│   ├── LLM API failure
│   ├── Intent classification failure
│   └── Agent processing failure
├── Tool Errors (500)
│   ├── Parameter extraction failure
│   ├── API call failure
│   └── Response parsing failure
└── System Errors (500)
    ├── Memory allocation failure
    └── Unexpected exceptions
```

### 8.2 Error Handling Strategy

**Principle**: Fail gracefully, provide helpful messages

```javascript
// Validation errors → 400 with specific message
if (!userId) {
  return res.status(400).json({
    error: 'Invalid userId. userId must be a non-empty string.'
  });
}

// Tool errors → Friendly message to user
if (!toolResult.success) {
  return {
    text: "I couldn't retrieve tracking information at this time. Please try again later.",
    events: []
  };
}

// System errors → 500 with generic message
catch (error) {
  console.error('Error:', error);
  return res.status(500).json({
    error: 'Internal server error',
    message: error.message
  });
}
```

### 8.3 Logging

**Log Levels**:
- `console.log`: Informational (URL building, params)
- `console.error`: Errors (API failures, exceptions)

**Production Recommendation**: Use structured logging (Winston, Pino)

---

## 9. Performance Characteristics

### 9.1 Latency Breakdown

```
Total Request Time: ~500-2000ms
├── Express overhead: ~5-10ms
├── Central Agent (LLM): ~200-500ms
├── Specialized Agent (LLM): ~200-500ms
├── Tool API call: ~100-1000ms
└── Response formatting: ~5-10ms
```

**Optimization Opportunities**:
1. Cache LLM responses (not implemented)
2. Parallel tool calls (not needed currently)
3. Streaming responses (future enhancement)

### 9.2 Throughput

**Current Limits**:
- **Concurrent Requests**: Limited by Node.js event loop (~1000s)
- **Memory Usage**: ~1MB per active session
- **API Rate Limits**: Depends on Anthropic/Logistics API limits

**Scaling Strategy**:
1. Horizontal scaling (multiple instances)
2. Load balancer (nginx, ALB)
3. Shared cache (Redis)
4. Database for persistence

### 9.3 Resource Usage

**Memory**:
- Base application: ~50MB
- Per session: ~1MB (conversation history + cache)
- LLM model: N/A (API-based)

**CPU**:
- Minimal (I/O bound)
- Spikes during JSON parsing

**Network**:
- Inbound: ~1KB per request
- Outbound: ~5-50KB per request (depends on API response)

---

## 10. Security Considerations

### 10.1 Current Security Measures

1. **Input Validation**: All inputs validated before processing
2. **Bearer Token**: Required for all API calls
3. **CORS**: Enabled (configure allowed origins in production)
4. **No SQL Injection**: No database (in-memory storage)
5. **No XSS**: JSON API (no HTML rendering)

### 10.2 Security Gaps

1. ❌ No authentication (userId is trusted)
2. ❌ No rate limiting
3. ❌ No API key rotation
4. ❌ No input sanitization (relies on validation)
5. ❌ No HTTPS enforcement
6. ❌ No audit logging

### 10.3 Production Security Recommendations

```javascript
// 1. Add authentication middleware
app.use('/api', authenticateUser);

// 2. Add rate limiting
import rateLimit from 'express-rate-limit';
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api', limiter);

// 3. Sanitize inputs
import { sanitize } from 'express-validator';
app.post('/api/chat', [
  sanitize('message').trim().escape(),
  // ... validation
]);

// 4. Use HTTPS
// Configure reverse proxy (nginx) with SSL

// 5. Add audit logging
function auditLog(userId, action, result) {
  logger.info({
    timestamp: new Date(),
    userId,
    action,
    result,
    ip: req.ip
  });
}
```

---

## 11. Testing Strategy

### 11.1 Unit Tests (Not Implemented)

**Recommended Coverage**:
- Central Agent: Intent classification
- Tracking Agent: Parameter extraction
- Pickup Agent: Validation logic
- Dashboard Agent: Metric transformation
- Dynamic Tool Executor: URL building, header merging
- Session Memory: Cache operations

**Framework**: Jest or Mocha

### 11.2 Integration Tests (Not Implemented)

**Test Scenarios**:
1. End-to-end chat flow
2. Tool API calls (mock external APIs)
3. Memory persistence
4. Error handling

### 11.3 Load Tests (Not Implemented)

**Tools**: Apache Bench, k6, Artillery

**Metrics**:
- Requests per second
- Response time (p50, p95, p99)
- Error rate
- Memory usage under load

---

## 12. Deployment

### 12.1 Environment Setup

```bash
# Production environment variables
NODE_ENV=production
PORT=3000
ANTHROPIC_API_KEY=sk-ant-xxxxx
REDIS_URL=redis://localhost:6379  # If using Redis
LOG_LEVEL=info
```

### 12.2 Docker Deployment

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["node", "app.js"]
```

### 12.3 Monitoring

**Recommended Tools**:
- **APM**: New Relic, Datadog
- **Logging**: CloudWatch, Elasticsearch
- **Metrics**: Prometheus + Grafana

**Key Metrics**:
- Request rate
- Error rate
- Response time
- Memory usage
- LLM API latency
- Cache hit rate

---

## 13. Future Enhancements

### 13.1 Short-Term (1-3 months)
1. Redis integration for caching
2. Unit test coverage
3. API documentation (Swagger)
4. Rate limiting
5. Structured logging

### 13.2 Medium-Term (3-6 months)
1. Authentication system
2. Multi-language support
3. Webhook support
4. Real-time updates (WebSocket)
5. Advanced analytics

### 13.3 Long-Term (6-12 months)
1. Fine-tuned LLM models
2. Voice interface
3. Image recognition
4. Predictive analytics
5. Mobile SDK

---

**Document Version**: 1.0.0  
**Last Updated**: November 17, 2025  
**Maintained By**: Development Team

