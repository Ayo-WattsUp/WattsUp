import React from "react";
import ProfileImage from "../atoms/ProfileImage";

interface ProfileEditFormProps {
  profileData?: {
    houseName?: string;
    profileImageUrl?: string;
  };
  selectedImage?: string | null;
  profileName: string;
  householdMembers: number;
  onImageChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onNameChange: (name: string) => void;
  onMembersChange: (members: number) => void;
  onSave: () => void;
  onCancel: () => void;
  uploading?: boolean;
  imageLoadError?: boolean;
  onImageError?: () => void;
}

export default function ProfileEditForm({
  profileData,
  selectedImage,
  profileName,
  householdMembers,
  onImageChange,
  onNameChange,
  onMembersChange,
  onSave,
  onCancel,
  uploading = false,
  imageLoadError = false,
  onImageError,
}: ProfileEditFormProps) {
  return (
    <div style={{ marginTop: "15px", color: "black" }}>
      {/* 프로필 이미지 변경 */}
      <div style={{ marginBottom: "20px", textAlign: "center" }}>
        <div
          style={{
            marginBottom: "10px",
            fontSize: "16px",
            fontFamily: "Paperlogy-6SemiBold, sans-serif",
          }}
        >
          프로필 이미지
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <ProfileImage
            src={selectedImage || profileData?.profileImageUrl}
            size={80}
            onError={onImageError}
            fallbackIcon="/android/wattsup/assets/images/icon.png"
          />
          <input
            type="file"
            accept="image/*"
            onChange={onImageChange}
            style={{ display: "none" }}
            id="profile-image-input"
          />
          <label
            htmlFor="profile-image-input"
            style={{
              padding: "8px 16px",
              backgroundColor: "#f5f5f5",
              border: "1px solid #D3D3D3",
              borderRadius: "8px",
              fontSize: "14px",
              fontFamily: "Paperlogy-4Regular, sans-serif",
              cursor: "pointer",
              color: "#666",
              display: "inline-block",
            }}
          >
            이미지 변경
          </label>
        </div>
      </div>

      {/* 프로필 명 */}
      <div style={{ marginBottom: "15px" }}>
        <div
          style={{
            marginBottom: "8px",
            fontSize: "16px",
            fontFamily: "Paperlogy-6SemiBold, sans-serif",
          }}
        >
          프로필 명
        </div>
        {profileName && (profileName.length < 1 || profileName.length > 30) && (
          <div
            style={{
              marginBottom: "8px",
              fontSize: "14px",
              color: "#ff4444",
              fontFamily: "Paperlogy-4Regular, sans-serif",
            }}
          >
            프로필명은 1글자 이상 30글자 이하로 입력해주세요.
          </div>
        )}
        <input
          type="text"
          value={profileName}
          onChange={(e) => onNameChange(e.target.value)}
          style={{
            width: "100%",
            height: "40px",
            borderRadius: "10px",
            border: "1px solid #D3D3D3",
            padding: "0 10px",
            fontSize: "16px",
            fontFamily: "Paperlogy-4Regular, sans-serif",
            boxSizing: "border-box",
            outline: "none",
            transition: "border-color 0.3s ease",
          }}
          onFocus={(e) => {
            e.target.style.borderColor = "#87CEEB";
          }}
          onBlur={(e) => {
            e.target.style.borderColor = "#D3D3D3";
          }}
        />
      </div>

      {/* 가족 수 */}
      <div style={{ marginBottom: "20px" }}>
        <div
          style={{
            marginBottom: "8px",
            fontSize: "16px",
            fontFamily: "Paperlogy-6SemiBold, sans-serif",
          }}
        >
          가족 수
        </div>
        <select
          style={{
            width: "100%",
            height: "40px",
            borderRadius: "10px",
            border: "1px solid #D3D3D3",
            padding: "0 10px",
            fontSize: "16px",
            fontFamily: "Paperlogy-4Regular, sans-serif",
            boxSizing: "border-box",
            outline: "none",
            transition: "border-color 0.3s ease",
          }}
          value={householdMembers}
          onChange={(e) => onMembersChange(Number(e.target.value))}
          onFocus={(e) => {
            e.target.style.borderColor = "#87CEEB";
          }}
          onBlur={(e) => {
            e.target.style.borderColor = "#D3D3D3";
          }}
        >
          <option value={1}>1명</option>
          <option value={2}>2명</option>
          <option value={3}>3명</option>
          <option value={4}>4명</option>
          <option value={5}>5명</option>
          <option value={6}>6명 이상</option>
        </select>
      </div>

      {/* 버튼 영역 */}
      <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
        <button
          style={{
            width: "160px",
            height: "40px",
            backgroundColor: "white",
            border: "1px solid #4A89FF",
            borderRadius: "10px",
            color: "#4A89FF",
            fontSize: "16px",
            fontFamily: "Paperlogy-5Medium, sans-serif",
            cursor: "pointer",
          }}
          onClick={onCancel}
        >
          취소
        </button>
        <button
          style={{
            width: "160px",
            height: "40px",
            backgroundColor:
              (profileName &&
                profileName.length >= 1 &&
                profileName.length <= 30) ||
              (!profileName && profileData?.houseName)
                ? "#1466FF"
                : "#ccc",
            border: "none",
            borderRadius: "10px",
            color: "white",
            fontSize: "16px",
            fontFamily: "Paperlogy-5Medium, sans-serif",
            cursor:
              (profileName &&
                profileName.length >= 1 &&
                profileName.length <= 30) ||
              (!profileName && profileData?.houseName)
                ? "pointer"
                : "not-allowed",
          }}
          onClick={onSave}
          disabled={
            uploading ||
            (profileName
              ? profileName.length < 1 || profileName.length > 30
              : false)
          }
        >
          {uploading ? "저장 중..." : "저장"}
        </button>
      </div>
    </div>
  );
}
