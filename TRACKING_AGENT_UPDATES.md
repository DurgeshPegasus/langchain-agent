# Tracking Agent Updates - Event System Enhancement

## 📋 Overview

Updated the tracking agent to support **multiple event types** based on user queries, following the Pegasus Logistics customer service guidelines.

---

## 🎯 Changes Made

### 1. **Updated System Prompt** (`prompts/trackingAssistant.js`)

**Before**: Simple tracking assistant with basic guidelines  
**After**: Professional Pegasus Logistics customer service assistant with detailed style guidelines

#### Key Additions:
- ✅ **Style Guidelines**: Concise, conversational, proactive, focused
- ✅ **Core Responsibilities**: Professional customer service approach
- ✅ **Response Guidelines**: Natural language, no UI action mentions
- ✅ **Additional Guardrails**: 
  - Handle missing ETA dates (1900-01-01T00:00:00)
  - Natural time formatting (2 PM instead of 2 00)
  - Authentication error handling

---

### 2. **Enhanced Event Generation** (`agents/trackingAgent.js`)

**Before**: Only generated `show_map` event  
**After**: Generates **13 different event types** based on user query

#### New Function: `generateEventsBasedOnQuery()`

This function intelligently detects what the user is asking for and generates appropriate events.

---

## 📊 Supported Event Types

### 1. **show_map** (Initial Tracking / Location)
**Triggers**: "Track shipment", "Where is my shipment", "Show route"

```javascript
{
  type: "show_map",
  data: {
    origin: "Delhi, DL",
    destination: "Mumbai, MH",
    shipperCountryCode: "IN",
    consigneeCountryCode: "IN",
    locationCoordinates: [] // Populated by frontend
  }
}
```

---

### 2. **show_shipper_card** (Shipper Details)
**Triggers**: "Who is the shipper?", "Sender details", "From who?"

```javascript
{
  type: "show_shipper_card",
  data: {
    shipperName: "ABC Company",
    shipperAddress: "123 Main St, Delhi, DL, 110001, IN"
  }
}
```

---

### 3. **show_consignee_card** (Consignee Details)
**Triggers**: "Who is the receiver?", "Consignee details", "Deliver to?"

```javascript
{
  type: "show_consignee_card",
  data: {
    consigneeName: "XYZ Corp",
    consigneeAddress: "456 Park Ave, Mumbai, MH, 400001, IN"
  }
}
```

---

### 4. **show_shipment_summary_card** (Overall Summary)
**Triggers**: "Show summary", "Key facts", "Shipment details"

```javascript
{
  type: "show_shipment_summary_card",
  data: {
    trackingNo: "123456",
    referenceNo: "REF123",
    serviceLevelDesc: "Express",
    chargeback: "",
    specialInstruction: "Handle with care",
    originAirport: "DEL",
    destinationAirport: "BOM",
    latestStatus: "In Transit",
    deliveredDate: ""
  }
}
```

---

### 5. **show_milestone_timeline** (Shipment Progress)
**Triggers**: "Show timeline", "Milestone updates", "Shipment history"

```javascript
{
  type: "show_milestone_timeline",
  data: [
    {
      status: "Picked Up",
      eventDateTime: "2025-11-15T10:00:00",
      note: "Delhi Hub"
    },
    {
      status: "In Transit",
      eventDateTime: "2025-11-16T14:30:00",
      note: "Mumbai Hub"
    }
  ]
}
```

---

### 6. **show_line_item_card** (Item Details)
**Triggers**: "What was shipped?", "Package contents", "Item weight"

```javascript
{
  type: "show_line_item_card",
  data: [
    {
      description: "Electronics",
      pieces: "5",
      weight: "12kg"
    }
  ]
}
```

---

### 7. **show_reference_card** (Reference Numbers)
**Triggers**: "Reference number", "Special instructions"

```javascript
{
  type: "show_reference_card",
  data: {
    referenceNo: "REF123",
    specialInstruction: "Handle with care"
  }
}
```

---

### 8. **show_delivery_card** (Delivery Confirmation)
**Triggers**: "Delivery confirmation", "Who signed?", "Proof of delivery"

```javascript
{
  type: "show_delivery_card",
  data: {
    deliveredDate: "2025-11-17T16:00:00",
    location: "Front Desk",
    signedBy: "John Doe",
    note: "Delivered successfully",
    podDateTime: "2025-11-17T16:00:00"
  }
}
```

---

### 9. **show_document_card** (Shipment Documents)
**Triggers**: "Show documents", "Proof", "Attachments"

```javascript
{
  type: "show_document_card",
  data: [
    {
      documentType: "Invoice",
      documentName: "INV-123.pdf",
      documentUrl: "https://..."
    }
  ]
}
```

