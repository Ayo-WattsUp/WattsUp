// Shared Worker for SSE connection
// 모든 탭이 공유하는 SSE 연결을 관리합니다.

let eventSource = null;
let connectionStatus = 'disconnected';
let locationId = null;
let retryCount = 0;
const maxRetries = 3;
const ports = new Set(); // 연결된 탭들의 포트 저장

// 모든 연결된 탭에 메시지 브로드캐스트
function broadcastToAllTabs(message) {
  ports.forEach(port => {
    try {
      port.postMessage(message);
    } catch (error) {
      console.error('Failed to send message to tab:', error);
      ports.delete(port); // 실패한 포트 제거
    }
  });
}

// SSE 연결 초기화
function initializeSSE() {
  if (!locationId) {
    console.warn('LocationId가 없어서 SSE 연결을 시작할 수 없습니다.');
    return;
  }

  if (eventSource) {
    eventSource.close();
    eventSource = null;
  }

  const sseUrl = `/smart/events?locationId=${locationId}`;
  console.log('🔗 Shared Worker에서 SSE 연결 시도:', sseUrl);

  connectionStatus = 'connecting';
  broadcastToAllTabs({
    type: 'connection_status',
    status: 'connecting'
  });

  eventSource = new EventSource(sseUrl);

  eventSource.onopen = () => {
    console.log('✅ Shared Worker SSE 연결 성공!');
    connectionStatus = 'connected';
    retryCount = 0;

    broadcastToAllTabs({
      type: 'connection_status',
      status: 'connected'
    });
  };

  eventSource.onmessage = (event) => {
    console.log('📨 Shared Worker SSE 메시지 수신:', event.data);

    try {
      const eventData = JSON.parse(event.data);

      // 모든 탭에 이벤트 데이터 브로드캐스트
      broadcastToAllTabs({
        type: 'sse_event',
        data: eventData,
        timestamp: Date.now()
      });

      // localStorage에도 저장하여 새로고침 시에도 데이터 유지
      if (eventData.type === "powerConsumptionReport" && eventData.eventData?.stDeviceId) {
        try {
          // 마지막 누적값 저장
          const savedCumulative = localStorage.getItem("deviceLastCumulativeEnergy");
          const cumulativeData = savedCumulative ? JSON.parse(savedCumulative) : {};
          cumulativeData[eventData.eventData.stDeviceId] = eventData.powerData.energy;
          localStorage.setItem("deviceLastCumulativeEnergy", JSON.stringify(cumulativeData));
        } catch (error) {
          console.error('localStorage 저장 실패:', error);
        }
      }

    } catch (error) {
      console.error('❌ Shared Worker SSE 이벤트 파싱 오류:', error);
    }
  };

  eventSource.onerror = (error) => {
    console.error('❌ Shared Worker SSE 연결 에러:', error);
    connectionStatus = 'disconnected';

    broadcastToAllTabs({
      type: 'connection_status',
      status: 'disconnected'
    });

    if (retryCount < maxRetries) {
      retryCount++;
      console.log(`🔄 Shared Worker SSE 재연결 시도 (${retryCount}/${maxRetries})`);

      setTimeout(() => {
        initializeSSE();
      }, 3000);
    } else {
      console.log('❌ Shared Worker SSE 재연결 최대 시도 횟수 초과');
    }

    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
  };
}

// Shared Worker 메인 이벤트 핸들러
self.onconnect = function(e) {
  const port = e.ports[0];
  ports.add(port);

  console.log('🔌 새로운 탭이 Shared Worker에 연결됨. 총 연결된 탭:', ports.size);

  // 현재 연결 상태를 새로운 탭에 전송
  port.postMessage({
    type: 'connection_status',
    status: connectionStatus
  });

  port.onmessage = function(e) {
    const { type, data } = e.data;

    switch (type) {
      case 'init':
        locationId = data.locationId;
        console.log('📍 LocationId 설정됨:', locationId);

        // 아직 연결되지 않았다면 SSE 연결 시작
        if (connectionStatus === 'disconnected') {
          initializeSSE();
        }
        break;

      case 'ping':
        // 탭이 살아있는지 확인하는 ping
        port.postMessage({
          type: 'pong',
          timestamp: Date.now()
        });
        break;

      default:
        console.log('알 수 없는 메시지 타입:', type);
    }
  };

  port.onclose = function() {
    console.log('📴 탭이 Shared Worker에서 연결 해제됨');
    ports.delete(port);

    console.log('남은 연결된 탭:', ports.size);

    // 모든 탭이 닫혔다면 SSE 연결도 정리
    if (ports.size === 0) {
      console.log('🔌 모든 탭이 닫혔으므로 SSE 연결 정리');
      if (eventSource) {
        eventSource.close();
        eventSource = null;
      }
      connectionStatus = 'disconnected';
      retryCount = 0;
    }
  };

  port.start();
};