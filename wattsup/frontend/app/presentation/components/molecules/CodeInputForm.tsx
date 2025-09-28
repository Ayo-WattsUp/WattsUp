import React from "react";
import { Clipboard } from "lucide-react";

interface CodeInputFormProps {
  codeInput: string;
  onCodeChange: (code: string) => void;
  onConnect: () => void;
}

export default function CodeInputForm({
  codeInput,
  onCodeChange,
  onConnect,
}: CodeInputFormProps) {
  const handleCodeInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // 영어, 숫자만 허용하고 6자리 제한
    const filteredValue = value.replace(/[^A-Za-z0-9]/g, "");
    if (filteredValue.length <= 6) {
      onCodeChange(filteredValue.toUpperCase());
    }
  };

  const handlePasteButton = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const validText = text
        .toUpperCase()
        .replace(/[^0-9A-Z]/g, "")
        .slice(0, 6);

      if (validText) {
        onCodeChange(validText);
      } else {
        alert("유효한 코드를 붙여넣어주세요. (숫자와 영어 대문자만 가능)");
      }
    } catch (error) {
      console.error("붙여넣기 실패:", error);
      alert("붙여넣기에 실패했습니다. 다시 시도해주세요.");
    }
  };

  return (
    <div
      style={{
        marginTop: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "18px",
      }}
    >
      {/* 6자리 코드 입력 필드 컨테이너 */}
      <div
        style={{
          position: "relative",
          width: "100%",
        }}
      >
        {/* 붙여넣기 버튼 */}
        <button
          onClick={handlePasteButton}
          style={{
            position: "absolute",
            top: "-20px",
            right: "0px",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            backgroundColor: "transparent",
            border: "none",
            color: "#999",
            fontSize: "14px",
            fontFamily: "Paperlogy-4Regular, sans-serif",
            cursor: "pointer",
            padding: "6px 8px",
            borderRadius: "4px",
            transition: "all 0.2s ease",
            zIndex: 10,
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = "#f5f5f5";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "transparent";
          }}
        >
          <Clipboard size={14} />
          <span>붙여넣기</span>
        </button>

        {/* 6자리 코드 입력 필드 */}
        <input
          type="text"
          placeholder="6자리 코드 입력"
          value={codeInput}
          onChange={handleCodeInputChange}
          style={{
            width: "100%",
            height: "58px",
            borderRadius: "10px",
            border: "1px solid #D3D3D3",
            padding: "0 10px",
            fontSize: "20px",
            fontFamily: "Paperlogy-5Medium, sans-serif",
            boxSizing: "border-box",
            textAlign: "center",
            marginTop: "12px",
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

      {/* 계정 연결하기 버튼 */}
      <button
        style={{
          width: "100%",
          height: "58px",
          backgroundColor: "#4A89FF",
          borderRadius: "10px",
          border: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
        }}
        onClick={onConnect}
      >
        <span
          style={{
            fontFamily: "Paperlogy-6SemiBold, sans-serif",
            fontSize: "20px",
            color: "white",
          }}
        >
          계정 연결하기
        </span>
      </button>
    </div>
  );
}
