/**
 * Dynamic Tool Executor
 * 
 * Executes HTTP requests based on tool configurations with support for:
 * - URL templating
 * - Query parameters
 * - Request body construction
 * - Header management
 * - Retries with exponential backoff
 * - Timeout handling
 * - Response caching via session memory
 * 
 * Requires Node.js 18+ for built-in fetch, or node-fetch for older versions.
 */

import { saveSessionMemory } from '../memory/sessionMemory.js';

/**
 * Builds a URL from a template string by replacing tokens with values from inputParams
 * @param {string} url - URL template with tokens like {shipmentId}
 * @param {Object} inputParams - Key-value pairs to replace tokens
 * @returns {string} - Resolved URL
 * @throws {Error} - If required token is missing
 */
export function buildUrlFromTemplate(url, inputParams) {
  // Find all tokens in the URL like {tokenName}
  const tokenRegex = /\{([^}]+)\}/g;
  const tokens = [];
  let match;
  
  // Reset regex lastIndex to ensure we find all matches
  tokenRegex.lastIndex = 0;
  while ((match = tokenRegex.exec(url)) !== null) {
    tokens.push(match[1]);
  }
  
  let resolvedUrl = url;
  for (const token of tokens) {
    if (!(token in inputParams)) {
      throw new Error(`Missing required parameter for URL template: ${token}`);
    }
    const value = String(inputParams[token]);
    // Use global replace with regex to replace all occurrences
    const replaceRegex = new RegExp(`\\{${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\}`, 'g');
    resolvedUrl = resolvedUrl.replace(replaceRegex, encodeURIComponent(value));
  }
  
  // Verify all braces are resolved
  if (resolvedUrl.includes('{') || resolvedUrl.includes('}')) {
    const remainingBraces = resolvedUrl.match(/\{[^}]+\}|\}/g);
    if (remainingBraces) {
      throw new Error(`Unresolved template tokens or unmatched braces in URL: ${remainingBraces.join(', ')}`);
    }
  }
  
  return resolvedUrl;
}

/**
 * Merges base headers with runtime headers, resolves templates, and adds bearer token
 * @param {Object} baseHeaders - Static headers from toolConfig
 * @param {Object} inputParams - Parameters to resolve header templates
 * @param {string|null} bearerToken - Optional bearer token to add
 * @returns {Object} - Merged headers object
 */
export function mergeHeaders(baseHeaders = {}, inputParams = {}, bearerToken = null) {
  const headers = { ...baseHeaders };
  
  // Resolve header templates like {{someKey}} from inputParams
  for (const [key, value] of Object.entries(headers)) {
    if (typeof value === 'string' && value.includes('{{')) {
      const templateRegex = /\{\{([^}]+)\}\}/g;
      let resolvedValue = value;
      let match;
      
      while ((match = templateRegex.exec(value)) !== null) {
        const paramKey = match[1];
        if (paramKey in inputParams) {
          resolvedValue = resolvedValue.replace(`{{${paramKey}}}`, String(inputParams[paramKey]));
        }
      }
      headers[key] = resolvedValue;
    }
  }
  
  // Add bearer token if provided and Authorization not already set
  if (bearerToken && !headers.Authorization && !headers.authorization) {
    headers.Authorization = `Bearer ${bearerToken}`;
  }
  
  // Always set Accept header
  if (!headers.Accept && !headers.accept) {
    headers.Accept = 'application/json, text/plain';
  }
  
  return headers;
}

/**
 * Executes an HTTP request based on tool configuration
 * @param {Object} params - Execution parameters
 * @param {string} params.sessionId - Session identifier
 * @param {string} params.toolName - Logical name of the tool
 * @param {Object} params.toolConfig - Tool configuration object
 * @param {Object} params.inputParams - Key-value pairs for templates/body/query
 * @param {string|null} params.bearerToken - Optional bearer token
 * @param {Object|null} params.sessionMemory - Optional session memory instance
 * @param {boolean} params.force - Optional flag to force refresh (skip cache)
 * @returns {Promise<Object>} - Result object with success, status, data, etc.
 */
