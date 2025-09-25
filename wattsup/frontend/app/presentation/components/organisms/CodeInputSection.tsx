import React from "react";
import { FileDigit } from "lucide-react";
import SettingItem from "../molecules/SettingItem";
import CodeInputForm from "../molecules/CodeInputForm";

interface CodeInputSectionProps {
  isExpanded: boolean;
  onToggle: () => void;
  codeInput: string;
  onCodeChange: (code: string) => void;
  onConnect: () => void;
}

export default function CodeInputSection({
  isExpanded,
  onToggle,
  codeInput,
  onCodeChange,
  onConnect,
}: CodeInputSectionProps) {
  return (
    <div
      style={{
        height: isExpanded ? "250px" : "65px",
        marginTop: "10px",
        padding: "10px",
        boxSizing: "border-box",
        marginBottom: "30px",
        transition: "height 0.3s ease",
        overflow: "hidden",
      }}
    >
      <SettingItem
        icon={<FileDigit size={24} color="black" />}
        text="코드 발급 및 입력"
        onClick={onToggle}
        isExpanded={isExpanded}
      />
      {isExpanded && (
        <CodeInputForm
          codeInput={codeInput}
          onCodeChange={onCodeChange}
          onConnect={onConnect}
        />
      )}
    </div>
  );
}
