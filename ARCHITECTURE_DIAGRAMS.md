# Architecture Diagrams Reference
## LangChain Logistics Agent System

**Version**: 1.0  
**Date**: November 18, 2025  
**Purpose**: Visual reference for system architecture

---

## Quick Navigation

1. [System Overview](#1-system-overview)
2. [Component Architecture](#2-component-architecture)
3. [Data Flow Diagrams](#3-data-flow-diagrams)
4. [Deployment Diagrams](#4-deployment-diagrams)
5. [Infrastructure Diagrams](#5-infrastructure-diagrams)

---

## 1. System Overview

### 1.1 Complete System Architecture

```mermaid
graph TB
    subgraph "External Users"
        User[👤 User/Client]
    end
    
    subgraph "API Gateway"
        Express[Express.js Server<br/>🌐 Port 3000]
    end
    
    subgraph "Agent Orchestration Layer"
        Central[🎯 Central Router<br/>Intent Classification]
        
        subgraph "Specialized Agents"
            Tracking[📦 Tracking Agent<br/>Shipment Status]
            Pickup[🚚 Pickup Agent<br/>Scheduling]
            Dashboard[📊 Dashboard Agent<br/>Analytics]
        end
    end
    
    subgraph "Tool Execution Layer"
        TrackTool[Tracking Tool]
        LocationTool[Location Tool]
        PickupTool[Pickup Tool]
        DashTool[Dashboard Tool]
        Executor[⚙️ Dynamic Executor<br/>HTTP Client]
    end
    
    subgraph "Memory & Cache Layer"
        Memory[💾 Session Memory<br/>Conversation History<br/>Tool Cache]
    end
    
    subgraph "External Services"
        Claude[🤖 Anthropic Claude<br/>LLM API]
        LogisticsAPI[🌍 Logistics APIs<br/>Tracking, Pickup, Analytics]
    end
    
    User -->|HTTP POST| Express
    Express --> Central
    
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
    
    Central -.->|LLM Call| Claude
    Tracking -.->|LLM Call| Claude
    Pickup -.->|LLM Call| Claude
    Dashboard -.->|LLM Call| Claude
    
    Executor -->|API Call| LogisticsAPI
    
    classDef userStyle fill:#e1f5ff,stroke:#0288d1,stroke-width:2px
    classDef apiStyle fill:#fff4e1,stroke:#f57c00,stroke-width:2px
    classDef agentStyle fill:#ffe1f5,stroke:#c2185b,stroke-width:2px
    classDef toolStyle fill:#e1ffe1,stroke:#388e3c,stroke-width:2px
    classDef externalStyle fill:#f5e1ff,stroke:#7b1fa2,stroke-width:2px
    
    class User userStyle
    class Express apiStyle
    class Central,Tracking,Pickup,Dashboard agentStyle
    class TrackTool,LocationTool,PickupTool,DashTool,Executor,Memory toolStyle
    class Claude,LogisticsAPI externalStyle
```

### 1.2 Request Processing Pipeline

```mermaid
graph LR
    A[📥 Request] --> B[🔍 Validate]
    B --> C[🧠 Classify Intent]
    C --> D[🎯 Route to Agent]
    D --> E[🔧 Execute Tool]
    E --> F[💾 Cache Result]
    F --> G[🤖 Generate Response]
    G --> H[📤 Return JSON]
    
    style A fill:#e1f5ff
    style C fill:#ffe1f5
    style E fill:#fff4e1
    style F fill:#e1ffe1
    style G fill:#f5e1ff
    style H fill:#e1f5ff
```

---

## 2. Component Architecture

### 2.1 Layered Architecture

```mermaid
graph TD
    subgraph "Layer 1: Presentation"
        L1A[REST API]
        L1B[Input Validation]
        L1C[Response Formatting]
    end
    
    subgraph "Layer 2: Business Logic"
        L2A[Central Router]
        L2B[Intent Classification]
        L2C[Specialized Agents]
        L2D[Response Generation]
    end
    
    subgraph "Layer 3: Service"
        L3A[Tool Orchestration]
        L3B[HTTP Client]
        L3C[Retry Logic]
        L3D[Error Handling]
    end
    
    subgraph "Layer 4: Data"
        L4A[Session Memory]
        L4B[Conversation History]
        L4C[Tool Cache]
    end
    
    subgraph "Layer 5: Integration"
        L5A[Claude API]
        L5B[Logistics APIs]
    end
    
    L1A --> L1B
    L1B --> L2A
    L2A --> L2B
    L2B --> L2C
    L2C --> L2D
    L2D --> L3A
    L3A --> L3B
    L3B --> L3C
    L3C --> L3D
    L3D --> L4A
    L4A --> L4B
    L4A --> L4C
    L2A -.-> L5A
    L2C -.-> L5A
    L3B -.-> L5B
    
    classDef layer1 fill:#e3f2fd,stroke:#1976d2
    classDef layer2 fill:#f3e5f5,stroke:#7b1fa2
    classDef layer3 fill:#fff3e0,stroke:#f57c00
    classDef layer4 fill:#e8f5e9,stroke:#388e3c
    classDef layer5 fill:#fce4ec,stroke:#c2185b
    
    class L1A,L1B,L1C layer1
    class L2A,L2B,L2C,L2D layer2
    class L3A,L3B,L3C,L3D layer3
    class L4A,L4B,L4C layer4
    class L5A,L5B layer5
```

### 2.2 Agent Hierarchy

```mermaid
graph TD
    Root[🎯 Central Router Agent]
    
    Root --> T[📦 Tracking Agent]
    Root --> P[🚚 Pickup Agent]
    Root --> D[📊 Dashboard Agent]
    
    T --> T1[Extract Shipment #]
    T --> T2[Check Cache]
    T --> T3[Call Tracking API]
    T --> T4[Call Location API]
    T --> T5[Generate Events]
    
    P --> P1[Detect Action]
    P --> P2[Extract Parameters]
    P --> P3[Validate Input]
    P --> P4[Call Pickup API]
    P --> P5[Generate Confirmation]
    
    D --> D1[Detect Metrics]
    D --> D2[Call Dashboard API]
    D --> D3[Transform Data]
    D --> D4[Select Top Metrics]
    D --> D5[Generate Charts]
    
    classDef central fill:#ff6b6b,stroke:#c92a2a,color:#fff
    classDef agent fill:#4ecdc4,stroke:#339999,color:#000
    classDef task fill:#f7b731,stroke:#d99000,color:#000
    
    class Root central
    class T,P,D agent
    class T1,T2,T3,T4,T5,P1,P2,P3,P4,P5,D1,D2,D3,D4,D5 task
```

### 2.3 Tool Execution Architecture

```mermaid
graph TD
    subgraph "Tool Interface"
        TI[Tool Definition<br/>name, description, schema]
    end
    
    subgraph "Tool Implementation"
        TF[Tool Function<br/>func()]
        TC[Tool Config<br/>method, url, params]
    end
    
    subgraph "Dynamic Executor"
        E1[Build URL]
        E2[Merge Headers]
        E3[Execute Request]
        E4[Retry Logic]
        E5[Parse Response]
        E6[Cache Result]
    end
    
    subgraph "External API"
        API[Logistics API]
    end
    
    TI --> TF
    TF --> TC
    TC --> E1
    E1 --> E2
    E2 --> E3
    E3 --> E4
    E4 --> E5
    E5 --> E6
    E3 --> API
    API --> E5
    
    classDef interface fill:#e1f5ff,stroke:#0288d1
    classDef impl fill:#ffe1f5,stroke:#c2185b
    classDef executor fill:#fff4e1,stroke:#f57c00
    classDef external fill:#e1ffe1,stroke:#388e3c
    
    class TI interface
    class TF,TC impl
    class E1,E2,E3,E4,E5,E6 executor
    class API external
```

---

## 3. Data Flow Diagrams

### 3.1 Complete Request Flow

```mermaid
sequenceDiagram
    autonumber
    participant U as 👤 User
    participant A as 🌐 API
    participant C as 🎯 Central
    participant S as 📦 Agent
    participant T as 🔧 Tool
    participant E as ⚙️ Executor
    participant M as 💾 Memory
    participant L as 🤖 Claude
    participant X as 🌍 External API
    
    U->>A: POST /api/chat
    A->>A: Validate Input
    A->>M: Get Session
    M-->>A: Session Memory
    A->>C: Route Request
    C->>L: Classify Intent
    L-->>C: Intent
    C->>S: Delegate
    S->>M: Check Cache
    alt Cache Hit
        M-->>S: Cached Data
    else Cache Miss
        S->>T: Execute Tool
        T->>E: HTTP Request
        E->>X: API Call
        X-->>E: Response
        E->>M: Cache
        M-->>S: Fresh Data
    end
    S->>L: Generate Response
    L-->>S: Text + Events
    S-->>A: Response Object
    A-->>U: JSON Response
```

### 3.2 Tracking Flow with Location

```mermaid
sequenceDiagram
    autonumber
    participant U as User
    participant TA as Tracking Agent
    participant TT as Tracking Tool
    participant LT as Location Tool
    participant E as Executor
    participant API1 as Tracking API
    participant API2 as Location API
    participant M as Memory
    
    U->>TA: "Track 23545859"
    TA->>TA: Extract Number
    TA->>M: Check Cache
    alt Cache Miss
        TA->>TT: Call Tool
        TT->>E: Execute
        E->>API1: GET Tracking
        API1-->>E: Tracking Data
        E-->>TT: Success
        TT->>LT: Get Location
        LT->>E: Execute
        E->>API2: GET Location
        API2-->>E: Coordinates
        E-->>LT: Success
        LT-->>TT: Coordinates
        TT->>TT: Merge Data
        TT->>M: Cache
        TT-->>TA: Enriched Data
    else Cache Hit
        M-->>TA: Cached Data
    end
    TA->>TA: Generate Events
    TA-->>U: Response + Map
```

### 3.3 Cache Strategy Flow

```mermaid
graph TD
    Start([Request]) --> CheckCache{Cache<br/>Exists?}
    
    CheckCache -->|Yes| CheckFresh{Fresh<br/>Enough?}
    CheckCache -->|No| CallAPI[Call API]
    
    CheckFresh -->|Yes| UseCache[Use Cache]
    CheckFresh -->|No| CallAPI
    
    CallAPI --> Retry{Success?}
    Retry -->|No| CheckRetry{Retries<br/>Left?}
    Retry -->|Yes| SaveCache[Save to Cache]
    
    CheckRetry -->|Yes| Backoff[Exponential<br/>Backoff]
    CheckRetry -->|No| Error[Return Error]
    
    Backoff --> CallAPI
    SaveCache --> Return[Return Data]
    UseCache --> Return
    Error --> Return
    Return --> End([Response])
    
    classDef cache fill:#e1ffe1,stroke:#388e3c
    classDef api fill:#ffe1e1,stroke:#d32f2f
    classDef decision fill:#fff4e1,stroke:#f57c00
    
    class CheckCache,CheckFresh,Retry,CheckRetry decision
    class UseCache,SaveCache cache
    class CallAPI,Backoff api
```

### 3.4 State Machine: Tracking Agent

```mermaid
stateDiagram-v2
    [*] --> ReceiveQuery
    ReceiveQuery --> ExtractNumber: Parse Message
    ExtractNumber --> CheckCache: Number Found
    ExtractNumber --> PromptUser: No Number
    
    CheckCache --> UseCache: Cache Hit
    CheckCache --> CallAPI: Cache Miss
    
    CallAPI --> FetchTracking
    FetchTracking --> FetchLocation
    FetchLocation --> MergeData
    MergeData --> CacheData
    CacheData --> GenerateResponse
    
    UseCache --> GenerateResponse
    
    GenerateResponse --> InvokeLLM
    InvokeLLM --> ParseEvents
    ParseEvents --> BuildResponse
    BuildResponse --> [*]
    
    PromptUser --> [*]
```

---

## 4. Deployment Diagrams

### 4.1 Docker Deployment

```mermaid
graph TD
    subgraph "Docker Host"
        subgraph "Container 1"
            App1[Agent App<br/>Port 3000]
        end
        
        subgraph "Container 2"
            App2[Agent App<br/>Port 3001]
        end
        
        subgraph "Container 3"
            App3[Agent App<br/>Port 3002]
        end
        
        subgraph "Container 4"
            Redis[Redis Cache<br/>Port 6379]
        end
        
        LB[Load Balancer<br/>nginx]
    end
    
    Internet[Internet] --> LB
    LB --> App1
    LB --> App2
    LB --> App3
    
    App1 --> Redis
    App2 --> Redis
    App3 --> Redis
    
    classDef container fill:#4ecdc4,stroke:#339999
    classDef lb fill:#ff6b6b,stroke:#c92a2a
    classDef cache fill:#f7b731,stroke:#d99000
    
    class App1,App2,App3 container
    class LB lb
    class Redis cache
```

### 4.2 Kubernetes Deployment

```mermaid
graph TD
    subgraph "Kubernetes Cluster"
        subgraph "Ingress"
            Ingress[Ingress Controller<br/>nginx]
        end
        
        subgraph "Services"
            AppSvc[Agent Service<br/>ClusterIP]
            RedisSvc[Redis Service<br/>ClusterIP]
        end
        
        subgraph "Deployments"
            subgraph "Agent Deployment"
                Pod1[Pod 1<br/>Agent Container]
                Pod2[Pod 2<br/>Agent Container]
                Pod3[Pod 3<br/>Agent Container]
            end
            
            subgraph "Redis StatefulSet"
                RedisPod[Redis Pod<br/>Redis Container]
            end
        end
        
        subgraph "ConfigMaps & Secrets"
            Config[ConfigMap<br/>Environment]
            Secret[Secret<br/>API Keys]
        end
    end
    
    Internet[Internet] --> Ingress
    Ingress --> AppSvc
    AppSvc --> Pod1
    AppSvc --> Pod2
    AppSvc --> Pod3
    
    Pod1 --> RedisSvc
    Pod2 --> RedisSvc
    Pod3 --> RedisSvc
    RedisSvc --> RedisPod
    
    Pod1 -.-> Config
    Pod1 -.-> Secret
    Pod2 -.-> Config
    Pod2 -.-> Secret
    Pod3 -.-> Config
    Pod3 -.-> Secret
    
    classDef ingress fill:#ff6b6b,stroke:#c92a2a
    classDef service fill:#4ecdc4,stroke:#339999
    classDef pod fill:#f7b731,stroke:#d99000
    classDef config fill:#e1f5ff,stroke:#0288d1
    
    class Ingress ingress
    class AppSvc,RedisSvc service
    class Pod1,Pod2,Pod3,RedisPod pod
    class Config,Secret config
```

### 4.3 AWS Cloud Architecture

```mermaid
graph TD
    subgraph "AWS Cloud"
        subgraph "Route 53"
            DNS[DNS<br/>Failover Routing]
        end
        
        subgraph "VPC"
            subgraph "Public Subnet"
                ALB[Application<br/>Load Balancer]
                NAT[NAT Gateway]
            end
            
            subgraph "Private Subnet AZ1"
                ECS1[ECS Task 1<br/>Agent]
                Redis1[ElastiCache<br/>Primary]
            end
            
            subgraph "Private Subnet AZ2"
                ECS2[ECS Task 2<br/>Agent]
                Redis2[ElastiCache<br/>Replica]
            end
            
            subgraph "Private Subnet AZ3"
                ECS3[ECS Task 3<br/>Agent]
            end
        end
        
        subgraph "Supporting Services"
            CloudWatch[CloudWatch<br/>Logs & Metrics]
            Secrets[Secrets Manager<br/>API Keys]
            S3[S3 Bucket<br/>Backups]
        end
    end
    
    Internet[Internet] --> DNS
    DNS --> ALB
    ALB --> ECS1
    ALB --> ECS2
    ALB --> ECS3
    
    ECS1 --> Redis1
    ECS2 --> Redis1
    ECS3 --> Redis1
    Redis1 -.->|Replication| Redis2
    
    ECS1 --> NAT
    ECS2 --> NAT
    ECS3 --> NAT
    NAT --> Internet
    
    ECS1 -.-> CloudWatch
    ECS2 -.-> CloudWatch
    ECS3 -.-> CloudWatch
    
    ECS1 -.-> Secrets
    ECS2 -.-> Secrets
    ECS3 -.-> Secrets
    
    Redis1 -.-> S3
    
    classDef internet fill:#e1f5ff,stroke:#0288d1
    classDef lb fill:#ff6b6b,stroke:#c92a2a
    classDef compute fill:#4ecdc4,stroke:#339999
    classDef cache fill:#f7b731,stroke:#d99000
    classDef support fill:#e1ffe1,stroke:#388e3c
    
    class Internet,DNS internet
    class ALB lb
    class ECS1,ECS2,ECS3 compute
    class Redis1,Redis2 cache
    class CloudWatch,Secrets,S3,NAT support
```

---

## 5. Infrastructure Diagrams

### 5.1 Multi-Region High Availability

```mermaid
graph TD
    subgraph "Global"
        CF[CloudFront CDN]
        R53[Route 53<br/>Health Checks]
    end
    
    subgraph "Region: us-east-1 (Primary)"
        subgraph "AZ1a"
            App1a[Agent]
            Redis1a[Redis Primary]
        end
        
        subgraph "AZ1b"
            App1b[Agent]
            Redis1b[Redis Replica]
        end
        
        subgraph "AZ1c"
            App1c[Agent]
        end
        
        ALB1[ALB]
    end
    
    subgraph "Region: us-west-2 (DR)"
        subgraph "AZ2a"
            App2a[Agent]
            Redis2a[Redis Primary]
        end
        
        subgraph "AZ2b"
            App2b[Agent]
            Redis2b[Redis Replica]
        end
        
        ALB2[ALB]
    end
    
    Users[Users] --> CF
    CF --> R53
    R53 -->|Primary| ALB1
    R53 -.->|Failover| ALB2
    
    ALB1 --> App1a
    ALB1 --> App1b
    ALB1 --> App1c
    
    ALB2 --> App2a
    ALB2 --> App2b
    
    App1a --> Redis1a
    App1b --> Redis1a
    App1c --> Redis1a
    Redis1a -.->|Sync| Redis1b
    
    App2a --> Redis2a
    App2b --> Redis2a
    Redis2a -.->|Sync| Redis2b
    
    Redis1a -.->|Cross-Region<br/>Replication| Redis2a
    
    classDef global fill:#ff6b6b,stroke:#c92a2a,color:#fff
    classDef primary fill:#4ecdc4,stroke:#339999
    classDef dr fill:#f7b731,stroke:#d99000
    
    class CF,R53 global
    class App1a,App1b,App1c,Redis1a,Redis1b,ALB1 primary
    class App2a,App2b,Redis2a,Redis2b,ALB2 dr
```

### 5.2 Monitoring & Observability Stack

```mermaid
graph TD
    subgraph "Application Layer"
        App[LangChain Agent<br/>Instances]
    end
    
    subgraph "Metrics Collection"
        Prometheus[Prometheus<br/>Scraper]
        CW[CloudWatch<br/>Agent]
    end
    
    subgraph "Log Aggregation"
        Fluentd[Fluentd<br/>Log Collector]
        ES[Elasticsearch<br/>Log Storage]
    end
    
    subgraph "Tracing"
        OTel[OpenTelemetry<br/>Collector]
        Jaeger[Jaeger<br/>Trace Storage]
    end
    
    subgraph "Visualization"
        Grafana[Grafana<br/>Dashboards]
        Kibana[Kibana<br/>Log Analysis]
    end
    
    subgraph "Alerting"
        AM[Alert Manager]
        PD[PagerDuty]
        Slack[Slack]
    end
    
    App -->|Metrics| Prometheus
    App -->|Metrics| CW
    App -->|Logs| Fluentd
    App -->|Traces| OTel
    
    Fluentd --> ES
    ES --> Kibana
    
    OTel --> Jaeger
    
    Prometheus --> Grafana
    CW --> Grafana
    
    Grafana --> AM
    AM --> PD
    AM --> Slack
    
    classDef app fill:#4ecdc4,stroke:#339999
    classDef collect fill:#f7b731,stroke:#d99000
    classDef store fill:#ff6b6b,stroke:#c92a2a
    classDef viz fill:#45b7d1,stroke:#2980b9
    classDef alert fill:#e74c3c,stroke:#c0392b
    
    class App app
    class Prometheus,CW,Fluentd,OTel collect
    class ES,Jaeger store
    class Grafana,Kibana viz
    class AM,PD,Slack alert
```

### 5.3 Security Architecture

```mermaid
graph TD
    subgraph "Perimeter Security"
        WAF[AWS WAF<br/>Web Application Firewall]
        Shield[AWS Shield<br/>DDoS Protection]
    end
    
    subgraph "Network Security"
        VPC[VPC<br/>Isolated Network]
        SG[Security Groups<br/>Firewall Rules]
        NACL[Network ACLs]
    end
    
    subgraph "Application Security"
        ALB[ALB<br/>TLS Termination]
        App[Agent App<br/>Input Validation]
        IAM[IAM Roles<br/>Least Privilege]
    end
    
    subgraph "Data Security"
        Secrets[Secrets Manager<br/>Encrypted Keys]
        KMS[AWS KMS<br/>Encryption Keys]
        Redis[Redis<br/>Encryption at Rest]
    end
    
    subgraph "Monitoring & Audit"
        CloudTrail[CloudTrail<br/>API Audit]
        GuardDuty[GuardDuty<br/>Threat Detection]
        Inspector[Inspector<br/>Vulnerability Scan]
    end
    
    Internet[Internet] --> WAF
    WAF --> Shield
    Shield --> ALB
    ALB --> VPC
    VPC --> SG
    SG --> NACL
    NACL --> App
    
    App --> IAM
    App --> Secrets
    Secrets --> KMS
    App --> Redis
    Redis --> KMS
    
    App -.-> CloudTrail
    VPC -.-> GuardDuty
    App -.-> Inspector
    
    classDef perimeter fill:#e74c3c,stroke:#c0392b
    classDef network fill:#f39c12,stroke:#d68910
    classDef app fill:#3498db,stroke:#2980b9
    classDef data fill:#2ecc71,stroke:#27ae60
    classDef monitor fill:#9b59b6,stroke:#8e44ad
    
    class WAF,Shield perimeter
    class VPC,SG,NACL network
    class ALB,App,IAM app
    class Secrets,KMS,Redis data
    class CloudTrail,GuardDuty,Inspector monitor
```

### 5.4 CI/CD Pipeline

```mermaid
graph LR
    subgraph "Source"
        Git[GitHub<br/>Repository]
    end
    
    subgraph "Build"
        CI[GitHub Actions<br/>CI Pipeline]
        Docker[Docker Build<br/>Image Creation]
        ECR[Amazon ECR<br/>Image Registry]
    end
    
    subgraph "Test"
        Unit[Unit Tests<br/>Jest]
        Lint[Linting<br/>ESLint]
        Security[Security Scan<br/>Snyk]
    end
    
    subgraph "Deploy"
        Staging[Staging<br/>Environment]
        Prod[Production<br/>Environment]
    end
    
    subgraph "Monitor"
        Metrics[Metrics<br/>Grafana]
        Logs[Logs<br/>CloudWatch]
        Alerts[Alerts<br/>PagerDuty]
    end
    
    Git -->|Push| CI
    CI --> Unit
    CI --> Lint
    CI --> Security
    
    Unit --> Docker
    Lint --> Docker
    Security --> Docker
    
    Docker --> ECR
    ECR --> Staging
    Staging -->|Manual Approval| Prod
    
    Prod --> Metrics
    Prod --> Logs
    Prod --> Alerts
    
    classDef source fill:#3498db,stroke:#2980b9
    classDef build fill:#f39c12,stroke:#d68910
    classDef test fill:#2ecc71,stroke:#27ae60
    classDef deploy fill:#e74c3c,stroke:#c0392b
    classDef monitor fill:#9b59b6,stroke:#8e44ad
    
    class Git source
    class CI,Docker,ECR build
    class Unit,Lint,Security test
    class Staging,Prod deploy
    class Metrics,Logs,Alerts monitor
```

---

## 6. Network Diagrams

### 6.1 Network Topology

```mermaid
graph TD
    subgraph "Internet Gateway"
        IGW[Internet Gateway]
    end
    
    subgraph "VPC: 10.0.0.0/16"
        subgraph "Public Subnets"
            PubSub1[Public Subnet AZ1<br/>10.0.1.0/24]
            PubSub2[Public Subnet AZ2<br/>10.0.2.0/24]
        end
        
        subgraph "Private Subnets"
            PrivSub1[Private Subnet AZ1<br/>10.0.11.0/24]
            PrivSub2[Private Subnet AZ2<br/>10.0.12.0/24]
        end
        
        subgraph "Database Subnets"
            DBSub1[DB Subnet AZ1<br/>10.0.21.0/24]
            DBSub2[DB Subnet AZ2<br/>10.0.22.0/24]
        end
        
        ALB[Application<br/>Load Balancer]
        NAT1[NAT Gateway<br/>AZ1]
        NAT2[NAT Gateway<br/>AZ2]
    end
    
    Internet[Internet] --> IGW
    IGW --> PubSub1
    IGW --> PubSub2
    
    PubSub1 --> ALB
    PubSub2 --> ALB
    PubSub1 --> NAT1
    PubSub2 --> NAT2
    
    ALB --> PrivSub1
    ALB --> PrivSub2
    
    PrivSub1 --> NAT1
    PrivSub2 --> NAT2
    NAT1 --> IGW
    NAT2 --> IGW
    
    PrivSub1 --> DBSub1
    PrivSub2 --> DBSub2
    
    classDef public fill:#3498db,stroke:#2980b9
    classDef private fill:#2ecc71,stroke:#27ae60
    classDef db fill:#e74c3c,stroke:#c0392b
    classDef gateway fill:#f39c12,stroke:#d68910
    
    class PubSub1,PubSub2 public
    class PrivSub1,PrivSub2 private
    class DBSub1,DBSub2 db
    class IGW,NAT1,NAT2,ALB gateway
```

### 6.2 Traffic Flow

```mermaid
graph LR
    subgraph "Client"
        Browser[Web Browser]
        Mobile[Mobile App]
        API_Client[API Client]
    end
    
    subgraph "Edge"
        CloudFront[CloudFront CDN]
        WAF[AWS WAF]
    end
    
    subgraph "Load Balancer"
        ALB[Application<br/>Load Balancer]
    end
    
    subgraph "Application"
        App1[Agent Instance 1]
        App2[Agent Instance 2]
        App3[Agent Instance 3]
    end
    
    subgraph "Cache"
        Redis[Redis Cluster]
    end
    
    subgraph "External"
        Claude[Claude API]
        Logistics[Logistics APIs]
    end
    
    Browser --> CloudFront
    Mobile --> CloudFront
    API_Client --> CloudFront
    
    CloudFront --> WAF
    WAF --> ALB
    
    ALB --> App1
    ALB --> App2
    ALB --> App3
    
    App1 --> Redis
    App2 --> Redis
    App3 --> Redis
    
    App1 -.-> Claude
    App2 -.-> Claude
    App3 -.-> Claude
    
    App1 -.-> Logistics
    App2 -.-> Logistics
    App3 -.-> Logistics
    
    classDef client fill:#3498db,stroke:#2980b9
    classDef edge fill:#f39c12,stroke:#d68910
    classDef lb fill:#e74c3c,stroke:#c0392b
    classDef app fill:#2ecc71,stroke:#27ae60
    classDef cache fill:#9b59b6,stroke:#8e44ad
    classDef external fill:#e67e22,stroke:#d35400
    
    class Browser,Mobile,API_Client client
    class CloudFront,WAF edge
    class ALB lb
    class App1,App2,App3 app
    class Redis cache
    class Claude,Logistics external
```

---

## 7. Component Interaction Diagrams

### 7.1 Memory Management

```mermaid
graph TD
    subgraph "Memory Manager"
        Manager[Session Memory Manager]
    end
    
    subgraph "Storage Maps"
        UserMem[User Memories Map<br/>userId → SessionMemory]
        UserSess[User Sessions Map<br/>sessionId → SessionData]
    end
    
    subgraph "SessionMemory Object"
        ChatHist[Chat History<br/>InMemoryChatMessageHistory]
        ToolResp[Tool Responses<br/>toolName → ToolResponse]
        LastTool[Last Tool Executed]
    end
    
    subgraph "SessionData Object"
        ToolCache[Tool Cache<br/>requestSignature → Response]
        Metadata[Session Metadata]
    end
    
    Manager --> UserMem
    Manager --> UserSess
    
    UserMem --> ChatHist
    UserMem --> ToolResp
    UserMem --> LastTool
    
    UserSess --> ToolCache
    UserSess --> Metadata
    
    classDef manager fill:#3498db,stroke:#2980b9
    classDef storage fill:#2ecc71,stroke:#27ae60
    classDef memory fill:#f39c12,stroke:#d68910
    classDef data fill:#e74c3c,stroke:#c0392b
    
    class Manager manager
    class UserMem,UserSess storage
    class ChatHist,ToolResp,LastTool memory
    class ToolCache,Metadata data
```

### 7.2 Error Handling Flow

```mermaid
graph TD
    Request[Incoming Request] --> Validate{Valid<br/>Input?}
    
    Validate -->|No| Error400[400 Bad Request]
    Validate -->|Yes| Process[Process Request]
    
    Process --> Agent{Agent<br/>Success?}
    
    Agent -->|No| CheckRetry{Retryable?}
    Agent -->|Yes| Tool{Tool<br/>Success?}
    
    CheckRetry -->|Yes| Retry[Retry with Backoff]
    CheckRetry -->|No| Error500[500 Internal Error]
    
    Retry --> Process
    
    Tool -->|No| CheckToolRetry{Retryable?}
    Tool -->|Yes| Response[Generate Response]
    
    CheckToolRetry -->|Yes| RetryTool[Retry Tool]
    CheckToolRetry -->|No| Fallback[Use Fallback/Cache]
    
    RetryTool --> Tool
    Fallback --> Response
    
    Response --> Success[200 OK]
    
    Error400 --> Log[Log Error]
    Error500 --> Log
    Success --> Log
    
    Log --> End([End])
    
    classDef success fill:#2ecc71,stroke:#27ae60
    classDef error fill:#e74c3c,stroke:#c0392b
    classDef decision fill:#f39c12,stroke:#d68910
    classDef process fill:#3498db,stroke:#2980b9
    
    class Success success
    class Error400,Error500 error
    class Validate,Agent,CheckRetry,Tool,CheckToolRetry decision
    class Request,Process,Retry,RetryTool,Fallback,Response,Log process
```

---

## 8. Legend & Conventions

### 8.1 Color Coding

| Color | Meaning | Usage |
|-------|---------|-------|
| 🔵 Blue | User/Client Layer | External users, browsers |
| 🟠 Orange | API/Gateway Layer | Express, load balancers |
| 🟣 Purple | Agent/Logic Layer | AI agents, business logic |
| 🟢 Green | Tool/Service Layer | Tools, executors, cache |
| 🟡 Yellow | External Services | Claude API, Logistics APIs |
| 🔴 Red | Critical/Security | Errors, security components |

### 8.2 Diagram Symbols

```mermaid
graph LR
    A[Component] -->|Synchronous| B[Component]
    C[Component] -.->|Asynchronous| D[Component]
    E[Component] ==>|Data Flow| F[Component]
    
    G{Decision}
    H((Start/End))
    I[(Database)]
    J[/Input/Output/]
    
    classDef component fill:#3498db,stroke:#2980b9
    classDef decision fill:#f39c12,stroke:#d68910
    classDef terminal fill:#2ecc71,stroke:#27ae60
    classDef data fill:#e74c3c,stroke:#c0392b
    
    class A,B,C,D,E,F component
    class G decision
    class H terminal
    class I data
```

---

## Document Information

**Created**: November 18, 2025  
**Last Updated**: November 18, 2025  
**Version**: 1.0  
**Maintained By**: System Architecture Team

**Related Documents**:
- [System Design Document](SYSTEM_DESIGN_DOCUMENT.md)
- [Technical Specification](TECHNICAL_SPECIFICATION.md)
- [README](README.md)

---

**End of Document**

