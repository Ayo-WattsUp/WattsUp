import "./app.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppLayout from "./presentation/components/templates/AppLayout";
import Home from "./presentation/pages/home/home";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<Home />} />
          <Route path="device" element={<div>기기 페이지</div>} />
          <Route path="pattern" element={<div>패턴 페이지</div>} />
          <Route path="profile" element={<div>프로필 페이지</div>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
