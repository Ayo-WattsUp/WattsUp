interface ApplianceUsage {
  name: string;
  사용량: number;
  비용: number;
}

interface UserTitleData {
  title: string;
  description: string;
  icon: string;
  color: "gold" | "silver" | "bronze" | "green" | "blue" | "purple";
}

export function getUserTitle(
  applianceUsageData: ApplianceUsage[],
  currentUsage: number,
  previousUsage: number,
  period: string
): UserTitleData {
  const usageChange = ((currentUsage - previousUsage) / previousUsage) * 100;

  // 가전제품별 사용량 분석
  const washingMachineUsage =
    applianceUsageData.find((item) => item.name === "세탁기")?.사용량 || 0;
  const airconUsage =
    applianceUsageData.find((item) => item.name === "에어컨")?.사용량 || 0;
  const fridgeUsage =
    applianceUsageData.find((item) => item.name === "냉장고")?.사용량 || 0;
  const tvUsage =
    applianceUsageData.find((item) => item.name === "TV")?.사용량 || 0;

  const totalUsage = applianceUsageData.reduce(
    (sum, item) => sum + item.사용량,
    0
  );

  // 세탁기 마스터 (세탁기 사용량이 25% 이상)
  if (washingMachineUsage / totalUsage >= 0.25) {
    return {
      title: "빨래 마스터",
      description: "세탁기 사용의 달인! 깨끗한 생활의 주인공",
      icon: "🧺",
      color: "blue",
    };
  }

  // 에어컨 킹 (에어컨 사용량이 40% 이상)
  if (airconUsage / totalUsage >= 0.4) {
    return {
      title: "쿨링 킹",
      description: "시원함을 사랑하는 에어컨의 제왕",
      icon: "❄️",
      color: "blue",
    };
  }

  // 절약 마스터 (이전 대비 15% 이상 절약)
  if (usageChange <= -15) {
    return {
      title: "절약 마스터",
      description: `${period} 전력을 ${Math.abs(usageChange).toFixed(
        1
      )}% 절약한 에너지 세이버`,
      icon: "💰",
      color: "gold",
    };
  }

  // 에코 워리어 (이전 대비 5-15% 절약)
  if (usageChange <= -5) {
    return {
      title: "에코 워리어",
      description: "환경을 생각하는 친환경 전사",
      icon: "🌱",
      color: "green",
    };
  }

  // 야행성 (TV 사용량이 높고 총 사용량이 평균 이상)
  if (tvUsage / totalUsage >= 0.15 && currentUsage > 120) {
    return {
      title: "엔터테인먼트 러버",
      description: "영상 콘텐츠를 사랑하는 미디어 마니아",
      icon: "📺",
      color: "purple",
    };
  }

  // 냉장고 가디언 (냉장고 사용량이 30% 이상)
  if (fridgeUsage / totalUsage >= 0.3) {
    return {
      title: "푸드 가디언",
      description: "신선함을 지키는 냉장고의 수호자",
      icon: "🧊",
      color: "silver",
    };
  }

  // 기본 칭호 (사용량 증가)
  if (usageChange > 5) {
    return {
      title: "파워 유저",
      description: "전력 사용량이 늘어나고 있어요. 절약을 고려해보세요!",
      icon: "⚡",
      color: "bronze",
    };
  }

  // 기본 칭호 (안정적 사용)
  return {
    title: "스테디 유저",
    description: "안정적인 전력 사용 패턴을 유지하고 있어요",
    icon: "🏠",
    color: "silver",
  };
}
