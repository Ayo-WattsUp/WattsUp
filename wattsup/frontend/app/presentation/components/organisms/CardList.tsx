import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import IconBox from "../atoms/IconBox";
import ChartAppliances from "../molecules/ChartAppliances";
import UsageButtons from "../molecules/UsageButtons";
import RecommendAlert from "./RecommendAlert";

interface DevicePatternData {
  weeklyAverageHours: number;
  mostUsedDay: { day: string; usage: number };
  efficiency: string;
  peakTime: string;
}

interface CardListProps {
  deviceName: string;
  hasAlert?: boolean;
  deviceId?: number; // deviceId 추가
  category?: string; // category 추가
  isSingleDevice?: boolean; // 단일 기기 여부 추가
  devicePatternData?: DevicePatternData;
  onClick?: () => void;
  className?: string;
}

export default function CardList({
  deviceName,
  hasAlert = false,
  deviceId = 1, // 기본값 설정
  category = "AirConditioner", // 기본값 설정
  isSingleDevice = false, // 기본값 설정
  devicePatternData,
  // onClick,
  className = "",
}: CardListProps) {
  const [isExpanded, setIsExpanded] = useState(isSingleDevice);
  const [showAlert, setShowAlert] = useState(hasAlert);

  const handleToggle = () => {
    setIsExpanded(!isExpanded);
  };

  const handleRecommendClick = () => {
    // Recommend 페이지로 이동하면서 productId=2052로 하드코딩
    window.location.href = `/recommend?productId=2052`;
  };

  const handleCloseAlert = () => {
    setShowAlert(false);
  };

  return (
    <div
      className={className}
      style={{
        width: "100%",
        backgroundColor: "white",
        borderRadius: "12px",
        padding: "12px 16px",
        boxSizing: "border-box",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
        marginBottom: "8px",
        transition: "height 0.3s ease-in-out",
      }}
    >
      {/* 카드 헤더 */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          cursor: "pointer",
          marginBottom: isExpanded ? "16px" : "0",
        }}
        onClick={handleToggle}
      >
        <IconBox hasAlert={hasAlert} category={category} />
        <div style={{ flex: 1 }}>
          <span
            style={{
              fontSize: "16px",
              fontWeight: "500",
              color: "#333",
              fontFamily: "Paperlogy-5Medium",
            }}
          >
            {deviceName}
          </span>
        </div>
        {isExpanded ? (
          <ChevronUp size={20} color="#666" />
        ) : (
          <ChevronDown size={20} color="#666" />
        )}
      </div>

      {/* 확장된 내용 */}
      {isExpanded && (
        <>
          {/* showAlert가 True일 때만 RecommendAlert 표시 */}
          {showAlert && (
            <div style={{ marginBottom: "16px" }}>
              <RecommendAlert
                text="노후화가 예상되는 기기입니다. 기기 추천을 받으시겠습니까?"
                buttonText="바로 보기"
                onButtonClick={handleRecommendClick}
                onClose={handleCloseAlert}
              />
            </div>
          )}

          {/* UsageButtons 추가 */}
          {devicePatternData && (
            <div style={{ marginBottom: "16px" }}>
              <UsageButtons
                weeklyAverageHours={devicePatternData.weeklyAverageHours}
                mostUsedDay={devicePatternData.mostUsedDay.day}
                mostUsedDevice={deviceName}
                efficiency={devicePatternData.efficiency}
                peakTime={devicePatternData.peakTime}
                isDeviceView={true}
              />
            </div>
          )}

          {/* ChartAppliances 직접 포함 */}
          <ChartAppliances
            deviceId={deviceId}
            deviceName={deviceName}
            category={category}
          />
        </>
      )}
    </div>
  );
}
