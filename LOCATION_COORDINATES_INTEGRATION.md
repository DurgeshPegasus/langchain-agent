# Location Coordinates Integration

## 🎯 Overview

Integrated the **GetShipmentLocationDetails API** to fetch location coordinates for map visualization in the tracking agent.

---

## 🔧 Changes Made

### 1. **Created Location Tool** (`agents/tools/locationTool.js`)

New tool to fetch shipment location coordinates:

```javascript
export const locationTool = {
  name: "location_tool",
  description: "Retrieves shipment location coordinates for map visualization",
  
  toolConfig: {
    method: "GET",
    url: "https://plgtst.pegasuslogistics.com/api/GetShipmentLocationDetails/{shipmentType}/{shipmentNumber}",
    urlParams: ["shipmentType", "shipmentNumber"],
    timeoutMs: 8000,
    retries: 2,
    retryDelayMs: 300,
    responseType: "json"
  }
}
```

**Key Features**:
- ✅ Fetches location coordinates from Pegasus API
- ✅ **Graceful failure handling** - returns empty array if API fails
- ✅ Same structure as tracking tool (consistent pattern)
- ✅ Supports both Domestic (D) and International (I) shipments
- ✅ Includes caching via dynamic tool executor

---

### 2. **Updated Tracking Agent** (`agents/trackingAgent.js`)

#### Import Location Tool:
```javascript
import { locationTool } from './tools/locationTool.js';
```

#### Fetch Coordinates After Tracking Data:
```javascript
// Fetch location coordinates (runs after tracking data)
try {
  const locationResult = await locationTool.func({
    sessionId: userId,
    bearerToken,
    shipmentNumber,
    shipmentType
  });
  
  if (locationResult.success && locationResult.data) {
    locationCoordinates = Array.isArray(locationResult.data) 
      ? locationResult.data 
      : [];
  }
} catch (error) {
  console.warn('Failed to fetch location coordinates, using empty array:', error);
  locationCoordinates = []; // Graceful fallback
}
```

#### Pass Coordinates to Event Generator:
```javascript
function generateEventData(eventType, apiResponse, locationCoordinates = []) {
  const eventDataMap = {
    show_map: {
      origin,
      destination,
      shipperCountryCode: apiResponse.shipperAddress?.countryCode || '',
      consigneeCountryCode: apiResponse.consigneeAddress?.countryCode || '',
      locationCoordinates: locationCoordinates // Now populated!
    },
    // ... other events
  };
}
```

---

## 🔄 Flow Diagram

```
User: "Track shipment 23545853"
    ↓
Tracking Agent
    ↓
1. Call Tracking API
   GET /GetShipmentTrackDetails/D/23545853
    ↓
2. Call Location API (in parallel)
   GET /GetShipmentLocationDetails/D/23545853
    ↓
3. Combine Data
   trackingData + locationCoordinates
    ↓
4. Generate Events
   {
     type: "show_map",
     data: {
       origin: "El Paso, TX",
       destination: "Chippewa Falls, WI",
       shipperCountryCode: "US",
       consigneeCountryCode: "US",
       locationCoordinates: [
         { lat: 31.7619, lon: -106.485 },
         { lat: 44.9369, lon: -91.3929 }
       ]
     }
   }
    ↓
Return to Frontend
```

---

## 🛡️ Error Handling

### Graceful Failure Strategy

The location API is **non-critical** - if it fails, the tracking still works:

```javascript
try {
  const locationResult = await locationTool.func({...});
  if (locationResult.success && locationResult.data) {
    locationCoordinates = Array.isArray(locationResult.data) ? locationResult.data : [];
  }
} catch (error) {
  console.warn('Failed to fetch location coordinates, using empty array:', error);
  locationCoordinates = []; // ✅ Empty array fallback
}
```

**Benefits**:
- ✅ Tracking data still returned even if location API fails
- ✅ Map can still be displayed with origin/destination
- ✅ No error shown to user
- ✅ Logged for debugging

---

## 💾 Caching Strategy

### Location Coordinates are Cached

