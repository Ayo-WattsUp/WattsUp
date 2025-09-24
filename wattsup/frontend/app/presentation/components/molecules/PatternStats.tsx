// import React from 'react';

interface PatternStatsProps {
  weeklyAverageHours: number;
  mostUsedDay: { day: string; usage: number };
  mostUsedDevice: { deviceName: string; usage: number };
}

export default function PatternStats({
  weeklyAverageHours,
  mostUsedDay,
  mostUsedDevice,
}: PatternStatsProps) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        backgroundColor: "#f8f9fa",
        borderRadius: "12px",
        padding: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      <div
        style={{
          fontSize: "18px",
          fontFamily: "Paperlogy-6SemiBold",
          fontWeight: "600",
          color: "#333",
          marginBottom: "8px",
        }}
      >
        지난 주 사용 패턴 분석
      </div>

      {/* 주간 평균 사용시간 */}
      <div
        style={{
          backgroundColor: "white",
          borderRadius: "8px",
          padding: "12px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div
          style={{
            fontSize: "14px",
            fontFamily: "Paperlogy-4Regular",
            color: "#666",
          }}
        >
          평균 사용시간
        </div>
        <div
          style={{
            fontSize: "16px",
            fontFamily: "Paperlogy-6SemiBold",
            fontWeight: "600",
            color: "#333",
          }}
        >
          {weeklyAverageHours}시간
        </div>
      </div>

      {/* 가장 많이 사용한 요일 */}
      <div
        style={{
          backgroundColor: "white",
          borderRadius: "8px",
          padding: "12px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div
          style={{
            fontSize: "14px",
            fontFamily: "Paperlogy-4Regular",
            color: "#666",
          }}
        >
          가장 많이 사용한 날
        </div>
        <div
          style={{
            fontSize: "16px",
            fontFamily: "Paperlogy-6SemiBold",
            fontWeight: "600",
            color: "#007bff",
          }}
        >
          {mostUsedDay.day}요일
        </div>
      </div>

      {/* 가장 많이 사용한 기기 */}
      <div
        style={{
          backgroundColor: "white",
          borderRadius: "8px",
          padding: "12px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div
          style={{
            fontSize: "14px",
            fontFamily: "Paperlogy-4Regular",
            color: "#666",
          }}
        >
          가장 많이 사용한 기기
        </div>
        <div
          style={{
            fontSize: "16px",
            fontFamily: "Paperlogy-6SemiBold",
            fontWeight: "600",
            color: "#28a745",
          }}
        >
          {mostUsedDevice.deviceName.replace(/삼성|LG/g, "").trim()}
        </div>
      </div>
    </div>
  );
}
