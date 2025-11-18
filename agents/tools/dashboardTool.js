import { z } from 'zod';
import { executeTool } from '../../tools/dynamicToolExecutor.js';
import { getOrCreateSessionMemory } from '../../memory/sessionMemory.js';

/**
 * Dashboard tool for retrieving logistics analytics and metrics
 * Uses dynamicToolExecutor to make API calls with caching and retry logic
 */
export const dashboardTool = {
  name: "dashboard_tool",
  description: "Retrieves logistics analytics, KPIs, and performance metrics. Can filter by KPI type and date range.",
  
  inputSchema: z.object({
    kpi: z.string().optional().describe("Specific KPI to retrieve (e.g., 'performance', 'on-time', 'delayed')"),
    range: z.string().optional().describe("Date range for metrics (e.g., 'last_month', 'last_week', 'custom')")
  }),
  
  toolConfig: {
    method: "GET",
    url: "https://api.logistics.example.com/api/dashboard/summary",
    queryParams: ["kpi", "range"],
    timeoutMs: 7000,
    retries: 2,
    retryDelayMs: 300,
    responseType: "json"
  },
  
  /**
   * Execute dashboard tool
   * @param {Object} params - Function parameters
   * @param {string} params.sessionId - Session identifier
   * @param {string} params.bearerToken - Bearer token for API authentication
   * @param {string} [params.kpi] - Specific KPI to retrieve
   * @param {string} [params.range] - Date range for metrics
   * @returns {Promise<Object>} Result from executeTool
   */
  func: async ({ sessionId, bearerToken, ...params }) => {
    const sessionMemory = getOrCreateSessionMemory(sessionId);
    
    return await executeTool({
      sessionId,
      toolName: "dashboard_tool",
      toolConfig: dashboardTool.toolConfig,
      inputParams: params,
      sessionMemory,
      bearerToken
    });
  }
};