export async function executeTool({
  sessionId,
  toolName,
  toolConfig,
  inputParams = {},
  bearerToken = null,
  sessionMemory = null,
  force = false
}) {
  const startTime = Date.now();
  let retryCount = 0;
  const maxRetries = toolConfig.retries ?? 2;
  const retryDelayMs = toolConfig.retryDelayMs ?? 300;
  const responseType = toolConfig.responseType ?? 'auto';
  
  // Build request signature for caching
  const requestSignature = JSON.stringify({
    toolName,
    url: toolConfig.url,
    method: toolConfig.method,
    inputParams: Object.keys(inputParams).sort().reduce((acc, key) => {
      acc[key] = inputParams[key];
      return acc;
    }, {})
  });
  
  // Check cache if not forcing refresh
  if (!force && sessionMemory && typeof sessionMemory.getToolResponse === 'function') {
    const cachedResponse = await sessionMemory.getToolResponse(sessionId, requestSignature);
    if (cachedResponse) {
      // Also check toolName-based cache
      if (sessionMemory.toolResponses && sessionMemory.toolResponses[toolName]) {
        const toolResponse = sessionMemory.toolResponses[toolName];
        return {
          ok: true,
          toolName,
          input: toolResponse.input || inputParams,
          output: toolResponse.output,
          ...cachedResponse,
          cached: true,
          elapsedMs: Date.now() - startTime
        };
      }
      // Fallback to requestSignature-based cache
      return {
        ok: cachedResponse.success || true,
        toolName,
        input: inputParams,
        output: cachedResponse.data || cachedResponse.output,
        ...cachedResponse,
        cached: true,
        elapsedMs: Date.now() - startTime
      };
    }
  }
  
  // Build URL
  let url;
  try {
    console.log("Building URL from template:", toolConfig.url);
    console.log("Input params:", JSON.stringify(inputParams, null, 2));
    url = buildUrlFromTemplate(toolConfig.url, inputParams);
    console.log("Built URL:", url);
  } catch (error) {
    console.error("Error building URL template:", error);
    console.error("Template URL:", toolConfig.url);
    console.error("Input params:", JSON.stringify(inputParams, null, 2));
    return {
      ok: false,
      toolName,
      input: inputParams,
      output: null,
      success: false,
      status: null,
      data: null,
      rawText: null,
      headers: null,
      retryCount: 0,
      elapsedMs: Date.now() - startTime,
      error: error.message || String(error)
    };
  }
  
  // Add query parameters
  if (toolConfig.queryParams && toolConfig.queryParams.length > 0) {
    const queryParts = [];
    for (const paramKey of toolConfig.queryParams) {
      if (paramKey in inputParams) {
        const value = inputParams[paramKey];
        queryParts.push(`${encodeURIComponent(paramKey)}=${encodeURIComponent(String(value))}`);
      }
    }
    if (queryParts.length > 0) {
      url += (url.includes('?') ? '&' : '?') + queryParts.join('&');
    }
  }
  
  // Determine param placement
  let paramPlacement = toolConfig.paramPlacement ?? 'auto';
  if (paramPlacement === 'auto') {
    // Check if URL has template tokens
    const hasUrlTokens = /\{[^}]+\}/.test(toolConfig.url);
    if (hasUrlTokens && Object.keys(inputParams).length === 1) {
      paramPlacement = 'path'; // Already handled in URL template
    } else if (['GET', 'HEAD'].includes(toolConfig.method)) {
      paramPlacement = 'query';
    } else {
      paramPlacement = 'body';
    }
  }
  
  // Build request body
  let body = null;
  if (!['GET', 'HEAD'].includes(toolConfig.method)) {
    if (toolConfig.bodyParams && toolConfig.bodyParams.length > 0) {
      const bodyObj = {};
      for (const paramKey of toolConfig.bodyParams) {
        if (paramKey in inputParams) {
          bodyObj[paramKey] = inputParams[paramKey];
        }
      }
      body = JSON.stringify(bodyObj);
    } else if (paramPlacement === 'body' && Object.keys(inputParams).length > 0) {
      // Auto body: include all params not used in URL/query
      const usedParams = new Set([
        ...(toolConfig.urlParams || []),
        ...(toolConfig.queryParams || [])
      ]);
      const bodyObj = {};
      for (const [key, value] of Object.entries(inputParams)) {
        if (!usedParams.has(key)) {
          bodyObj[key] = value;
        }
      }
      if (Object.keys(bodyObj).length > 0) {
        body = JSON.stringify(bodyObj);
      }
    }
  }
  
  // Build headers
  const headers = mergeHeaders(toolConfig.headers, inputParams, bearerToken);
  if (body) {
    headers['Content-Type'] = headers['Content-Type'] || headers['content-type'] || 'application/json';
  }
  console.log("headers", headers);
  // Execute request with retries
  let lastError = null;
  const isRetryableError = (error, status) => {
    if (error) return true; // Network error
    if (status >= 500) return true; // Server error
    return false; // Client error (4xx) - don't retry
  };
  
  while (retryCount <= maxRetries) {
    try {
      const fetchOptions = {
        method: toolConfig.method,
        headers
      };
      
      if (body && !['GET', 'HEAD'].includes(toolConfig.method)) {
        fetchOptions.body = body;
      }
      
      const response = await fetch(url, fetchOptions);
      
      const responseHeaders = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });
      
      // Determine if we should retry
      if (isRetryableError(null, response.status) && retryCount < maxRetries) {
        retryCount++;
        const delay = retryDelayMs * Math.pow(2, retryCount - 1);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      
      // Read response
      const contentType = response.headers.get('content-type') || '';
      let rawText = null;
      let data = null;
      
      if (responseType === 'json' || (responseType === 'auto' && contentType.includes('application/json'))) {
        try {
          rawText = await response.text();
          if (rawText) {
            data = JSON.parse(rawText);
          }
        } catch (parseError) {
          // If JSON parse fails, keep rawText
          rawText = rawText || await response.text();
        }
      } else {
        rawText = await response.text();
      }
      
      const result = {
        success: response.ok,
        status: response.status,
        data,
        rawText,
        headers: responseHeaders,
        retryCount,
        elapsedMs: Date.now() - startTime,
        error: response.ok ? null : `HTTP ${response.status}: ${response.statusText}`
      };
      
      // Cache successful responses using requestSignature (for backward compatibility)
      if (result.success && sessionMemory && typeof sessionMemory.saveToolResponse === 'function') {
        await sessionMemory.saveToolResponse(sessionId, toolName, requestSignature, result);
      }
      
      // Save tool response to sessionMemory.toolResponses for easy access by toolName
      // This happens AFTER receiving responseBody (data)
      if (result.success && sessionMemory && data !== null) {
        // Initialize toolResponses if it doesn't exist
        sessionMemory.toolResponses = sessionMemory.toolResponses || {};
        
        // Save tool response by toolName
        sessionMemory.toolResponses[toolName] = {
          input: inputParams,
          output: data, // responseBody
          timestamp: Date.now()
        };
        
        // Update lastTool
        sessionMemory.lastTool = toolName;
        
        // Persist session memory
        await saveSessionMemory(sessionId, sessionMemory);
      }
      
      // Return full tool result with new structure
      return {
        ok: result.success,
        toolName,
        input: inputParams,
        output: data, // responseBody
        ...result // Include all other fields (status, rawText, headers, etc.)
      };
      
    } catch (error) {
      lastError = error;
      
      // Check if it's a retryable error
      if (isRetryableError(error, null) && retryCount < maxRetries) {
        retryCount++;
        const delay = retryDelayMs * Math.pow(2, retryCount - 1);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      
      // Not retryable or max retries reached
      break;
    }
  }
  
  // All retries exhausted or non-retryable error
  return {
    ok: false,
    toolName,
    input: inputParams,
    output: null,
    success: false,
    status: null,
    data: null,
    rawText: null,
    headers: null,
    retryCount,
    elapsedMs: Date.now() - startTime,
    error: lastError ? lastError.message : 'Request failed after retries'
  };
}

