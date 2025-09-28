interface Props {
  total: number;
  current: number;
  onChange: (index: number) => void;
}

export default function CarouselIndicators({
  total,
  current,
  onChange,
}: Props) {
  return (
    <div
      style={{
        height: "30px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: "4px",
        paddingTop: "10px",
        paddingBottom: "10px",
      }}
    >
      {Array.from({ length: total }).map((_, index) => (
        <button
          key={index}
          onClick={() => onChange(index)}
          style={{
            width: "20px",
            height: "4px",
            border: "none",
            backgroundColor: current === index ? "#000000" : "#d1d5db",
            cursor: "pointer",
            transition: "background-color 0.2s ease",
          }}
        />
      ))}
    </div>
  );
}
