import React, { useState, useEffect } from "react";
import ProfileImage from "../atoms/ProfileImage";
import CodeDisplay from "../atoms/CodeDisplay";
import DateDisplay from "../atoms/DateDisplay";

interface ProfileCardProps {
  profileData?: {
    houseName?: string;
    email?: string;
    houseCode?: string;
    createdAt?: string;
    profileImageUrl?: string;
  };
  isLoading?: boolean;
  error?: Error | null;
  onImageError?: () => void;
}

export default function ProfileCard({
  profileData,
  isLoading,
  error,
  onImageError,
}: ProfileCardProps) {
  const [showMockData, setShowMockData] = useState(false);

  // 목업 데이터
  const mockProfileData = {
    houseName: "우리집",
    email: "test@wattsup.com",
    houseCode: "SS1AF2",
    createdAt: "2025-09-26",
    profileImageUrl: undefined,
  };

  // 3초 후 목업 데이터 표시
  useEffect(() => {
    if (isLoading) {
      const timer = setTimeout(() => {
        setShowMockData(true);
      }, 3000);

      return () => clearTimeout(timer);
    } else {
      setShowMockData(false);
    }
  }, [isLoading]);

  // 로딩 중이고 3초가 지나지 않았을 때
  if (isLoading && !showMockData) {
    return (
      <div
        style={{
          height: "210px",
          padding: "15px",
          background:
            "linear-gradient(245deg,rgb(80, 241, 252) 10%,rgb(41, 159, 255) 70%,rgb(86, 127, 252) 100%)",
          borderRadius: "15px",
          margin: "10px",
          color: "white",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {/* 상단 - 프로필 이미지만 표시 */}
        <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
          <div
            style={{
              width: "120px",
              height: "120px",
              borderRadius: "50%",
              backgroundColor: "rgba(255, 255, 255, 0.9)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
              position: "relative",
            }}
          />
          <div>
            <div
              style={{
                fontSize: "24px",
                fontFamily: "Paperlogy-6SemiBold, sans-serif",
                marginBottom: "5px",
                color: "white",
              }}
            >
              로딩 중입니다.
            </div>
          </div>
        </div>

        {/* 하단 - 빈 공간 */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "end",
          }}
        >
          <div style={{ width: "100px", height: "30px" }} />
          <div style={{ width: "80px", height: "20px" }} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          height: "210px",
          padding: "15px",
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          borderRadius: "15px",
          margin: "10px",
          color: "white",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            height: "100%",
          }}
        >
          <div
            style={{
              fontSize: "16px",
              fontFamily: "Paperlogy-4Regular, sans-serif",
              color: "white",
            }}
          >
            프로필 정보를 불러올 수 없습니다
          </div>
        </div>
      </div>
    );
  }

  // 실제 데이터 또는 목업 데이터 사용
  const displayData = profileData || mockProfileData;

  return (
    <div
      style={{
        height: "210px",
        padding: "15px",
        background:
          "linear-gradient(245deg,rgb(80, 241, 252) 10%,rgb(41, 159, 255) 70%,rgb(86, 127, 252) 100%)",
        borderRadius: "15px",
        margin: "10px",
        color: "white",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* 상단 - 프로필 이미지와 기본 정보 */}
      <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
        <ProfileImage
          src={displayData?.profileImageUrl}
          onError={onImageError}
          size={120}
        />
        <div>
          <div
            style={{
              fontSize: "24px",
              fontFamily: "Paperlogy-6SemiBold, sans-serif",
              marginBottom: "5px",
              color: "white",
            }}
          >
            {displayData?.houseName || "사용자"}
          </div>
          <div
            style={{
              fontSize: "14px",
              fontFamily: "Paperlogy-4Regular, sans-serif",
              opacity: 0.9,
              color: "white",
            }}
          >
            {displayData?.email}
          </div>
        </div>
      </div>

      {/* 하단 - 하우스 코드와 가입일 */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "end",
        }}
      >
        <CodeDisplay
          code={displayData?.houseCode || "H09Z2K"}
          onCopy={() => alert("하우스 코드가 복사되었습니다.")}
        />
        <DateDisplay date={displayData?.createdAt || "2025-08-01"} />
      </div>
    </div>
  );
}
