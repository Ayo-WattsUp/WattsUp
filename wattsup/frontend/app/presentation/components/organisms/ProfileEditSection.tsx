import React from "react";
import { UserRoundPen } from "lucide-react";
import SettingItem from "../molecules/SettingItem";
import ProfileEditForm from "../molecules/ProfileEditForm";

interface ProfileEditSectionProps {
  isExpanded: boolean;
  onToggle: () => void;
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

export default function ProfileEditSection({
  isExpanded,
  onToggle,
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
}: ProfileEditSectionProps) {
  return (
    <div
      style={{
        height: isExpanded ? "460px" : "65px",
        marginTop: "10px",
        marginBottom: "10px",
        padding: "10px",
        boxSizing: "border-box",
        transition: "height 0.3s ease",
        overflow: "hidden",
      }}
    >
      <SettingItem
        icon={<UserRoundPen size={24} color="black" />}
        text="프로필 정보 수정"
        onClick={onToggle}
        isExpanded={isExpanded}
      />
      {isExpanded && (
        <ProfileEditForm
          profileData={profileData}
          selectedImage={selectedImage}
          profileName={profileName}
          householdMembers={householdMembers}
          onImageChange={onImageChange}
          onNameChange={onNameChange}
          onMembersChange={onMembersChange}
          onSave={onSave}
          onCancel={onCancel}
          uploading={uploading}
          imageLoadError={imageLoadError}
          onImageError={onImageError}
        />
      )}
    </div>
  );
}