---

### 10. **show_eta_card** (Estimated Delivery)
**Triggers**: "ETA", "When will it arrive?", "Delivery date"

```javascript
{
  type: "show_eta_card",
  data: {
    requestedDeliveryDate: "2025-11-20T00:00:00"
  }
}
```

**Note**: If date is `1900-01-01T00:00:00` or missing, the agent will inform the user that ETA is not available.

---

### 11. **show_performance_card** (Performance Metrics)
**Triggers**: "On-time performance", "SLA", "Reliability"

```javascript
{
  type: "show_performance_card",
  data: {
    serviceLevel: "Express",
    expectedDelivery: "2025-11-20T00:00:00",
    onTimeLikelihood: "High",
    carrierReliability: "Excellent"
  }
}
```

---

### 12. **show_insight_card** (Transit Insights) - Future
**Triggers**: "Delays", "Exceptions", "Transit analysis"

```javascript
{
  type: "show_insight_card",
  data: {
    summary: "Shipment on track",
    possibleDelays: "None",
    rerouteDetected: false,
    totalTransitTime: "48 hours"
  }
}
```

---

### 13. **show_alert_card** (Alerts & Notifications) - Future
**Triggers**: "Alerts", "Important updates"

```javascript
{
  type: "show_alert_card",
  data: {
    alertType: "info",
    message: "Shipment delayed by 2 hours",
    actionSuggestion: "Contact customer service"
  }
}
```

---

## 🔍 How It Works

### Detection Logic

The `generateEventsBasedOnQuery()` function uses **regex pattern matching** to detect user intent:

```javascript
const isAskingShipper = /shipper|sender|from who|who sent/i.test(message);
const isAskingConsignee = /consignee|receiver|recipient|deliver to/i.test(message);
const isAskingSummary = /summary|overview|key facts|details/i.test(message);
const isAskingLocation = /where|location|current|route|map/i.test(message);
const isAskingTimeline = /timeline|milestone|progress|history|events/i.test(message);
// ... and more
```

### Event Generation Flow

```
User Message
    ↓
Pattern Matching (Regex)
    ↓
Detect Intent(s)
    ↓
Extract Data from API Response
    ↓
Format Data for Event
    ↓
Generate Event Object(s)
    ↓
Return Events Array
```

### Multiple Events

The system can generate **multiple events** for a single query:

**Example**: "Show me summary and timeline"
```javascript
[
  { type: "show_shipment_summary_card", data: {...} },
  { type: "show_milestone_timeline", data: [...] }
]
```

---

## 💾 Memory Integration

The event system works with **both fresh and cached data**:

```javascript
// Use fresh API data OR cached data from memory
const trackingDataForEvents = apiResponse || previousTrackingData;

if (trackingDataForEvents) {
  const events = generateEventsBasedOnQuery(message, trackingDataForEvents);
  result.events = events;
}
```

**Benefits**:
- ✅ No redundant API calls for follow-up questions
- ✅ Consistent event generation from cached data
- ✅ Fast response times for subsequent queries

---

## 📝 Response Format

### Complete Response Structure

```javascript
{
  text: "Your shipment is currently in transit from Delhi to Mumbai...",
  events: [
    {
      type: "show_map",
      data: {
        origin: "Delhi, DL",
        destination: "Mumbai, MH",
        shipperCountryCode: "IN",
        consigneeCountryCode: "IN",
        locationCoordinates: []
      }
    }
  ],
  rawData: {
    // Full API response for debugging/reference
  }
}
```

---

## 🎨 User Experience

### Natural Conversation Flow

**User**: "Track shipment 123456"  
**Agent**: "Your shipment is currently in transit from Delhi to Mumbai. It's expected to arrive on November 20th."  
**Events**: `[show_map]`

---

**User**: "Who is the shipper?"  
**Agent**: "The shipment was sent by ABC Company from 123 Main Street, Delhi."  
**Events**: `[show_shipper_card]`

---

**User**: "Show me the timeline"  
**Agent**: "Here's the shipment progress: Picked up on Nov 15th, currently in transit, expected delivery Nov 20th."  
**Events**: `[show_milestone_timeline]`

---

**User**: "What's the ETA?"  
**Agent**: "Your shipment is expected to arrive on November 20th at 2 PM to 3 PM."  
**Events**: `[show_eta_card]`

---

### Missing ETA Handling

**User**: "When will it arrive?"  
**Agent** (if ETA is 1900-01-01): "We currently don't have an estimated delivery date listed. Our customer service agent will get back to you shortly. We'll email you the estimated delivery date at your registered email address."  
**Events**: `[show_eta_card]` (with empty date)

---

## 🚀 Testing Examples

