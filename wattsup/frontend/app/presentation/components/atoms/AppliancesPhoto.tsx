interface AppliancesPhotoProps {
  deviceName?: string;
  className?: string;
}

export default function AppliancesPhoto({ 
  deviceName = "기기 사진", 
  className = "" 
}: AppliancesPhotoProps) {
  return (
    <div 
      className={className}
      style={{
        width: "100%",
        height: "250px",
        backgroundColor: "#F5F5F5",
        borderRadius: "12px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        border: "2px dashed #D1D5DB",
        marginBottom: "16px"
      }}
    >
      <span 
        style={{
          fontSize: "16px",
          color: "#6B7280",
          fontWeight: "500",
          fontFamily: "Paperlogy-4Regular"
        }}
      >
        {deviceName}
      </span>
    </div>
  );
}