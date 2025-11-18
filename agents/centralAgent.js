import dotenv from 'dotenv';
import { initChatModel } from 'langchain';
import { SystemMessage, HumanMessage, AIMessage } from '@langchain/core/messages';
import { CENTRAL_ROUTER_PROMPT } from '../prompts/centralRouter.js';
import { getOrCreateSessionMemory, getSessionData } from '../memory/sessionMemory.js';
import { trackingAgentHandler } from './trackingAgent.js';
import { pickupAgentHandler } from './pickupAgent.js';
import { dashboardAgentHandler } from './dashboardAgent.js';

// Load environment variables
dotenv.config();

// Cache for the initialized LLM model
let llm;

/**
 * Central agent handler that routes user messages to appropriate specialized agents
 * @param {Object} params - Handler parameters
 * @param {string} params.userId - User identifier (also used as sessionId)
 * @param {string} params.message - User message
 * @param {Object} params.memory - Session memory object
 * @param {string} params.bearerToken - Bearer token for API calls
 * @returns {Promise<Object>} JSON response from the appropriate agent or clarification message
 */
export async function centralAgentHandler({ userId, message, memory, bearerToken }) {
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

    // Load session memory (userId is used as sessionId)
    const sessionId = userId;
    const sessionMemory = getOrCreateSessionMemory(sessionId);
    
    // Get session data including tool responses
    const sessionData = getSessionData(sessionId);
    
    // Get conversation history
    const conversationHistory = await sessionMemory.chatHistory.getMessages();
    
    // Filter out system messages from conversation history (they should only be at the start)
    const filteredHistory = conversationHistory.filter(msg => {
      return msg.constructor.name !== 'SystemMessage';
    });
    
    // Check if this is the first message (no conversation history)
    const isFirstMessage = filteredHistory.length === 0;
    
    // If it's the first message, check if it's a greeting or unclear intent
    if (isFirstMessage) {
      const lowerMessage = message.toLowerCase().trim();
      const greetingKeywords = ['hi', 'hello', 'hey', 'help', 'what can you do', 'what do you do', 'start', 'begin'];
      const isGreeting = greetingKeywords.some(keyword => lowerMessage === keyword || lowerMessage.startsWith(keyword + ' ') || lowerMessage.endsWith(' ' + keyword));
      
      // If it's a greeting or very short/unclear message, greet the user
      if (isGreeting || lowerMessage.length < 10) {
        const greetingResponse = {
          text: "Hello! I'm your logistics assistant. I can help you with:\n\n" +
                "📦 **Tracking** - Track shipments, check status, get delivery updates\n" +
                "🚚 **Pickup** - Schedule or cancel pickups\n" +
                "📊 **Dashboard** - View analytics, KPIs, and performance metrics\n\n" +
                "What would you like to do today?",
          events: []
        };
        
        // Save greeting to conversation history
        await memory.chatHistory.addMessage(new HumanMessage(message));
        await memory.chatHistory.addMessage(new AIMessage(greetingResponse.text));
        
        return greetingResponse;
      }
    }
    
    // Combine system prompt and memory injection into a single system message
    const systemContent = `${CENTRAL_ROUTER_PROMPT}

SESSION_MEMORY:
${JSON.stringify(
  {
    toolResponses: sessionData.toolResponses || {},
    lastTool: sessionData.lastTool || null
  },
  null,
  2
)}`;
    
    // Build messages array with system prompt at the start, then conversation history, then current message
    const messages = [
      new SystemMessage(systemContent),
      ...filteredHistory,
      new HumanMessage(message)
    ];

    const response = await llm.invoke(messages);
    const intent = response.content.trim().toLowerCase();

    // Extract just the module name if response contains extra text
    let moduleName = intent;
    if (intent.includes('tracking')) {
      moduleName = 'tracking';
    } else if (intent.includes('pickup')) {
      moduleName = 'pickup';
    } else if (intent.includes('dashboard')) {
      moduleName = 'dashboard';
    } else {
      // Default to tracking if unclear
      moduleName = 'tracking';
    }

    // Route to the appropriate handler based on intent
    switch (moduleName) {
      case 'tracking':
        return await trackingAgentHandler({ userId, message, memory, bearerToken });
      
      case 'pickup':
        return await pickupAgentHandler({ userId, message, memory, bearerToken });
      
      case 'dashboard':
        return await dashboardAgentHandler({ userId, message, memory, bearerToken });
      
      default:
        // Default to tracking if intent is unclear
        return await trackingAgentHandler({ userId, message, memory, bearerToken });
    }
  } catch (error) {
    console.error('Error in centralAgentHandler:', error);
    throw error;
  }
}

