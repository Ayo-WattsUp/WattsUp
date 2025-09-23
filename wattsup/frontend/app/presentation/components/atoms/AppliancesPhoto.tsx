interface AppliancesPhotoProps {
  deviceName?: string;
  className?: string;
  imageUrl?: string;
  productName?: string;
}

export default function AppliancesPhoto({
  deviceName = "기기 사진",
  className = "",
  imageUrl,
  productName,
}: AppliancesPhotoProps) {
  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: "250px",
        backgroundColor: "white",
        borderRadius: "12px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: "16px",
        overflow: "hidden",
      }}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={productName || deviceName}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            borderRadius: "10px",
          }}
        />
      ) : (
        <span
          style={{
            fontSize: "16px",
            color: "#6B7280",
            fontWeight: "500",
            fontFamily: "Paperlogy-4Regular",
          }}
        >
          {deviceName}
        </span>
      )}
    </div>
  );
}
