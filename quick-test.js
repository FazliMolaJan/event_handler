import axios from 'axios';
import fs from 'fs';

const PROXY_SERVER_URL = 'http://localhost:4000';
const TEST_LOG_FILE = 'test-log.json';

async function quickTest() {
  try {
    const healthResponse = await axios.get(`${PROXY_SERVER_URL}/health`);
    const testLogData = JSON.parse(fs.readFileSync(TEST_LOG_FILE, 'utf8'));
    
    const response = await axios.post(
      `${PROXY_SERVER_URL}/receive-log`,
      testLogData,
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 30000,
      }
    );

  } catch (error) {
    process.exit(1);
  }
}

quickTest();