// Example usage and test
// Run with: node tools/dynamicToolExecutor.js
if (import.meta.url.endsWith(process.argv[1]?.replace(/\\/g, '/')) || process.argv[1]?.includes('dynamicToolExecutor.js')) {
  (async () => {
    console.log('Running dynamicToolExecutor example...\n');
    
    // Example: Call httpbin.org with query params and custom header
    const exampleConfig = {
      method: 'GET',
      url: 'https://httpbin.org/get',
      queryParams: ['q', 'test'],
      headers: {
        'X-Custom': '{{xCustom}}',
        'User-Agent': 'dynamicToolExecutor/1.0'
      },
      timeoutMs: 5000,
      retries: 1
    };
    
    const exampleParams = {
      q: 'test',
      test: 'value',
      xCustom: 'hello-world'
    };
    
    try {
      const result = await executeTool({
        sessionId: 'demo_session',
        toolName: 'demo_httpbin',
        toolConfig: exampleConfig,
        inputParams: exampleParams,
        bearerToken: null,
        sessionMemory: null,
        force: false
      });
      
      console.log('Result:', JSON.stringify(result, null, 2));
    } catch (error) {
      console.error('Error:', error);
    }
  })();
}

/*
 * Example usage from app.js or other modules:
 * 
 * import { executeTool } from "./tools/dynamicToolExecutor.js";
 * import { getOrCreateSessionMemory } from "./memory/sessionMemory.js";
 * 
 * const mem = getOrCreateSessionMemory("demo_user");
 * const result = await executeTool({
 *   sessionId: "demo_user",
 *   toolName: "demo_httpbin",
 *   toolConfig: {
 *     method: "GET",
 *     url: "https://httpbin.org/get",
 *     queryParams: ["q"],
 *     headers: { "X-Custom": "{{xCustom}}" },
 *     timeoutMs: 5000,
 *     retries: 1
 *   },
 *   inputParams: { q: "test", xCustom: "hello" },
 *   bearerToken: null,
 *   sessionMemory: mem
 * });
 * 
 * console.log(result);
 */

