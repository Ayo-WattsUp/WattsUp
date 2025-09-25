import React from "react";

interface ProfileImageProps {
  src?: string;
  alt?: string;
  size?: number;
  onError?: () => void;
  fallbackIcon?: string;
}

export default function ProfileImage({
  src,
  alt = "프로필 이미지",
  size = 120,
  onError,
  fallbackIcon = "/android/wattsup/assets/images/icon.png",
}: ProfileImageProps) {
  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: "50%",
        backgroundColor: "rgba(255, 255, 255, 0.2)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        position: "relative",
      }}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            borderRadius: "50%",
          }}
          onError={onError}
        />
      ) : (
        <div
          style={{
            width: "100%",
            height: "100%",
            backgroundImage: `url(${fallbackIcon})`,
            backgroundSize: "cover",
            backgroundRepeat: "no-repeat",
            backgroundPosition: "center",
            borderRadius: "50%",
          }}
        />
      )}
    </div>
  );
}
