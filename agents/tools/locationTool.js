import { z } from 'zod';
import { executeTool } from '../../tools/dynamicToolExecutor.js';
import { getOrCreateSessionMemory } from '../../memory/sessionMemory.js';

/**
 * Location tool for retrieving shipment location coordinates
 * Uses dynamicToolExecutor to make API calls with caching and retry logic
 */
export const locationTool = {
  name: "location_tool",
  description: "Retrieves shipment location coordinates for map visualization. Returns array of location points.",
  
  inputSchema: z.object({
    shipmentNumber: z.string().describe("Shipment number (mandatory) - e.g., 23545853"),
    shipmentType: z.enum(["D", "I"]).optional().default("D").describe("Shipment type: 'D' for Domestic (default), 'I' for International")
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
  
  /**
   * Execute location tool
   * @param {Object} params - Function parameters
   * @param {string} params.sessionId - Session identifier
   * @param {string} params.bearerToken - Bearer token for API authentication
   * @param {string} params.shipmentNumber - Shipment number (mandatory)
   * @param {string} [params.shipmentType="D"] - Shipment type: "D" for Domestic (default), "I" for International
   * @returns {Promise<Object>} Result from executeTool with location coordinates
   */
  func: async ({ sessionId, bearerToken, shipmentNumber, shipmentType = "D", ...params }) => {
    const sessionMemory = getOrCreateSessionMemory(sessionId);
    
    // Validate shipmentNumber is provided
    if (!shipmentNumber) {
      return {
        success: false,
        status: null,
        data: [],
        rawText: null,
        headers: null,
        retryCount: 0,
        elapsedMs: 0,
        error: "shipmentNumber is required"
      };
    }
    
    // Ensure shipmentType is either "D" or "I", default to "D"
    const validShipmentType = (shipmentType === "I" || shipmentType === "i") ? "I" : "D";
    
    const inputParams = {
      shipmentType: validShipmentType,
      shipmentNumber: String(shipmentNumber),
      ...params
    };
    
    try {
      const result = await executeTool({
        sessionId,
        toolName: "location_tool",
        toolConfig: locationTool.toolConfig,
        inputParams,
        sessionMemory,
        bearerToken
      });

      console.log("result", result);
      
      // If successful, return the result
      if (result.success && result.data) {
        return result;
      }
      
      // If failed, return empty array for locationCoordinates
      console.warn('Location API failed, returning empty coordinates:', result.error);
      return {
        success: true, // Mark as success to not break the flow
        status: result.status,
        data: [], // Empty array as fallback
        rawText: result.rawText,
        headers: result.headers,
        retryCount: result.retryCount,
        elapsedMs: result.elapsedMs,
        error: null // Clear error since we're handling it gracefully
      };
    } catch (error) {
      // If exception occurs, return empty array
      console.warn('Location API exception, returning empty coordinates:', error);
      return {
        success: true, // Mark as success to not break the flow
        status: null,
        data: [], // Empty array as fallback
        rawText: null,
        headers: null,
        retryCount: 0,
        elapsedMs: 0,
        error: null // Clear error since we're handling it gracefully
      };
    }
  }
};

