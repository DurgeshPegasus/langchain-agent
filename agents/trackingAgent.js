import dotenv from 'dotenv';
import { initChatModel } from 'langchain';
import { SystemMessage, HumanMessage, AIMessage } from '@langchain/core/messages';
import { TRACKING_SYSTEM_PROMPT } from '../prompts/trackingAssistant.js';
import { getOrCreateSessionMemory, getSessionData } from '../memory/sessionMemory.js';
import { trackingTool } from './tools/trackingTool.js';

// Load environment variables
dotenv.config();

// Cache for the initialized LLM model
let llm;

/**
 * Helper to format address
 */
function formatAddress(addr) {
  if (!addr) return '';
  const parts = [
    addr.addressLine1,
    addr.addressLine2,
    addr.city,
    addr.stateCode,
    addr.zipCode,
    addr.countryCode
  ].filter(Boolean);
  return parts.join(', ');
}

/**
 * Generate event data based on event type and tracking data
 * @param {string} eventType - Event type from Claude's response
 * @param {Object} apiResponse - Tracking API response (includes locationCoordinates)
 * @returns {Object} Event object with type and data
 */
function generateEventData(eventType, apiResponse) {
  const origin = apiResponse.shipperAddress 
    ? `${apiResponse.shipperAddress.city}, ${apiResponse.shipperAddress.stateCode}`
    : apiResponse.originAirport || 'Unknown';
  const destination = apiResponse.consigneeAddress
    ? `${apiResponse.consigneeAddress.city}, ${apiResponse.consigneeAddress.stateCode}`
    : apiResponse.destinationAirport || 'Unknown';

  const eventDataMap = {
    show_map: {
      origin,
      destination,
      shipperCountryCode: apiResponse.shipperAddress?.countryCode || '',
      consigneeCountryCode: apiResponse.consigneeAddress?.countryCode || '',
      locationCoordinates: apiResponse.locationCoordinates || []
    },
    show_shipper_card: {
      shipperName: apiResponse.shipperAddress?.name || apiResponse.shipperName || '',
      shipperAddress: formatAddress(apiResponse.shipperAddress)
    },
    show_consignee_card: {
      consigneeName: apiResponse.consigneeAddress?.name || apiResponse.consigneeName || '',
      consigneeAddress: formatAddress(apiResponse.consigneeAddress)
    },
    show_shipment_summary_card: {
      trackingNo: apiResponse.shipmentNumber || apiResponse.shipmentFacts?.trackingNo || '',
      referenceNo: apiResponse.referenceNo || apiResponse.shipmentFacts?.referenceNo || '',
      serviceLevelDesc: apiResponse.serviceLevelDesc || apiResponse.serviceLevel || '',
      chargeback: apiResponse.chargeback || apiResponse.shipmentFacts?.chargeback || '',
      specialInstruction: apiResponse.specialInstruction || apiResponse.shipmentFacts?.specialInstruction || '',
      originAirport: apiResponse.originAirport || '',
      destinationAirport: apiResponse.destinationAirport || '',
      latestStatus: apiResponse.shipmentMilestone?.[0]?.status || '',
      deliveredDate: apiResponse.podDateTime || apiResponse.deliveredDate || ''
    },
    show_milestone_timeline: (apiResponse.shipmentMilestone || []).map(m => ({
      status: m.status || '',
      eventDateTime: m.eventDateTime || m.date || '',
      note: m.note || m.location || ''
    })),
    show_line_item_card: (apiResponse.lineItems || apiResponse.shipmentLineItemDetails || []).map(item => ({
      description: item.description || item.itemDescription || '',
      pieces: item.pieces || item.quantity || '',
      weight: item.weight || ''
    })),
    show_reference_card: {
      referenceNo: apiResponse.referenceNo || apiResponse.shipmentFacts?.referenceNo || '',
      specialInstruction: apiResponse.specialInstruction || apiResponse.shipmentFacts?.specialInstruction || ''
    },
    show_delivery_card: {
      deliveredDate: apiResponse.podDateTime || apiResponse.deliveredDate || '',
      location: apiResponse.podLocation || '',
      signedBy: apiResponse.podName || '',
      note: apiResponse.podNote || '',
      podDateTime: apiResponse.podDateTime || ''
    },
    show_document_card: (apiResponse.documents || apiResponse.shipmentDocumentDetails || []).map(doc => ({
      documentType: doc.documentType || doc.type || '',
      documentName: doc.documentName || doc.name || '',
      documentUrl: doc.documentUrl || doc.url || ''
    })),
    show_eta_card: {
      requestedDeliveryDate: (apiResponse.requestedDeliveryDate && !apiResponse.requestedDeliveryDate.startsWith('1900-01-01')) 
        ? apiResponse.requestedDeliveryDate : ''
    },
    show_performance_card: {
      serviceLevel: apiResponse.serviceLevelDesc || apiResponse.serviceLevel || '',
      expectedDelivery: apiResponse.requestedDeliveryDate || '',
      onTimeLikelihood: 'High',
      carrierReliability: 'Excellent'
    }
  };

  return {
    type: eventType,
    data: eventDataMap[eventType] || {}
  };
}

