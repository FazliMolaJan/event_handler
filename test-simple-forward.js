import axios from 'axios';

const SERVER_URL = 'http://localhost:4000';

const sampleEventData = {
  event: {
    params: {
      events: [
        {
          data: {
            alarmResult: {
              faces: {
                URL: 'Dev://picture/Streaming/tracks/103/?name=ch00001_0400a590004dd7614000281400002c42c01051d82695b2004c00&size=164160&DEVICE=2&TYPE=0&VSM=0'
              }
            }
          }
        }
      ]
    }
  }
};

async function testEventForwarding() {
  try {
    const response = await axios.post(`${SERVER_URL}/receive-log`, sampleEventData, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });
    
  } catch (error) {
  }
}

async function checkServerHealth() {
  try {
    const response = await axios.get(`${SERVER_URL}/health`);
    return true;
  } catch (error) {
    return false;
  }
}

async function main() {
  const isHealthy = await checkServerHealth();
  if (!isHealthy) {
    process.exit(1);
  }
  
  await testEventForwarding();
}

main();