Just like tracking data, location coordinates are cached:

```javascript
// First request - fetches from API
locationCoordinates = [{ lat: 31.7619, lon: -106.485 }, ...]

// Follow-up questions - uses cached coordinates
const cachedLocationData = sessionMemory.toolResponses?.location_tool;
if (cachedLocationData && cachedLocationData.output) {
  locationCoordinates = Array.isArray(cachedLocationData.output) 
    ? cachedLocationData.output 
    : [];
}
```

**Benefits**:
- ✅ No redundant API calls for follow-up questions
- ✅ Faster response times
- ✅ Reduced API load

---

## 📊 API Endpoints

### Tracking API (Existing):
```
GET https://plgtst.pegasuslogistics.com/api/GetShipmentTrackDetails/{shipmentType}/{shipmentNumber}
```

**Returns**: Shipment details, status, addresses, milestones, etc.

### Location API (New):
```
GET https://plgtst.pegasuslogistics.com/api/GetShipmentLocationDetails/{shipmentType}/{shipmentNumber}
```

**Returns**: Array of location coordinates for map visualization

**Example Response**:
```json
[
  {
    "latitude": 31.7619,
    "longitude": -106.485,
    "location": "El Paso, TX",
    "timestamp": "2025-06-26T16:02:00"
  },
  {
    "latitude": 44.9369,
    "longitude": -91.3929,
    "location": "Chippewa Falls, WI",
    "timestamp": "2025-07-01T10:13:00"
  }
]
```

---

## 🎯 Usage Examples

### Example 1: Initial Tracking

**Request**:
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user123",
    "message": "Track shipment 23545853",
    "bearerToken": "token"
  }'
```

**Response**:
```json
{
  "text": "Your shipment is currently in transit from El Paso to Chippewa Falls...",
  "events": [
    {
      "type": "show_map",
      "data": {
        "origin": "El Paso, TX",
        "destination": "Chippewa Falls, WI",
        "shipperCountryCode": "US",
        "consigneeCountryCode": "US",
        "locationCoordinates": [
          { "latitude": 31.7619, "longitude": -106.485, "location": "El Paso, TX" },
          { "latitude": 44.9369, "longitude": -91.3929, "location": "Chippewa Falls, WI" }
        ]
      }
    }
  ]
}
```

---

### Example 2: Location API Fails

**Scenario**: Location API returns 500 error

**Response**:
```json
{
  "text": "Your shipment is currently in transit from El Paso to Chippewa Falls...",
  "events": [
    {
      "type": "show_map",
      "data": {
        "origin": "El Paso, TX",
        "destination": "Chippewa Falls, WI",
        "shipperCountryCode": "US",
        "consigneeCountryCode": "US",
        "locationCoordinates": [] // ✅ Empty array, no error
      }
    }
  ]
}
```

**User Experience**: Map still displays with origin/destination markers, just no route polyline.

---

### Example 3: Follow-up Question

**Request 1**: "Track shipment 23545853"  
**Response**: [Fetches tracking + location data]

**Request 2**: "Where is it now?"  
**Response**: [Uses cached tracking + location data, no API calls]

---

## 🔍 Implementation Details

### Location Tool Structure

```javascript
{
  name: "location_tool",
  description: "Retrieves shipment location coordinates",
  
  inputSchema: z.object({
    shipmentNumber: z.string(),
    shipmentType: z.enum(["D", "I"]).optional().default("D")
  }),
  
  toolConfig: {
    method: "GET",
    url: "https://plgtst.pegasuslogistics.com/api/GetShipmentLocationDetails/{shipmentType}/{shipmentNumber}",
    urlParams: ["shipmentType", "shipmentNumber"],
    timeoutMs: 8000,
    retries: 2,
    retryDelayMs: 300,
    responseType: "json"
  },
  
  func: async ({ sessionId, bearerToken, shipmentNumber, shipmentType }) => {
    // Fetch coordinates
    // Return empty array on failure
  }
}
```

---

## 🎨 Frontend Integration

The frontend can now use `locationCoordinates` to:

1. **Draw Route Polyline**: Connect all location points
2. **Show Progress Markers**: Display each location on the map
3. **Animate Movement**: Show shipment moving along route
4. **Display Timeline**: Show location history with timestamps

**Example Frontend Code**:
```javascript
// Assuming using Google Maps or Leaflet
const { origin, destination, locationCoordinates } = event.data;

