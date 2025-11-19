# Architecture Quick Reference Guide
## LangChain Logistics Agent System

**Version**: 1.0  
**Date**: November 18, 2025  
**Purpose**: Quick reference for developers and architects

---

## 📋 Table of Contents

1. [System at a Glance](#system-at-a-glance)
2. [Key Design Patterns](#key-design-patterns)
3. [Component Cheat Sheet](#component-cheat-sheet)
4. [API Quick Reference](#api-quick-reference)
5. [Configuration Guide](#configuration-guide)
6. [Troubleshooting Guide](#troubleshooting-guide)

---

## System at a Glance

### Architecture Style
**Multi-Agent System with Central Router Pattern**

```
User → API → Central Router → Specialized Agent → Tool → External API
                    ↓
                 Memory & Cache
```

### Technology Stack
| Component | Technology | Version |
|-----------|-----------|---------|
| Runtime | Node.js | 18+ |
| Framework | Express.js | 5.1.0 |
| AI Framework | LangChain | 1.0.4 |
| LLM | Anthropic Claude | Sonnet 4.5 |
| Storage | In-Memory Maps | N/A |

### Key Metrics
- **Response Time**: 500-2000ms
- **LLM Calls**: 2 per request (Central + Specialized)
- **Cache Hit Rate**: 60-80%
- **Concurrent Users**: ~1000

---

## Key Design Patterns

### 1. Router Pattern (Central Agent)

```javascript
// Central Agent classifies intent and routes
User Query → LLM Classification → Route to Agent
```

**Benefits**:
- Single entry point
- Flexible routing logic
- Easy to add new agents

### 2. Tool Pattern (Dynamic Executor)

```javascript
// Universal HTTP client for all API calls
Tool Definition → Dynamic Executor → External API
```

**Benefits**:
- DRY (Don't Repeat Yourself)
- Centralized retry logic
- Consistent error handling

### 3. Memory Pattern (Session Cache)

```javascript
// Two-level caching
Request Signature → Tool Cache → API Response
Tool Name → Session Memory → Conversation Context
```

**Benefits**:
- Reduces API calls
- Enables follow-up questions
- Maintains conversation context

### 4. Event-Driven UI Pattern

```javascript
// Agent returns events for UI actions
Agent Response → { text, events: [{ type, data }] }
```

**Benefits**:
- Decouples backend from frontend
- Flexible UI rendering
- Easy to add new UI components

---

## Component Cheat Sheet

### Central Router Agent

**File**: `agents/centralAgent.js`

**Purpose**: Classify intent and route to specialized agents

**Input**:
```javascript
{ userId, message, memory, bearerToken }
```

**Output**:
```javascript
{ text, events, rawData }
```

**Key Logic**:
```javascript
// Greeting detection
if (isFirstMessage && isGreeting) → Send greeting

// Intent classification
LLM → "tracking" | "pickup" | "dashboard"

// Routing
switch (intent) {
  case "tracking": → trackingAgentHandler()
  case "pickup": → pickupAgentHandler()
  case "dashboard": → dashboardAgentHandler()
}
```

---

### Tracking Agent

**File**: `agents/trackingAgent.js`

**Purpose**: Handle shipment tracking queries

**Key Features**:
- Shipment number extraction (6+ digits)
- Shipment type detection (D/I)
- Location coordinates integration
- Follow-up question handling

**Event Types**:
```javascript
[
  "show_map",                    // Map with route
  "show_shipper_card",           // Shipper details
  "show_consignee_card",         // Consignee details
  "show_shipment_summary_card",  // Overview
  "show_milestone_timeline",     // Progress timeline
  "show_line_item_card",         // Items/contents
  "show_reference_card",         // Reference numbers
  "show_delivery_card",          // Delivery confirmation
  "show_document_card",          // Documents
  "show_eta_card",               // ETA
  "show_performance_card"        // Performance metrics
]
```

**Flow**:
```javascript
1. Extract shipment number
2. Check cache
3. If cache miss:
   a. Call tracking API
   b. Call location API
   c. Merge data
   d. Cache result
4. Generate response with events
```

---

### Pickup Agent

**File**: `agents/pickupAgent.js`

**Purpose**: Schedule or cancel pickups

**Actions**:
- **Schedule**: Requires date, time, location
- **Cancel**: Requires pickup_id

**Parameter Extraction**:
```javascript
// Date patterns
/\d{4}-\d{2}-\d{2}/           // YYYY-MM-DD
/\d{1,2}\/\d{1,2}\/\d{4}/     // MM/DD/YYYY
/\d{1,2}-\d{1,2}-\d{4}/       // DD-MM-YYYY

// Time patterns
/\d{1,2}:\d{2}\s*(am|pm)?/i   // HH:MM or HH:MM AM/PM

// Location keywords
['at', 'from', 'address', 'location', 'pickup']

// Pickup ID
/\b[A-Z0-9]{6,}\b/i           // 6+ alphanumeric
```

**Event**:
```javascript
{
  type: "show_pickup_summary",
  data: { pickup_id, status }
}
```

---

### Dashboard Agent

**File**: `agents/dashboardAgent.js`

**Purpose**: Display analytics and KPIs

**Metric Keywords**:
```javascript
['performance', 'stats', 'summary', 'kpi', 'metrics', 'analytics']
```

**Metrics**:
```javascript
{
  onTime: "94%",
  delayed: "6%",
  totalShipments: 1200,
  avgTransitTime: "2.4 days"
}
```

**Event**:
```javascript
{
  type: "show_dashboard_chart",
  data: { metric, value }
}
```

---

### Dynamic Tool Executor

**File**: `tools/dynamicToolExecutor.js`

**Purpose**: Universal HTTP client with advanced features

**Features**:
- ✅ URL template resolution: `{shipmentType}/{shipmentNumber}`
- ✅ Header templating: `{{paramName}}`
- ✅ Query parameter injection
- ✅ Request body construction
- ✅ Automatic retry (max 2 retries)
- ✅ Exponential backoff
- ✅ Response caching
- ✅ Bearer token management

**Configuration**:
```javascript
{
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH",
  url: "https://api.example.com/{param}",
  urlParams: ["param"],
  queryParams: ["query"],
  bodyParams: ["body"],
  headers: { "X-Custom": "{{value}}" },
  timeoutMs: 8000,
  retries: 2,
  retryDelayMs: 300,
  responseType: "json" | "text" | "auto"
}
```

**Usage**:
```javascript
const result = await executeTool({
  sessionId,
  toolName,
  toolConfig,
  inputParams,
  bearerToken,
  sessionMemory,
  force: false  // Skip cache if true
});
```

---

### Session Memory Manager

**File**: `memory/sessionMemory.js`

**Purpose**: Manage conversation history and tool cache

**Data Structures**:
```javascript
// User Memories Map
Map<userId, SessionMemory>

// User Sessions Map
Map<sessionId, SessionData>

// SessionMemory
{
  chatHistory: InMemoryChatMessageHistory,
  toolResponses: { toolName: { input, output, timestamp } },
  lastTool: string
}

// SessionData
{
  toolResponses: { requestSignature: response },
  lastTool: { toolName, requestSignature, timestamp }
}
```

**Key Methods**:
```javascript
// Create or retrieve session
getOrCreateSessionMemory(userId)

// Save tool response (dual storage)
saveToolResponse(sessionId, toolName, signature, response)

// Retrieve cached response
getToolResponse(sessionId, signature)

// Get session metadata
getSessionData(sessionId)

// Persist session state
saveSessionMemory(sessionId, memory)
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

## API Quick Reference

### Health Check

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

### Chat Endpoint

```http
POST /api/chat
Content-Type: application/json
```

**Request**:
```json
{
  "userId": "user123",
  "message": "Track shipment 23545859",
  "bearerToken": "your-token-here"
}
```

**Response**:
```json
{
  "text": "Your shipment 23545859 is currently In Transit...",
  "events": [
    {
      "type": "show_map",
      "data": {
        "origin": "Delhi, DL",
        "destination": "Mumbai, MH",
        "locationCoordinates": [...]
      }
    }
  ],
  "rawData": { ... }
}
```

**Status Codes**:
- `200 OK` - Success
- `400 Bad Request` - Invalid input
- `500 Internal Server Error` - Server error

---

## Configuration Guide

### Environment Variables

```bash
# Required
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx

# Optional
OPENAI_API_KEY=sk-xxxxxxxxxxxxx
PORT=3000
NODE_ENV=production

# Redis (Production)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=xxxxxxxxxxxxx

# Logging
LOG_LEVEL=info
LOG_FORMAT=json

# Performance
MAX_CONCURRENT_REQUESTS=1000
REQUEST_TIMEOUT_MS=30000
LLM_TIMEOUT_MS=30000
API_TIMEOUT_MS=8000

# Security
CORS_ORIGINS=https://app.example.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

---

### LLM Configuration

```javascript
const llm = await initChatModel(
  "claude-sonnet-4-5-20250929",
  { 
    temperature: 0.7,      // Creativity (0-1)
    timeout: 30,           // Seconds
    max_tokens: 1000,      // Max response length
    anthropicApiKey: apiKey
  }
);
```

**Temperature Guide**:
- `0.0-0.3`: Deterministic, factual
- `0.4-0.7`: Balanced (recommended)
- `0.8-1.0`: Creative, varied

---

### Tool Configuration Example

```javascript
// Tracking Tool
{
  name: "tracking_tool",
  description: "Tracks shipment using shipmentNumber and shipmentType",
  
  inputSchema: z.object({
    shipmentNumber: z.string(),
    shipmentType: z.enum(["D", "I"]).default("D")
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
  
  func: async ({ sessionId, bearerToken, shipmentNumber, shipmentType }) => {
    // Tool implementation
  }
}
```

---

## Troubleshooting Guide

### Common Issues

#### 1. High Response Time

**Symptoms**: Requests taking > 3 seconds

**Causes**:
- LLM API latency
- External API slow
- No caching

**Solutions**:
```javascript
// Check LLM latency
console.log('LLM call duration:', llmDuration);

// Check API latency
console.log('API call duration:', apiDuration);

// Verify cache hit rate
const cacheHitRate = cacheHits / totalRequests;
console.log('Cache hit rate:', cacheHitRate);

// Enable caching
force: false  // Don't skip cache
```

---

#### 2. Cache Not Working

**Symptoms**: Every request calls external API

**Causes**:
- Request signature mismatch
- Cache not saved
- Force flag enabled

**Solutions**:
```javascript
// Check request signature
console.log('Request signature:', requestSignature);

// Verify cache save
const saved = await saveToolResponse(sessionId, toolName, signature, response);
console.log('Cache saved:', saved);

// Check force flag
force: false  // Should be false for caching
```

---

#### 3. Intent Misclassification

**Symptoms**: Wrong agent handling request

**Causes**:
- Ambiguous user message
- Prompt needs tuning

**Solutions**:
```javascript
// Add more keywords to prompt
"tracking" → ["track", "shipment", "status", "where is"]
"pickup" → ["schedule", "cancel", "pickup", "collection"]
"dashboard" → ["metrics", "kpi", "analytics", "performance"]

// Check classification result
console.log('Classified intent:', intent);

// Default to tracking if unclear
moduleName = intent.includes('tracking') ? 'tracking' : 
             intent.includes('pickup') ? 'pickup' :
             intent.includes('dashboard') ? 'dashboard' : 'tracking';
```

---

#### 4. Memory Leak

**Symptoms**: Memory usage growing over time

**Causes**:
- Sessions not cleaned up
- In-memory storage unbounded

**Solutions**:
```javascript
// Implement TTL for sessions
const SESSION_TTL = 3600000; // 1 hour

// Clean up old sessions
setInterval(() => {
  const now = Date.now();
  for (const [sessionId, session] of userSessions.entries()) {
    if (now - session.lastAccess > SESSION_TTL) {
      userSessions.delete(sessionId);
      userMemories.delete(sessionId);
    }
  }
}, 300000); // Every 5 minutes

// Use Redis in production
// Redis handles TTL automatically
```

---

#### 5. API Authentication Failure

**Symptoms**: 401 Unauthorized from external API

**Causes**:
- Invalid bearer token
- Token expired
- Token not passed

**Solutions**:
```javascript
// Verify token is passed
console.log('Bearer token:', bearerToken ? 'Present' : 'Missing');

// Check header construction
console.log('Headers:', headers);

// Ensure Authorization header is set
if (bearerToken && !headers.Authorization) {
  headers.Authorization = `Bearer ${bearerToken}`;
}
```

---

#### 6. LLM Response Parsing Error

**Symptoms**: "Failed to parse Claude response as JSON"

**Causes**:
- LLM returned plain text
- Markdown code blocks in response

**Solutions**:
```javascript
// Clean up response
if (responseContent.startsWith('```json')) {
  responseContent = responseContent
    .replace(/^```json\s*/, '')
    .replace(/\s*```$/, '');
}

// Try-catch with fallback
try {
  const parsed = JSON.parse(responseContent);
  responseText = parsed.text;
  eventTypes = parsed.events || [];
} catch (error) {
  console.warn('Failed to parse as JSON, using plain text');
  responseText = responseContent;
  eventTypes = ['show_map']; // Default event
}
```

---

### Debugging Tools

#### Enable Debug Logging

```javascript
// Add to app.js
if (process.env.DEBUG === 'true') {
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    console.log('Body:', JSON.stringify(req.body, null, 2));
    next();
  });
}
```

#### Monitor Memory Usage

```javascript
// Add to app.js
setInterval(() => {
  const usage = process.memoryUsage();
  console.log('Memory Usage:', {
    rss: `${Math.round(usage.rss / 1024 / 1024)}MB`,
    heapUsed: `${Math.round(usage.heapUsed / 1024 / 1024)}MB`,
    external: `${Math.round(usage.external / 1024 / 1024)}MB`
  });
}, 60000); // Every minute
```

#### Track Request Duration

```javascript
// Add middleware
app.use((req, res, next) => {
  req.startTime = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - req.startTime;
    console.log(`Request duration: ${duration}ms`);
  });
  next();
});
```

---

## Performance Optimization Checklist

### ✅ Caching
- [ ] Enable tool response caching
- [ ] Implement Redis for production
- [ ] Set appropriate TTL (1 hour recommended)
- [ ] Monitor cache hit rate (target: 60-80%)

### ✅ API Calls
- [ ] Minimize redundant API calls
- [ ] Use parallel requests where possible
- [ ] Implement circuit breaker for failing APIs
- [ ] Set reasonable timeouts (8-10 seconds)

### ✅ LLM Optimization
- [ ] Cache LLM responses (future enhancement)
- [ ] Use appropriate temperature (0.7 recommended)
- [ ] Limit max_tokens (1000 recommended)
- [ ] Batch requests if possible

### ✅ Memory Management
- [ ] Implement session cleanup
- [ ] Monitor memory usage
- [ ] Use Redis for distributed caching
- [ ] Set memory limits in production

### ✅ Error Handling
- [ ] Implement retry logic (max 2 retries)
- [ ] Use exponential backoff
- [ ] Graceful degradation
- [ ] Meaningful error messages

---

## Security Checklist

### ✅ Authentication
- [ ] Validate bearer token format
- [ ] Implement JWT validation (future)
- [ ] Rotate API keys regularly
- [ ] Use Secrets Manager for keys

### ✅ Input Validation
- [ ] Validate all user inputs
- [ ] Sanitize message content
- [ ] Check userId format
- [ ] Validate bearerToken presence

### ✅ Network Security
- [ ] Enable HTTPS/TLS
- [ ] Configure CORS properly
- [ ] Use WAF (Web Application Firewall)
- [ ] Implement rate limiting

### ✅ Data Security
- [ ] Encrypt data at rest
- [ ] Encrypt data in transit
- [ ] Don't log sensitive data
- [ ] Implement audit logging

---

## Deployment Checklist

### ✅ Pre-Deployment
- [ ] Run unit tests
- [ ] Run integration tests
- [ ] Check linter errors
- [ ] Review security scan results
- [ ] Update environment variables
- [ ] Backup current production

### ✅ Deployment
- [ ] Build Docker image
- [ ] Push to container registry
- [ ] Deploy to staging
- [ ] Run smoke tests
- [ ] Deploy to production
- [ ] Monitor for errors

### ✅ Post-Deployment
- [ ] Verify health check
- [ ] Check metrics dashboard
- [ ] Monitor error logs
- [ ] Test critical flows
- [ ] Update documentation
- [ ] Notify stakeholders

---

## Useful Commands

### Development

```bash
# Start server
npm start

# Run with debug logging
DEBUG=true npm start

# Check for linter errors
npm run lint

# Run tests (when implemented)
npm test
```

### Docker

```bash
# Build image
docker build -t langchain-agent .

# Run container
docker run -p 3000:3000 \
  -e ANTHROPIC_API_KEY=your-key \
  langchain-agent

# View logs
docker logs -f <container-id>

# Stop container
docker stop <container-id>
```

### Kubernetes

```bash
# Apply deployment
kubectl apply -f k8s/deployment.yaml

# Check pods
kubectl get pods

# View logs
kubectl logs -f <pod-name>

# Scale deployment
kubectl scale deployment langchain-agent --replicas=5

# Delete deployment
kubectl delete deployment langchain-agent
```

### Redis (Production)

```bash
# Connect to Redis
redis-cli -h <host> -p <port> -a <password>

# Check keys
KEYS session:*

# Get session data
GET session:user123:chat_history

# Delete session
DEL session:user123:*

# Monitor commands
MONITOR
```

---

## Quick Links

- **System Design Document**: [SYSTEM_DESIGN_DOCUMENT.md](SYSTEM_DESIGN_DOCUMENT.md)
- **Architecture Diagrams**: [ARCHITECTURE_DIAGRAMS.md](ARCHITECTURE_DIAGRAMS.md)
- **Technical Specification**: [TECHNICAL_SPECIFICATION.md](TECHNICAL_SPECIFICATION.md)
- **README**: [README.md](README.md)
- **GitHub Repository**: [github.com/richapegasus66/langchain-agent](https://github.com/richapegasus66/langchain-agent)

---

## Contact & Support

**Maintainer**: RichaJoshi  
**Email**: [Contact via GitHub](https://github.com/richapegasus66)  
**Issues**: [GitHub Issues](https://github.com/richapegasus66/langchain-agent/issues)

---

**Last Updated**: November 18, 2025  
**Version**: 1.0

---

**End of Quick Reference**

