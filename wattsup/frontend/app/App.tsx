import "./app.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppLayout from "./presentation/components/templates/AppLayout";
import Home from "./presentation/pages/home/home";
import Appliances from "./presentation/pages/appliances/Appliances";
import ConsumptionPattern from "./presentation/pages/pattern/Pattern";
import UserInfo from "./presentation/pages/user-info/UserInfo";
import Login from "./presentation/pages/login/Login";
import Notifications from "./presentation/pages/notifications/Notifications";
import Recommend from "./presentation/pages/recommend/Recommend";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/recommend" element={<Recommend />} />
        <Route path="/" element={<AppLayout />}>
          <Route index element={<Home />} />
          <Route path="appliances" element={<Appliances />} />
          <Route path="consumption-pattern" element={<ConsumptionPattern />} />
          <Route path="user-info" element={<UserInfo />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;