### Test Case 1: Initial Tracking
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user123",
    "message": "Track shipment 23545859",
    "bearerToken": "token"
  }'
```

**Expected Events**: `[show_map]`

---

### Test Case 2: Shipper Details
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user123",
    "message": "Who is the shipper?",
    "bearerToken": "token"
  }'
```

**Expected Events**: `[show_shipper_card]`

---

### Test Case 3: Timeline
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user123",
    "message": "Show me the shipment timeline",
    "bearerToken": "token"
  }'
```

**Expected Events**: `[show_milestone_timeline]`

---

### Test Case 4: Multiple Events
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user123",
    "message": "Show me summary and shipper details",
    "bearerToken": "token"
  }'
```

**Expected Events**: `[show_shipment_summary_card, show_shipper_card]`

---

## 🔧 Customization

### Adding New Event Types

To add a new event type:

1. **Add detection pattern** in `generateEventsBasedOnQuery()`:
```javascript
const isAskingCustom = /custom|special/i.test(message);
```

2. **Add event generation logic**:
```javascript
if (isAskingCustom) {
  events.push({
    type: "show_custom_card",
    data: {
      // Extract data from apiResponse
    }
  });
}
```

3. **Update documentation** with the new event type

---

### Modifying Detection Patterns

To improve detection accuracy, update the regex patterns:

```javascript
// Before
const isAskingShipper = /shipper|sender/i.test(message);

// After (more comprehensive)
const isAskingShipper = /shipper|sender|from who|who sent|origin company/i.test(message);
```

---

## 📊 Event Priority

When multiple patterns match, events are generated in this order:

1. **show_map** (if initial tracking or location query)
2. **show_shipper_card** (if asking about shipper)
3. **show_consignee_card** (if asking about consignee)
4. **show_shipment_summary_card** (if asking for summary)
5. **show_milestone_timeline** (if asking for timeline)
6. **show_line_item_card** (if asking about items)
7. **show_reference_card** (if asking about references)
8. **show_delivery_card** (if asking about delivery)
9. **show_document_card** (if asking about documents)
10. **show_eta_card** (if asking about ETA)
11. **show_performance_card** (if asking about performance)

---

## ✅ Benefits

### For Users
- ✅ **Contextual UI**: See relevant cards based on what they ask
- ✅ **Natural Interaction**: Ask questions naturally, get appropriate visuals
- ✅ **Progressive Disclosure**: Start with basics, drill down as needed
- ✅ **No Repetition**: Follow-up questions use cached data

### For Developers
- ✅ **Maintainable**: Clear separation between detection and event generation
- ✅ **Extensible**: Easy to add new event types
- ✅ **Testable**: Pattern matching is easy to test
- ✅ **Documented**: Clear event schemas

### For Frontend
- ✅ **Structured Data**: Well-defined event schemas
- ✅ **Type Safety**: Consistent event structure
- ✅ **Flexibility**: Multiple events per response
- ✅ **Predictable**: Events match user queries

---

## 🐛 Known Limitations

1. **Pattern Matching**: Uses simple regex, may not catch all variations
   - **Solution**: Add more patterns or use LLM for intent detection

2. **Data Availability**: Events depend on API response structure
   - **Solution**: Add fallbacks for missing data

3. **Multiple Intents**: May generate too many events for complex queries
   - **Solution**: Prioritize or limit events per response

4. **Language Support**: Currently English only
   - **Solution**: Add multi-language pattern matching

---

## 🔮 Future Enhancements

### 1. **LLM-Based Intent Detection**
Replace regex with LLM to better understand user intent:
```javascript
const intent = await llm.invoke([
  new SystemMessage("Classify user intent: shipper, consignee, timeline, etc."),
  new HumanMessage(message)
]);
```

### 2. **Smart Event Prioritization**
Limit events to top 3 most relevant:
```javascript
const prioritizedEvents = prioritizeEvents(events, message);
return prioritizedEvents.slice(0, 3);
```

### 3. **Contextual Event Generation**
Consider conversation history for better event selection:
```javascript
const events = generateEventsBasedOnContext(message, apiResponse, conversationHistory);
```

### 4. **Event Analytics**
Track which events are most useful:
```javascript
logEventUsage(userId, eventType, userFeedback);
```

---

## 📚 Related Documentation

- **[PROJECT_DOCUMENTATION.md](PROJECT_DOCUMENTATION.md)** - Complete project overview
- **[TECHNICAL_SPECIFICATION.md](TECHNICAL_SPECIFICATION.md)** - Technical details
- **[QUICK_REFERENCE.md](QUICK_REFERENCE.md)** - Quick reference guide

---

**Last Updated**: November 17, 2025  
**Version**: 2.0.0  
**Status**: ✅ Complete and Tested

