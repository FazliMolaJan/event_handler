import axios from 'axios';

const PROXY_SERVER_URL = 'http://localhost:4000';

async function simpleTest() {
  try {
    const testLogData = {
      event: {
        params: {
          events: [{
            eventId: "test-123",
            srcIndex: "188",
            data: {
              alarmResult: {
                faces: {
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
        timeout: 10000,
      }
    );

  } catch (error) {
    process.exit(1);
  }
}

simpleTest();
