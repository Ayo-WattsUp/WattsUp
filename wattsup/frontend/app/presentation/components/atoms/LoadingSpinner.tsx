import React from 'react';

const DeviceLoader: React.FC = () => {
  const loaderWrapperStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '40px 20px',
    minHeight: '160px',
  };

  return (
    <>
      <style>{`
        @keyframes deviceBounce {
          0% {
            transform: translateY(30px) scaleY(0.7) scaleX(1.1);
          }
          40% {
            transform: translateY(0px) scaleY(1) scaleX(1);
          }
          100% {
            transform: translateY(-15px) scaleY(1.05) scaleX(0.98);
          }
        }

        @keyframes shadowBounce {
          0% {
            transform: translateX(-50%) scaleX(1.3) scaleY(1.2);
            opacity: 0.7;
          }
          40% {
            transform: translateX(-50%) scaleX(1) scaleY(1);
            opacity: 0.5;
          }
          100% {
            transform: translateX(-50%) scaleX(0.4) scaleY(0.6);
            opacity: 0.2;
          }
        }

        .device-item {
          position: relative;
          display: inline-block;
          margin: 0 20px;
        }

        .device-content {
          animation: deviceBounce 0.8s alternate infinite ease-in-out;
        }

        .device-shadow {
          width: 40px;
          height: 6px;
          background: rgba(0, 0, 0, 0.5);
          borderRadius: 50%;
          position: absolute;
          bottom: -25px;
          left: 50%;
          filter: blur(2px);
          animation: shadowBounce 0.8s alternate infinite ease-in-out;
          z-index: 1;
        }
      `}</style>

      <div style={loaderWrapperStyle}>
        {/* TV */}
        <div className="device-item">
          <div className="device-content" style={{ animationDelay: '0s' }}>
            {/* TV 화면과 받침대가 있는 간단한 TV */}
            <div style={{
              width: '50px',
              height: '35px',
              background: 'linear-gradient(145deg, #0f3f6d, #048fd4)',
              border: '2px solid #013461',
              borderRadius: '4px',
              position: 'relative',
              boxShadow: '0 4px 8px rgba(0,0,0,0.3)',
            }}>
              {/* 화면 */}
              <div style={{
                position: 'absolute',
                top: '3px',
                left: '3px',
                right: '3px',
                bottom: '3px',
                background: '#2d3748',
                borderRadius: '2px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '8px',
                color: '#9ca3af'
              }}>
                📺
              </div>
            </div>
            {/* TV 받침대 */}
            <div style={{
              width: '30px',
              height: '4px',
              background: '#013461',
              margin: '2px auto 0',
              borderRadius: '0 0 2px 2px',
            }} />
          </div>
          <div className="device-shadow" style={{ animationDelay: '0s', width: '50px' }} />
        </div>

        {/* 냉장고 */}
        <div className="device-item">
          <div className="device-content" style={{ animationDelay: '0.3s' }}>
            <div style={{
              width: '40px',
              height: '55px',
              background: 'linear-gradient(135deg, #ffffff, #f1f3f4)',
              border: '2px solid #e5e7eb',
              borderRadius: '6px',
              position: 'relative',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            }}>
              {/* 냉동실/냉장실 구분선 */}
              <div style={{
                position: 'absolute',
                top: '35%',
                left: '0',
                right: '0',
                height: '1px',
                background: '#d1d5db',
              }} />
              {/* 손잡이 */}
              <div style={{
                position: 'absolute',
                right: '2px',
                top: '15px',
                width: '2px',
                height: '12px',
                background: '#6b7280',
                borderRadius: '1px',
              }} />
              <div style={{
                position: 'absolute',
                right: '2px',
                bottom: '15px',
                width: '2px',
                height: '12px',
                background: '#6b7280',
                borderRadius: '1px',
              }} />
            </div>
          </div>
          <div className="device-shadow" style={{ animationDelay: '0.3s', width: '40px' }} />
        </div>

        {/* 세탁기 */}
        <div className="device-item">
          <div className="device-content" style={{ animationDelay: '0.6s' }}>
            <div style={{
              width: '45px',
              height: '45px',
              background: 'linear-gradient(145deg, #f0f0f0, #e0e0e0)',
              border: '2px solid #d1d5db',
              borderRadius: '6px',
              position: 'relative',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            }}>
              {/* 세탁기 문 (원형) */}
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: '30px',
                height: '30px',
                border: '2px solid #9ca3af',
                borderRadius: '50%',
                background: 'rgba(255, 255, 255, 0.8)',
              }}>
                {/* 내부 원 */}
                <div style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '20px',
                  height: '20px',
                  border: '1px solid #d1d5db',
                  borderRadius: '50%',
                  background: 'rgba(200, 200, 200, 0.3)',
                }} />
              </div>
              {/* 컨트롤 패널 */}
              <div style={{
                position: 'absolute',
                top: '4px',
                right: '4px',
                width: '8px',
                height: '4px',
                background: '#374151',
                borderRadius: '1px',
              }}>
                <div style={{
                  position: 'absolute',
                  right: '1px',
                  top: '0.5px',
                  width: '2px',
                  height: '3px',
                  background: '#10b981',
                  borderRadius: '50%',
                }} />
              </div>
            </div>
          </div>
          <div className="device-shadow" style={{ animationDelay: '0.6s', width: '45px' }} />
        </div>
      </div>
    </>
  );
};

export default DeviceLoader;