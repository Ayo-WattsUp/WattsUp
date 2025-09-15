import "./app.css";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from "recharts";
import Footer from "./presentation/components/organisms/Footer";
import Header from "./presentation/components/organisms/Header";

// 샘플 데이터
const lineData = [
  { name: "1월", 전력사용량: 400, 예상사용량: 380 },
  { name: "2월", 전력사용량: 300, 예상사용량: 320 },
  { name: "3월", 전력사용량: 200, 예상사용량: 250 },
  { name: "4월", 전력사용량: 278, 예상사용량: 290 },
  { name: "5월", 전력사용량: 189, 예상사용량: 200 },
  { name: "6월", 전력사용량: 239, 예상사용량: 220 },
  { name: "7월", 전력사용량: 349, 예상사용량: 330 },
];

const barData = [
  { name: "에어컨", 사용량: 45, 비용: 38000 },
  { name: "냉장고", 사용량: 30, 비용: 25000 },
  { name: "세탁기", 사용량: 20, 비용: 17000 },
  { name: "TV", 사용량: 15, 비용: 12000 },
  { name: "조명", 사용량: 10, 비용: 8000 },
  { name: "기타", 사용량: 25, 비용: 20000 },
];

const pieData = [
  { name: "에어컨", value: 35, color: "#0088FE" },
  { name: "냉장고", value: 25, color: "#00C49F" },
  { name: "세탁기", value: 15, color: "#FFBB28" },
  { name: "TV", value: 12, color: "#FF8042" },
  { name: "조명", value: 8, color: "#8884D8" },
  { name: "기타", value: 5, color: "#82CA9D" },
];

const COLORS = [
  "#0088FE",
  "#00C49F",
  "#FFBB28",
  "#FF8042",
  "#8884D8",
  "#82CA9D",
];

function App() {
  const handleTabChange = (tab: string) => {
    console.log("Tab changed to:", tab);
    // 여기서 라우팅 로직을 추가할 수 있습니다
  };

  const handleNotificationClick = () => {
    console.log("Notification clicked");
    // 알림 페이지로 이동하거나 알림 목록을 표시하는 로직
  };

  return (
    <div
      style={{
        padding: "16px",
        paddingTop: "80px", // Header 높이만큼 상단 여백 추가
        paddingBottom: "100px", // Footer 높이만큼 하단 여백 추가
        maxWidth: "100vw",
        minHeight: "100vh",
        backgroundColor: "#f8f9fa",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <Header
        notificationCount={5}
        onNotificationClick={handleNotificationClick}
      />

      <div
        style={{
          marginBottom: "24px",
          backgroundColor: "white",
          borderRadius: "12px",
          padding: "16px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        }}
      >
        <h2
          style={{
            margin: "0 0 16px 0",
            fontSize: "18px",
            color: "#2c3e50",
            fontWeight: "600",
          }}
        >
          📈 월별 전력 사용량
        </h2>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart
            data={lineData}
            margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e9ecef" />
            <XAxis dataKey="name" fontSize={12} tick={{ fill: "#6c757d" }} />
            <YAxis fontSize={12} tick={{ fill: "#6c757d" }} />
            <Tooltip
              contentStyle={{
                backgroundColor: "white",
                border: "none",
                borderRadius: "8px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            <Line
              type="monotone"
              dataKey="전력사용량"
              stroke="#0088FE"
              strokeWidth={3}
              dot={{ r: 4, fill: "#0088FE" }}
            />
            <Line
              type="monotone"
              dataKey="예상사용량"
              stroke="#00C49F"
              strokeWidth={3}
              strokeDasharray="5 5"
              dot={{ r: 4, fill: "#00C49F" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div
        style={{
          marginBottom: "24px",
          backgroundColor: "white",
          borderRadius: "12px",
          padding: "16px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        }}
      >
        <h2
          style={{
            margin: "0 0 16px 0",
            fontSize: "18px",
            color: "#2c3e50",
            fontWeight: "600",
          }}
        >
          📊 가전제품별 전력 사용량
        </h2>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart
            data={barData}
            margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e9ecef" />
            <XAxis
              dataKey="name"
              fontSize={11}
              tick={{ fill: "#6c757d" }}
              angle={-45}
              textAnchor="end"
              height={60}
            />
            <YAxis fontSize={12} tick={{ fill: "#6c757d" }} />
            <Tooltip
              contentStyle={{
                backgroundColor: "white",
                border: "none",
                borderRadius: "8px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            <Bar dataKey="사용량" fill="#FFBB28" radius={[4, 4, 0, 0]} />
            <Bar dataKey="비용" fill="#FF8042" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div
        style={{
          marginBottom: "24px",
          backgroundColor: "white",
          borderRadius: "12px",
          padding: "16px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        }}
      >
        <h2
          style={{
            margin: "0 0 16px 0",
            fontSize: "18px",
            color: "#2c3e50",
            fontWeight: "600",
          }}
        >
          🥧 전력 사용 비율
        </h2>
        <ResponsiveContainer width="100%" height={320}>
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) =>
                `${name}\n${(percent * 100).toFixed(0)}%`
              }
              outerRadius={90}
              fill="#8884d8"
              dataKey="value"
              fontSize={11}
            >
              {pieData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index % COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "white",
                border: "none",
                borderRadius: "8px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                fontSize: "12px",
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: "11px" }}
              layout="horizontal"
              align="center"
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <Footer activeTab="home" onTabChange={handleTabChange} />
    </div>
  );
}

export default App;
