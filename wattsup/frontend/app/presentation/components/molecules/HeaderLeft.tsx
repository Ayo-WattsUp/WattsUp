import { CircleUserRound, ChevronDown } from "lucide-react";

export default function HeaderLeft() {
  return (
    <div className="flex-row-center">
      {/* 사용자 아이콘 - 40x40px */}
      <CircleUserRound size={40} strokeWidth={1.5} color="#6c757d" />

      {/* 10px 간격 */}
      <div className="w-2.5" />

      {/* 우리집 텍스트 */}
      <span className="font-paper5 text-base text-gray-700">우리집</span>

      {/* 10px 간격 */}
      <div className="w-2.5" />

      {/* 드롭다운 아이콘 */}
      <ChevronDown size={20} strokeWidth={1.5} color="#6c757d" />
    </div>
  );
}