import express from 'express';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const app = express();
const PORT = 4000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BACKEND_CONFIG = {
  baseURL: 'http://localhost:5000/api',
  eventHandlerEndpoint: '/event-handler/handle',
};

// Directories for logs
const logsDir = path.join(__dirname, 'logs');
const insightLogsDir = path.join(__dirname, 'insightlogs');

// Create directories if not exist
[logsDir, insightLogsDir].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir);
});

app.use(express.json());

async function forwardToBackend(eventData) {
  try {
    console.log('📤 Forwarding event data to backend API...');
    
    const response = await axios.post(
      `${BACKEND_CONFIG.baseURL}${BACKEND_CONFIG.eventHandlerEndpoint}`,
      eventData,
      {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      }
    );

    console.log('✅ Successfully forwarded to backend:', response.status);
    return response.data;
  } catch (error) {
    console.error('❌ Failed to forward to backend:', error.response?.data || error.message);
    throw error;
  }
}

// Log full raw event data to logs directory
function logFullData(eventData, timestamp) {
  try {
    const date = timestamp.split('T')[0];
    const logPath = path.join(logsDir, `events-${date}.log`);
    const logEntry = {
      timestamp,
      receivedAt: new Date().toISOString(),
      event: eventData,
    };
    fs.appendFileSync(logPath, JSON.stringify(logEntry, null, 2) + ',\n');
    console.log(`📝 Logged full event data to: ${path.basename(logPath)}`);
  } catch (error) {
    console.error('❌ Error writing to log file:', error);
  }
}

// Log full event data to insightlogs directory (no extraction, just full event)
function logInsightData(eventData, timestamp) {
  try {
    const logEntry = {
      timestamp,
      receivedAt: new Date().toISOString(),
      event: eventData,
    };

    const logDate = timestamp.split('T')[0];
    const logPath = path.join(insightLogsDir, `insight-events-${logDate}.log`);
    fs.appendFileSync(logPath, JSON.stringify(logEntry, null, 2) + ',\n');
    console.log(`🔍 Logged full event to: ${path.basename(logPath)}`);
  } catch (error) {
    console.error('❌ Error writing to insight log file:', error);
  }
}


// POST endpoint for receiving Hikvision events (like Live API)
app.post('/hikvision-events', async (req, res) => {
  const timestamp = new Date().toISOString();
  const eventData = req.body;

  try {
    // Validate event data structure (like Live API)
    if (!eventData || Object.keys(eventData).length === 0) {
      throw new Error('No event data received');
    }

    console.log('📨 Received event at:', timestamp);
    console.log('📋 Event data received:', {
      hasEventData: !!eventData,
      hasParams: !!eventData?.params,
      hasEvents: !!eventData?.params?.events,
      eventCount: eventData?.params?.events?.length || 0,
    });

    // Save full event log
    logFullData(eventData, timestamp);

    // Save full event to insight logs (no extraction)
    logInsightData(eventData, timestamp);

    // Forward the complete eventData to backend in the expected format
    // Backend now handles both formats:
    // Format 1: Deeply nested logData structure
    // Format 2: Direct event structure
    
    let backendPayload;
    
    if (eventData.logData) {
      // Format 1: Deeply nested logData structure
      // Pass the entire structure as-is since backend can now handle nested logData
      console.log('📋 Processing Format 1: Nested logData structure');
      backendPayload = {
        timestamp: timestamp,
        receivedAt: new Date().toISOString(),
        logData: eventData.logData
      };
    } else if (eventData.event) {
      // Format 2: Direct event structure
      console.log('📋 Processing Format 2: Direct event structure');
      backendPayload = {
        timestamp: timestamp,
        receivedAt: new Date().toISOString(),
        event: eventData.event
      };
    } else if (eventData.params && eventData.params.events) {
      // Format 3: Direct params structure (new format)
      console.log('📋 Processing Format 3: Direct params structure');
      backendPayload = {
        timestamp: timestamp,
        receivedAt: new Date().toISOString(),
        event: {
          method: "OnEventNotify",
          params: eventData.params,
          isHistory: 0
        }
      };
    } else {
      throw new Error('No valid event data found (neither logData, event, nor params)');
    }
    
    const backendResponse = await forwardToBackend(backendPayload);

    // Respond with success
    res.status(200).json({
      status: 'success',
      timestamp,
      message: 'Event data received and forwarded successfully',
      eventCount: eventData?.params?.events?.length || 0,
      backendResponse,
    });
  } catch (err) {
    const error = err instanceof Error ? err : new Error('Unknown error');
    console.error('❌ Failed to process event:', error.message);
    res.status(500).json({
      status: 'error',
      message: error.message,
      timestamp,
    });
  }
});

