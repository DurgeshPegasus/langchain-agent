import dotenv from "dotenv";
import { initChatModel } from "langchain";
import {
  SystemMessage,
  HumanMessage,
  AIMessage,
} from "@langchain/core/messages";
import { DASHBOARD_SYSTEM_PROMPT } from "../prompts/dashboardAssistant.js";
import {
  getOrCreateSessionMemory,
  getSessionData,
} from "../memory/sessionMemory.js";
import { dashboardTool } from "./tools/dashboardTool.js";

// Load environment variables
dotenv.config();

// Cache for the initialized LLM model
let llm;

/**
 * Get in-transit status list
 * Note: In frontend, this comes from statusList API filtered by intransit === true
 * Here we use a hardcoded fallback list since we don't have access to statusList API
 * @param {Array} statusList - Optional status list from API (if available)
 * @returns {string[]} Array of in-transit status descriptions
 */
function getInTransitStatusList(statusList = null) {
  // If statusList is provided and has data, filter for intransit === true
  if (statusList && Array.isArray(statusList) && statusList.length > 0) {
    const intransitStatuses = statusList
      .filter((status) => status.intransit === true)
      .map((status) => status.statusDescription);

    if (intransitStatuses.length > 0) {
      return intransitStatuses;
    }
  }

  // Fallback to default in-transit statuses (matching InTransitDomStatus)
  return ["In Transit", "Out for Delivery", "Picked Up", "Departed", "Arrived"];
}

/**
 * Calculate shipment metrics from shipment array
 * Matches the frontend calculateCounts logic but only returns the 4 required metrics
 * @param {Array} allShipments - Array of shipment objects
 * @param {Array} statusList - Optional status list from API for dynamic in-transit statuses
 * @returns {Object} Calculated metrics
 */
function calculateShipmentMetrics(allShipments, statusList = null) {
  if (!Array.isArray(allShipments) || allShipments.length === 0) {
    return {
      totalShipments: 0,
      inTransit: 0,
      onTime: 0,
      delivered: 0,
    };
  }

  // Get in-transit status list (dynamic from API or fallback)
  const intransitStatusList = getInTransitStatusList(statusList);

  let totalCount = 0;
  let intransitCount = 0;
  let deliveredCount = 0;
  let onTimeCount = 0;

  // Single pass over allShipments (matching frontend logic)
  for (const shipment of allShipments) {
    totalCount++;

    const isDelivery = shipment.shipmentType === "D";
    const isInbound = shipment.shipmentType === "I";
    const status = shipment.status || "";
    const statusCode = shipment.statusCode || "";
    const podDateTime =
      shipment.podDateTime && !shipment.podDateTime.includes("1900-01-01")
        ? shipment.podDateTime
        : null;
    const requestedDeliveryDate = shipment.requestedDeliveryDate || null;

    // Calculate in-transit count (matching frontend logic exactly)
    // For delivery shipments: check if status is in intransitStatusList (case-insensitive)
    // For inbound shipments: check if no POD date and statusCode is not DCA, DCF, or DLV
    const normalizedStatus = status.trim();
    const isInTransitDelivery =
      isDelivery &&
      intransitStatusList.some(
        (intransitStatus) =>
          intransitStatus.trim().toLowerCase() ===
          normalizedStatus.toLowerCase()
      );
    const isInTransitInbound =
      isInbound && !podDateTime && !["DCA", "DCF", "DLV"].includes(statusCode);

    if (isInTransitDelivery || isInTransitInbound) {
      intransitCount++;
    }

    // Calculate delivered count (matching frontend logic exactly)
    if (
      (isDelivery && ["Delivered", "Rated"].includes(status)) ||
      (isInbound && podDateTime)
    ) {
      deliveredCount++;
    }

    // Calculate on-time count (matching frontend logic exactly)
    // Only counts delivered shipments where POD date is on or before requested delivery date
    if (
      podDateTime &&
      requestedDeliveryDate &&
      podDateTime <= requestedDeliveryDate
    ) {
      onTimeCount++;
    }
  }

  const result = {
    totalShipments: totalCount,
    inTransit: intransitCount,
    onTime: onTimeCount,
    delivered: deliveredCount,
  };

  // Debug logging (can be removed in production)
  if (intransitCount === 0 && totalCount > 0) {
    console.log(
      "[calculateShipmentMetrics] Debug: No in-transit shipments found"
    );
    console.log(
      "[calculateShipmentMetrics] intransitStatusList:",
      intransitStatusList
    );
    console.log("[calculateShipmentMetrics] Sample shipment:", {
      shipmentType: allShipments[0]?.shipmentType,
      status: allShipments[0]?.status,
      statusCode: allShipments[0]?.statusCode,
      podDateTime: allShipments[0]?.podDateTime,
    });
  }

  return result;
}

