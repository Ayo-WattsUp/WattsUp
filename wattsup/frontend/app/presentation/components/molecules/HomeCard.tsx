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
        padding: "10px 40px",
        boxSizing: "border-box",
        marginTop: "-10px",
      }}
    >
      {children}
    </div>
  );
}