# System Design Document
## LangChain Logistics Agent System

**Version**: 1.0  
**Date**: November 18, 2025  
**Author**: System Architecture Team  
**Status**: Production Ready

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [System Overview](#2-system-overview)
3. [Architecture Design](#3-architecture-design)
4. [Component Design](#4-component-design)
5. [Data Flow & Sequence Diagrams](#5-data-flow--sequence-diagrams)
6. [Database & Storage Design](#6-database--storage-design)
7. [API Design](#7-api-design)
8. [Security Architecture](#8-security-architecture)
9. [Scalability & Performance](#9-scalability--performance)
10. [Deployment Architecture](#10-deployment-architecture)
11. [Monitoring & Observability](#11-monitoring--observability)
12. [Disaster Recovery & Business Continuity](#12-disaster-recovery--business-continuity)

---

## 1. Executive Summary

### 1.1 Purpose
The LangChain Logistics Agent System is a sophisticated multi-agent conversational AI platform designed to streamline logistics operations through natural language interactions. It provides intelligent routing, shipment tracking, pickup management, and analytics capabilities.

### 1.2 Key Features
- **Multi-Agent Architecture**: Specialized agents for different logistics domains
- **Natural Language Processing**: Powered by Claude Sonnet 4.5 (Anthropic)
- **Intelligent Caching**: Session-based memory with tool response caching
- **Resilient Design**: Automatic retry logic with exponential backoff
- **Context-Aware Conversations**: Maintains conversation history and context

### 1.3 Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Runtime | Node.js | 18+ |
| Framework | Express.js | 5.1.0 |
| AI Framework | LangChain | 1.0.4 |
| LLM Provider | Anthropic Claude | Sonnet 4.5 |
| Validation | Zod | (via LangChain) |
| HTTP Client | Native Fetch API | Built-in |
| Storage | In-Memory Maps | N/A |

---

## 2. System Overview

### 2.1 High-Level Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        Client[Client Application]
    end
    
    subgraph "API Gateway Layer"
        API[Express API Server<br/>Port 3000]
        CORS[CORS Middleware]
        Validator[Input Validator]
    end
    
    subgraph "Agent Layer"
        Central[Central Router Agent<br/>Intent Classification]
        Tracking[Tracking Agent<br/>Shipment Status]
        Pickup[Pickup Agent<br/>Scheduling]
        Dashboard[Dashboard Agent<br/>Analytics]
    end
    
    subgraph "Tool Layer"
        TrackTool[Tracking Tool]
        LocationTool[Location Tool]
        PickupTool[Pickup Tool]
        DashTool[Dashboard Tool]
    end
    
    subgraph "Execution Layer"
        Executor[Dynamic Tool Executor<br/>HTTP Client]
    end
    
    subgraph "Memory Layer"
        Memory[Session Memory Manager]
        ChatHistory[Conversation History]
        ToolCache[Tool Response Cache]
    end
    
    subgraph "External Services"
        LLM[Anthropic Claude API]
        LogisticsAPI[Logistics APIs]
    end
    
    Client -->|HTTP POST| API
    API --> CORS
    CORS --> Validator
    Validator --> Central
    
    Central -->|Route| Tracking
    Central -->|Route| Pickup
    Central -->|Route| Dashboard
    
    Tracking --> TrackTool
    Tracking --> LocationTool
    Pickup --> PickupTool
    Dashboard --> DashTool
    
    TrackTool --> Executor
    LocationTool --> Executor
    PickupTool --> Executor
    DashTool --> Executor
    
    Executor --> Memory
    Memory --> ChatHistory
    Memory --> ToolCache
    
    Central -.->|LLM Call| LLM
    Tracking -.->|LLM Call| LLM
    Pickup -.->|LLM Call| LLM
    Dashboard -.->|LLM Call| LLM
    
    Executor -->|API Call| LogisticsAPI
    
    style Client fill:#e1f5ff
    style API fill:#fff4e1
    style Central fill:#ffe1f5
    style Memory fill:#e1ffe1
    style LLM fill:#f5e1ff
    style LogisticsAPI fill:#ffe1e1
```

### 2.2 System Context

```mermaid
C4Context
    title System Context Diagram - LangChain Logistics Agent

    Person(user, "User", "Logistics staff or customer")
    System(agent, "LangChain Agent System", "Multi-agent conversational AI for logistics")
    System_Ext(claude, "Anthropic Claude API", "LLM for natural language understanding")
    System_Ext(logistics, "Logistics APIs", "External shipment tracking and management APIs")
    
    Rel(user, agent, "Sends queries via REST API", "HTTPS/JSON")
    Rel(agent, claude, "Requests LLM inference", "HTTPS")
    Rel(agent, logistics, "Fetches shipment data", "HTTPS/REST")
```

### 2.3 Design Principles

1. **Separation of Concerns**: Each agent handles a specific domain
2. **Single Responsibility**: Tools focus on one API endpoint
3. **DRY (Don't Repeat Yourself)**: Dynamic tool executor eliminates code duplication
4. **Fail-Safe**: Graceful degradation with retry logic
5. **Stateful Sessions**: Memory persistence for context-aware conversations
6. **Extensibility**: Easy to add new agents and tools

---

## 3. Architecture Design

### 3.1 Layered Architecture

```mermaid
graph TD
    subgraph "Presentation Layer"
        A1[REST API Endpoints]
        A2[Request Validation]
        A3[Response Formatting]
    end
    
    subgraph "Business Logic Layer"
        B1[Central Router Agent]
        B2[Specialized Agents]
        B3[Intent Classification]
        B4[Response Generation]
    end
    
    subgraph "Service Layer"
        C1[Tool Orchestration]
        C2[Dynamic Tool Executor]
        C3[HTTP Client]
        C4[Retry Logic]
    end
    
    subgraph "Data Layer"
        D1[Session Memory]
        D2[Conversation History]
        D3[Tool Response Cache]
    end
    
    subgraph "Integration Layer"
        E1[Anthropic Claude API]
        E2[Logistics APIs]
    end
    
    A1 --> A2
    A2 --> B1
    B1 --> B3
    B3 --> B2
    B2 --> B4
    B4 --> C1
    C1 --> C2
    C2 --> C3
    C3 --> C4
    C4 --> D1
    D1 --> D2
    D1 --> D3
    B1 -.-> E1
    B2 -.-> E1
    C3 -.-> E2
    
    style A1 fill:#e3f2fd
    style B1 fill:#f3e5f5
    style C1 fill:#fff3e0
    style D1 fill:#e8f5e9
    style E1 fill:#fce4ec
```

### 3.2 Multi-Agent System Architecture

```mermaid
graph LR
    subgraph "Agent Hierarchy"
        Central[Central Router Agent<br/>🎯 Intent Classification]
        
        subgraph "Specialized Agents"
            Tracking[Tracking Agent<br/>📦 Shipment Tracking]
            Pickup[Pickup Agent<br/>🚚 Pickup Management]
            Dashboard[Dashboard Agent<br/>📊 Analytics]
        end
    end
    
    User[User Query] --> Central
    Central -->|tracking| Tracking
    Central -->|pickup| Pickup
    Central -->|dashboard| Dashboard
    
    Tracking --> Response1[Response + Events]
    Pickup --> Response2[Response + Events]
    Dashboard --> Response3[Response + Events]
    
    style Central fill:#ff6b6b
    style Tracking fill:#4ecdc4
    style Pickup fill:#45b7d1
    style Dashboard fill:#f7b731
```

### 3.3 Component Interaction

```mermaid
sequenceDiagram
    participant Client
    participant API as Express API
    participant Central as Central Agent
    participant Agent as Specialized Agent
    participant Tool
    participant Executor as Tool Executor
    participant Memory
    participant LLM as Claude API
    participant External as Logistics API
    
    Client->>API: POST /api/chat
    API->>API: Validate Input
    API->>Memory: Get/Create Session
    API->>Central: Route Request
    Central->>LLM: Classify Intent
    LLM-->>Central: Intent (tracking/pickup/dashboard)
    Central->>Agent: Delegate to Agent
    Agent->>Memory: Check Cache
    alt Cache Hit
        Memory-->>Agent: Cached Data
    else Cache Miss
        Agent->>Tool: Execute Tool
        Tool->>Executor: HTTP Request
        Executor->>External: API Call
        External-->>Executor: Response
        Executor->>Memory: Cache Response
        Memory-->>Agent: Fresh Data
    end
    Agent->>LLM: Generate Response
    LLM-->>Agent: Natural Language + Events
    Agent-->>API: Response Object
    API-->>Client: JSON Response
```

---

## 4. Component Design

### 4.1 Central Router Agent

**Responsibility**: Intent classification and request routing

```mermaid
stateDiagram-v2
    [*] --> ReceiveMessage
    ReceiveMessage --> CheckGreeting: First Message?
    CheckGreeting --> SendGreeting: Yes
    CheckGreeting --> ClassifyIntent: No
    SendGreeting --> [*]
    
    ClassifyIntent --> InvokeLLM
    InvokeLLM --> ParseIntent
    ParseIntent --> RouteTracking: "tracking"
    ParseIntent --> RoutePickup: "pickup"
    ParseIntent --> RouteDashboard: "dashboard"
    ParseIntent --> RouteTracking: unclear/default
    
    RouteTracking --> [*]
    RoutePickup --> [*]
    RouteDashboard --> [*]
```

**Key Methods**:
- `centralAgentHandler({ userId, message, memory, bearerToken })`
- Intent classification using Claude LLM
- Greeting detection for first-time users
- Default routing to tracking agent

**Configuration**:
```javascript
{
  model: "claude-sonnet-4-5-20250929",
  temperature: 0.7,
  timeout: 30,
  max_tokens: 1000
}
```

### 4.2 Tracking Agent

**Responsibility**: Shipment tracking and status queries

```mermaid
flowchart TD
    Start([User Query]) --> Extract[Extract Shipment Number]
    Extract --> CheckCache{Cache<br/>Available?}
    CheckCache -->|Yes| UseCache[Use Cached Data]
    CheckCache -->|No| CallAPI[Call Tracking API]
    CallAPI --> CallLocation[Call Location API]
    CallLocation --> MergeData[Merge Tracking + Location]
    MergeData --> CacheData[Cache Response]
    CacheData --> GenerateResponse
    UseCache --> GenerateResponse[Generate Response]
    GenerateResponse --> LLM[Invoke Claude LLM]
    LLM --> ParseEvents[Parse Events]
    ParseEvents --> BuildResponse[Build Response Object]
    BuildResponse --> End([Return Response])
    
    style Start fill:#e1f5ff
    style CallAPI fill:#ffe1e1
    style CacheData fill:#e1ffe1
    style LLM fill:#f5e1ff
    style End fill:#e1f5ff
```

**Features**:
- Shipment number extraction (6+ digits)
- Shipment type detection (Domestic/International)
- Location coordinates integration
- Follow-up question handling from cache
- Event-driven UI updates

**Event Types**:
- `show_map` - Map visualization
- `show_shipper_card` - Shipper details
- `show_consignee_card` - Consignee details
- `show_milestone_timeline` - Shipment timeline
- `show_delivery_card` - Delivery confirmation
- And 6 more event types

### 4.3 Pickup Agent

**Responsibility**: Pickup scheduling and cancellation

```mermaid
flowchart TD
    Start([User Query]) --> DetectAction{Action Type?}
    DetectAction -->|Schedule| ExtractSchedule[Extract Date, Time, Location]
    DetectAction -->|Cancel| ExtractCancel[Extract Pickup ID]
    DetectAction -->|Unclear| AskIntent[Ask for Clarification]
    
    ExtractSchedule --> ValidateSchedule{All Params<br/>Present?}
    ValidateSchedule -->|No| PromptMissing[Prompt for Missing Params]
    ValidateSchedule -->|Yes| CallScheduleAPI[Call Schedule API]
    
    ExtractCancel --> ValidateCancel{Pickup ID<br/>Present?}
    ValidateCancel -->|No| PromptID[Prompt for Pickup ID]
    ValidateCancel -->|Yes| CallCancelAPI[Call Cancel API]
    
    CallScheduleAPI --> GenerateConfirmation[Generate Confirmation]
    CallCancelAPI --> GenerateConfirmation
    GenerateConfirmation --> End([Return Response])
    
    PromptMissing --> End
    PromptID --> End
    AskIntent --> End
    
    style Start fill:#e1f5ff
    style CallScheduleAPI fill:#ffe1e1
    style CallCancelAPI fill:#ffe1e1
    style End fill:#e1f5ff
```

**Parameter Extraction**:
- Date: `YYYY-MM-DD`, `MM/DD/YYYY`, `DD-MM-YYYY`
- Time: `HH:MM`, `HH:MM AM/PM`
- Location: Text after keywords (at, from, address)
- Pickup ID: 6+ alphanumeric characters

### 4.4 Dashboard Agent

**Responsibility**: Analytics and KPI visualization

```mermaid
flowchart TD
    Start([User Query]) --> DetectMetric{Metric<br/>Keywords?}
    DetectMetric -->|Yes| CallDashboardAPI[Call Dashboard API]
    DetectMetric -->|No| AskMetric[Ask What to Display]
    
    CallDashboardAPI --> TransformData[Transform to Display Format]
    TransformData --> SelectTop[Select Top 3 Metrics]
    SelectTop --> GenerateEvents[Generate Chart Events]
    GenerateEvents --> BuildSummary[Build Text Summary]
    BuildSummary --> End([Return Response])
    
    AskMetric --> End
    
    style Start fill:#e1f5ff
    style CallDashboardAPI fill:#ffe1e1
    style GenerateEvents fill:#fff4e1
    style End fill:#e1f5ff
```

**Metric Keywords**: performance, stats, summary, kpi, metrics, analytics

**Metrics Provided**:
- On-time Deliveries (%)
- Delayed Shipments (%)
- Total Shipments (count)
- Average Transit Time (days)

### 4.5 Dynamic Tool Executor

**Responsibility**: Universal HTTP client with advanced features

```mermaid
flowchart TD
    Start([Tool Call]) --> BuildSignature[Build Request Signature]
    BuildSignature --> CheckCache{Cache<br/>Available?}
    CheckCache -->|Yes & !force| ReturnCached[Return Cached Response]
    CheckCache -->|No| BuildURL[Build URL from Template]
    
    BuildURL --> AddQuery[Add Query Parameters]
    AddQuery --> BuildBody[Build Request Body]
    BuildBody --> MergeHeaders[Merge Headers + Bearer Token]
    MergeHeaders --> ExecuteRequest[Execute HTTP Request]
    
    ExecuteRequest --> CheckSuccess{Success?}
    CheckSuccess -->|Yes| ParseResponse[Parse Response]
    CheckSuccess -->|No| CheckRetry{Retry<br/>Available?}
    
    CheckRetry -->|Yes| Backoff[Exponential Backoff]
    Backoff --> ExecuteRequest
    CheckRetry -->|No| ReturnError[Return Error]
    
    ParseResponse --> CacheResponse[Cache Response]
    CacheResponse --> ReturnSuccess[Return Success]
    
    ReturnCached --> End([Return Result])
    ReturnSuccess --> End
    ReturnError --> End
    
    style Start fill:#e1f5ff
    style CheckCache fill:#e1ffe1
    style ExecuteRequest fill:#ffe1e1
    style End fill:#e1f5ff
```

**Features**:
- URL template resolution: `{shipmentType}/{shipmentNumber}`
- Header templating: `{{paramName}}`
- Query parameter injection
- Request body construction
- Automatic retry with exponential backoff (max 2 retries)
- Response caching by request signature
- Bearer token management

**Configuration Schema**:
```typescript
interface ToolConfig {
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  url: string;                    // Template with {tokens}
  urlParams?: string[];           // Path parameters
  queryParams?: string[];         // Query string parameters
  bodyParams?: string[];          // Body parameters
  headers?: Record<string, string>;
  timeoutMs?: number;             // Default: 8000
  retries?: number;               // Default: 2
  retryDelayMs?: number;          // Default: 300
  responseType?: "json" | "text" | "auto";
}
```

### 4.6 Session Memory Manager

**Responsibility**: Conversation history and tool response caching

```mermaid
graph TD
    subgraph "Memory Structure"
        UserMemories[User Memories Map<br/>userId → SessionMemory]
        UserSessions[User Sessions Map<br/>sessionId → SessionData]
        
        subgraph "SessionMemory"
            ChatHistory[Chat History<br/>InMemoryChatMessageHistory]
            ToolResponses[Tool Responses<br/>toolName → ToolResponse]
            LastTool[Last Tool Executed]
        end
        
        subgraph "SessionData"
            ToolCache[Tool Response Cache<br/>requestSignature → Response]
            Metadata[Session Metadata]
        end
    end
    
    UserMemories --> ChatHistory
    UserMemories --> ToolResponses
    UserMemories --> LastTool
    UserSessions --> ToolCache
    UserSessions --> Metadata
    
    style UserMemories fill:#e1f5ff
    style UserSessions fill:#ffe1f5
    style ChatHistory fill:#e1ffe1
    style ToolCache fill:#fff4e1
```

**Data Structures**:
```typescript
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

**Key Operations**:
- `getOrCreateSessionMemory(userId)` - Retrieve or initialize session
- `saveToolResponse(sessionId, toolName, signature, response)` - Cache tool result
- `getToolResponse(sessionId, signature)` - Retrieve cached result
- `getSessionData(sessionId)` - Get session metadata
- `saveSessionMemory(sessionId, memory)` - Persist session state

---

## 5. Data Flow & Sequence Diagrams

### 5.1 Complete Request Flow

```mermaid
sequenceDiagram
    autonumber
    participant User
    participant API as Express API
    participant Validator
    participant Memory
    participant Central as Central Agent
    participant Claude as Claude API
    participant Agent as Specialized Agent
    participant Tool
    participant Executor
    participant LogisticsAPI as Logistics API
    
    User->>API: POST /api/chat<br/>{userId, message, bearerToken}
    API->>Validator: Validate Input
    alt Invalid Input
        Validator-->>User: 400 Bad Request
    end
    
    Validator->>Memory: getOrCreateSessionMemory(userId)
    Memory-->>Validator: SessionMemory
    
    Validator->>Central: centralAgentHandler()
    Central->>Memory: Load Session Data
    Memory-->>Central: Conversation History + Tool Cache
    
    Central->>Claude: Classify Intent<br/>(System Prompt + History + Message)
    Claude-->>Central: Intent (tracking/pickup/dashboard)
    
    Central->>Agent: Route to Specialized Agent
    Agent->>Memory: Check Tool Cache
    
    alt Cache Hit
        Memory-->>Agent: Cached Tool Response
        Agent->>Agent: Use Cached Data
    else Cache Miss
        Agent->>Tool: Execute Tool
        Tool->>Executor: executeTool()
        Executor->>Executor: Build URL from Template
        Executor->>Executor: Merge Headers + Bearer Token
        Executor->>LogisticsAPI: HTTP Request
        
        alt API Success
            LogisticsAPI-->>Executor: 200 OK + Data
            Executor->>Memory: Cache Response
        else API Failure (Retryable)
            LogisticsAPI-->>Executor: 5xx Error
            Executor->>Executor: Exponential Backoff
            Executor->>LogisticsAPI: Retry Request
        else API Failure (Non-Retryable)
            LogisticsAPI-->>Executor: 4xx Error
            Executor-->>Tool: Error Response
        end
        
        Executor-->>Tool: Tool Result
        Tool-->>Agent: Tool Output
    end
    
    Agent->>Claude: Generate Response<br/>(System Prompt + Data + Message)
    Claude-->>Agent: Natural Language + Events
    Agent->>Agent: Parse Events & Build Response
    Agent->>Memory: Save Conversation
    Agent-->>API: Response Object<br/>{text, events, rawData}
    API-->>User: 200 OK + JSON Response
```

### 5.2 Tracking Flow with Location Integration

```mermaid
sequenceDiagram
    autonumber
    participant User
    participant TrackingAgent
    participant TrackingTool
    participant LocationTool
    participant Executor
    participant TrackingAPI
    participant LocationAPI
    participant Memory
    
    User->>TrackingAgent: "Track shipment 23545859"
    TrackingAgent->>TrackingAgent: Extract Shipment Number
    TrackingAgent->>Memory: Check Cache
    
    alt Cache Miss
        TrackingAgent->>TrackingTool: Call Tool
        TrackingTool->>Executor: Execute Tracking API
        Executor->>TrackingAPI: GET /api/GetShipmentTrackDetails/D/23545859
        TrackingAPI-->>Executor: Tracking Data
        Executor-->>TrackingTool: Success + Data
        
        TrackingTool->>LocationTool: Call Location Tool
        LocationTool->>Executor: Execute Location API
        Executor->>LocationAPI: GET /api/GetShipmentLocationDetails/D/23545859
        
        alt Location API Success
            LocationAPI-->>Executor: Location Coordinates
            Executor-->>LocationTool: Success + Coordinates
            LocationTool-->>TrackingTool: Coordinates Array
        else Location API Failure (Graceful)
            LocationAPI-->>Executor: Error
            Executor-->>LocationTool: Empty Array
            LocationTool-->>TrackingTool: Empty Coordinates []
        end
        
        TrackingTool->>TrackingTool: Merge Tracking + Location
        TrackingTool->>Memory: Cache Enriched Data
        TrackingTool-->>TrackingAgent: Enriched Data
    else Cache Hit
        Memory-->>TrackingAgent: Cached Data
    end
    
    TrackingAgent->>TrackingAgent: Generate Response with Events
    TrackingAgent-->>User: Response + show_map Event
```

### 5.3 Pickup Scheduling Flow

```mermaid
sequenceDiagram
    autonumber
    participant User
    participant PickupAgent
    participant PickupTool
    participant Executor
    participant PickupAPI
    
    User->>PickupAgent: "Schedule pickup on 2025-11-20 at 10:00 AM from 123 Main St"
    PickupAgent->>PickupAgent: Detect Action = "schedule"
    PickupAgent->>PickupAgent: Extract Parameters<br/>(date, time, location)
    
    alt Missing Parameters
        PickupAgent-->>User: "Please provide: date, time, location"
    else All Parameters Present
        PickupAgent->>PickupTool: Call Tool<br/>{action: "schedule", date, time, location}
        PickupTool->>Executor: Execute Pickup API
        Executor->>Executor: Build Request Body
        Executor->>PickupAPI: POST /api/SchedulePickup<br/>Body: {date, time, location}
        PickupAPI-->>Executor: {pickup_id, status, message}
        Executor-->>PickupTool: Success + Data
        PickupTool-->>PickupAgent: Pickup Confirmation
        PickupAgent->>PickupAgent: Generate Response + Event
        PickupAgent-->>User: Confirmation + show_pickup_summary Event
    end
```

### 5.4 Dashboard Analytics Flow

```mermaid
sequenceDiagram
    autonumber
    participant User
    participant DashboardAgent
    participant DashboardTool
    participant Executor
    participant DashboardAPI
    
    User->>DashboardAgent: "Show me performance metrics"
    DashboardAgent->>DashboardAgent: Detect Metric Keywords
    DashboardAgent->>DashboardTool: Call Tool
    DashboardTool->>Executor: Execute Dashboard API
    Executor->>DashboardAPI: GET /api/GetDashboardMetrics
    DashboardAPI-->>Executor: {onTime, delayed, totalShipments, avgTransitTime}
    Executor-->>DashboardTool: Success + Data
    DashboardTool-->>DashboardAgent: Metrics Data
    
    DashboardAgent->>DashboardAgent: Transform to Display Format
    DashboardAgent->>DashboardAgent: Select Top 3 Metrics
    DashboardAgent->>DashboardAgent: Generate Chart Events
    DashboardAgent->>DashboardAgent: Build Text Summary
    DashboardAgent-->>User: Summary + show_dashboard_chart Events (x3)
```

### 5.5 Cache Hit vs Cache Miss Flow

```mermaid
flowchart TD
    Start([User Query]) --> CheckCache{Tool Response<br/>in Cache?}
    
    CheckCache -->|Cache Hit| LoadCache[Load from Memory]
    CheckCache -->|Cache Miss| BuildRequest[Build HTTP Request]
    
    LoadCache --> VerifyFresh{Refresh<br/>Requested?}
    VerifyFresh -->|No| UseCache[Use Cached Data]
    VerifyFresh -->|Yes| BuildRequest
    
    BuildRequest --> ExecuteAPI[Execute API Call]
    ExecuteAPI --> CheckSuccess{Success?}
    
    CheckSuccess -->|Yes| SaveCache[Save to Cache]
    CheckSuccess -->|No| RetryLogic{Retries<br/>Available?}
    
    RetryLogic -->|Yes| Backoff[Exponential Backoff]
    Backoff --> ExecuteAPI
    RetryLogic -->|No| ReturnError[Return Error]
    
    SaveCache --> ReturnData[Return Fresh Data]
    UseCache --> ReturnData
    ReturnData --> GenerateResponse[Generate Response]
    ReturnError --> GenerateResponse
    GenerateResponse --> End([Return to User])
    
    style CheckCache fill:#fff4e1
    style LoadCache fill:#e1ffe1
    style SaveCache fill:#e1ffe1
    style ExecuteAPI fill:#ffe1e1
```

---

## 6. Database & Storage Design

### 6.1 Current Storage Architecture (In-Memory)

```mermaid
erDiagram
    USER_MEMORIES ||--o{ SESSION_MEMORY : contains
    USER_SESSIONS ||--o{ SESSION_DATA : contains
    SESSION_MEMORY ||--o{ CHAT_HISTORY : has
    SESSION_MEMORY ||--o{ TOOL_RESPONSES : has
    SESSION_DATA ||--o{ TOOL_CACHE : has
    
    USER_MEMORIES {
        string userId PK
        object sessionMemory
    }
    
    SESSION_MEMORY {
        object chatHistory
        object toolResponses
        string lastTool
        boolean returnMessages
        string memoryKey
    }
    
    CHAT_HISTORY {
        string messageId PK
        string role
        string content
        timestamp createdAt
    }
    
    TOOL_RESPONSES {
        string toolName PK
        object input
        object output
        timestamp timestamp
    }
    
    USER_SESSIONS {
        string sessionId PK
        object sessionData
    }
    
    SESSION_DATA {
        object toolResponses
        object lastTool
    }
    
    TOOL_CACHE {
        string requestSignature PK
        object response
        timestamp cachedAt
    }
```

### 6.2 Recommended Production Storage (Redis)

```mermaid
graph TD
    subgraph "Redis Data Model"
        subgraph "Session Keys"
            K1[session:userId:chat_history<br/>Type: List<br/>TTL: 3600s]
            K2[session:userId:tools:signature<br/>Type: Hash<br/>TTL: 3600s]
            K3[session:userId:last_tool<br/>Type: String<br/>TTL: 3600s]
        end
        
        subgraph "Data Structure"
            D1[Chat Message<br/>{role, content, timestamp}]
            D2[Tool Response<br/>{input, output, status, timestamp}]
            D3[Tool Metadata<br/>{toolName, signature, timestamp}]
        end
    end
    
    K1 --> D1
    K2 --> D2
    K3 --> D3
    
    style K1 fill:#e1f5ff
    style K2 fill:#ffe1f5
    style K3 fill:#fff4e1
```

**Redis Schema**:
```redis
# Chat History (List)
LPUSH session:{userId}:chat_history '{"role":"user","content":"Track 123456","timestamp":1700000000}'
EXPIRE session:{userId}:chat_history 3600

# Tool Response Cache (Hash)
HSET session:{userId}:tools {requestSignature} '{"input":{...},"output":{...},"timestamp":1700000000}'
EXPIRE session:{userId}:tools 3600

# Last Tool (String)
SET session:{userId}:last_tool "tracking_tool"
EXPIRE session:{userId}:last_tool 3600
```

### 6.3 Data Retention Policy

| Data Type | Retention | Storage | Justification |
|-----------|-----------|---------|---------------|
| Conversation History | 1 hour | Redis | Short-term context |
| Tool Response Cache | 1 hour | Redis | Avoid redundant API calls |
| Session Metadata | 1 hour | Redis | Active session tracking |
| Audit Logs | 90 days | Database | Compliance |
| Analytics Data | 1 year | Data Warehouse | Business intelligence |

---

## 7. API Design

### 7.1 REST API Specification

#### Health Check Endpoint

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

#### Chat Endpoint

```http
POST /api/chat
Content-Type: application/json
```

**Request Schema**:
```json
{
  "userId": "string (required, non-empty)",
  "message": "string (required, non-empty)",
  "bearerToken": "string (required, non-empty)"
}
```

**Response Schema**:
```json
{
  "text": "string (natural language response)",
  "events": [
    {
      "type": "string (event type)",
      "data": {
        "key": "value"
      }
    }
  ],
  "rawData": {
    "apiResponse": "object (optional)"
  }
}
```

**Status Codes**:
- `200 OK` - Success
- `400 Bad Request` - Validation error
- `500 Internal Server Error` - Server error

**Error Response**:
```json
{
  "error": "Error message",
  "message": "Detailed error description"
}
```

### 7.2 Event Types Reference

| Event Type | Trigger | Data Fields |
|------------|---------|-------------|
| `show_map` | Initial tracking, location query | origin, destination, coordinates |
| `show_shipper_card` | Shipper details query | shipperName, shipperAddress |
| `show_consignee_card` | Consignee details query | consigneeName, consigneeAddress |
| `show_shipment_summary_card` | Summary request | trackingNo, status, dates |
| `show_milestone_timeline` | Timeline/progress query | milestones array |
| `show_line_item_card` | Items/contents query | lineItems array |
| `show_reference_card` | Reference number query | referenceNo, instructions |
| `show_delivery_card` | Delivery confirmation | deliveredDate, signedBy |
| `show_document_card` | Documents request | documents array |
| `show_eta_card` | ETA query | requestedDeliveryDate |
| `show_performance_card` | Performance query | serviceLevel, reliability |
| `show_pickup_summary` | Pickup confirmation | pickup_id, status |
| `show_dashboard_chart` | Analytics request | metric, value |

### 7.3 External API Integration

```mermaid
graph LR
    subgraph "LangChain Agent"
        A[Dynamic Tool Executor]
    end
    
    subgraph "External APIs"
        B1[Tracking API<br/>GET /api/GetShipmentTrackDetails/{type}/{number}]
        B2[Location API<br/>GET /api/GetShipmentLocationDetails/{type}/{number}]
        B3[Pickup API<br/>POST /api/SchedulePickup<br/>DELETE /api/CancelPickup]
        B4[Dashboard API<br/>GET /api/GetDashboardMetrics]
    end
    
    A -->|Bearer Token| B1
    A -->|Bearer Token| B2
    A -->|Bearer Token| B3
    A -->|Bearer Token| B4
    
    style A fill:#e1f5ff
    style B1 fill:#ffe1e1
    style B2 fill:#ffe1e1
    style B3 fill:#ffe1e1
    style B4 fill:#ffe1e1
```

---

## 8. Security Architecture

### 8.1 Security Layers

```mermaid
graph TD
    subgraph "Security Layers"
        L1[Transport Security<br/>HTTPS/TLS]
        L2[Authentication<br/>Bearer Token]
        L3[Input Validation<br/>Zod Schema]
        L4[CORS Policy<br/>Origin Whitelist]
        L5[Rate Limiting<br/>Request Throttling]
        L6[Audit Logging<br/>Activity Tracking]
    end
    
    Request[Incoming Request] --> L1
    L1 --> L2
    L2 --> L3
    L3 --> L4
    L4 --> L5
    L5 --> L6
    L6 --> Application[Application Logic]
    
    style L1 fill:#ffebee
    style L2 fill:#fff3e0
    style L3 fill:#e8f5e9
    style L4 fill:#e1f5fe
    style L5 fill:#f3e5f5
    style L6 fill:#fce4ec
```

### 8.2 Authentication Flow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant AuthService
    participant Agent
    participant ExternalAPI
    
    Client->>API: POST /api/chat<br/>Bearer: {token}
    API->>API: Validate Token Format
    
    alt Invalid Token Format
        API-->>Client: 400 Bad Request
    end
    
    API->>AuthService: Verify Token (Future)
    AuthService-->>API: Token Valid
    
    API->>Agent: Process Request
    Agent->>ExternalAPI: API Call with Bearer Token
    ExternalAPI->>ExternalAPI: Validate Token
    
    alt Invalid Token
        ExternalAPI-->>Agent: 401 Unauthorized
        Agent-->>Client: "Please authenticate again"
    else Valid Token
        ExternalAPI-->>Agent: 200 OK + Data
        Agent-->>Client: Success Response
    end
```

### 8.3 Security Checklist

| Security Measure | Status | Priority | Notes |
|------------------|--------|----------|-------|
| HTTPS/TLS | ⚠️ Recommended | High | Use reverse proxy (nginx) |
| Authentication | ❌ Not Implemented | High | Add JWT validation |
| Authorization | ❌ Not Implemented | High | Role-based access control |
| Rate Limiting | ❌ Not Implemented | High | Prevent abuse |
| Input Validation | ✅ Implemented | High | Zod schema validation |
| CORS | ✅ Implemented | Medium | Configure allowed origins |
| Audit Logging | ❌ Not Implemented | Medium | Track user actions |
| API Key Rotation | ❌ Not Implemented | Medium | Rotate Anthropic API key |
| Input Sanitization | ⚠️ Partial | Medium | Add XSS protection |
| SQL Injection | ✅ N/A | N/A | No database queries |

### 8.4 Recommended Security Enhancements

```javascript
// 1. Add Rate Limiting
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP'
});

app.use('/api', limiter);

// 2. Add JWT Authentication
import jwt from 'jsonwebtoken';

function authenticateToken(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Forbidden' });
    req.user = user;
    next();
  });
}

app.use('/api', authenticateToken);

// 3. Add Input Sanitization
import { sanitize } from 'express-validator';

app.post('/api/chat', [
  sanitize('message').trim().escape(),
  // ... rest of handler
]);

// 4. Add Helmet for Security Headers
import helmet from 'helmet';
app.use(helmet());
```

---

## 9. Scalability & Performance

### 9.1 Performance Characteristics

```mermaid
graph LR
    subgraph "Latency Breakdown (Typical Request)"
        A[Express Overhead<br/>5-10ms]
        B[Central Agent LLM<br/>200-500ms]
        C[Specialized Agent LLM<br/>200-500ms]
        D[Tool API Call<br/>100-1000ms]
        E[Response Formatting<br/>5-10ms]
    end
    
    A --> B
    B --> C
    C --> D
    D --> E
    
    Total[Total: 500-2000ms]
    E --> Total
    
    style A fill:#e1f5ff
    style B fill:#f5e1ff
    style C fill:#f5e1ff
    style D fill:#ffe1e1
    style E fill:#e1ffe1
```

**Performance Metrics**:
- **Average Response Time**: 500-2000ms
- **LLM Latency**: 200-500ms per call (2 calls per request)
- **API Latency**: 100-1000ms (depends on external API)
- **Cache Hit Rate**: 60-80% (for follow-up questions)
- **Throughput**: ~1000 concurrent requests (Node.js event loop limit)

### 9.2 Horizontal Scaling Architecture

```mermaid
graph TD
    subgraph "Load Balancer"
        LB[Nginx / AWS ALB]
    end
    
    subgraph "Application Tier"
        App1[Agent Instance 1]
        App2[Agent Instance 2]
        App3[Agent Instance 3]
        AppN[Agent Instance N]
    end
    
    subgraph "Cache Tier"
        Redis[Redis Cluster<br/>Session Storage]
    end
    
    subgraph "External Services"
        Claude[Anthropic Claude API]
        Logistics[Logistics APIs]
    end
    
    Client[Clients] --> LB
    LB --> App1
    LB --> App2
    LB --> App3
    LB --> AppN
    
    App1 --> Redis
    App2 --> Redis
    App3 --> Redis
    AppN --> Redis
    
    App1 -.-> Claude
    App2 -.-> Claude
    App3 -.-> Claude
    AppN -.-> Claude
    
    App1 -.-> Logistics
    App2 -.-> Logistics
    App3 -.-> Logistics
    AppN -.-> Logistics
    
    style LB fill:#ff6b6b
    style Redis fill:#4ecdc4
    style Claude fill:#f7b731
    style Logistics fill:#45b7d1
```

### 9.3 Caching Strategy

```mermaid
graph TD
    subgraph "Multi-Level Caching"
        L1[L1: Session Memory<br/>In-Memory Maps<br/>Lifetime: Request Duration]
        L2[L2: Redis Cache<br/>Distributed Cache<br/>TTL: 1 hour]
        L3[L3: CDN Cache<br/>Static Assets<br/>TTL: 24 hours]
    end
    
    Request[Request] --> L1
    L1 -->|Cache Miss| L2
    L2 -->|Cache Miss| L3
    L3 -->|Cache Miss| API[External API]
    
    API --> L3
    L3 --> L2
    L2 --> L1
    L1 --> Response[Response]
    
    style L1 fill:#e1ffe1
    style L2 fill:#fff4e1
    style L3 fill:#e1f5ff
```

**Cache Invalidation Rules**:
1. User provides new shipment number → Invalidate tracking cache
2. User explicitly requests "refresh" → Force API call
3. Session timeout (1 hour) → Clear all session data
4. Tool response older than 1 hour → Fetch fresh data

### 9.4 Optimization Opportunities

| Optimization | Current | Target | Implementation |
|--------------|---------|--------|----------------|
| LLM Response Caching | ❌ | ✅ | Cache LLM responses by prompt hash |
| Parallel Tool Calls | ❌ | ✅ | Execute tracking + location in parallel |
| Streaming Responses | ❌ | ✅ | Use SSE for real-time updates |
| Connection Pooling | ❌ | ✅ | Reuse HTTP connections |
| Compression | ❌ | ✅ | Gzip response compression |
| CDN for Static Assets | ❌ | ✅ | CloudFront / Cloudflare |

### 9.5 Resource Usage

```mermaid
graph TD
    subgraph "Resource Consumption"
        CPU[CPU Usage<br/>Low (I/O Bound)<br/>10-20% avg]
        Memory[Memory Usage<br/>~50MB base<br/>+1MB per session]
        Network[Network I/O<br/>Inbound: ~1KB/req<br/>Outbound: ~5-50KB/req]
        Disk[Disk I/O<br/>Minimal<br/>Logs only]
    end
    
    style CPU fill:#e1f5ff
    style Memory fill:#ffe1f5
    style Network fill:#fff4e1
    style Disk fill:#e1ffe1
```

---

## 10. Deployment Architecture

### 10.1 Docker Deployment

```dockerfile
# Dockerfile
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install production dependencies
RUN npm ci --only=production

# Copy application code
COPY . .

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application
CMD ["node", "app.js"]
```

**Docker Compose**:
```yaml
version: '3.8'

services:
  agent:
    build: .
    ports:
      - "3000:3000"
    environment:
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
      - PORT=3000
      - NODE_ENV=production
    restart: unless-stopped
    deploy:
      replicas: 3
      resources:
        limits:
          cpus: '1'
          memory: 512M
        reservations:
          cpus: '0.5'
          memory: 256M
  
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data
    restart: unless-stopped

volumes:
  redis-data:
```

### 10.2 Kubernetes Deployment

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: langchain-agent
spec:
  replicas: 3
  selector:
    matchLabels:
      app: langchain-agent
  template:
    metadata:
      labels:
        app: langchain-agent
    spec:
      containers:
      - name: agent
        image: langchain-agent:latest
        ports:
        - containerPort: 3000
        env:
        - name: ANTHROPIC_API_KEY
          valueFrom:
            secretKeyRef:
              name: api-secrets
              key: anthropic-key
        - name: PORT
          value: "3000"
        resources:
          requests:
            memory: "256Mi"
            cpu: "500m"
          limits:
            memory: "512Mi"
            cpu: "1000m"
        livenessProbe:
          httpGet:
            path: /
            port: 3000
          initialDelaySeconds: 10
          periodSeconds: 30
        readinessProbe:
          httpGet:
            path: /
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 10
---
apiVersion: v1
kind: Service
metadata:
  name: langchain-agent-service
spec:
  selector:
    app: langchain-agent
  ports:
  - protocol: TCP
    port: 80
    targetPort: 3000
  type: LoadBalancer
```

### 10.3 AWS Deployment Architecture

```mermaid
graph TD
    subgraph "AWS Cloud"
        subgraph "VPC"
            subgraph "Public Subnet"
                ALB[Application Load Balancer]
            end
            
            subgraph "Private Subnet - AZ1"
                ECS1[ECS Task 1<br/>Agent Container]
                Redis1[ElastiCache Redis<br/>Primary]
            end
            
            subgraph "Private Subnet - AZ2"
                ECS2[ECS Task 2<br/>Agent Container]
                Redis2[ElastiCache Redis<br/>Replica]
            end
            
            subgraph "Private Subnet - AZ3"
                ECS3[ECS Task 3<br/>Agent Container]
            end
        end
        
        CloudWatch[CloudWatch<br/>Logs & Metrics]
        SecretsManager[Secrets Manager<br/>API Keys]
        S3[S3<br/>Static Assets]
    end
    
    Internet[Internet] --> ALB
    ALB --> ECS1
    ALB --> ECS2
    ALB --> ECS3
    
    ECS1 --> Redis1
    ECS2 --> Redis1
    ECS3 --> Redis1
    Redis1 -.->|Replication| Redis2
    
    ECS1 --> CloudWatch
    ECS2 --> CloudWatch
    ECS3 --> CloudWatch
    
    ECS1 --> SecretsManager
    ECS2 --> SecretsManager
    ECS3 --> SecretsManager
    
    ECS1 -.-> S3
    ECS2 -.-> S3
    ECS3 -.-> S3
    
    style ALB fill:#ff6b6b
    style ECS1 fill:#4ecdc4
    style ECS2 fill:#4ecdc4
    style ECS3 fill:#4ecdc4
    style Redis1 fill:#f7b731
    style Redis2 fill:#f7b731
```

### 10.4 Environment Configuration

```bash
# Production Environment Variables
NODE_ENV=production
PORT=3000

# API Keys (stored in Secrets Manager)
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx
OPENAI_API_KEY=sk-xxxxxxxxxxxxx

# Redis Configuration
REDIS_HOST=redis-cluster.xxxxx.cache.amazonaws.com
REDIS_PORT=6379
REDIS_PASSWORD=xxxxxxxxxxxxx
REDIS_TLS=true

# Logging
LOG_LEVEL=info
LOG_FORMAT=json

# Performance
MAX_CONCURRENT_REQUESTS=1000
REQUEST_TIMEOUT_MS=30000
LLM_TIMEOUT_MS=30000
API_TIMEOUT_MS=8000

# Security
CORS_ORIGINS=https://app.example.com,https://dashboard.example.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Monitoring
ENABLE_METRICS=true
METRICS_PORT=9090
```

---

## 11. Monitoring & Observability

### 11.1 Observability Stack

```mermaid
graph TD
    subgraph "Application"
        App[LangChain Agent]
    end
    
    subgraph "Metrics Collection"
        Prometheus[Prometheus<br/>Metrics Scraping]
        CloudWatch[CloudWatch<br/>AWS Metrics]
    end
    
    subgraph "Logging"
        Winston[Winston Logger]
        CloudWatchLogs[CloudWatch Logs]
        Elasticsearch[Elasticsearch]
    end
    
    subgraph "Tracing"
        OpenTelemetry[OpenTelemetry]
        Jaeger[Jaeger<br/>Distributed Tracing]
    end
    
    subgraph "Visualization"
        Grafana[Grafana<br/>Dashboards]
        Kibana[Kibana<br/>Log Analysis]
    end
    
    subgraph "Alerting"
        AlertManager[Alert Manager]
        PagerDuty[PagerDuty]
        Slack[Slack]
    end
    
    App --> Winston
    App --> Prometheus
    App --> OpenTelemetry
    
    Winston --> CloudWatchLogs
    CloudWatchLogs --> Elasticsearch
    Elasticsearch --> Kibana
    
    Prometheus --> Grafana
    CloudWatch --> Grafana
    
    OpenTelemetry --> Jaeger
    
    Grafana --> AlertManager
    AlertManager --> PagerDuty
    AlertManager --> Slack
    
    style App fill:#4ecdc4
    style Prometheus fill:#ff6b6b
    style Grafana fill:#f7b731
    style Elasticsearch fill:#45b7d1
```

### 11.2 Key Metrics

```mermaid
graph TD
    subgraph "Business Metrics"
        M1[Total Requests]
        M2[Success Rate]
        M3[Agent Distribution<br/>tracking/pickup/dashboard]
        M4[Cache Hit Rate]
    end
    
    subgraph "Performance Metrics"
        M5[Response Time<br/>p50, p95, p99]
        M6[LLM Latency]
        M7[API Latency]
        M8[Throughput<br/>req/sec]
    end
    
    subgraph "System Metrics"
        M9[CPU Usage]
        M10[Memory Usage]
        M11[Network I/O]
        M12[Error Rate]
    end
    
    subgraph "External Metrics"
        M13[Anthropic API Latency]
        M14[Logistics API Latency]
        M15[Redis Latency]
        M16[API Error Rate]
    end
    
    style M1 fill:#e1f5ff
    style M5 fill:#ffe1f5
    style M9 fill:#fff4e1
    style M13 fill:#e1ffe1
```

**Metric Definitions**:

| Metric | Type | Description | Alert Threshold |
|--------|------|-------------|-----------------|
| `http_requests_total` | Counter | Total HTTP requests | N/A |
| `http_request_duration_seconds` | Histogram | Request duration | p95 > 3s |
| `http_request_errors_total` | Counter | Failed requests | > 5% |
| `llm_call_duration_seconds` | Histogram | LLM API latency | p95 > 2s |
| `cache_hit_rate` | Gauge | Cache effectiveness | < 50% |
| `active_sessions` | Gauge | Concurrent sessions | > 1000 |
| `memory_usage_bytes` | Gauge | Memory consumption | > 80% |
| `cpu_usage_percent` | Gauge | CPU utilization | > 80% |

### 11.3 Logging Strategy

```javascript
// Structured Logging with Winston
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'langchain-agent' },
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

// Usage
logger.info('Request received', {
  userId,
  message: message.substring(0, 50),
  timestamp: new Date().toISOString()
});

logger.error('Tool execution failed', {
  toolName,
  error: error.message,
  stack: error.stack,
  userId,
  timestamp: new Date().toISOString()
});
```

### 11.4 Grafana Dashboard

```mermaid
graph TD
    subgraph "Grafana Dashboard"
        subgraph "Row 1: Overview"
            P1[Total Requests<br/>Counter]
            P2[Success Rate<br/>Gauge]
            P3[Avg Response Time<br/>Graph]
            P4[Error Rate<br/>Graph]
        end
        
        subgraph "Row 2: Agent Performance"
            P5[Agent Distribution<br/>Pie Chart]
            P6[LLM Latency<br/>Heatmap]
            P7[Cache Hit Rate<br/>Gauge]
            P8[Tool Execution Time<br/>Graph]
        end
        
        subgraph "Row 3: System Health"
            P9[CPU Usage<br/>Graph]
            P10[Memory Usage<br/>Graph]
            P11[Network I/O<br/>Graph]
            P12[Active Sessions<br/>Counter]
        end
        
        subgraph "Row 4: External Dependencies"
            P13[Anthropic API Status<br/>Status Panel]
            P14[Logistics API Latency<br/>Graph]
            P15[Redis Latency<br/>Graph]
            P16[API Error Breakdown<br/>Table]
        end
    end
    
    style P1 fill:#e1f5ff
    style P5 fill:#ffe1f5
    style P9 fill:#fff4e1
    style P13 fill:#e1ffe1
```

### 11.5 Alert Rules

```yaml
# Prometheus Alert Rules
groups:
  - name: langchain_agent_alerts
    interval: 30s
    rules:
      - alert: HighErrorRate
        expr: rate(http_request_errors_total[5m]) > 0.05
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "High error rate detected"
          description: "Error rate is {{ $value }}% over the last 5 minutes"
      
      - alert: HighResponseTime
        expr: histogram_quantile(0.95, http_request_duration_seconds) > 3
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High response time detected"
          description: "P95 response time is {{ $value }}s"
      
      - alert: LowCacheHitRate
        expr: cache_hit_rate < 0.5
        for: 10m
        labels:
          severity: warning
        annotations:
          summary: "Low cache hit rate"
          description: "Cache hit rate is {{ $value }}%"
      
      - alert: HighMemoryUsage
        expr: memory_usage_percent > 0.8
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High memory usage"
          description: "Memory usage is {{ $value }}%"
      
      - alert: AnthropicAPIDown
        expr: up{job="anthropic_api"} == 0
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: "Anthropic API is down"
          description: "Cannot reach Anthropic Claude API"
```

---

## 12. Disaster Recovery & Business Continuity

### 12.1 Failure Scenarios & Mitigation

```mermaid
graph TD
    subgraph "Failure Scenarios"
        F1[LLM API Failure]
        F2[Logistics API Failure]
        F3[Redis Failure]
        F4[Application Crash]
        F5[Network Partition]
        F6[Data Center Outage]
    end
    
    subgraph "Mitigation Strategies"
        M1[Retry with Backoff]
        M2[Graceful Degradation]
        M3[Fallback to In-Memory]
        M4[Auto-Restart]
        M5[Circuit Breaker]
        M6[Multi-AZ Deployment]
    end
    
    F1 --> M1
    F1 --> M2
    F2 --> M1
    F2 --> M2
    F3 --> M3
    F4 --> M4
    F5 --> M5
    F6 --> M6
    
    style F1 fill:#ffebee
    style M1 fill:#e8f5e9
```

### 12.2 Recovery Time Objectives (RTO) & Recovery Point Objectives (RPO)

| Component | RTO | RPO | Recovery Strategy |
|-----------|-----|-----|-------------------|
| Application Server | < 5 minutes | 0 (stateless) | Auto-scaling, health checks |
| Redis Cache | < 10 minutes | 1 hour | Redis persistence, replica promotion |
| Session Data | < 1 minute | 1 hour | In-memory fallback |
| Conversation History | < 10 minutes | 1 hour | Redis backup restore |
| Configuration | < 5 minutes | 0 | Infrastructure as Code (IaC) |

### 12.3 Backup Strategy

```mermaid
graph TD
    subgraph "Backup Components"
        B1[Redis Snapshots<br/>Every 1 hour]
        B2[Application Logs<br/>Real-time streaming]
        B3[Configuration Files<br/>Version controlled]
        B4[Metrics Data<br/>30-day retention]
    end
    
    subgraph "Backup Storage"
        S1[S3 Bucket<br/>Cross-region replication]
        S2[CloudWatch Logs<br/>Encrypted at rest]
        S3[Git Repository<br/>GitHub]
        S4[Prometheus TSDB<br/>Local + remote]
    end
    
    B1 --> S1
    B2 --> S2
    B3 --> S3
    B4 --> S4
    
    style B1 fill:#e1f5ff
    style S1 fill:#e1ffe1
```

### 12.4 High Availability Architecture

```mermaid
graph TD
    subgraph "Region 1 (Primary)"
        subgraph "AZ 1a"
            App1a[Agent Instance]
            Redis1a[Redis Primary]
        end
        
        subgraph "AZ 1b"
            App1b[Agent Instance]
            Redis1b[Redis Replica]
        end
        
        subgraph "AZ 1c"
            App1c[Agent Instance]
            Redis1c[Redis Replica]
        end
        
        LB1[Load Balancer]
    end
    
    subgraph "Region 2 (DR)"
        subgraph "AZ 2a"
            App2a[Agent Instance]
            Redis2a[Redis Primary]
        end
        
        subgraph "AZ 2b"
            App2b[Agent Instance]
            Redis2b[Redis Replica]
        end
        
        LB2[Load Balancer]
    end
    
    DNS[Route 53<br/>DNS Failover]
    
    DNS --> LB1
    DNS -.->|Failover| LB2
    
    LB1 --> App1a
    LB1 --> App1b
    LB1 --> App1c
    
    LB2 --> App2a
    LB2 --> App2b
    
    App1a --> Redis1a
    App1b --> Redis1a
    App1c --> Redis1a
    
    Redis1a -.->|Replication| Redis1b
    Redis1a -.->|Replication| Redis1c
    Redis1a -.->|Cross-Region| Redis2a
    
    App2a --> Redis2a
    App2b --> Redis2a
    Redis2a -.->|Replication| Redis2b
    
    style DNS fill:#ff6b6b
    style LB1 fill:#4ecdc4
    style LB2 fill:#4ecdc4
    style Redis1a fill:#f7b731
    style Redis2a fill:#f7b731
```

### 12.5 Incident Response Plan

```mermaid
graph TD
    Incident[Incident Detected] --> Alert[Alert Triggered]
    Alert --> Assess[Assess Severity]
    
    Assess --> Critical{Critical?}
    Critical -->|Yes| Escalate[Escalate to On-Call Engineer]
    Critical -->|No| Investigate[Investigate Root Cause]
    
    Escalate --> Mitigate[Implement Mitigation]
    Mitigate --> Communicate[Communicate to Stakeholders]
    Communicate --> Monitor[Monitor Recovery]
    
    Investigate --> Fix[Apply Fix]
    Fix --> Test[Test Fix]
    Test --> Deploy[Deploy Fix]
    Deploy --> Monitor
    
    Monitor --> Verify{Resolved?}
    Verify -->|No| Escalate
    Verify -->|Yes| PostMortem[Conduct Post-Mortem]
    PostMortem --> Document[Document Learnings]
    Document --> End[Close Incident]
    
    style Incident fill:#ffebee
    style Escalate fill:#ff6b6b
    style Mitigate fill:#fff3e0
    style PostMortem fill:#e1f5ff
    style End fill:#e8f5e9
```

**Incident Severity Levels**:

| Severity | Definition | Response Time | Example |
|----------|------------|---------------|---------|
| **P0 - Critical** | Complete service outage | < 15 minutes | All requests failing |
| **P1 - High** | Major functionality broken | < 1 hour | LLM API down, fallback working |
| **P2 - Medium** | Degraded performance | < 4 hours | High latency, cache issues |
| **P3 - Low** | Minor issues, no user impact | < 24 hours | Logging errors, minor bugs |

---

## Appendix A: Technology Decisions

### A.1 Why Node.js?
- **Async I/O**: Perfect for I/O-bound operations (API calls, LLM requests)
- **Ecosystem**: Rich NPM ecosystem for AI/ML libraries
- **Performance**: Event loop handles thousands of concurrent connections
- **Developer Productivity**: JavaScript everywhere (frontend + backend)

### A.2 Why Claude Sonnet 4.5?
- **Context Window**: Large context window for conversation history
- **Reasoning**: Strong reasoning capabilities for intent classification
- **JSON Mode**: Reliable structured output generation
- **Latency**: Fast response times (200-500ms)

### A.3 Why In-Memory Storage?
- **Simplicity**: No external dependencies for MVP
- **Speed**: Fastest possible access times
- **Cost**: Zero infrastructure cost
- **Trade-off**: Not suitable for production (data loss on restart)

### A.4 Why Express.js?
- **Maturity**: Battle-tested, stable framework
- **Simplicity**: Minimal boilerplate
- **Middleware**: Rich middleware ecosystem
- **Performance**: Lightweight, fast

---

## Appendix B: Future Enhancements

### B.1 Short-Term (1-3 months)
1. **Redis Integration**: Replace in-memory storage with Redis
2. **Unit Tests**: Achieve 80% code coverage
3. **API Documentation**: Generate Swagger/OpenAPI docs
4. **Rate Limiting**: Implement request throttling
5. **Structured Logging**: Add Winston with JSON format

### B.2 Medium-Term (3-6 months)
1. **Authentication System**: JWT-based auth
2. **Multi-Language Support**: i18n for responses
3. **Webhook Support**: Real-time notifications
4. **WebSocket Integration**: Live shipment updates
5. **Advanced Analytics**: ML-based insights

### B.3 Long-Term (6-12 months)
1. **Fine-Tuned Models**: Custom LLM for logistics domain
2. **Voice Interface**: Speech-to-text integration
3. **Image Recognition**: OCR for shipment labels
4. **Predictive Analytics**: ETA predictions with ML
5. **Mobile SDK**: Native iOS/Android SDKs

---

## Appendix C: Glossary

| Term | Definition |
|------|------------|
| **Agent** | Autonomous AI component specialized for a specific domain |
| **Central Router** | Main agent that classifies intent and routes requests |
| **Tool** | Executable function that interacts with external APIs |
| **Dynamic Tool Executor** | Universal HTTP client for tool execution |
| **Session Memory** | Per-user conversation history and cache |
| **Tool Response Cache** | Cached API responses to avoid redundant calls |
| **Event** | UI action triggered by agent response |
| **LLM** | Large Language Model (Claude Sonnet 4.5) |
| **Bearer Token** | Authentication token for API access |
| **Request Signature** | Unique identifier for caching tool responses |

---

## Document Control

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2025-11-18 | System Architecture Team | Initial release |

**Approval**:
- [ ] Technical Lead
- [ ] Product Manager
- [ ] Security Team
- [ ] DevOps Team

**Next Review Date**: 2025-12-18

---

**End of Document**

