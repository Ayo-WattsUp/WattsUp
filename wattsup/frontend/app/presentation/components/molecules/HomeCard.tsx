import { type ReactNode } from "react";

interface HomeCardProps {
  children?: ReactNode;
}

export default function HomeCard({ children }: HomeCardProps) {
  return (
    <div
      style={{
        width: "400px",
        height: "270px",
        backgroundColor: "rgb(2, 9, 80)",
        padding: "10px 40px",
        boxSizing: "border-box",
        marginTop: "-10px",
      }}
    >
      {children}
    </div>
  );
}
