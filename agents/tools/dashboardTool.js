import { z } from "zod";
import { executeTool } from "../../tools/dynamicToolExecutor.js";
import { getOrCreateSessionMemory } from "../../memory/sessionMemory.js";

/**
 * Get default date range for dashboard (past 6 months to today)
 * @returns {Object} Object with startDate and endDate in YYYY-MM-DD format
 */
function getDefaultDateRange() {
  const today = new Date();
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(today.getMonth() - 6);

  // Format dates as YYYY-MM-DD
  const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  return {
    startDate: formatDate(sixMonthsAgo),
    endDate: formatDate(today),
  };
}

/**
 * Dashboard tool for retrieving logistics analytics and metrics
 * Uses dynamicToolExecutor to make API calls with caching and retry logic
 */
export const dashboardTool = {
  name: "dashboard_tool",
  description:
    "Retrieves logistics analytics, KPIs, and performance metrics including total shipments, in transit, on time, and delivered shipments.",

  inputSchema: z.object({
    shipmentMode: z
      .string()
      .optional()
      .describe("Shipment mode (e.g., 'AIR', 'SEA', 'ROAD')"),
    shipmentType: z
      .string()
      .optional()
      .describe(
        "Shipment type (e.g., 'D' for Domestic, 'I' for International)"
      ),
    startDate: z
      .string()
      .optional()
      .describe("Start date in YYYY-MM-DD format"),
    endDate: z.string().optional().describe("End date in YYYY-MM-DD format"),
  }),

  toolConfig: {
    method: "POST",
    url: "https://plgtst.pegasuslogistics.com/api/GetShipmentData",
    bodyParams: ["shipmentMode", "shipmentType", "startDate", "endDate"],
    timeoutMs: 8000,
    retries: 2,
    retryDelayMs: 300,
    responseType: "json",
  },

  /**
   * Execute dashboard tool
   * @param {Object} params - Function parameters
   * @param {string} params.sessionId - Session identifier
   * @param {string} params.bearerToken - Bearer token for API authentication
   * @param {string} [params.shipmentMode="AIR"] - Shipment mode (default: "AIR")
   * @param {string} [params.shipmentType=""] - Shipment type (default: empty string)
   * @param {string} [params.startDate] - Start date in YYYY-MM-DD format
   * @param {string} [params.endDate] - End date in YYYY-MM-DD format
   * @returns {Promise<Object>} Result from executeTool
   */
  func: async ({
    sessionId,
    bearerToken,
    shipmentMode = "AIR",
    shipmentType = "",
    ...params
  }) => {
    const sessionMemory = getOrCreateSessionMemory(sessionId);

    // Get default date range (past 6 months to today) if dates not provided
    const defaultDateRange = getDefaultDateRange();
    const finalStartDate = defaultDateRange.startDate;
    const finalEndDate = defaultDateRange.endDate;

    const inputParams = {
      shipmentMode,
      shipmentType,
      startDate: finalStartDate,
      endDate: finalEndDate,
      ...params,
    };

    console.log("[dashboardTool] inputParams:", inputParams);

    return await executeTool({
      sessionId,
      toolName: "dashboard_tool",
      toolConfig: dashboardTool.toolConfig,
      inputParams,
      sessionMemory,
      bearerToken,
    });
  },
};
