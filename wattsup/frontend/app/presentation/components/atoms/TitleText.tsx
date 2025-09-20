import "./TitleText.css";

interface TitleTextProps {
  text: string;
  className?: string;
  variant?: "default" | "compact";
}

export default function TitleText({ 
  text, 
  className = "", 
  variant = "default" 
}: TitleTextProps) {
  const baseClass = variant === "compact" ? "title-text-compact" : "title-text";
  
  return (
    <h2 className={`${baseClass} ${className}`}>
      {text}
    </h2>
  );
}