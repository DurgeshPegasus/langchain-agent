import dotenv from 'dotenv';
import { initChatModel } from 'langchain';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { PICKUP_SYSTEM_PROMPT } from '../prompts/pickupAssistant.js';
import { pickupTool } from './tools/pickupTool.js';

// Load environment variables
dotenv.config();

// Cache for the initialized LLM model
let llm;

/**
 * Pickup agent handler for scheduling or cancelling pickups
 * @param {Object} params - Handler parameters
 * @param {string} params.message - User message
 * @param {Object} params.memory - Session memory object
 * @param {string} params.bearerToken - Bearer token for API calls
 * @returns {Promise<Object>} Response object with text and optional events
 */
export async function pickupAgentHandler({ userId, message, memory, bearerToken }) {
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

    const lowerMessage = message.toLowerCase();
    
    // Check if user wants to schedule a pickup
    if (lowerMessage.includes('schedule')) {
      // Extract date, time, and location from message if available
      // Simple pattern matching - can be enhanced with LLM extraction
      const dateMatch = message.match(/\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4}|\d{1,2}-\d{1,2}-\d{4}/);
      const timeMatch = message.match(/\d{1,2}:\d{2}\s*(am|pm)?/i);
      
      // Try to extract location (look for common location keywords or addresses)
      let location = null;
      const locationKeywords = ['at', 'from', 'address', 'location', 'pickup'];
      for (const keyword of locationKeywords) {
        const keywordIndex = lowerMessage.indexOf(keyword);
        if (keywordIndex !== -1) {
          // Extract text after the keyword
          const afterKeyword = message.substring(keywordIndex + keyword.length).trim();
          // Take first reasonable chunk (up to 100 chars or until next sentence)
          location = afterKeyword.split(/[.!?]/)[0].trim().substring(0, 100);
          if (location) break;
        }
      }
      
      // If required information is missing, ask for it
      if (!dateMatch || !timeMatch || !location) {
        const missing = [];
        if (!dateMatch) missing.push('date');
        if (!timeMatch) missing.push('time');
        if (!location) missing.push('location/address');
        
        return {
          text: `To schedule a pickup, I need the following information: ${missing.join(', ')}. Please provide: date, time, and pickup location/address.`,
          events: []
        };
      }
      
      // Call pickupTool to schedule using new tool structure
      const toolResult = await pickupTool.func({
        sessionId: userId,
        bearerToken,
        action: 'schedule',
        date: dateMatch[0],
        time: timeMatch[0],
        location: location
      });
      
      // Extract data from executeTool result
      const result = toolResult.success && toolResult.data ? toolResult.data : null;
      
      return {
        text: result?.message || `Pickup scheduled successfully for ${dateMatch[0]} at ${timeMatch[0]} from ${location}.`,
        events: result?.pickup_id ? [
          {
            type: "show_pickup_summary",
            data: {
              pickup_id: result.pickup_id,
              status: result.status || "scheduled"
            }
          }
        ] : []
      };
    }
    
    // Check if user wants to cancel a pickup
    if (lowerMessage.includes('cancel')) {
      // Extract pickup ID (6+ digit number or alphanumeric ID)
      const pickupIdMatch = message.match(/\b[A-Z0-9]{6,}\b/i) || message.match(/\b\d{6,}\b/);
      
      if (!pickupIdMatch) {
        return {
          text: "To cancel a pickup, please provide the pickup ID or reference number.",
          events: []
        };
      }
      
      const pickupId = pickupIdMatch[0];
      
      // Call pickupTool to cancel using new tool structure
      const toolResult = await pickupTool.func({
        sessionId: userId,
        bearerToken,
        action: 'cancel',
        pickup_id: pickupId
      });
      
      // Extract data from executeTool result
      const result = toolResult.success && toolResult.data ? toolResult.data : null;
      
      return {
        text: result?.message || `Pickup ${pickupId} has been cancelled successfully.`,
        events: [
          {
            type: "show_pickup_summary",
            data: {
              pickup_id: pickupId,
              status: result?.status || "cancelled"
            }
          }
        ]
      };
    }
    
    // Default greeting if neither schedule nor cancel is mentioned
    return {
      text: "Hello! I can help you manage pickups. Would you like to schedule a new pickup or cancel an existing one? Please let me know what you'd like to do.",
      events: []
    };
  } catch (error) {
    console.error('Error in pickupAgentHandler:', error);
    throw error;
  }
}

