import dotenv from 'dotenv';
import { initChatModel } from 'langchain';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { DASHBOARD_SYSTEM_PROMPT } from '../prompts/dashboardAssistant.js';
import { dashboardTool } from './tools/dashboardTool.js';

// Load environment variables
dotenv.config();

// Cache for the initialized LLM model
let llm;

/**
 * Dashboard agent handler for logistics analytics
 * @param {Object} params - Handler parameters
 * @param {string} params.message - User message
 * @param {Object} params.memory - Session memory object
 * @param {string} params.bearerToken - Bearer token for API calls
 * @returns {Promise<Object>} Response object with text and optional events
 */
export async function dashboardAgentHandler({ userId, message, memory, bearerToken }) {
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

    // Check if this is the first message by checking memory history
    const chatHistory = await memory.chatHistory.getMessages();
    const isFirstMessage = chatHistory.length === 0;
    
    if (isFirstMessage) {
      return {
        text: "Hello! I can help you view logistics analytics and metrics. What metric would you like to see? You can ask for performance, stats, summary, or KPIs.",
        events: []
      };
    }
    
    const lowerMessage = message.toLowerCase();
    
    // Check if user is asking for metrics/analytics
    const metricKeywords = ['performance', 'stats', 'summary', 'kpi', 'metrics', 'analytics'];
    const isMetricRequest = metricKeywords.some(keyword => lowerMessage.includes(keyword));
    
    if (isMetricRequest) {
      // Call dashboardTool to get metrics using new tool structure
      const toolResult = await dashboardTool.func({
        sessionId: userId,
        bearerToken
      });
      
      // Extract data from executeTool result
      const metricsData = toolResult.success && toolResult.data ? toolResult.data : null;
      
      if (!metricsData) {
        return {
          text: "I couldn't retrieve metrics at this time. Please try again later.",
          events: []
        };
      }
      
      // Transform flat object into metrics array with proper labels
      const metrics = [
        { metric: "On-time Deliveries", value: metricsData.onTime },
        { metric: "Delayed Shipments", value: metricsData.delayed },
        { metric: "Total Shipments", value: metricsData.totalShipments },
        { metric: "Average Transit Time", value: metricsData.avgTransitTime }
      ];
      
      // Get top 3 metrics
      const topMetrics = metrics.slice(0, 3);
      
      if (topMetrics.length === 0) {
        return {
          text: "I couldn't retrieve any metrics at this time. Please try again later.",
          events: []
        };
      }
      
      // Build text summary with top 3 metrics
      const metricTexts = topMetrics.map((metric, index) => {
        return `${index + 1}. ${metric.metric}: ${metric.value}`;
      });
      
      const textSummary = `Here are the top metrics:\n${metricTexts.join('\n')}`;
      
      // Create events for each metric
      const events = topMetrics.map(metric => ({
        type: "show_dashboard_chart",
        data: {
          metric: metric.metric,
          value: metric.value
        }
      }));
      
      return {
        text: textSummary,
        events: events
      };
    }
    
    // If not a metric request, ask what they want to see
    return {
      text: "I can show you logistics analytics and metrics. Please ask for performance, stats, summary, or KPIs to view dashboard data.",
      events: []
    };
  } catch (error) {
    console.error('Error in dashboardAgentHandler:', error);
    throw error;
  }
}

