import axios from 'axios';
import fs from 'fs';

const PROXY_SERVER_URL = 'http://localhost:4000';

async function testUrlReplacement() {
  try {
    const testLogData = {
      event: {
        params: {
          events: [{
            eventId: "test-123",
            srcIndex: "36",
            data: {
              alarmResult: {
                faces: {
                  URL: "Dev://picture/Streaming/tracks/103/?name=ch00001_0400a590004dd7614000281400002c42c01051d82695b2004c00&size=164160&DEVICE=2&TYPE=0&VSM=0",
                  faceRect: {
                    height: 0.07,
                    width: 0.041,
                    x: 0.453,
                    y: 0.2
                  }
                }
              }
            }
          }]
        }
      }
    };

    const response = await axios.post(
      `${PROXY_SERVER_URL}/receive-log`,
      testLogData,
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 60000,
      }
    );

  } catch (error) {
    process.exit(1);
  }
}

testUrlReplacement();
