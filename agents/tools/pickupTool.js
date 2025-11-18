import { z } from 'zod';
import { executeTool } from '../../tools/dynamicToolExecutor.js';
import { getOrCreateSessionMemory } from '../../memory/sessionMemory.js';

/**
 * Pickup tool for scheduling or cancelling pickups
 * Uses dynamicToolExecutor to make API calls with caching and retry logic
 */
export const pickupTool = {
  name: "pickup_tool",
  description: "Schedules or cancels pickup requests. For scheduling, provide date, time, and location. For cancelling, provide pickup_id.",
  
  inputSchema: z.object({
    action: z.enum(["schedule", "cancel"]).describe("Action to perform: 'schedule' or 'cancel'"),
    date: z.string().optional().describe("Pickup date (YYYY-MM-DD or MM/DD/YYYY)"),
    time: z.string().optional().describe("Pickup time (HH:MM or HH:MM AM/PM)"),
    location: z.string().optional().describe("Pickup location or address"),
    pickup_id: z.string().optional().describe("Pickup ID for cancellation")
  }),
  
  toolConfig: {
    method: "POST",
    url: "https://api.logistics.example.com/pickup/schedule",
    bodyParams: ["date", "time", "location", "action", "pickup_id"],
    timeoutMs: 10000,
    retries: 2,
    retryDelayMs: 300,
    responseType: "json"
  },
  
  /**
   * Execute pickup tool
   * @param {Object} params - Function parameters
   * @param {string} params.sessionId - Session identifier
   * @param {string} params.bearerToken - Bearer token for API authentication
   * @param {string} params.action - Action to perform: "schedule" or "cancel"
   * @param {string} [params.date] - Pickup date (required for schedule)
   * @param {string} [params.time] - Pickup time (required for schedule)
   * @param {string} [params.location] - Pickup location (required for schedule)
   * @param {string} [params.pickup_id] - Pickup ID (required for cancel)
   * @returns {Promise<Object>} Result from executeTool
   */
  func: async ({ sessionId, bearerToken, action, ...params }) => {
    const sessionMemory = getOrCreateSessionMemory(sessionId);
    
    // Adjust URL based on action
    let toolConfig = { ...pickupTool.toolConfig };
    
    if (action === "cancel") {
      // For cancel, use pickup_id in URL if provided
      if (params.pickup_id) {
        toolConfig = {
          ...toolConfig,
          url: `https://api.logistics.example.com/pickup/${params.pickup_id}/cancel`,
          bodyParams: ["action"] // Only send action in body for cancel
        };
      } else {
        toolConfig = {
          ...toolConfig,
          url: "https://api.logistics.example.com/pickup/cancel",
          bodyParams: ["action", "pickup_id"]
        };
      }
    } else {
      // For schedule, use the default config
      toolConfig = {
        ...toolConfig,
        bodyParams: ["action", "date", "time", "location"]
      };
    }
    
    const inputParams = {
      action,
      ...params
    };
    
    return await executeTool({
      sessionId,
      toolName: "pickup_tool",
      toolConfig,
      inputParams,
      sessionMemory,
      bearerToken
    });
  }
};

