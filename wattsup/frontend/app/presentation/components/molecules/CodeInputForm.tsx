import React from "react";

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

  return (
    <div
      style={{
        marginTop: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "20px",
      }}
    >
      {/* 6자리 코드 입력 필드 */}
      <input
        type="text"
        placeholder="6자리 코드 입력"
        value={codeInput}
        onChange={handleCodeInputChange}
        style={{
          width: "100%",
          height: "62px",
          borderRadius: "10px",
          border: "1px solid #D3D3D3",
          padding: "0 20px",
          fontSize: "20px",
          fontFamily: "Paperlogy-5Medium, sans-serif",
          boxSizing: "border-box",
          textAlign: "center",
        }}
      />

      {/* 계정 연결하기 버튼 */}
      <button
        style={{
          width: "100%",
          height: "62px",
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
