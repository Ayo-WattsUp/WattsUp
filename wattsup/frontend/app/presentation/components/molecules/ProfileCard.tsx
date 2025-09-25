import React from "react";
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
  error?: any;
  onImageError?: () => void;
}

export default function ProfileCard({
  profileData,
  isLoading,
  error,
  onImageError,
}: ProfileCardProps) {
  if (isLoading) {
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
            프로필 정보를 불러오는 중...
          </div>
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
      {/* 상단 - 프로필 이미지와 기본 정보 */}
      <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
        <ProfileImage
          src={profileData?.profileImageUrl}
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
            {profileData?.houseName || "사용자"}
          </div>
          <div
            style={{
              fontSize: "14px",
              fontFamily: "Paperlogy-4Regular, sans-serif",
              opacity: 0.9,
              color: "white",
            }}
          >
            {profileData?.email}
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
          code={profileData?.houseCode || "H09Z2K"}
          onCopy={() => alert("하우스 코드가 복사되었습니다.")}
        />
        <DateDisplay date={profileData?.createdAt || "2025-08-01"} />
      </div>
    </div>
  );
}
