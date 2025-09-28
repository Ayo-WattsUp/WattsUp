import React from "react";
import { LogOut } from "lucide-react";
import ProfileCard from "../molecules/ProfileCard";
import FavoritesSection from "../organisms/FavoritesSection";
import ProfileEditSection from "../organisms/ProfileEditSection";
import DeviceEditSection from "../organisms/DeviceEditSection";
import CodeInputSection from "../organisms/CodeInputSection";
import Divider from "../atoms/Divider";
import SettingItem from "../molecules/SettingItem";

interface UserInfoTemplateProps {
  // Profile Card Props
  profileData?: {
    houseName?: string;
    email?: string;
    houseCode?: string;
    createdAt?: string;
    profileImageUrl?: string;
  };
  profileLoading?: boolean;
  profileError?: any;
  onImageError?: () => void;

  // Favorites Section Props
  favoritesData?: {
    data?: {
      items?: Array<{
        productId?: number;
        recId: number;
        productName?: string;
        productImageUrl?: string;
      }>;
    };
  };
  favoritesLoading?: boolean;
  onRemoveFavorite: (productId: number | undefined) => void;
  onProductClick: (recId: number) => void;
  isRemovingFavorite?: boolean;

  // Profile Edit Section Props
  profileEditExpanded: boolean;
  onProfileEditToggle: () => void;
  selectedImage?: string | null;
  profileName: string;
  householdMembers: number;
  onImageChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onNameChange: (name: string) => void;
  onMembersChange: (members: number) => void;
  onProfileSave: () => void;
  onProfileCancel: () => void;
  profileUploading?: boolean;
  imageLoadError?: boolean;

  // Device Edit Section Props
  deviceEditExpanded: boolean;
  onDeviceEditToggle: () => void;
  devices?: Array<{
    deviceId: number;
    userId: number;
    productId: number | null;
    stDeviceId: string;
    deviceName: string;
    modelName: string | null;
    manufacturer: string;
    releaseYear: string | null;
    category: string;
    createdAt: string;
  }>;
  devicesLoading?: boolean;
  onDeviceSave?: (
    updatedDevices: { deviceId: number; releaseYear: string }[]
  ) => void;
  onDeviceCancel?: () => void;
  devicesUpdating?: boolean;

  // Code Input Section Props
  codeInputExpanded: boolean;
  onCodeInputToggle: () => void;
  codeInput: string;
  onCodeChange: (code: string) => void;
  onCodeConnect: () => void;

  // Logout Props
  onLogout?: () => void;
}

export default function UserInfoTemplate({
  // Profile Card Props
  profileData,
  profileLoading,
  profileError,
  onImageError,

  // Favorites Section Props
  favoritesData,
  favoritesLoading,
  onRemoveFavorite,
  onProductClick,
  isRemovingFavorite,

  // Profile Edit Section Props
  profileEditExpanded,
  onProfileEditToggle,
  selectedImage,
  profileName,
  householdMembers,
  onImageChange,
  onNameChange,
  onMembersChange,
  onProfileSave,
  onProfileCancel,
  profileUploading,
  imageLoadError,

  // Device Edit Section Props
  deviceEditExpanded,
  onDeviceEditToggle,
  devices,
  devicesLoading,
  onDeviceSave,
  onDeviceCancel,
  devicesUpdating,

  // Code Input Section Props
  codeInputExpanded,
  onCodeInputToggle,
  codeInput,
  onCodeChange,
  onCodeConnect,

  // Logout Props
  onLogout,
}: UserInfoTemplateProps) {
  return (
    <div>
      {/* 프로필 카드 영역 */}
      <ProfileCard
        profileData={profileData}
        isLoading={profileLoading}
        error={profileError}
        onImageError={onImageError}
      />

      {/* 찜한 기기 섹션 */}
      <FavoritesSection
        favoritesData={favoritesData}
        isLoading={favoritesLoading}
        onRemoveFavorite={onRemoveFavorite}
        onProductClick={onProductClick}
        isRemoving={isRemovingFavorite}
      />

      {/* 프로필 정보 수정 섹션 */}
      <ProfileEditSection
        isExpanded={profileEditExpanded}
        onToggle={onProfileEditToggle}
        profileData={profileData}
        selectedImage={selectedImage}
        profileName={profileName}
        householdMembers={householdMembers}
        onImageChange={onImageChange}
        onNameChange={onNameChange}
        onMembersChange={onMembersChange}
        onSave={onProfileSave}
        onCancel={onProfileCancel}
        uploading={profileUploading}
        imageLoadError={imageLoadError}
        onImageError={onImageError}
      />

      {/* 구분선 1 */}
      <Divider />

      {/* 기기 정보 수정 섹션 */}
      <DeviceEditSection
        isExpanded={deviceEditExpanded}
        onToggle={onDeviceEditToggle}
        devices={devices}
        devicesLoading={devicesLoading}
        onSave={onDeviceSave}
        onCancel={onDeviceCancel}
      />

      {/* 구분선 2 */}
      <Divider />

      {/* 코드 발급 및 입력 섹션 */}
      <CodeInputSection
        isExpanded={codeInputExpanded}
        onToggle={onCodeInputToggle}
        codeInput={codeInput}
        onCodeChange={onCodeChange}
        onConnect={onCodeConnect}
      />
      {/* 구분선 3 */}
      <Divider />

      {/* 로그아웃 버튼 */}
      {onLogout && (
        <div
          style={{
            marginTop: "10px",
            marginBottom: "10px",
            padding: "10px",
            boxSizing: "border-box",
          }}
        >
          <div
            onClick={onLogout}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "100%",
              height: "45px",
              cursor: "pointer",
            }}
          >
            {/* 좌측 아이콘 영역 */}
            <div
              style={{
                width: "45px",
                height: "45px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <LogOut size={24} color="#999" />
            </div>

            {/* 중앙 텍스트 */}
            <div
              style={{
                flex: 1,
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  fontFamily: "Paperlogy-6SemiBold, sans-serif",
                  fontSize: "20px",
                  color: "#999",
                }}
              >
                로그아웃
              </span>
            </div>

            {/* 우측 빈 공간 (화살표 없음) */}
            <div
              style={{
                width: "45px",
                height: "45px",
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