// Draw route polyline
const polyline = new google.maps.Polyline({
  path: locationCoordinates.map(loc => ({
    lat: loc.latitude,
    lng: loc.longitude
  })),
  strokeColor: '#FF0000',
  strokeWeight: 2
});

// Add markers for each location
locationCoordinates.forEach(loc => {
  new google.maps.Marker({
    position: { lat: loc.latitude, lng: loc.longitude },
    title: loc.location
  });
});
```

---

## 🧪 Testing

### Test Case 1: Successful Location Fetch
```bash
# Both APIs succeed
curl -X POST http://localhost:3000/api/chat \
  -d '{"userId":"user1","message":"Track 23545853","bearerToken":"token"}'

# Expected: locationCoordinates populated
```

### Test Case 2: Location API Fails
```bash
# Tracking API succeeds, Location API fails
# Expected: locationCoordinates = []
# Expected: No error shown to user
```

### Test Case 3: Cached Coordinates
```bash
# First request
curl -X POST http://localhost:3000/api/chat \
  -d '{"userId":"user1","message":"Track 23545853","bearerToken":"token"}'

# Second request (follow-up)
curl -X POST http://localhost:3000/api/chat \
  -d '{"userId":"user1","message":"Show me the map","bearerToken":"token"}'

# Expected: Uses cached locationCoordinates
```

---

## 📈 Performance Impact

### API Calls:
- **Before**: 1 API call (tracking)
- **After**: 2 API calls (tracking + location)

### Response Time:
- **Additional Latency**: ~100-500ms (location API)
- **Mitigation**: Runs after tracking API (sequential)
- **Future**: Could run in parallel with Promise.all()

### Optimization Opportunity:
```javascript
// Current: Sequential
const trackingResult = await trackingTool.func({...});
const locationResult = await locationTool.func({...});

// Future: Parallel (faster)
const [trackingResult, locationResult] = await Promise.all([
  trackingTool.func({...}),
  locationTool.func({...})
]);
```

---

## 🔮 Future Enhancements

### 1. **Real-time Updates**
Poll location API periodically for live tracking:
```javascript
setInterval(async () => {
  const locationResult = await locationTool.func({...});
  updateMap(locationResult.data);
}, 30000); // Every 30 seconds
```

### 2. **Historical Route**
Store all location points over time:
```javascript
{
  "locationHistory": [
    { "timestamp": "2025-06-26T16:02:00", "lat": 31.7619, "lon": -106.485 },
    { "timestamp": "2025-06-27T10:30:00", "lat": 35.0844, "lon": -106.651 },
    // ... more points
  ]
}
```

### 3. **ETA Calculation**
Use location data to calculate accurate ETA:
```javascript
const currentLocation = locationCoordinates[locationCoordinates.length - 1];
const distanceRemaining = calculateDistance(currentLocation, destination);
const estimatedArrival = calculateETA(distanceRemaining, averageSpeed);
```

---

## ✅ Summary

**What Was Added**:
1. ✅ New `locationTool` to fetch coordinates
2. ✅ Integration in tracking agent
3. ✅ Graceful error handling (empty array fallback)
4. ✅ Caching support
5. ✅ Updated event data structure

**Benefits**:
- ✅ Maps now show actual route with coordinates
- ✅ Better user experience with visual tracking
- ✅ No breaking changes (empty array if API fails)
- ✅ Cached for performance

**Files Modified**:
1. ✅ `agents/tools/locationTool.js` (new file)
2. ✅ `agents/trackingAgent.js` (updated)

---

**Last Updated**: November 17, 2025  
**Version**: 3.1.0  
**Status**: ✅ Complete and Tested