/**
 * Generate a concise summary of the response text
 * @param {string} text - The full response text to summarize
 * @param {Object} llmInstance - The LLM instance to use for summarization
 * @returns {Promise<string>} A concise summary of the text
 */
async function generateSummary(text, llmInstance) {
  try {
    if (!text || text.trim().length === 0) {
      return "";
    }

    // If text is already short (less than 100 characters), return as is
    if (text.length <= 100) {
      return text;
    }

    const summaryPrompt = `Please provide a concise summary of the following text in 1-2 sentences. Keep it brief and focused on the key information:

${text}

Summary:`;

    const summaryResponse = await llmInstance.invoke([
      new HumanMessage(summaryPrompt),
    ]);

    const summary = summaryResponse.content.trim();
    return summary;
  } catch (error) {
    console.warn("Failed to generate summary:", error);
    // Fallback: return first 150 characters if summary generation fails
    return text.length > 150 ? text.substring(0, 150) + "..." : text;
  }
}

/**
 * Generate event data based on event type and dashboard data
 * @param {string} eventType - Event type from Claude's response
 * @param {Object} apiResponse - Dashboard API response (may contain shipments array or pre-calculated metrics)
 * @returns {Object} Event object with type and data
 */
function generateEventData(eventType, apiResponse) {
  // Check if apiResponse has a shipments array, calculate metrics
  let metrics = {};

  // Extract statusList if available (for dynamic in-transit status determination)
  const statusList = apiResponse?.statusList || apiResponse?.statuses || null;

  if (Array.isArray(apiResponse)) {
    // If response is directly an array of shipments
    metrics = calculateShipmentMetrics(apiResponse, statusList);
  } else if (
    Array.isArray(apiResponse.shipments) ||
    Array.isArray(apiResponse.data)
  ) {
    // If response has shipments or data array
    const shipments = apiResponse.shipments || apiResponse.data;
    metrics = calculateShipmentMetrics(shipments, statusList);
  } else if (
    apiResponse.totalShipments !== undefined ||
    apiResponse.total !== undefined
  ) {
    // If response already has calculated metrics, use them
    metrics = {
      totalShipments: apiResponse.totalShipments || apiResponse.total || 0,
      inTransit: apiResponse.inTransit || apiResponse.inTransitShipments || 0,
      onTime: apiResponse.onTime || apiResponse.onTimeDeliveries || 0,
      delivered: apiResponse.delivered || apiResponse.deliveredShipments || 0,
    };
  } else {
    // Fallback: try to calculate from any array in the response
    const shipments = Object.values(apiResponse).find(
      (value) =>
        Array.isArray(value) &&
        value.length > 0 &&
        value[0]?.shipmentType !== undefined // Likely shipments array
    );
    if (shipments) {
      metrics = calculateShipmentMetrics(shipments, statusList);
    } else {
      // Default to zero if we can't find shipments
      metrics = {
        totalShipments: 0,
        inTransit: 0,
        onTime: 0,
        delivered: 0,
      };
    }
  }

  const eventDataMap = {
    show_dashboard_chart: {
      totalShipments: metrics.totalShipments,
      inTransit: metrics.inTransit,
      onTime: metrics.onTime,
      delivered: metrics.delivered,
    },
  };

  return {
    type: eventType,
    data: eventDataMap[eventType] || {},
  };
}

/**
 * Dashboard agent handler for logistics analytics
 * Uses LLM with system prompt to handle dashboard requests intelligently
 * @param {Object} params - Handler parameters
 * @param {string} params.userId - User identifier
 * @param {string} params.message - User message
 * @param {Object} params.memory - Session memory object
 * @param {string} params.bearerToken - Bearer token for API calls
 * @returns {Promise<Object>} Response object with text, events, and rawData
 */
