import { type ReactNode } from "react";

interface HomeCardProps {
  children?: ReactNode;
}

export default function HomeCard({ children }: HomeCardProps) {
  return (
    <div
      style={{
        width: "100%",
        height: "280px",
        backgroundColor: "rgb(2, 9, 80)",
        padding: "10px",
        boxSizing: "border-box",
        marginTop: "-10px",
      }}
    >
      {children}
    </div>
  );
}