/**
 * Use LLM to extract shipment information from user message
 * @param {string} message - User message
 * @param {Object} llmInstance - LLM instance
 * @returns {Promise<Object>} Extracted info: { shipmentNumber, shipmentType, needsMoreInfo, missingInfo }
 */
async function extractShipmentInfo(message, llmInstance) {
  const extractionPrompt = `Extract shipment tracking information from the user's message.

Rules:
1. Look for a shipment number (6 or more digits)
2. Look for shipment type indicators:
   - "domestic", "dom", "D" → return "D"
   - "international", "intl", "I" → return "I"
   - "it's domestic", "its domestic" → return "D"
   - "it's international", "its international" → return "I"
3. If ONLY shipment type is mentioned (without number), still extract the type
4. Set needsMoreInfo to false if you found at least one piece of information

Respond ONLY with valid JSON in this exact format:
{
  "shipmentNumber": "123456" or null,
  "shipmentType": "D" or "I" or null,
  "needsMoreInfo": true or false,
  "missingInfo": "shipment type" or "shipment number" or "shipment number and type" or null
}

Examples:
- "Track 123456 domestic" → {"shipmentNumber": "123456", "shipmentType": "D", "needsMoreInfo": false, "missingInfo": null}
- "Track 123456" → {"shipmentNumber": "123456", "shipmentType": null, "needsMoreInfo": true, "missingInfo": "shipment type"}
- "It's domestic" → {"shipmentNumber": null, "shipmentType": "D", "needsMoreInfo": false, "missingInfo": null}
- "domestic" → {"shipmentNumber": null, "shipmentType": "D", "needsMoreInfo": false, "missingInfo": null}

User message: "${message}"`;

  try {
    const response = await llmInstance.invoke([new HumanMessage(extractionPrompt)]);
    let content = response.content.trim();
    
    // Clean up markdown code blocks if present
    if (content.startsWith('```json')) {
      content = content.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (content.startsWith('```')) {
      content = content.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    
    const extracted = JSON.parse(content);
    console.log('[extractShipmentInfo] Input:', message);
    console.log('[extractShipmentInfo] Extracted:', JSON.stringify(extracted));
    return extracted;
  } catch (error) {
    console.error('Error extracting shipment info:', error);
    // Fallback: basic extraction
    const shipmentNumberMatch = message.match(/\b\d{6,}\b/);
    const lowerMsg = message.toLowerCase();
    let shipmentType = null;
    
    if (lowerMsg.includes('domestic') || lowerMsg.includes('dom')) {
      shipmentType = 'D';
    } else if (lowerMsg.includes('international') || lowerMsg.includes('intl')) {
      shipmentType = 'I';
    }
    
    return {
      shipmentNumber: shipmentNumberMatch ? shipmentNumberMatch[0] : null,
      shipmentType: shipmentType,
      needsMoreInfo: !shipmentNumberMatch && !shipmentType,
      missingInfo: shipmentNumberMatch ? "shipment type" : (shipmentType ? "shipment number" : "shipment number and type")
    };
  }
}

/**
 * Tracking agent handler for logistics chatbot
 * Uses LLM with system prompt to handle tracking requests intelligently
 * @param {Object} params - Handler parameters
 * @param {string} params.message - User message containing shipment ID
 * @param {Object} params.memory - Session memory object
 * @param {string} params.bearerToken - Bearer token for API calls
 * @returns {Promise<Object>} Response object with text, events, and rawData
 */
export async function trackingAgentHandler({ userId, message, memory, bearerToken }) {
  try {
    // Initialize model if not already initialized
    if (!llm) {
      const apiKey = process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY;
      llm = await initChatModel(
        "claude-sonnet-4-5-20250929",
        { 
          temperature: 0.7, 
          timeout: 30, 
          max_tokens: 1000,
          anthropicApiKey: apiKey
        }
      );
    }

    // Load session memory and get tool responses
    const sessionId = userId;
    const sessionMemory = getOrCreateSessionMemory(sessionId);
    const sessionData = getSessionData(sessionId);
    
    // Check for cached tracking tool response
    const cachedTrackingData = sessionMemory.toolResponses?.tracking_tool || sessionData.toolResponses?.tracking_tool;
    
    // Check if this is the first message
    const chatHistory = await memory.chatHistory.getMessages();
    const isFirstMessage = chatHistory.length === 0;
    
    // If first message and no cached data, greet the user
    if (isFirstMessage && !cachedTrackingData) {
      // Use LLM to extract shipment info
      const extractedInfo = await extractShipmentInfo(message, llm);
      
      // If no shipment number in first message, greet
      if (!extractedInfo.shipmentNumber) {
        return {
          text: "Hi! I'm your tracking assistant. To track a shipment, please provide the shipment number and specify if it's domestic or international. For example: 'Track shipment 123456 domestic' or 'Track 123456 international'.",
          events: [],
          rawData: null
        };
      }
    }
    
    // Check if refresh is needed
    const needsRefresh = message.toLowerCase().includes('refresh') || message.toLowerCase().includes('update');
    
    // Check memory for previous tracking data
    let previousTrackingData = null;
    if (cachedTrackingData && cachedTrackingData.output) {
      previousTrackingData = cachedTrackingData.output;
    }
    
    // Use LLM to extract shipment information from the message
    const extractedInfo = await extractShipmentInfo(message, llm);
    
    // Check conversation history for previously mentioned shipment number
    let previousShipmentNumber = null;
    const historyMessages = await memory.chatHistory.getMessages();
    console.log('[trackingAgent] History length:', historyMessages.length);
    
    for (let i = historyMessages.length - 1; i >= 0; i--) {
      const msg = historyMessages[i];
      console.log('[trackingAgent] Checking message', i, '- Type:', msg.constructor.name, '- Content preview:', msg.content.substring(0, 100));
      
      if (msg.constructor.name === 'HumanMessage') {
        const match = msg.content.match(/\b\d{6,}\b/);
        if (match) {
          previousShipmentNumber = match[0];
          console.log('[trackingAgent] Found shipment number in history:', previousShipmentNumber);
          break;
        }
      }
    }
    
    if (!previousShipmentNumber) {
      console.log('[trackingAgent] No shipment number found in conversation history');
    }
    
    // Determine shipment number: current message > cached data > conversation history
    const shipmentNumber = extractedInfo.shipmentNumber || 
                          cachedTrackingData?.input?.shipmentNumber || 
                          previousShipmentNumber || 
                          null;
    
    // Determine shipment type: current message > cached data
    const shipmentType = extractedInfo.shipmentType || 
                        cachedTrackingData?.input?.shipmentType || 
                        null;
    
    console.log('[trackingAgent] Shipment Number:', shipmentNumber, '(from:', extractedInfo.shipmentNumber ? 'current' : cachedTrackingData?.input?.shipmentNumber ? 'cache' : previousShipmentNumber ? 'history' : 'none', ')');
    console.log('[trackingAgent] Shipment Type:', shipmentType, '(from:', extractedInfo.shipmentType ? 'current' : cachedTrackingData?.input?.shipmentType ? 'cache' : 'none', ')');
    
    // If no shipment number found anywhere, ask for it
    if (!shipmentNumber) {
      const responseText = "I couldn't find a shipment number in your message. Please provide a shipment number (6 or more digits) and specify if it's domestic or international. For example: 'Track 123456 domestic'.";
      
      // Save to memory before returning
      await memory.chatHistory.addMessage(new HumanMessage(message));
      await memory.chatHistory.addMessage(new AIMessage(responseText));
      
      return {
        text: responseText,
        events: [],
        rawData: null
      };
    }
    
    // If shipment number exists but type is missing, ask for it
    if (shipmentNumber && !shipmentType) {
      const responseText = `I found shipment number ${shipmentNumber}. Is this a domestic or international shipment? Please specify.`;
      
      // Save to memory before returning
      await memory.chatHistory.addMessage(new HumanMessage(message));
      await memory.chatHistory.addMessage(new AIMessage(responseText));
      
      return {
        text: responseText,
        events: [],
        rawData: null
      };
    }
    
    // Determine if we need to call the tool
    let apiResponse = null;
    let toolResult = null;
    
    // Call the tool if:
    // 1. We have both shipment number and type in the current message AND (no cached data OR refresh requested)
    // 2. OR we have a shipment number but cached data is for a different shipment
    const shouldCallTool = shipmentNumber && shipmentType && 
      (!previousTrackingData || needsRefresh || (extractedInfo.shipmentNumber && !cachedTrackingData));
    
    if (shouldCallTool) {
      // Use new tool structure with executeTool (now includes location coordinates)
      toolResult = await trackingTool.func({
        sessionId: userId,
        bearerToken,
        shipmentNumber,
        shipmentType
      });
      
      // Extract data from executeTool result
      if (toolResult.success && toolResult.data) {
        apiResponse = toolResult.data; // Now includes locationCoordinates
      } else if (toolResult.success && toolResult.rawText) {
        // Try to parse rawText as JSON if data is not available
        try {
          apiResponse = JSON.parse(toolResult.rawText);
        } catch {
          apiResponse = { error: toolResult.error || 'Failed to parse response' };
        }
      } else {
        // Tool call failed
        return {
          text: toolResult.error || "I couldn't retrieve tracking information at this time. Please try again later.",
          events: [],
          rawData: null
        };
      }
      
      // Store in memory for future reference
      if (apiResponse) {
        await memory.chatHistory.addMessage(new HumanMessage(`Tracking data for ${shipmentNumber} (${shipmentType}): ${JSON.stringify(apiResponse)}`));
      }
    } else if (previousTrackingData) {
      // Use cached data from memory for follow-up questions
      apiResponse = previousTrackingData;
    } else if (cachedTrackingData && cachedTrackingData.output) {
      // Fallback: use cached data if previousTrackingData wasn't set
      apiResponse = cachedTrackingData.output;
    }

    // Get conversation history (filter out system messages)
    const conversationHistory = await memory.chatHistory.getMessages();
    const filteredHistory = conversationHistory.filter(msg => {
      return msg.constructor.name !== 'SystemMessage';
    });
    
    // Build system message with SESSION_MEMORY injection
    const systemContent = `${TRACKING_SYSTEM_PROMPT}

SESSION_MEMORY:
${JSON.stringify(
  {
    toolResponses: sessionData.toolResponses || {},
    lastTool: sessionData.lastTool || null
  },
  null,
  2
)}`;
    
    // Build messages array with system prompt, conversation history, and current message
    const messages = [
      new SystemMessage(systemContent),
      ...filteredHistory,
      new HumanMessage(message)
    ];
    
    // If we have tracking data (from API or cache), add it to the context
    const trackingDataToUse = apiResponse || previousTrackingData;
    if (trackingDataToUse) {
      // Add tracking data as a user message for context
      const shipmentNum = extractedInfo.shipmentNumber || cachedTrackingData?.input?.shipmentNumber || 'the shipment';
      messages.splice(-1, 0, new HumanMessage(
        `[Tracking Data Context] Here is the tracking data for shipment ${shipmentNum}:\n${JSON.stringify(trackingDataToUse, null, 2)}`
      ));
    }
    
    const response = await llm.invoke(messages);
    let responseContent = response.content.trim();
    
    // Clean up response - remove markdown code blocks if present
    if (responseContent.startsWith('```json')) {
      responseContent = responseContent.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (responseContent.startsWith('```')) {
      responseContent = responseContent.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    
    // Parse Claude's JSON response
    let responseText = '';
    let eventTypes = [];
    
    try {
      const parsed = JSON.parse(responseContent);
      responseText = parsed.text || responseContent;
      eventTypes = parsed.events || [];
    } catch (error) {
      // If JSON parsing fails, use the content as plain text
      console.warn('Failed to parse Claude response as JSON:', error);
      responseText = responseContent;
      // Fallback: generate show_map for initial tracking
      if (apiResponse) {
        eventTypes = ['show_map'];
      }
    }
    
    // Generate event objects with data based on Claude's event types
    const trackingDataForEvents = apiResponse || previousTrackingData;
    const events = [];
    
    if (trackingDataForEvents && eventTypes.length > 0) {
      for (const eventType of eventTypes) {
        const event = generateEventData(eventType, trackingDataForEvents);
        events.push(event);
      }
    }
    
    // Prepare response
    let result = {
      text: responseText,
      events: events,
      rawData: apiResponse || previousTrackingData
    };

    // Save to memory
    await memory.chatHistory.addMessage(new HumanMessage(message));
    await memory.chatHistory.addMessage(new AIMessage(responseText));

    return result;
  } catch (error) {
    console.error('Error in trackingAgentHandler:', error);
    throw error;
  }
}

