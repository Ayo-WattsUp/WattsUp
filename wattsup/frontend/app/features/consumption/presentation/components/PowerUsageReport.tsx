import React, { useState } from "react";
import { usePowerUsageReport } from "../../application/hooks/usePowerUsageReport";

export const PowerUsageReport: React.FC = () => {
  const [days, setDays] = useState(7);
  const { data, loading, error, refetch } = usePowerUsageReport(days);

  if (loading) {
    return <div>전력 사용량 데이터를 불러오는 중...</div>;
  }

  if (error) {
    return (
      <div>
        <p>오류: {error}</p>
        <button onClick={refetch}>다시 시도</button>
      </div>
    );
  }

  if (!data) {
    return <div>데이터가 없습니다.</div>;
  }

  return (
    <div>
      <h2>전력 사용량 조회</h2>

      <div>
        <label>
          조회 일수:
          <input
            type="number"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            min="1"
            max="365"
          />
        </label>
        <button onClick={refetch}>조회</button>
      </div>

      <div>
        <h3>조회 기간</h3>
        <p>시작일: {data.data.range.from}</p>
        <p>종료일: {data.data.range.to}</p>
        <p>요청 일수: {data.data.range.daysRequested}</p>
        <p>실제 데이터 일수: {data.data.range.daysAvailable}</p>
        <p>타임존: {data.data.timezone}</p>
      </div>

      <div>
        <h3>전체 요약</h3>
        <p>총 전력 사용량: {data.data.summary.totalWh} Wh</p>
        <p>기기 개수: {data.data.summary.deviceCount}</p>
      </div>

      <div>
        <h3>기기별 상세 정보</h3>
        {data.data.devices.map((device) => (
          <div
            key={device.deviceId}
            style={{
              border: "1px solid #ccc",
              margin: "10px",
              padding: "10px",
            }}
          >
            <h4>{device.deviceName || "기기명 없음"}</h4>
            <p>모델명: {device.modelName || "모델명 없음"}</p>
            <p>제조사: {device.manufacturer || "제조사 없음"}</p>
            <p>총 사용량: {device.totalWh} Wh</p>

            <div>
              <h5>일별 사용량</h5>
              {device.daily.map((daily) => (
                <div key={daily.date}>
                  <span>
                    {daily.date}: {daily.energyWh} Wh ({daily.source})
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