// POST endpoint for receiving events via /receive-log (alternative endpoint)
app.post('/receive-log', async (req, res) => {
  const timestamp = new Date().toISOString();
  const eventData = req.body;

  try {
    // Validate event data structure
    if (!eventData || Object.keys(eventData).length === 0) {
      throw new Error('No event data received');
    }

    console.log('📨 Received event at:', timestamp);
    console.log('📋 Event data received:', {
      hasEventData: !!eventData,
      hasParams: !!eventData?.params,
      hasEvents: !!eventData?.params?.events,
      eventCount: eventData?.params?.events?.length || 0,
      hasLogData: !!eventData?.logData,
      hasEvent: !!eventData?.event,
      dataKeys: Object.keys(eventData)
    });

    // Save full event log
    logFullData(eventData, timestamp);

    // Save full event to insight logs (no extraction)
    logInsightData(eventData, timestamp);

    // Forward the complete eventData to backend in the expected format
    // Backend now handles both formats:
    // Format 1: Deeply nested logData structure
    // Format 2: Direct event structure
    
    let backendPayload;
    
    if (eventData.logData) {
      // Format 1: Deeply nested logData structure
      console.log('📋 Processing Format 1: Nested logData structure');
      backendPayload = {
        timestamp: timestamp,
        receivedAt: new Date().toISOString(),
        logData: eventData.logData
      };
    } else if (eventData.event) {
      // Format 2: Direct event structure
      console.log('📋 Processing Format 2: Direct event structure');
      backendPayload = {
        timestamp: timestamp,
        receivedAt: new Date().toISOString(),
        event: eventData.event
      };
    } else if (eventData.params && eventData.params.events) {
      // Format 3: Direct params structure (new format)
      console.log('📋 Processing Format 3: Direct params structure');
      backendPayload = {
        timestamp: timestamp,
        receivedAt: new Date().toISOString(),
        event: {
          method: "OnEventNotify",
          params: eventData.params,
          isHistory: 0
        }
      };
    } else {
      throw new Error('No valid event data found (neither logData, event, nor params)');
    }
    
    const backendResponse = await forwardToBackend(backendPayload);

    // Respond with success
    res.status(200).json({
      status: 'success',
      timestamp,
      message: 'Event data received and forwarded successfully',
      eventCount: eventData?.params?.events?.length || 0,
      backendResponse,
    });
  } catch (err) {
    const error = err instanceof Error ? err : new Error('Unknown error');
    console.error('❌ Failed to process event:', error.message);
    res.status(500).json({
      status: 'error',
      message: error.message,
      timestamp,
    });
  }
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Event Handler Proxy',
    backend: `${BACKEND_CONFIG.baseURL}${BACKEND_CONFIG.eventHandlerEndpoint}`,
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Event Handler Proxy Server running at http://localhost:${PORT}`);
  console.log(`📡 Forwarding to backend: ${BACKEND_CONFIG.baseURL}${BACKEND_CONFIG.eventHandlerEndpoint}`);
  console.log(`📥 Endpoints:`);
  console.log(`   - POST http://localhost:${PORT}/hikvision-events`);
  console.log(`   - POST http://localhost:${PORT}/receive-log`);
  console.log(`🏥 Health check: GET http://localhost:${PORT}/health`);
  console.log(`📁 Logs directory: ${logsDir}`);
  console.log(`🔍 Insight logs directory: ${insightLogsDir}`);
});
