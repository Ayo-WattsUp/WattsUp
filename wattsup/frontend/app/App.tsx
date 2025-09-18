import "./app.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppLayout from "./presentation/components/templates/AppLayout";
import Home from "./presentation/pages/home/home";
import Appliances from "./presentation/pages/appliances/Appliances";
import ConsumptionPattern from "./presentation/pages/consumption-pattern/ConsumptionPattern";
import UserInfo from "./presentation/pages/user-info/UserInfo";

function App() {
  return (
    <BrowserRouter>
      <Routes>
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
