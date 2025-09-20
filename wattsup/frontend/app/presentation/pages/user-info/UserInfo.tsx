import { TruckIcon, Star, UserRoundPen, Zap, FileDigit } from "lucide-react";
import CardTitle from "../../components/atoms/CardTitle";
import SettingItem from "../../components/molecules/SettingItem";
import { useState } from "react";
import { wishlistDeviceData } from "../../../shared/data/mockData";

export default function UserInfo() {
  const [wishlist, setWishlist] = useState(wishlistDeviceData);
  const [expandedProfile, setExpandedProfile] = useState(false);
  const [expandedDevice, setExpandedDevice] = useState(false);
  const [expandedCode, setExpandedCode] = useState(false);
  const [codeIssued, setCodeIssued] = useState(false);
  const [issuedCode, setIssuedCode] = useState("");
  const [codeInput, setCodeInput] = useState("");

  const handleRemoveFromWishlist = (id: number) => {
    setWishlist(wishlist.filter(item => item.id !== id));
  };

  const handleProductClick = (name: string) => {
    alert(`${name} 상세 페이지 준비중입니다.`);
  };

  const handleProfileClick = () => {
    setExpandedProfile(!expandedProfile);
    setExpandedDevice(false); // 다른 영역 닫기
    if (expandedCode) {
      // 코드 영역 닫을 때 상태 초기화
      setCodeIssued(false);
      setIssuedCode("");
      setCodeInput("");
    }
    setExpandedCode(false); // 다른 영역 닫기
  };

  const handleDeviceClick = () => {
    setExpandedDevice(!expandedDevice);
    setExpandedProfile(false); // 다른 영역 닫기
    if (expandedCode) {
      // 코드 영역 닫을 때 상태 초기화
      setCodeIssued(false);
      setIssuedCode("");
      setCodeInput("");
    }
    setExpandedCode(false); // 다른 영역 닫기
  };

  const handleCodeClick = () => {
    if (expandedCode) {
      // 닫을 때 코드 발급 상태 초기화
      setCodeIssued(false);
      setIssuedCode("");
      setCodeInput("");
    }
    setExpandedCode(!expandedCode);
    setExpandedProfile(false); // 다른 영역 닫기
    setExpandedDevice(false); // 다른 영역 닫기
  };

  const handleCodeIssue = () => {
    // 6자리 랜덤 코드 생성
    const newCode = Math.floor(100000 + Math.random() * 900000).toString();
    setIssuedCode(newCode);
    setCodeIssued(true);
  };

  const handleCodeInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value.length <= 6) {
      setCodeInput(value);
    }
  };

  const handleAccountConnect = () => {
    if (codeInput.length === 6) {
      alert(`코드 ${codeInput}로 계정 연결을 시도합니다.`);
      setCodeInput("");
    } else {
      alert("6자리 코드를 입력해주세요.");
    }
  };

  // 기기 개수에 따른 동적 높이 계산
  const getDeviceAreaHeight = () => {
    if (!expandedDevice) return "65px";

    const baseHeight = 150; // 기본 높이 (헤더, 버튼 등)
    const deviceItemHeight = 120; // 각 기기 항목당 높이
    const deviceCount = wishlist.length;

    return `${baseHeight + (deviceCount * deviceItemHeight)}px`;
  };
  return (
    <div>
      {/* 프로필 카드 영역 */}
      <div
        style={{
          height: "210px",
          padding: "10px",
          backgroundColor: "black",
        }}
      >
        {/* 프로필 카드 내용 추가 예정 */}
      </div>

      {/* 찜한 기기 제목 영역 */}
      <div
        style={{
          height: "50px",
          padding: "10px",
          display: "flex",
          alignItems: "center",
        }}
      >
        <CardTitle
          icon={<TruckIcon size={22} color="black" />}
          title="찜한 기기"
          textColor="black"
        />
      </div>

      {/* 찜한 기기 목록 영역 */}
      <div
        style={{
          display: "flex",
          gap: "10px",
          width: "100%",
          paddingRight: "10px",
          alignItems: "center",
          height: "110px",
          overflowX: "auto",
          overflowY: "visible",
        }}
      >
          {wishlist.map((item) => (
            <div
              key={item.id}
              style={{
                position: "relative",
                flexShrink: 0,
                width: "90px",
                height: "90px",
              }}
            >
              {/* 제품 이미지 영역 */}
              <div
                onClick={() => handleProductClick(item.name)}
                style={{
                  width: "90px",
                  height: "90px",
                  backgroundColor: "#f5f5f5",
                  border: "1px solid #e0e0e0",
                  borderRadius: "8px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "12px",
                  color: "#666",
                  textAlign: "center",
                  padding: "5px",
                  boxSizing: "border-box",
                }}
              >
                {item.name}
              </div>
              
              {/* 노란 별 아이콘 */}
              <button
                onClick={() => handleRemoveFromWishlist(item.id)}
                style={{
                  position: "absolute",
                  top: "5px",
                  right: "5px",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: "0",
                }}
              >
                <Star size={16} fill="#FFD700" color="#FFD700" />
              </button>
            </div>
          ))}
      </div>

      {/* 추가 영역 1 */}
      <div
        style={{
          height: expandedProfile ? "400px" : "65px",
          marginTop: "10px",
          marginBottom: "10px",
          padding: "10px",
          boxSizing: "border-box",
          transition: "height 0.3s ease",
          overflow: "hidden",
        }}
      >
        <SettingItem
          icon={<UserRoundPen size={24} color="black" />}
          text="프로필 정보 수정"
          onClick={handleProfileClick}
          isExpanded={expandedProfile}
        />
        {expandedProfile && (
          <div style={{ marginTop: "15px", color: "black" }}>
            {/* 프로필명과 가족 수 */}
            <div style={{ display: "flex", gap: "20px", marginBottom: "15px" }}>
              <div style={{ flex: 1 }}>
                <div style={{ marginBottom: "8px", fontSize: "16px", fontFamily: "Paperlogy-6SemiBold, sans-serif" }}>
                  프로필 명
                </div>
                <input
                  type="text"
                  placeholder="프로필명 입력"
                  style={{
                    width: "160px",
                    height: "40px",
                    borderRadius: "10px",
                    border: "1px solid #D3D3D3",
                    padding: "0 10px",
                    fontSize: "16px",
                    fontFamily: "Paperlogy-4Regular, sans-serif",
                  }}
                />
              </div>
              <div>
                <div style={{ marginBottom: "8px", fontSize: "16px", fontFamily: "Paperlogy-6SemiBold, sans-serif" }}>
                  가족 수
                </div>
                <select
                  style={{
                    width: "160px",
                    height: "40px",
                    borderRadius: "10px",
                    border: "1px solid #D3D3D3",
                    padding: "0 10px",
                    fontSize: "16px",
                    fontFamily: "Paperlogy-4Regular, sans-serif",
                  }}
                >
                  <option>1명</option>
                  <option>2명</option>
                  <option>3명</option>
                  <option>4명</option>
                  <option>5명</option>
                  <option>6명 이상</option>
                </select>
              </div>
            </div>

            {/* 주거 면적과 주거 형태 */}
            <div style={{ display: "flex", gap: "20px", marginBottom: "20px" }}>
              <div>
                <div style={{ marginBottom: "8px", fontSize: "16px", fontFamily: "Paperlogy-6SemiBold, sans-serif" }}>
                  주거 면적
                </div>
                <select
                  style={{
                    width: "160px",
                    height: "40px",
                    borderRadius: "10px",
                    border: "1px solid #D3D3D3",
                    padding: "0 10px",
                    fontSize: "16px",
                    fontFamily: "Paperlogy-4Regular, sans-serif",
                  }}
                >
                  <option>20평 미만</option>
                  <option>20-30평</option>
                  <option>30-40평</option>
                  <option>40-50평</option>
                  <option>50평 이상</option>
                </select>
              </div>
              <div>
                <div style={{ marginBottom: "8px", fontSize: "16px", fontFamily: "Paperlogy-6SemiBold, sans-serif" }}>
                  주거 형태
                </div>
                <select
                  style={{
                    width: "160px",
                    height: "40px",
                    borderRadius: "10px",
                    border: "1px solid #D3D3D3",
                    padding: "0 10px",
                    fontSize: "16px",
                    fontFamily: "Paperlogy-4Regular, sans-serif",
                  }}
                >
                  <option>아파트</option>
                  <option>단독주택</option>
                  <option>빌라</option>
                  <option>원룸</option>
                </select>
              </div>
            </div>

            {/* 요금제 종류 */}
            <div style={{ marginBottom: "20px" }}>
              <div style={{ marginBottom: "10px", fontSize: "16px", fontFamily: "Paperlogy-6SemiBold, sans-serif" }}>
                요금제 종류
              </div>
              <select
                style={{
                  width: "100%",
                  height: "40px",
                  borderRadius: "10px",
                  border: "1px solid #D3D3D3",
                  padding: "0 10px",
                  fontSize: "16px",
                  fontFamily: "Paperlogy-4Regular, sans-serif",
                }}
              >
                <option>주택용(저압)</option>
                <option>주택용(고압)</option>
                <option>일반용</option>
                <option>산업용</option>
              </select>
            </div>

            {/* 버튼 영역 */}
            <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
              <button
                style={{
                  width: "160px",
                  height: "40px",
                  backgroundColor: "white",
                  border: "1px solid #4A89FF",
                  borderRadius: "10px",
                  color: "#4A89FF",
                  fontSize: "16px",
                  fontFamily: "Paperlogy-5Medium, sans-serif",
                  cursor: "pointer",
                }}
                onClick={() => setExpandedProfile(false)}
              >
                취소
              </button>
              <button
                style={{
                  width: "160px",
                  height: "40px",
                  backgroundColor: "#1466FF",
                  border: "none",
                  borderRadius: "10px",
                  color: "white",
                  fontSize: "16px",
                  fontFamily: "Paperlogy-5Medium, sans-serif",
                  cursor: "pointer",
                }}
                onClick={() => {
                  alert("프로필 정보가 저장되었습니다.");
                  setExpandedProfile(false);
                }}
              >
                저장
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 구분선 1 */}
      <div
        style={{
          height: "1px",
          backgroundColor: "#e0e0e0",
          margin: "0 20px",
        }}
      />

      {/* 추가 영역 2 */}
      <div
        style={{
          height: getDeviceAreaHeight(),
          marginTop: "10px",
          marginBottom: "10px",
          padding: "10px",
          boxSizing: "border-box",
          transition: "height 0.3s ease",
          overflow: "hidden",
        }}
      >
        <SettingItem
          icon={<Zap size={24} color="black" />}
          text="기기 정보 수정"
          onClick={handleDeviceClick}
          isExpanded={expandedDevice}
        />
        {expandedDevice && (
          <div style={{ marginTop: "20px", color: "black" }}>
            {/* 기기 목록 */}
            {[1, 2, 3].map((index) => (
              <div 
                key={index}
                style={{
                  backgroundColor: "#F9FAFB",
                  borderRadius: "20px",
                  padding: "15px",
                  marginBottom: "15px",
                }}
              >
                {/* 기기 정보 상단 */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "15px" }}>
                  <div style={{ display: "flex", alignItems: "center" }}>
                    {/* 기기 아이콘 */}
                    <div
                      style={{
                        width: "60px",
                        height: "60px",
                        backgroundColor: "#E0EAFC",
                        borderRadius: "10px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginRight: "15px",
                      }}
                    >
                      <span style={{ fontSize: "24px" }}>📱</span>
                    </div>

                    {/* 기기명 */}
                    <div style={{ fontSize: "18px", fontFamily: "Paperlogy-5Medium, sans-serif" }}>
                      기기명
                    </div>
                  </div>

                  {/* 구매 년월 */}
                  <div style={{ fontSize: "14px", color: "#595959", fontFamily: "Paperlogy-4Regular, sans-serif" }}>
                    구매 년월
                  </div>
                </div>

                {/* 입력 필드들 */}
                <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                  {/* 년도 입력 */}
                  <select
                    style={{
                      width: "120px",
                      height: "40px",
                      backgroundColor: "#F3F3F5",
                      border: "none",
                      borderRadius: "10px",
                      padding: "0 10px",
                      fontSize: "16px",
                      fontFamily: "Paperlogy-4Regular, sans-serif",
                      color: "#8A8A8A",
                    }}
                  >
                    <option>2020</option>
                    <option>2021</option>
                    <option>2022</option>
                    <option>2023</option>
                    <option>2024</option>
                  </select>

                  {/* 년 텍스트 */}
                  <div style={{
                    fontSize: "16px",
                    color: "#595959",
                    fontFamily: "Paperlogy-5Medium, sans-serif",
                    margin: "0 5px"
                  }}>
                    년
                  </div>

                  {/* 월 선택 */}
                  <select
                    style={{
                      width: "160px",
                      height: "40px",
                      backgroundColor: "#F3F3F5",
                      border: "none",
                      borderRadius: "10px",
                      padding: "0 10px",
                      fontSize: "16px",
                      fontFamily: "Paperlogy-4Regular, sans-serif",
                    }}
                  >
                    <option>알 수 없음</option>
                    <option>1월</option>
                    <option>2월</option>
                    <option>3월</option>
                    <option>4월</option>
                    <option>5월</option>
                    <option>6월</option>
                    <option>7월</option>
                    <option>8월</option>
                    <option>9월</option>
                    <option>10월</option>
                    <option>11월</option>
                    <option>12월</option>
                  </select>
                </div>
              </div>
            ))}

            {/* 버튼 영역 */}
            <div style={{ display: "flex", gap: "10px", justifyContent: "center", marginTop: "20px" }}>
              <button
                style={{
                  width: "160px",
                  height: "40px",
                  backgroundColor: "white",
                  border: "1px solid #4A89FF",
                  borderRadius: "10px",
                  color: "#4A89FF",
                  fontSize: "16px",
                  fontFamily: "Paperlogy-5Medium, sans-serif",
                  cursor: "pointer",
                }}
                onClick={() => setExpandedDevice(false)}
              >
                취소
              </button>
              <button
                style={{
                  width: "160px",
                  height: "40px",
                  backgroundColor: "#1466FF",
                  border: "none",
                  borderRadius: "10px",
                  color: "white",
                  fontSize: "16px",
                  fontFamily: "Paperlogy-5Medium, sans-serif",
                  cursor: "pointer",
                }}
                onClick={() => {
                  alert("기기 정보가 저장되었습니다.");
                  setExpandedDevice(false);
                }}
              >
                저장
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 구분선 2 */}
      <div
        style={{
          height: "1px",
          backgroundColor: "#e0e0e0",
          margin: "0 20px",
        }}
      />

      {/* 추가 영역 3 */}
      <div
        style={{
          height: expandedCode ? (codeIssued ? "350px" : "450px") : "65px",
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
          onClick={handleCodeClick}
          isExpanded={expandedCode}
        />
        {expandedCode && (
          <div 
            style={{ 
              marginTop: "20px", 
              display: "flex",
              flexDirection: "column",
              gap: "20px",
            }}
          >
            {/* 설명 텍스트 */}
            <div
              style={{
                textAlign: "center",
                fontSize: "16px",
                fontFamily: "Paperlogy-4Regular, sans-serif",
                color: "#5C5C5C",
                lineHeight: "1.4",
              }}
            >
              다른 기기에서 같은 계정으로<br />연결 할 수 있습니다
            </div>

            {/* 연결 코드 발급 버튼 또는 코드 발급 후 표시 영역 */}
            {!codeIssued ? (
              <>
                {/* 연결 코드 발급 버튼 */}
                <button
                  style={{
                    width: "100%",
                    height: "62px",
                    backgroundColor: "white",
                    borderRadius: "10px",
                    border: "1px solid #D3D3D3",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                  onClick={handleCodeIssue}
                >
                  <span 
                    style={{ 
                      fontFamily: "Paperlogy-6SemiBold, sans-serif", 
                      fontSize: "20px", 
                      color: "black" 
                    }}
                  >
                    연결 코드 발급
                  </span>
                </button>

                {/* 구분선 */}
                <div 
                  style={{ 
                    height: "1px", 
                    backgroundColor: "#D3D3D3", 
                    margin: "10px 0" 
                  }}
                />
              </>
            ) : (
              <>
                {/* 코드 발급 후 표시 영역 */}
                <div
                  style={{
                    width: "100%",
                    height: "120px",
                    borderRadius: "10px",
                    background: "linear-gradient(180deg, #F1F5FE 0%, #F2F5FE 7%, #F3F5FE 18%, #F4F5FE 35%, #F6F5FE 52%, #F8F6FE 72%)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {/* 발급된 코드 */}
                  <div
                    style={{
                      fontSize: "32px",
                      fontFamily: "Paperlogy-5Medium, sans-serif",
                      color: "#4960F2",
                      letterSpacing: "4px",
                      marginBottom: "10px",
                    }}
                  >
                    {issuedCode.split('').join(' ')}
                  </div>
                  
                  {/* 만료 시간 */}
                  <div
                    style={{
                      fontSize: "14px",
                      fontFamily: "Paperlogy-4Regular, sans-serif",
                      color: "#6B6B6B",
                    }}
                  >
                    만료: 오후 XX:XX
                  </div>
                </div>

                {/* 새 코드, 복사 버튼 */}
                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    marginTop: "10px",
                  }}
                >
                  <button
                    style={{
                      flex: 1,
                      height: "45px",
                      backgroundColor: "white",
                      borderRadius: "10px",
                      border: "1px solid #D3D3D3",
                      fontFamily: "Paperlogy-4Regular, sans-serif",
                      fontSize: "18px",
                      color: "black",
                      cursor: "pointer",
                    }}
                    onClick={handleCodeIssue}
                  >
                    새 코드
                  </button>
                  <button
                    style={{
                      flex: 1,
                      height: "45px",
                      backgroundColor: "white",
                      borderRadius: "10px",
                      border: "1px solid #D3D3D3",
                      fontFamily: "Paperlogy-4Regular, sans-serif",
                      fontSize: "18px",
                      color: "black",
                      cursor: "pointer",
                    }}
                    onClick={() => {
                      navigator.clipboard.writeText(issuedCode);
                      alert("코드가 복사되었습니다.");
                    }}
                  >
                    복사
                  </button>
                </div>
              </>
            )}

            {/* 코드가 발급되지 않았을 때만 6자리 코드 입력 영역 표시 */}
            {!codeIssued && (
              <>
                {/* 6자리 코드 입력 필드 */}
                <input
                  type="number"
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
                    backgroundColor: "white",
                    borderRadius: "10px",
                    border: "1px solid #D3D3D3",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                  onClick={handleAccountConnect}
                >
                  <span 
                    style={{ 
                      fontFamily: "Paperlogy-6SemiBold, sans-serif", 
                      fontSize: "20px", 
                      color: "black" 
                    }}
                  >
                    계정 연결하기
                  </span>
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
