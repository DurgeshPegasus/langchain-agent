# Quick Reference Guide

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Set up environment
echo "ANTHROPIC_API_KEY=your-key-here" > .env

# Start server
npm start

# Server runs on http://localhost:3000
```

---

## 📡 API Quick Reference

### Chat Endpoint
```bash
POST http://localhost:3000/api/chat

# Request Body
{
  "userId": "user123",
  "message": "Your message here",
  "bearerToken": "your-api-token"
}
```

---

## 💬 Example Messages

### Tracking
```
"Track shipment 123456"
"Where is my shipment 789012?"
"What's the status of 456789?"
"Show me shipper address"  # Follow-up question
"Refresh tracking data"    # Force refresh
```

### Pickup
```
"Schedule pickup on 2025-11-20 at 10:00 AM from 123 Main St"
"Cancel pickup PKP123456"
"I need a pickup tomorrow at 2 PM"
```

### Dashboard
```
"Show me performance metrics"
"Display KPIs"
"What are the analytics?"
"Show me stats"
```

### General
```
"Hello"
"Hi"
"Help"
"What can you do?"
```

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                     Express Server                       │
│                      (app.js)                           │
└───────────────────┬─────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────┐
│              Central Agent (Router)                      │
│         - Intent Classification                          │
│         - Greeting Detection                             │
│         - Session Management                             │
└───────┬──────────────────┬──────────────────┬───────────┘
        │                  │                  │
        ▼                  ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│   Tracking   │  │    Pickup    │  │  Dashboard   │
│    Agent     │  │    Agent     │  │    Agent     │
└──────┬───────┘  └──────┬───────┘  └──────┬───────┘
       │                 │                  │
       ▼                 ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│   Tracking   │  │    Pickup    │  │  Dashboard   │
│     Tool     │  │     Tool     │  │     Tool     │
└──────┬───────┘  └──────┬───────┘  └──────┬───────┘
       │                 │                  │
       └─────────────────┴──────────────────┘
                         │
                         ▼
         ┌───────────────────────────────┐
         │  Dynamic Tool Executor        │
         │  - HTTP Client                │
         │  - Retry Logic                │
         │  - Caching                    │
         └───────────────┬───────────────┘
                         │
                         ▼
         ┌───────────────────────────────┐
         │    External Logistics APIs    │
         └───────────────────────────────┘
```

---

## 📂 Key Files

| File | Purpose |
|------|---------|
| `app.js` | Express server & API endpoints |
| `agents/centralAgent.js` | Main router agent |
| `agents/trackingAgent.js` | Shipment tracking logic |
| `agents/pickupAgent.js` | Pickup management logic |
| `agents/dashboardAgent.js` | Analytics logic |
| `memory/sessionMemory.js` | Session & cache management |
| `tools/dynamicToolExecutor.js` | HTTP client with retry logic |
| `prompts/*.js` | System prompts for each agent |

---

## 🔧 Tool Configuration

### Tool Structure
```javascript
{
  name: "tool_name",
  description: "What the tool does",
  inputSchema: z.object({ /* Zod schema */ }),
  toolConfig: {
    method: "GET|POST",
    url: "https://api.example.com/{param}",
    urlParams: ["param"],
    queryParams: ["q"],
    bodyParams: ["data"],
    headers: { "X-Custom": "{{header}}" },
    timeoutMs: 8000,
    retries: 2,
    retryDelayMs: 300,
    responseType: "json"
  },
  func: async ({ sessionId, bearerToken, ...params }) => {
    // Implementation
  }
}
```

---

## 💾 Memory Structure

```javascript
// Session Memory
{
  chatHistory: InMemoryChatMessageHistory,
  toolResponses: {
    "tracking_tool": {
      input: { shipmentNumber: "123456" },
      output: { /* API response */ },
      timestamp: 1700000000000
    }
  },
  lastTool: "tracking_tool"
}
```

---

## 🎯 Response Format

```javascript
{
  text: "Human-readable response",
  events: [
    {
      type: "show_map|show_pickup_summary|show_dashboard_chart",
      data: { /* Event-specific data */ }
    }
  ],
  rawData: { /* Optional full API response */ }
}
```

---

## 🔑 Environment Variables

```env
# Required
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx

# Optional
OPENAI_API_KEY=sk-xxxxxxxxxxxxx
PORT=3000
```

---

## 🐛 Debugging

### Enable Detailed Logging
```javascript
// In dynamicToolExecutor.js
console.log("Building URL:", url);
console.log("Input params:", inputParams);
console.log("Headers:", headers);
```

### Check Session Memory
```javascript
// In any agent
const sessionData = getSessionData(sessionId);
console.log("Session data:", JSON.stringify(sessionData, null, 2));
```

### Test Tool Directly
```javascript
import { trackingTool } from './agents/tools/trackingTool.js';

const result = await trackingTool.func({
  sessionId: "test",
  bearerToken: "token",
  shipmentNumber: "123456",
  shipmentType: "D"
});

console.log(result);
```

---

## 📊 Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 400 | Bad Request (validation error) |
| 500 | Internal Server Error |

---

## 🔄 Retry Logic

- **Default Retries**: 2
- **Retry Delay**: 300ms (exponential backoff)
- **Retryable Errors**: Network errors, 5xx status codes
- **Non-Retryable**: 4xx status codes

---

## 🎨 Event Types

### show_map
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

### show_pickup_summary
```javascript
{
  type: "show_pickup_summary",
  data: {
    pickup_id: "PKP123456",
    status: "scheduled|cancelled"
  }
}
```

### show_dashboard_chart
```javascript
{
  type: "show_dashboard_chart",
  data: {
    metric: "On-time Deliveries",
    value: "94%"
  }
}
```

---

## 🧪 Testing Commands

```bash
# Health check
curl http://localhost:3000

# Track shipment
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"userId":"user1","message":"Track 123456","bearerToken":"token"}'

# Schedule pickup
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"userId":"user1","message":"Schedule pickup on 2025-11-20 at 10 AM from 123 Main St","bearerToken":"token"}'

# Get metrics
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"userId":"user1","message":"Show metrics","bearerToken":"token"}'
```

---

## 🚨 Common Issues

### Issue: "Missing required parameter for URL template"
**Solution**: Ensure all URL parameters are provided in inputParams

### Issue: "API request failed with status 401"
**Solution**: Check bearerToken is valid

### Issue: "Cannot find module"
**Solution**: Run `npm install` and ensure Node.js 18+

### Issue: "ANTHROPIC_API_KEY not found"
**Solution**: Create `.env` file with API key

### Issue: Agent not responding correctly
**Solution**: Check session memory and clear if needed (restart server)

---

## 📈 Performance Tips

1. **Use Caching**: Follow-up questions use cached data
2. **Batch Requests**: Group multiple questions in one session
3. **Optimize Prompts**: Keep system prompts concise
4. **Monitor Memory**: Clear old sessions periodically
5. **Use Redis**: For production, implement Redis caching

---

## 🔐 Security Best Practices

1. **Never commit `.env` file**
2. **Validate all user inputs**
3. **Use HTTPS in production**
4. **Implement rate limiting**
5. **Sanitize bearer tokens**
6. **Add authentication layer**

---

## 📚 Additional Resources

- **LangChain Docs**: https://js.langchain.com/docs/
- **Anthropic Claude**: https://docs.anthropic.com/
- **Express.js**: https://expressjs.com/
- **Zod Validation**: https://zod.dev/

---

**Quick Tip**: Use the greeting message first to understand available features, then ask specific questions!

