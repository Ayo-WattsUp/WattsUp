import MobileLayout from "../../components/organisms/MobileLayout";
import HomeCard from "../../components/molecules/HomeCard";

export default function Home() {
  return (
    <MobileLayout isHome={true}>
      <div style={{ padding: "10px 0" }}>
        <HomeCard>
          <div style={{ color: "white", fontSize: "16px" }}>
            홈 카드 내용
          </div>
        </HomeCard>
      </div>
    </MobileLayout>
  );
}
