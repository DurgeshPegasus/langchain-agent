import { z } from 'zod';
import { executeTool } from '../../tools/dynamicToolExecutor.js';
import { getOrCreateSessionMemory } from '../../memory/sessionMemory.js';
import { locationTool } from './locationTool.js';

/**
 * Tracking tool for retrieving shipment tracking information
 * Uses dynamicToolExecutor to make API calls with caching and retry logic
 */
export const trackingTool = {
  name: "tracking_tool",
  description: "Tracks shipment using shipmentNumber and shipmentType. Returns shipment status, origin, destination, and estimated delivery.",
  
  inputSchema: z.object({
    shipmentNumber: z.string().describe("Shipment number (mandatory) - e.g., 23545859"),
    shipmentType: z.enum(["D", "I"]).optional().default("D").describe("Shipment type: 'D' for Domestic (default), 'I' for International")
  }),
  
  toolConfig: {
    method: "GET",
    url: "https://plgtst.pegasuslogistics.com/api/GetShipmentTrackDetails/{shipmentType}/{shipmentNumber}",
    urlParams: ["shipmentType", "shipmentNumber"],
    timeoutMs: 8000,
    retries: 2,
    retryDelayMs: 300,
    responseType: "json"
  },
  
  /**
   * Execute tracking tool
   * @param {Object} params - Function parameters
   * @param {string} params.sessionId - Session identifier
   * @param {string} params.bearerToken - Bearer token for API authentication
   * @param {string} params.shipmentNumber - Shipment number (mandatory)
   * @param {string} [params.shipmentType="D"] - Shipment type: "D" for Domestic (default), "I" for International
   * @returns {Promise<Object>} Result from executeTool
   */
  func: async ({ sessionId, bearerToken, shipmentNumber, shipmentType = "D", ...params }) => {
    const sessionMemory = getOrCreateSessionMemory(sessionId);
    
    // Validate shipmentNumber is provided
    if (!shipmentNumber) {
      return {
        success: false,
        status: null,
        data: null,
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
    
    console.log("inputParams", inputParams);
    
    // Call tracking API
    const trackingResult = await executeTool({
      sessionId,
      toolName: "tracking_tool",
      toolConfig: trackingTool.toolConfig,
      inputParams,
      sessionMemory,
      bearerToken
    });
    
    // If tracking failed, return the error
    if (!trackingResult.success) {
      return trackingResult;
    }
    
    // Call location API to get coordinates (graceful failure)
    let locationCoordinates = [];
    try {
      const locationResult = await locationTool.func({
        sessionId,
        bearerToken,
        shipmentNumber,
        shipmentType: validShipmentType
      });
      
      if (locationResult.success && locationResult.data) {
        locationCoordinates = Array.isArray(locationResult.data.locationCoordinates) ? locationResult.data.locationCoordinates : [];
      }
    } catch (error) {
      console.warn('Failed to fetch location coordinates, using empty array:', error);
      locationCoordinates = [];
    }
    
    // Add locationCoordinates to the tracking data
    const enrichedData = {
      ...trackingResult.data,
      locationCoordinates: locationCoordinates
    };
    
    // Return enriched tracking result
    return {
      ...trackingResult,
      data: enrichedData
    };
  }
};