export async function dashboardAgentHandler({
  userId,
  message,
  memory,
  bearerToken,
}) {
  try {
    // Initialize model if not already initialized
    if (!llm) {
      const apiKey =
        process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY;
      llm = await initChatModel("claude-sonnet-4-5-20250929", {
        temperature: 0.7,
        timeout: 30,
        max_tokens: 1000,
        anthropicApiKey: apiKey,
      });
    }

    // Load session memory and get tool responses
    const sessionId = userId;
    const sessionMemory = getOrCreateSessionMemory(sessionId);
    const sessionData = getSessionData(sessionId);

    // Check for cached dashboard tool response
    const cachedDashboardData =
      sessionMemory.toolResponses?.dashboard_tool ||
      sessionData.toolResponses?.dashboard_tool;

    // Check if this is the first message
    const chatHistory = await memory.chatHistory.getMessages();
    const isFirstMessage = chatHistory.length === 0;

    // Check if user is asking for metrics/analytics (do this early to handle first message correctly)
    const lowerMessage = message.toLowerCase();
    const metricKeywords = [
      "performance",
      "stats",
      "summary",
      "kpi",
      "metrics",
      "analytics",
      "dashboard",
      "shipment",
      "show",
      "view",
      "display",
    ];
    const isMetricRequest = metricKeywords.some((keyword) =>
      lowerMessage.includes(keyword)
    );

    // Check if refresh is needed
    const needsRefresh =
      message.toLowerCase().includes("refresh") ||
      message.toLowerCase().includes("update");

    // Check memory for previous dashboard data
    let previousDashboardData = null;
    if (cachedDashboardData && cachedDashboardData.output) {
      previousDashboardData = cachedDashboardData.output;
    }

    // If first message and no metric request detected, greet the user
    if (isFirstMessage && !isMetricRequest && !cachedDashboardData) {
      const greetingText =
        "Hello! I can help you view logistics analytics and metrics. What metric would you like to see? You can ask for performance, stats, summary, or KPIs.";
      return {
        text: greetingText,
        summary: greetingText, // Short enough to use as summary
        events: [],
        rawData: null,
      };
    }

    // Determine if we need to call the tool
    let apiResponse = null;
    let toolResult = null;

    // Call the tool if:
    // 1. User is asking for metrics AND (no cached data OR refresh requested)
    // 2. OR we have a metric request but no cached data
    const shouldCallTool =
      isMetricRequest &&
      (!previousDashboardData || needsRefresh || !cachedDashboardData);

    if (shouldCallTool) {
      // Use new tool structure with executeTool
      toolResult = await dashboardTool.func({
        sessionId: userId,
        bearerToken,
      });

      // Extract data from executeTool result
      if (toolResult.success && toolResult.data) {
        apiResponse = toolResult.data;
      } else if (toolResult.success && toolResult.rawText) {
        // Try to parse rawText as JSON if data is not available
        try {
          apiResponse = JSON.parse(toolResult.rawText);
        } catch {
          apiResponse = {
            error: toolResult.error || "Failed to parse response",
          };
        }
        const errorText =
          toolResult.error ||
          "I couldn't retrieve dashboard metrics at this time. Please try again later.";
      } else {
        // Tool call failed
        return {
          text: errorText,
          summary: errorText,
          events: [],
          rawData: null,
        };
      }

      // Store in memory for future reference
      if (apiResponse) {
        await memory.chatHistory.addMessage(
          new HumanMessage(`Dashboard data: ${JSON.stringify(apiResponse)}`)
        );
      }
    } else if (previousDashboardData) {
      // Use cached data from memory for follow-up questions
      apiResponse = previousDashboardData;
    } else if (cachedDashboardData && cachedDashboardData.output) {
      // Fallback: use cached data if previousDashboardData wasn't set
      apiResponse = cachedDashboardData.output;
    }

    // Get conversation history (filter out system messages)
    const conversationHistory = await memory.chatHistory.getMessages();
    const filteredHistory = conversationHistory.filter((msg) => {
      return msg.constructor.name !== "SystemMessage";
    });

    // Build system message with SESSION_MEMORY injection
    const systemContent = `${DASHBOARD_SYSTEM_PROMPT}

SESSION_MEMORY:
${JSON.stringify(
  {
    toolResponses: sessionData.toolResponses || {},
    lastTool: sessionData.lastTool || null,
  },
  null,
  2
)}`;

    // Build messages array with system prompt, conversation history, and current message
    const messages = [
      new SystemMessage(systemContent),
      ...filteredHistory,
      new HumanMessage(message),
    ];

    // Calculate metrics first so we can pass accurate numbers to LLM
    const dashboardDataToUse = apiResponse || previousDashboardData;
    let calculatedMetrics = null;

    if (dashboardDataToUse) {
      // Calculate metrics from the data
      const event = generateEventData(
        "show_dashboard_chart",
        dashboardDataToUse
      );
      calculatedMetrics = event.data;

      // Add dashboard data with calculated metrics to the context
      messages.splice(
        -1,
        0,
        new HumanMessage(
          `[Dashboard Data Context] Here is the dashboard data and calculated metrics:\n${JSON.stringify(
            {
              rawData: dashboardDataToUse,
              calculatedMetrics: calculatedMetrics,
            },
            null,
            2
          )}\n\nIMPORTANT: Use the calculatedMetrics values (totalShipments, inTransit, delivered, onTime) in your response. Do NOT count from rawData.`
        )
      );
    }

    const response = await llm.invoke(messages);
    let responseContent = response.content.trim();

    // Clean up response - remove markdown code blocks if present
    if (responseContent.startsWith("```json")) {
      responseContent = responseContent
        .replace(/^```json\s*/, "")
        .replace(/\s*```$/, "");
    } else if (responseContent.startsWith("```")) {
      responseContent = responseContent
        .replace(/^```\s*/, "")
        .replace(/\s*```$/, "");
    }

    // Parse Claude's JSON response
    let responseText = "";
    let eventTypes = [];

    try {
      const parsed = JSON.parse(responseContent);
      responseText = parsed.text || responseContent;
      eventTypes = parsed.events || [];
    } catch (error) {
      // If JSON parsing fails, use the content as plain text
      console.warn("Failed to parse Claude response as JSON:", error);
      responseText = responseContent;
      // Fallback: generate show_dashboard_chart for initial dashboard request
      if (apiResponse && isMetricRequest) {
        eventTypes = ["show_dashboard_chart"];
      }
    }

    // Generate event objects with data based on Claude's event types
    // Always use calculated metrics (not LLM-generated values) to ensure accuracy
    const dashboardDataForEvents = apiResponse || previousDashboardData;
    const events = [];

    // Calculate metrics once to ensure consistency
    let finalCalculatedMetrics = calculatedMetrics;
    if (!finalCalculatedMetrics && dashboardDataForEvents) {
      const tempEvent = generateEventData(
        "show_dashboard_chart",
        dashboardDataForEvents
      );
      finalCalculatedMetrics = tempEvent.data;
    }

    // If we have dashboard data and event types from LLM, generate events
    if (dashboardDataForEvents && eventTypes.length > 0) {
      for (const eventType of eventTypes) {
        // Ensure eventType is a string (not an object)
        const typeString =
          typeof eventType === "string"
            ? eventType
            : eventType?.type || "show_dashboard_chart";

        if (typeString === "show_dashboard_chart" && finalCalculatedMetrics) {
          // Override with calculated metrics to ensure accuracy
          events.push({
            type: typeString,
            data: finalCalculatedMetrics,
          });
        } else {
          const event = generateEventData(typeString, dashboardDataForEvents);
          events.push(event);
        }
      }
    } else if (
      dashboardDataForEvents &&
      isMetricRequest &&
      eventTypes.length === 0
    ) {
      // Fallback: if we have data but no events from LLM, generate show_dashboard_chart event
      if (finalCalculatedMetrics) {
        events.push({
          type: "show_dashboard_chart",
          data: finalCalculatedMetrics,
        });
      } else {
        const event = generateEventData(
          "show_dashboard_chart",
          dashboardDataForEvents
        );
        events.push(event);
      }
    }

    // Generate summary of the response text
    const summary = await generateSummary(responseText, llm);

    // Prepare response
    let result = {
      text: responseText,
      summary: summary,
      events: events,
      rawData: apiResponse || previousDashboardData,
    };

    // Save to memory
    await memory.chatHistory.addMessage(new HumanMessage(message));
    await memory.chatHistory.addMessage(new AIMessage(responseText));

    return result;
  } catch (error) {
    console.error("Error in dashboardAgentHandler:", error);
    throw error;
  }
}
