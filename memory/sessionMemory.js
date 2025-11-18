import { InMemoryChatMessageHistory } from '@langchain/core/chat_history';

// Map to store userId → memory instances
const userMemories = new Map();

// Map to store session tool responses: sessionId → { toolResponses: { requestSignature: responseObj } }
// Note: This is in-memory storage. For production, consider persisting to Redis, MongoDB, or a database
// to survive server restarts and enable distributed caching.
const userSessions = new Map();

/**
 * Get or create session memory for a user
 * @param {string} userId - The user ID
 * @returns {Object} - The memory instance for the user with chatHistory property
 */
export function getOrCreateSessionMemory(userId) {
  // If user memory exists, sync toolResponses and return it
  if (userMemories.has(userId)) {
    const memory = userMemories.get(userId);
    // Sync toolResponses from session storage
    const session = userSessions.get(userId);
    if (session && session.toolResponses) {
      // Extract toolName-based entries (those that have input/output structure)
      const toolNameEntries = {};
      for (const [key, value] of Object.entries(session.toolResponses)) {
        if (value && typeof value === 'object' && 'input' in value && 'output' in value) {
          toolNameEntries[key] = value;
        }
      }
      memory.toolResponses = toolNameEntries;
      memory.lastTool = session.lastTool;
    }
    return memory;
  }

  // Create a simple memory object compatible with BufferMemory interface
  // Using InMemoryChatMessageHistory from @langchain/core
  const chatHistory = new InMemoryChatMessageHistory();
  
  // Check if session data exists and sync toolResponses
  let initialToolResponses = {};
  let initialLastTool = null;
  const session = userSessions.get(userId);
  if (session && session.toolResponses) {
    // Extract toolName-based entries
    for (const [key, value] of Object.entries(session.toolResponses)) {
      if (value && typeof value === 'object' && 'input' in value && 'output' in value) {
        initialToolResponses[key] = value;
      }
    }
    initialLastTool = session.lastTool;
  }
  
  const memory = {
    chatHistory: chatHistory,
    returnMessages: true,
    memoryKey: 'chat_history',
    toolResponses: initialToolResponses, // Direct access to tool responses by toolName
    lastTool: initialLastTool, // Track the last tool executed
    // Add tool response methods to memory object
    saveToolResponse: async (sessionId, toolName, requestSignature, responseObj) => {
      return await saveToolResponse(sessionId, toolName, requestSignature, responseObj);
    },
    getToolResponse: async (sessionId, requestSignature) => {
      return await getToolResponse(sessionId, requestSignature);
    },
    listToolResponses: async (sessionId) => {
      return await listToolResponses(sessionId);
    }
  };

  userMemories.set(userId, memory);
  return memory;
}

/**
 * Save a tool response to session memory for caching
 * @param {string} sessionId - Session identifier
 * @param {string} toolName - Logical name of the tool
 * @param {string} requestSignature - Deterministic key derived from request (e.g., JSON.stringify({toolName, url, method, sorted params}))
 * @param {Object} responseObj - The response object returned by executeTool (entire object)
 * @returns {Promise<boolean>} - True on success
 */
export async function saveToolResponse(sessionId, toolName, requestSignature, responseObj) {
  try {
    if (!userSessions.has(sessionId)) {
      userSessions.set(sessionId, { toolResponses: {}, lastTool: null });
    }
    
    const session = userSessions.get(sessionId);
    if (!session.toolResponses) {
      session.toolResponses = {};
    }
    
    session.toolResponses[requestSignature] = responseObj;
    session.lastTool = { toolName, requestSignature, timestamp: Date.now() };
    return true;
  } catch (error) {
    console.error('Error saving tool response:', error);
    return false;
  }
}

/**
 * Retrieve a saved tool response from session memory
 * @param {string} sessionId - Session identifier
 * @param {string} requestSignature - The request signature used when saving
 * @returns {Promise<Object|null>} - Saved response object or null if not found
 */
export async function getToolResponse(sessionId, requestSignature) {
  try {
    const session = userSessions.get(sessionId);
    if (!session || !session.toolResponses) {
      return null;
    }
    
    return session.toolResponses[requestSignature] || null;
  } catch (error) {
    console.error('Error getting tool response:', error);
    return null;
  }
}

/**
 * List all saved tool responses for a session
 * @param {string} sessionId - Session identifier
 * @returns {Promise<Array>} - Array of { requestSignature, responseObj } objects
 */
export async function listToolResponses(sessionId) {
  try {
    const session = userSessions.get(sessionId);
    if (!session || !session.toolResponses) {
      return [];
    }
    
    return Object.entries(session.toolResponses).map(([requestSignature, responseObj]) => ({
      requestSignature,
      responseObj
    }));
  } catch (error) {
    console.error('Error listing tool responses:', error);
    return [];
  }
}

