# LangChain Logistics Agent 🚚

> A sophisticated multi-agent conversational AI system for logistics operations, powered by LangChain and Claude AI.

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![LangChain](https://img.shields.io/badge/LangChain-1.0.4-blue.svg)](https://js.langchain.com/)
[![Express](https://img.shields.io/badge/Express-5.1.0-lightgrey.svg)](https://expressjs.com/)
[![License](https://img.shields.io/badge/License-ISC-yellow.svg)](LICENSE)

---

## 🌟 Features

- **🤖 Multi-Agent System**: Intelligent routing with specialized agents for tracking, pickup, and analytics
- **📦 Shipment Tracking**: Real-time tracking with status updates and delivery estimates
- **🚚 Pickup Management**: Schedule and cancel pickups with natural language
- **📊 Analytics Dashboard**: View KPIs, metrics, and performance insights
- **💾 Smart Caching**: Session-based memory with tool response caching
- **🔄 Resilient**: Automatic retry logic with exponential backoff
- **🎯 Context-Aware**: Maintains conversation history and answers follow-up questions

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18 or higher
- Anthropic API key (Claude)

### Installation

```bash
# Clone the repository
git clone https://github.com/richapegasus66/langchain-agent.git
cd langchain-agent

# Install dependencies
npm install

# Create .env file
echo "ANTHROPIC_API_KEY=your-api-key-here" > .env

# Start the server
npm start
```

The server will start on `http://localhost:3000`

---

## 💬 Usage Examples

### Track a Shipment
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user123",
    "message": "Track shipment 23545859",
    "bearerToken": "your-token"
  }'
```

**Response:**
```json
{
  "text": "Your shipment 23545859 is currently In Transit from Delhi to Mumbai...",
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
  ]
}
```

### Schedule a Pickup
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user123",
    "message": "Schedule pickup on 2025-11-20 at 10:00 AM from 123 Main Street",
    "bearerToken": "your-token"
  }'
```

### View Dashboard Metrics
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user123",
    "message": "Show me performance metrics",
    "bearerToken": "your-token"
  }'
```

---

## 🏗️ Architecture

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

### Key Components

- **Central Agent**: Routes user messages to appropriate specialized agents
- **Tracking Agent**: Handles shipment tracking queries
- **Pickup Agent**: Manages pickup scheduling and cancellation
- **Dashboard Agent**: Provides analytics and KPI insights
- **Dynamic Tool Executor**: Universal HTTP client with retry logic and caching
- **Session Memory**: Manages conversation history and tool response cache

---

## 📁 Project Structure

```
langchain-agent/
├── agents/                    # Agent implementations
│   ├── centralAgent.js       # Main router agent
│   ├── trackingAgent.js      # Shipment tracking
│   ├── pickupAgent.js        # Pickup management
│   ├── dashboardAgent.js     # Analytics
│   └── tools/                # Agent-specific tools
├── memory/                    # Session management
│   └── sessionMemory.js      # In-memory storage
├── prompts/                   # System prompts
│   ├── centralRouter.js      # Router prompt
│   ├── trackingAssistant.js  # Tracking prompt
│   ├── pickupAssistant.js    # Pickup prompt
│   └── dashboardAssistant.js # Dashboard prompt
├── tools/                     # Shared utilities
│   ├── dynamicToolExecutor.js # HTTP client
│   └── *.js                  # Legacy tools
├── app.js                    # Express server
└── package.json              # Dependencies
```

---

## 🛠️ Technology Stack

- **Runtime**: Node.js 18+ (ES Modules)
- **Framework**: Express.js 5.1.0
- **AI/LLM**: LangChain 1.0.4
- **LLM Provider**: Anthropic Claude Sonnet 4.5
- **Validation**: Zod
- **HTTP Client**: Native Fetch API

---

## 📡 API Reference

### Health Check
```http
GET /
```

Returns server status.

### Chat Endpoint
```http
POST /api/chat
Content-Type: application/json
```

**Request Body:**
```json
{
  "userId": "string (required)",
  "message": "string (required)",
  "bearerToken": "string (required)"
}
```

**Response:**
```json
{
  "text": "string",
  "events": [
    {
      "type": "show_map | show_pickup_summary | show_dashboard_chart",
      "data": {}
    }
  ],
  "rawData": {}
}
```

---

## 🎯 Supported Queries

### Tracking
- "Track shipment 123456"
- "Where is my shipment?"
- "What's the delivery status?"
- "Show me shipper address" (follow-up)

### Pickup
- "Schedule pickup on 2025-11-20 at 10 AM from 123 Main St"
- "Cancel pickup PKP123456"
- "I need a pickup tomorrow"

### Dashboard
- "Show me performance metrics"
- "Display KPIs"
- "What are the analytics?"

### General
- "Hello" / "Hi" / "Help"
- "What can you do?"

---

## 💾 Memory & Caching

The system maintains session-based memory for each user:

- **Conversation History**: All messages exchanged
- **Tool Response Cache**: API responses cached to avoid redundant calls
- **Context Awareness**: Answers follow-up questions from cached data

**Example:**
```
User: "Track shipment 123456"
Agent: [Calls API, caches response] "Your shipment is in transit..."

User: "What's the shipper address?"
Agent: [Uses cached data, no API call] "The shipper address is..."
```

---

## 🔧 Configuration

### Environment Variables

Create a `.env` file:

```env
# Required
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx

# Optional
OPENAI_API_KEY=sk-xxxxxxxxxxxxx
PORT=3000
```

### LLM Configuration

The system uses Claude Sonnet 4.5 with:
- Temperature: 0.7
- Max Tokens: 1000
- Timeout: 30 seconds

---

## 🚨 Error Handling

The system handles errors gracefully:

- **Validation Errors (400)**: Missing or invalid parameters
- **Tool Errors (500)**: API call failures, with friendly user messages
- **System Errors (500)**: Unexpected exceptions

All errors are logged for debugging.

---

## 🧪 Testing

```bash
# Health check
curl http://localhost:3000

# Test tracking
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"userId":"test","message":"Track 123456","bearerToken":"token"}'
```

---

## 📊 Performance

- **Response Time**: 500-2000ms (depends on LLM + API)
- **Retry Logic**: 2 retries with exponential backoff
- **Timeout**: 8-10 seconds per API call
- **Caching**: Request-level with session persistence

---

## 🔐 Security

### Current Measures
- Input validation for all requests
- Bearer token authentication
- CORS support

### Production Recommendations
- Add user authentication
- Implement rate limiting
- Use HTTPS
- Add audit logging
- Sanitize inputs

---

## 📚 Documentation

- **[PROJECT_DOCUMENTATION.md](PROJECT_DOCUMENTATION.md)**: Comprehensive project documentation
- **[TECHNICAL_SPECIFICATION.md](TECHNICAL_SPECIFICATION.md)**: Detailed technical specifications
- **[QUICK_REFERENCE.md](QUICK_REFERENCE.md)**: Quick reference guide

---

## 🚀 Deployment

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["node", "app.js"]
```

### Build and Run

```bash
docker build -t langchain-agent .
docker run -p 3000:3000 -e ANTHROPIC_API_KEY=your-key langchain-agent
```

---

## 🛣️ Roadmap

### Short-Term
- [ ] Redis integration for caching
- [ ] Unit test coverage
- [ ] API documentation (Swagger)
- [ ] Rate limiting
- [ ] Structured logging

### Medium-Term
- [ ] Authentication system
- [ ] Multi-language support
- [ ] Webhook support
- [ ] Real-time updates (WebSocket)
- [ ] Advanced analytics

### Long-Term
- [ ] Fine-tuned LLM models
- [ ] Voice interface
- [ ] Image recognition
- [ ] Predictive analytics
- [ ] Mobile SDK

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📝 License

This project is licensed under the ISC License.

---

## 👥 Authors

- **Maintainer**: RichaJoshi
- **Repository**: [github.com/richapegasus66/langchain-agent](https://github.com/richapegasus66/langchain-agent)

---

## 📞 Support

For issues, questions, or contributions:
- **GitHub Issues**: [github.com/richapegasus66/langchain-agent/issues](https://github.com/richapegasus66/langchain-agent/issues)

---

## 🙏 Acknowledgments

- [LangChain](https://js.langchain.com/) - AI orchestration framework
- [Anthropic](https://www.anthropic.com/) - Claude AI models
- [Express.js](https://expressjs.com/) - Web framework

---

<div align="center">

**Built with ❤️ using LangChain and Claude AI**

⭐ Star this repository if you find it helpful!

</div>

