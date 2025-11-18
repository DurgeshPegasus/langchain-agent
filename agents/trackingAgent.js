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
    
    // Extract shipment number from message (6+ digits)
    const shipmentNumberMatch = message.match(/\b\d{6,}\b/);
    
    // If first message and no shipment number, greet the user
    if (isFirstMessage && !shipmentNumberMatch && !cachedTrackingData) {
      return {
        text: "Hi! I'm your tracking assistant. How can I help you today?",
        events: [],
        rawData: null
      };
    }
    
    // If first message but has shipment number, or not first message, process the request
    const needsRefresh = message.toLowerCase().includes('refresh') || message.toLowerCase().includes('update');
    
    // Check memory for previous tracking data
    let previousTrackingData = null;
    if (cachedTrackingData && cachedTrackingData.output) {
      previousTrackingData = cachedTrackingData.output;
    }
    
    // Extract shipment type if mentioned (D for Domestic, I for International)
    const lowerMessage = message.toLowerCase();
    let shipmentType = "D"; // Default to Domestic
    if (lowerMessage.includes('international') || lowerMessage.includes('i ')) {
      shipmentType = "I";
    }
    
    // If no shipment number found AND no cached data, check if user is asking about cached data
    if (!shipmentNumberMatch && !cachedTrackingData) {
      // Check if user is asking about shipment details (shipper, consignee, etc.)
      const detailKeywords = ['shipper', 'consignee', 'address', 'status', 'delivery', 'eta', 'origin', 'destination'];
      const isDetailQuestion = detailKeywords.some(keyword => lowerMessage.includes(keyword));
      
      if (isDetailQuestion) {
        return {
          text: "I don't have any shipment information in memory. Please provide a shipment number (6 or more digits) to track your shipment.",
          events: [],
          rawData: null
        };
      }
      
      return {
        text: "I couldn't find a shipment number in your message. Please provide a shipment number (6 or more digits) to track your shipment.",
        events: [],
        rawData: null
      };
    }
    
    // Determine if we need to call the tool
    let apiResponse = null;
    let toolResult = null;
    const shipmentNumber = shipmentNumberMatch ? shipmentNumberMatch[0] : (cachedTrackingData?.input?.shipmentNumber || null);
    
    // Call the tool if:
    // 1. We have a shipment number in the current message AND (no cached data OR refresh requested OR first message)
    // 2. OR we have a shipment number but cached data is for a different shipment
    const shouldCallTool = shipmentNumberMatch && shipmentNumber && 
      (!previousTrackingData || needsRefresh || (isFirstMessage && shipmentNumberMatch));
    
    if (shouldCallTool) {
      // Use new tool structure with executeTool
      toolResult = await trackingTool.func({
        sessionId: userId,
        bearerToken,
        shipmentNumber,
        shipmentType
      });
      
      // Extract data from executeTool result
      if (toolResult.success && toolResult.data) {
        apiResponse = toolResult.data;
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
      const shipmentNum = shipmentNumberMatch ? shipmentNumberMatch[0] : (cachedTrackingData?.input?.shipmentNumber || 'the shipment');
      messages.splice(-1, 0, new HumanMessage(
        `[Tracking Data Context] Here is the tracking data for shipment ${shipmentNum}:\n${JSON.stringify(trackingDataToUse, null, 2)}`
      ));
    }
    
    const response = await llm.invoke(messages);
    let responseText = response.content;
    
    // Clean up response text - remove markdown code blocks and JSON formatting if present
    responseText = responseText.trim();
    if (responseText.startsWith('```json')) {
      responseText = responseText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
      try {
        const parsed = JSON.parse(responseText);
        if (parsed.text) {
          responseText = parsed.text;
        }
      } catch {
        // If parsing fails, use the cleaned text as is
      }
    } else if (responseText.startsWith('```')) {
      responseText = responseText.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    
    // Prepare response
    let result = {
      text: responseText,
      events: [],
      rawData: apiResponse || previousTrackingData
    };

    // Add show_map event if we have tracking data
    if (apiResponse) {
      // Extract data from API response structure
      const status = apiResponse.shipmentMilestone?.[0]?.status || 'Unknown';
      const origin = apiResponse.shipperAddress 
        ? `${apiResponse.shipperAddress.city}, ${apiResponse.shipperAddress.stateCode}`
        : apiResponse.originAirport || 'Unknown';
      const destination = apiResponse.consigneeAddress
        ? `${apiResponse.consigneeAddress.city}, ${apiResponse.consigneeAddress.stateCode}`
        : apiResponse.destinationAirport || 'Unknown';
      
      const summary = {
        status: status,
        origin: origin,
        destination: destination,
      };
      
      result.events.push({
        type: "show_map",
        data: summary
      });
    }

    // Save to memory
    await memory.chatHistory.addMessage(new HumanMessage(message));
    await memory.chatHistory.addMessage(new AIMessage(responseText));

    return result;
  } catch (error) {
    console.error('Error in trackingAgentHandler:', error);
    throw error;
  }
}