/**
 * Get session data including tool responses and last tool
 * @param {string} sessionId - Session identifier
 * @returns {Object} - Session data with toolResponses and lastTool
 */
export function getSessionData(sessionId) {
  try {
    const session = userSessions.get(sessionId);
    if (!session) {
      return { toolResponses: {}, lastTool: null };
    }
    
    // Extract toolName-based entries (those with input/output structure)
    const toolResponses = {};
    if (session.toolResponses) {
      for (const [key, value] of Object.entries(session.toolResponses)) {
        if (value && typeof value === 'object' && 'input' in value && 'output' in value) {
          toolResponses[key] = value;
        }
      }
    }
    
    // Extract lastTool - ensure it's a string (toolName) if it's an object
    let lastTool = session.lastTool || null;
    if (lastTool && typeof lastTool === 'object' && lastTool.toolName) {
      lastTool = lastTool.toolName;
    }
    
    return {
      toolResponses: toolResponses,
      lastTool: lastTool
    };
  } catch (error) {
    console.error('Error getting session data:', error);
    return { toolResponses: {}, lastTool: null };
  }
}

/**
 * Save session memory object to persistent storage
 * @param {string} sessionId - Session identifier
 * @param {Object} memoryObj - Memory object to save
 * @returns {Promise<boolean>} - True on success
 */
export async function saveSessionMemory(sessionId, memoryObj) {
  try {
    // Ensure session exists in userSessions
    if (!userSessions.has(sessionId)) {
      userSessions.set(sessionId, { toolResponses: {}, lastTool: null });
    }
    
    const session = userSessions.get(sessionId);
    
    // Sync toolResponses from memory object to session storage
    if (memoryObj.toolResponses) {
      // Merge toolResponses - preserve existing requestSignature-based entries
      if (!session.toolResponses) {
        session.toolResponses = {};
      }
      
      // Update toolResponses with toolName-based entries
      for (const [toolName, toolData] of Object.entries(memoryObj.toolResponses)) {
        // Store both by toolName (for easy lookup) and preserve requestSignature-based storage
        session.toolResponses[toolName] = toolData;
      }
    }
    
    // Update lastTool - store as string (toolName) or object, depending on what's provided
    if (memoryObj.lastTool !== undefined && memoryObj.lastTool !== null) {
      // If it's a string (toolName), store it directly
      // If it's an object, extract the toolName or store the whole object
      if (typeof memoryObj.lastTool === 'string') {
        session.lastTool = memoryObj.lastTool;
      } else if (typeof memoryObj.lastTool === 'object' && memoryObj.lastTool.toolName) {
        session.lastTool = memoryObj.lastTool.toolName;
      } else {
        session.lastTool = memoryObj.lastTool;
      }
    }
    
    return true;
  } catch (error) {
    console.error('Error saving session memory:', error);
    return false;
  }
}

/**
 * Production Note:
 * 
 * The current implementation stores tool responses in-memory using JavaScript Maps.
 * This means:
 * - Data is lost on server restart
 * - Data is not shared across multiple server instances
 * - Memory usage grows over time
 * 
 * For production use, consider:
 * 
 * 1. Redis (recommended for caching):
 *    - Use Redis hash: HSET session:{sessionId}:tools {requestSignature} {responseObj}
 *    - Set TTL: EXPIRE session:{sessionId}:tools 3600
 *    - Fast lookups, automatic expiration
 * 
 * 2. MongoDB:
 *    - Store documents: { sessionId, toolName, requestSignature, responseObj, createdAt }
 *    - Index on sessionId and requestSignature
 *    - TTL index on createdAt for auto-cleanup
 * 
 * 3. PostgreSQL/MySQL:
 *    - Table: tool_responses (session_id, tool_name, request_signature, response_data, created_at)
 *    - Index on (session_id, request_signature)
 *    - Periodic cleanup job for old responses
 * 
 * Example Redis implementation:
 * 
 *   import redis from 'redis';
 *   const client = redis.createClient();
 *   
 *   async function saveToolResponse(sessionId, toolName, requestSignature, responseObj) {
 *     await client.hSet(`session:${sessionId}:tools`, requestSignature, JSON.stringify(responseObj));
 *     await client.expire(`session:${sessionId}:tools`, 3600); // 1 hour TTL
 *     return true;
 *   }
 *   
 *   async function getToolResponse(sessionId, requestSignature) {
 *     const data = await client.hGet(`session:${sessionId}:tools`, requestSignature);
 *     return data ? JSON.parse(data) : null;
 *   }
 */

