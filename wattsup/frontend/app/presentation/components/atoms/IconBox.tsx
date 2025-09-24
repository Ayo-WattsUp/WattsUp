import { AirVent } from "lucide-react";

interface IconBoxProps {
  hasAlert?: boolean;
  className?: string;
}

export default function IconBox({ hasAlert = false, className = "" }: IconBoxProps) {
  return (
    <div className={`relative ${className}`}>
      <div 
        style={{
          width: "48px",
          height: "48px",
          backgroundColor: "#E3F2FD",
          borderRadius: "8px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}
      >
        <AirVent size={24} color="#1976D2" />
      </div>
      {hasAlert && (
        <div 
          style={{
            position: "absolute",
            top: "-4px",
            right: "-4px",
            width: "16px",
            height: "16px",
            backgroundColor: "#F44336",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          <span style={{ color: "white", fontSize: "10px", fontWeight: "bold" }}>!</span>
        </div>
      )}
    </div>
  );
}
