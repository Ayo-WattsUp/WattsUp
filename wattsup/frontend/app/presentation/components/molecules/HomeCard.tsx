import { type ReactNode } from "react";

interface HomeCardProps {
  children?: ReactNode;
}

export default function HomeCard({ children }: HomeCardProps) {
  return (
    <div
      style={{
        width: "360px",
        height: "270px",
        backgroundColor: "black",
        padding: "10px 30px",
        boxSizing: "border-box",
      }}
    >
      {children}
    </div>
  );
}